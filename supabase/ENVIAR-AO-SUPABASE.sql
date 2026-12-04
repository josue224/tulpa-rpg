-- =====================================================================
-- TULPA RPG · TUDO QUE O SITE PRECISA NO SUPABASE (arquivo único)
-- =====================================================================
-- Situação do projeto de produção, conferida em 04/12/2026:
--   PARTE 1 (mesa)               já aplicada
--   PARTE 2 (mapa tático)        já aplicada
--   PARTE 3 (tempo real)         já aplicada
--   PARTE 4 (Perseus social)     aplicada em 04/12/2026
-- Ou seja: hoje NÃO falta rodar nada. Guarde este arquivo para refazer o
-- banco (ele é idempotente: pode ser colado inteiro no SQL Editor).
--
-- O que ele NÃO cria: as tabelas e funções originais do projeto
-- (campaigns, campaign_members, characters, character_sheets, profiles,
-- campaign_items, campaign_rolls, campaign_runtime, campaign_reflex_rolls,
-- is_campaign_master, is_campaign_member, join_campaign_by_code etc.).
-- Elas existem na produção, mas o SQL delas não está no repositório.
-- Num projeto vazio este arquivo falha logo no começo.
--
-- FORA DO SQL (não se cola no SQL Editor):
--   1) Edge Function "perseus-ai": o código está em
--      supabase/functions/perseus-ai/index.ts. Em produção: versão 2,
--      igual à do repositório. Só publique de novo se o arquivo mudar.
--   2) Segredo GEMINI_API_KEY (Edge Functions > Secrets). Não dá para
--      conferir de fora; teste perguntando algo à IA do Perseus.
--   3) Opcional, no painel: Authentication > proteção contra senhas
--      vazadas (está desligada).
--
-- Gerado a partir de supabase/migrations/. Se mudar uma migração, copie a
-- mudança para cá.
-- =====================================================================


-- #####################################################################
-- PARTE 1 · Visão de Mesa  (supabase/migrations/tulpa-mesa.sql)
-- #####################################################################

-- =====================================================================
-- TULPA RPG · Visão de Mesa nova (mapa, tokens, música, documentos, call)
-- Rode UMA vez no SQL Editor do Supabase. Só CRIA coisas novas:
-- não apaga nem altera nenhuma tabela que já existe.
-- Sem este arquivo o site continua funcionando pela reserva
-- (campaign_items + ficha), mas com menos privacidade nas imagens
-- particulares e sem a conferência do banco ao mover tokens.
-- =====================================================================

-- 1) Registros leves da mesa: estado (mapa ativo, tokens, câmera, música,
--    intervalo, call, playlist), lista de mapas e de documentos, notas do Mestre.
create table if not exists public.campaign_store (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  key         text not null,
  kind        text not null default 'state',
  value       jsonb not null default '{}'::jsonb,
  audience    uuid[],                       -- null = todos da campanha; senão, só estes usuários (e o Mestre)
  created_by  uuid not null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (campaign_id, key)
);
create index if not exists campaign_store_kind_idx on public.campaign_store (campaign_id, kind);

-- 2) Arquivos pesados (imagem do mapa e dos documentos). Fica FORA do tempo real
--    para não empurrar a imagem inteira para todo mundo a cada mudança.
create table if not exists public.campaign_blobs (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  key         text not null,
  data        text not null,
  audience    uuid[],
  created_by  uuid not null default auth.uid(),
  created_at  timestamptz not null default now(),
  primary key (campaign_id, key)
);

alter table public.campaign_store enable row level security;
alter table public.campaign_blobs enable row level security;

-- Ler: o Mestre vê tudo; o jogador vê o que é de todos ou o que foi enviado para ele.
drop policy if exists campaign_store_select on public.campaign_store;
create policy campaign_store_select on public.campaign_store for select using (
  public.is_campaign_master(campaign_id)
  or (public.is_campaign_member(campaign_id) and (audience is null or (select auth.uid()) = any(audience)))
);
-- Criar e alterar: só o Mestre.
drop policy if exists campaign_store_insert on public.campaign_store;
create policy campaign_store_insert on public.campaign_store for insert
  with check (public.is_campaign_master(campaign_id) and created_by = (select auth.uid()));
drop policy if exists campaign_store_update on public.campaign_store;
create policy campaign_store_update on public.campaign_store for update
  using (public.is_campaign_master(campaign_id)) with check (public.is_campaign_master(campaign_id));
-- Apagar: o Mestre; ou o jogador, quando a imagem foi enviada só para ele.
drop policy if exists campaign_store_delete on public.campaign_store;
create policy campaign_store_delete on public.campaign_store for delete using (
  public.is_campaign_master(campaign_id)
  or (kind = 'doc' and audience = array[(select auth.uid())])
);

drop policy if exists campaign_blobs_select on public.campaign_blobs;
create policy campaign_blobs_select on public.campaign_blobs for select using (
  public.is_campaign_master(campaign_id)
  or (public.is_campaign_member(campaign_id) and (audience is null or (select auth.uid()) = any(audience)))
);
drop policy if exists campaign_blobs_insert on public.campaign_blobs;
create policy campaign_blobs_insert on public.campaign_blobs for insert
  with check (public.is_campaign_master(campaign_id) and created_by = (select auth.uid()));
drop policy if exists campaign_blobs_update on public.campaign_blobs;
create policy campaign_blobs_update on public.campaign_blobs for update
  using (public.is_campaign_master(campaign_id)) with check (public.is_campaign_master(campaign_id));
drop policy if exists campaign_blobs_delete on public.campaign_blobs;
create policy campaign_blobs_delete on public.campaign_blobs for delete using (
  public.is_campaign_master(campaign_id)
  or (key like 'doc:%' and audience = array[(select auth.uid())])
);

grant select, insert, update, delete on public.campaign_store to authenticated;
grant select, insert, update, delete on public.campaign_blobs to authenticated;

-- 3) Mover token: o jogador só move o token do PRÓPRIO personagem; o Mestre move qualquer um.
--    A conferência é feita aqui, no banco, e não no navegador.
create or replace function public.move_campaign_token(
  p_campaign_id uuid, p_token_id text, p_x numeric, p_y numeric
) returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  v_state  jsonb;
  v_tokens jsonb;
  v_idx    int;
  v_char   text;
  v_ok     boolean;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'Você não participa desta campanha.' using errcode = '42501';
  end if;
  select value into v_state from public.campaign_store
   where campaign_id = p_campaign_id and key = 'state' for update;
  if v_state is null then return false; end if;
  v_tokens := coalesce(v_state -> 'tokens', '[]'::jsonb);
  select (ord - 1)::int, tok ->> 'charId' into v_idx, v_char
    from jsonb_array_elements(v_tokens) with ordinality as t(tok, ord)
   where tok ->> 'id' = p_token_id limit 1;
  if v_idx is null then return false; end if;
  v_ok := public.is_campaign_master(p_campaign_id) or exists (
    select 1 from public.characters c
     where c.id::text = v_char and c.campaign_id = p_campaign_id and c.owner_id = auth.uid());
  if not v_ok then
    raise exception 'Você só pode mover o token do seu personagem.' using errcode = '42501';
  end if;
  v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'x'], to_jsonb(greatest(0, least(400, round(p_x)))));
  v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'y'], to_jsonb(greatest(0, least(400, round(p_y)))));
  v_state  := jsonb_set(v_state, '{tokens}', v_tokens);
  v_state  := jsonb_set(v_state, '{rev}', to_jsonb(coalesce((v_state ->> 'rev')::bigint, 0) + 1));
  update public.campaign_store set value = v_state, updated_at = now()
   where campaign_id = p_campaign_id and key = 'state';
  return true;
end $$;
revoke all on function public.move_campaign_token(uuid, text, numeric, numeric) from public, anon;
grant execute on function public.move_campaign_token(uuid, text, numeric, numeric) to authenticated;

-- 4) Tempo real só para os registros leves.
do $$ begin
  if not exists (select 1 from pg_publication_tables
                  where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'campaign_store') then
    alter publication supabase_realtime add table public.campaign_store;
  end if;
end $$;


-- #####################################################################
-- PARTE 2 · Mapa tático  (supabase/migrations/tulpa-mapa-tatico.sql)
-- #####################################################################

-- =====================================================================
-- TULPA RPG · Motor tático do mapa (movimento com direção e portas)
-- Rode UMA vez no SQL Editor do Supabase, DEPOIS do tulpa-mesa.sql.
-- Só CRIA três funções novas: não apaga nem altera tabela nenhuma.
-- Sem este arquivo o site continua funcionando: o aparelho do Mestre
-- confere e grava o movimento e as portas (precisa do Mestre na mesa).
-- =====================================================================

-- 1) Mover token com posição livre (frações de quadrado) e direção (ângulo).
--    O jogador só move o token do PRÓPRIO personagem; o Mestre move qualquer um.
create or replace function public.move_campaign_token_v2(
  p_campaign_id uuid, p_token_id text, p_x numeric, p_y numeric, p_a numeric default null
) returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  v_state  jsonb;
  v_tokens jsonb;
  v_idx    int;
  v_char   text;
  v_a      numeric;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'Você não participa desta campanha.' using errcode = '42501';
  end if;
  if p_x is null or p_y is null then return false; end if;
  select value into v_state from public.campaign_store
   where campaign_id = p_campaign_id and key = 'state' for update;
  if v_state is null then return false; end if;
  v_tokens := coalesce(v_state -> 'tokens', '[]'::jsonb);
  select (ord - 1)::int, tok ->> 'charId' into v_idx, v_char
    from jsonb_array_elements(v_tokens) with ordinality as t(tok, ord)
   where tok ->> 'id' = p_token_id limit 1;
  if v_idx is null then return false; end if;
  if not (public.is_campaign_master(p_campaign_id) or exists (
    select 1 from public.characters c
     where c.id::text = v_char and c.campaign_id = p_campaign_id and c.owner_id = auth.uid())) then
    raise exception 'Você só pode mover o token do seu personagem.' using errcode = '42501';
  end if;
  v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'x'], to_jsonb(round(greatest(-1::numeric, least(400::numeric, p_x)), 3)));
  v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'y'], to_jsonb(round(greatest(-1::numeric, least(400::numeric, p_y)), 3)));
  if p_a is not null then
    v_a := p_a - (2 * pi())::numeric * floor(p_a / (2 * pi())::numeric);
    v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'a'], to_jsonb(round(v_a, 3)), true);
  end if;
  v_state := jsonb_set(v_state, '{tokens}', v_tokens);
  v_state := jsonb_set(v_state, '{rev}', to_jsonb(coalesce((v_state ->> 'rev')::bigint, 0) + 1));
  update public.campaign_store set value = v_state, updated_at = now()
   where campaign_id = p_campaign_id and key = 'state';
  return true;
end $$;
revoke all on function public.move_campaign_token_v2(uuid, text, numeric, numeric, numeric) from public, anon;
grant execute on function public.move_campaign_token_v2(uuid, text, numeric, numeric, numeric) to authenticated;

-- 2) Abrir ou fechar uma porta. Porta trancada: o jogador não abre (resposta 'locked');
--    o Mestre tranca e destranca pela própria mesa. Respostas: 'open', 'closed', 'locked', 'none'.
create or replace function public.use_campaign_door(
  p_campaign_id uuid, p_map_key text, p_wall_id text
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_state jsonb;
  v_walls jsonb;
  v_idx   int;
  v_door  jsonb;
  v_open  boolean;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'Você não participa desta campanha.' using errcode = '42501';
  end if;
  select value into v_state from public.campaign_store
   where campaign_id = p_campaign_id and key = 'state' for update;
  if v_state is null then return 'none'; end if;
  v_walls := v_state -> 'geo' -> p_map_key -> 'walls';
  if v_walls is null or jsonb_typeof(v_walls) <> 'array' then return 'none'; end if;
  select (ord - 1)::int, w -> 'door' into v_idx, v_door
    from jsonb_array_elements(v_walls) with ordinality as t(w, ord)
   where w ->> 'id' = p_wall_id limit 1;
  if v_idx is null or v_door is null or jsonb_typeof(v_door) <> 'object' then return 'none'; end if;
  if coalesce((v_door ->> 'locked')::boolean, false) and not public.is_campaign_master(p_campaign_id) then
    return 'locked';
  end if;
  v_open := not coalesce((v_door ->> 'open')::boolean, false);
  v_state := jsonb_set(v_state, array['geo', p_map_key, 'walls', v_idx::text, 'door', 'open'], to_jsonb(v_open));
  v_state := jsonb_set(v_state, '{rev}', to_jsonb(coalesce((v_state ->> 'rev')::bigint, 0) + 1));
  update public.campaign_store set value = v_state, updated_at = now()
   where campaign_id = p_campaign_id and key = 'state';
  return case when v_open then 'open' else 'closed' end;
end $$;
revoke all on function public.use_campaign_door(uuid, text, text) from public, anon;
grant execute on function public.use_campaign_door(uuid, text, text) to authenticated;

-- 3) Luz: ligar/desligar a lanterna do próprio token ('torch') ou as lâmpadas de um interruptor ('switch').
--    Qualquer membro da campanha aciona um interruptor; a lanterna só o dono do token (ou o Mestre).
--    Respostas: 'on', 'off' ou 'none' (nada a fazer: o site tenta pelo aparelho do Mestre).
create or replace function public.set_campaign_light(
  p_campaign_id uuid, p_kind text, p_map_key text, p_ref text, p_on boolean
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_state  jsonb;
  v_tokens jsonb;
  v_lamps  jsonb;
  v_idx    int;
  v_char   text;
  v_room   text;
  v_sw     jsonb;
begin
  if not public.is_campaign_member(p_campaign_id) then
    raise exception 'Você não participa desta campanha.' using errcode = '42501';
  end if;
  if p_on is null then return 'none'; end if;
  select value into v_state from public.campaign_store
   where campaign_id = p_campaign_id and key = 'state' for update;
  if v_state is null then return 'none'; end if;

  if p_kind = 'torch' then
    v_tokens := coalesce(v_state -> 'tokens', '[]'::jsonb);
    select (ord - 1)::int, tok ->> 'charId' into v_idx, v_char
      from jsonb_array_elements(v_tokens) with ordinality as t(tok, ord)
     where tok ->> 'id' = p_ref limit 1;
    if v_idx is null then return 'none'; end if;
    if not (public.is_campaign_master(p_campaign_id) or exists (
      select 1 from public.characters c
       where c.id::text = v_char and c.campaign_id = p_campaign_id and c.owner_id = auth.uid())) then
      raise exception 'Você só pode ligar a lanterna do seu personagem.' using errcode = '42501';
    end if;
    v_tokens := jsonb_set(v_tokens, array[v_idx::text, 'lt'], to_jsonb(p_on), true);
    v_state := jsonb_set(v_state, '{tokens}', v_tokens);

  elsif p_kind = 'switch' then
    select sw into v_sw
      from jsonb_array_elements(coalesce(v_state -> 'geo' -> p_map_key -> 'sws', '[]'::jsonb)) as t(sw)
     where sw ->> 'id' = p_ref limit 1;
    if v_sw is null then return 'none'; end if;
    v_room := v_sw ->> 'room';
    if v_room is null then return 'none'; end if;  -- sem cômodo: o Mestre resolve pelo aparelho dele
    select jsonb_agg(case when l ->> 'room' = v_room then jsonb_set(l, '{on}', to_jsonb(p_on), true) else l end order by ord)
      into v_lamps
      from jsonb_array_elements(coalesce(v_state -> 'geo' -> p_map_key -> 'lamps', '[]'::jsonb)) with ordinality as t(l, ord);
    if v_lamps is null or not exists (
      select 1 from jsonb_array_elements(v_lamps) l where l ->> 'room' = v_room) then return 'none'; end if;
    v_state := jsonb_set(v_state, array['geo', p_map_key, 'lamps'], v_lamps);
  else
    return 'none';
  end if;

  v_state := jsonb_set(v_state, '{rev}', to_jsonb(coalesce((v_state ->> 'rev')::bigint, 0) + 1));
  update public.campaign_store set value = v_state, updated_at = now()
   where campaign_id = p_campaign_id and key = 'state';
  return case when p_on then 'on' else 'off' end;
end $$;
revoke all on function public.set_campaign_light(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.set_campaign_light(uuid, text, text, text, boolean) to authenticated;


-- #####################################################################
-- PARTE 3 · Tempo real  (supabase/migrations/tulpa-sync-realtime.sql)
-- #####################################################################

-- =====================================================================
-- TULPA RPG · Onda 1 · Sincronização: garante o tempo real das tabelas da mesa
-- Rode UMA vez no SQL Editor do Supabase. Idempotente e não destrutivo:
-- só ADICIONA à publicação supabase_realtime as tabelas que existirem e ainda
-- não estiverem nela. Não altera tabelas, dados nem políticas (RLS).
-- Sem este arquivo o site continua funcionando (reconexão + conferência
-- periódica no navegador), mas as mudanças do Mestre podem demorar até ~25 s.
-- =====================================================================
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'Publicação supabase_realtime não existe; nada a fazer.';
    return;
  end if;
  foreach t in array array[
    'campaign_store','campaign_items','campaign_rolls','campaign_runtime',
    'campaign_reflex_rolls','campaign_members','characters','character_sheets','campaigns'
  ] loop
    if to_regclass('public.' || t) is not null
       and not exists (select 1 from pg_publication_tables
                        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
      raise notice 'Adicionada ao tempo real: %', t;
    end if;
  end loop;
end $$;


-- #####################################################################
-- PARTE 4 · Perseus social  (supabase/migrations/tulpa-perseus-social.sql)
-- #####################################################################

-- =====================================================================
-- TULPA RPG · Onda 7 · Perseus: visitas, recados, curtidas, trocas e fotos
-- Rode UMA vez no SQL Editor do Supabase (depois de tulpa-mesa.sql).
-- Idempotente e não destrutivo: só CRIA objetos novos (uma tabela, funções
-- e políticas). Não apaga nem altera tabelas, dados ou políticas que já
-- existem.
--
-- Sem este arquivo o site continua funcionando: o jogador pede por
-- campaign_rolls e o aparelho do Mestre grava em campaign_store (chave
-- psocial) e em campaign_blobs; isso depende do Mestre estar com o site
-- aberto. Com este arquivo cada um grava o que é seu e a troca muda de
-- estado dentro do banco, com a linha travada.
--
-- Limite conhecido: o álbum de figurinhas mora na ficha do próprio jogador
-- (que ele já pode editar). As conferências abaixo evitam erro e concorrência,
-- não um jogador que altere a própria ficha à mão.
-- =====================================================================

create table if not exists public.perseus_social (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  id          text not null check (char_length(id) <= 200),
  kind        text not null check (kind in ('visit','care','treat','star','note','trade')),
  author      uuid not null default auth.uid(),
  target      uuid not null,
  value       jsonb not null default '{}'::jsonb check (jsonb_typeof(value) = 'object' and pg_column_size(value) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (campaign_id, id),
  check (author <> target)
);
create index if not exists perseus_social_recent_idx on public.perseus_social (campaign_id, updated_at desc);

alter table public.perseus_social enable row level security;

-- a hora vem sempre do banco
create or replace function public.perseus_social_stamp() returns trigger
language plpgsql set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then new.created_at := old.created_at; else new.created_at := now(); end if;
  return new;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'perseus_social_stamp' and tgrelid = 'public.perseus_social'::regclass) then
    create trigger perseus_social_stamp before insert or update on public.perseus_social
      for each row execute function public.perseus_social_stamp();
  end if;
end $$;

-- outra pessoa participa desta campanha?
create or replace function public.perseus_member(p_campaign uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.campaign_members m where m.campaign_id = p_campaign and m.user_id = p_user);
$$;
revoke all on function public.perseus_member(uuid, uuid) from public, anon;
grant execute on function public.perseus_member(uuid, uuid) to authenticated;

do $$ begin
  -- Ler: quem é da campanha vê visitas, curtidas e recados; troca só as duas partes e o Mestre.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'perseus_social' and policyname = 'perseus_social_select') then
    create policy perseus_social_select on public.perseus_social for select to authenticated using (
      public.is_campaign_member(campaign_id)
      and (kind <> 'trade' or author = (select auth.uid()) or target = (select auth.uid()) or public.is_campaign_master(campaign_id))
    );
  end if;
  -- Criar: só em nome próprio, com o identificador no formato do dono. Troca NUNCA por aqui.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'perseus_social' and policyname = 'perseus_social_insert') then
    create policy perseus_social_insert on public.perseus_social for insert to authenticated with check (
      public.is_campaign_member(campaign_id)
      and author = (select auth.uid())
      and kind <> 'trade'
      and public.perseus_member(campaign_id, target)
      and id like kind || ':' || target::text || ':' || author::text || ':%'
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'perseus_social' and policyname = 'perseus_social_update') then
    create policy perseus_social_update on public.perseus_social for update to authenticated
      using (public.is_campaign_member(campaign_id) and author = (select auth.uid()) and kind <> 'trade')
      with check (
        public.is_campaign_member(campaign_id)
        and author = (select auth.uid())
        and kind <> 'trade'
        and id like kind || ':' || target::text || ':' || author::text || ':%'
      );
  end if;
  -- Apagar: o autor, o Mestre, ou o dono do quarto (só recado). Troca não se apaga.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'perseus_social' and policyname = 'perseus_social_delete') then
    create policy perseus_social_delete on public.perseus_social for delete to authenticated using (
      kind <> 'trade'
      and public.is_campaign_member(campaign_id)
      and (author = (select auth.uid()) or public.is_campaign_master(campaign_id) or (kind = 'note' and target = (select auth.uid())))
    );
  end if;
end $$;

revoke all on public.perseus_social from anon;
grant select, insert, update, delete on public.perseus_social to authenticated;

-- A figurinha está no álbum (ou reservada para esta troca) na ficha salva da pessoa?
-- Sem ficha com álbum (ex.: o Mestre), não há o que conferir e a resposta é "sim".
create or replace function public.perseus_has_card(p_campaign uuid, p_user uuid, p_trade text, p_card text) returns boolean
language sql stable security definer set search_path = public
as $$
  with albuns as (
    select (s.sheet_data::jsonb) #> '{perseus,x30}' as x
      from public.characters c
      join public.character_sheets s on s.character_id = c.id
     where c.campaign_id = p_campaign and c.owner_id = p_user
  )
  select not exists (select 1 from albuns where x is not null)
      or exists (
        select 1 from albuns
         where x #>> array['esc', p_trade, 'card'] = p_card
            or (case when jsonb_typeof(x #> array['cards', p_card]) = 'number'
                     then (x #>> array['cards', p_card])::numeric else 0 end) >= 1
      );
$$;
revoke all on function public.perseus_has_card(uuid, uuid, text, text) from public, anon, authenticated;

create or replace function public.perseus_trade_propose(
  p_campaign uuid, p_id text, p_to uuid, p_give text, p_want text, p_from_name text, p_to_name text
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_me  uuid := auth.uid();
  v_row public.perseus_social%rowtype;
begin
  if v_me is null or not public.is_campaign_member(p_campaign) then
    raise exception 'perseus: você não participa desta campanha' using errcode = '42501';
  end if;
  -- uma proposta por vez de cada pessoa (vale o limite mesmo com clique duplo ou duas abas)
  perform pg_advisory_xact_lock(hashtextextended('perseus:' || p_campaign::text || v_me::text, 0));

  select * into v_row from public.perseus_social where campaign_id = p_campaign and id = p_id;
  if found then
    if v_row.author <> v_me then raise exception 'perseus: pedido inválido' using errcode = '42501'; end if;
    return v_row.value ->> 'st';
  end if;
  if p_to is null or p_to = v_me or not public.perseus_member(p_campaign, p_to)
     or p_id !~ ('^trade:' || p_to::text || ':' || v_me::text || ':[a-z0-9]{4,12}$')
     or coalesce(p_give, '') !~ '^[a-z0-9_]{1,24}$' or coalesce(p_want, '') !~ '^[a-z0-9_]{1,24}$' or p_give = p_want then
    raise exception 'perseus: pedido inválido' using errcode = '22023';
  end if;
  if (select count(*) from public.perseus_social
       where campaign_id = p_campaign and kind = 'trade' and author = v_me and value ->> 'st' = 'pend') >= 5 then
    raise exception 'perseus: limite de propostas abertas' using errcode = '22023';
  end if;
  if not public.perseus_has_card(p_campaign, v_me, p_id, p_give) then
    raise exception 'perseus: item indisponível' using errcode = '22023';
  end if;
  insert into public.perseus_social (campaign_id, id, kind, author, target, value)
  values (p_campaign, p_id, 'trade', v_me, p_to, jsonb_build_object(
    'give', p_give, 'want', p_want, 'n', left(coalesce(p_from_name, ''), 40), 'tn', left(coalesce(p_to_name, ''), 40), 'st', 'pend'));
  return 'pend';
end $$;
revoke all on function public.perseus_trade_propose(uuid, text, uuid, text, text, text, text) from public, anon;
grant execute on function public.perseus_trade_propose(uuid, text, uuid, text, text, text, text) to authenticated;

-- aceitar (quem recebeu), recusar (quem recebeu) ou cancelar (quem propôs), uma vez só
create or replace function public.perseus_trade_act(p_campaign uuid, p_id text, p_action text) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_me  uuid := auth.uid();
  v_row public.perseus_social%rowtype;
  v_st  text;
  v_m   text[];
begin
  if v_me is null or not public.is_campaign_member(p_campaign) then
    raise exception 'perseus: você não participa desta campanha' using errcode = '42501';
  end if;
  select * into v_row from public.perseus_social
   where campaign_id = p_campaign and id = p_id and kind = 'trade' for update;
  if not found then
    -- desistir de uma proposta que nunca chegou: grava o cancelamento para a reserva voltar
    v_m := regexp_match(p_id, '^trade:([0-9a-f-]{36}):([0-9a-f-]{36}):[a-z0-9]{4,12}$');
    if p_action <> 'cancel' or v_m is null or v_m[2] <> v_me::text or v_m[1] = v_m[2]
       or not public.perseus_member(p_campaign, v_m[1]::uuid) then
      raise exception 'perseus: troca não encontrada' using errcode = '22023';
    end if;
    insert into public.perseus_social (campaign_id, id, kind, author, target, value)
    values (p_campaign, p_id, 'trade', v_me, v_m[1]::uuid, jsonb_build_object('st', 'cancel'))
    on conflict (campaign_id, id) do nothing;
    return (select value ->> 'st' from public.perseus_social where campaign_id = p_campaign and id = p_id);
  end if;
  if v_row.value ->> 'st' <> 'pend' then return v_row.value ->> 'st'; end if;
  v_st := case
    when p_action = 'accept'  and v_me = v_row.target then 'ok'
    when p_action = 'decline' and v_me = v_row.target then 'no'
    when p_action = 'cancel'  and v_me = v_row.author then 'cancel'
  end;
  if v_st is null then raise exception 'perseus: sem permissão' using errcode = '42501'; end if;
  if v_st = 'ok' and not (
       public.perseus_has_card(p_campaign, v_row.target, p_id, v_row.value ->> 'want')
   and public.perseus_has_card(p_campaign, v_row.author, p_id, v_row.value ->> 'give')) then
    raise exception 'perseus: item indisponível' using errcode = '22023';
  end if;
  update public.perseus_social set value = jsonb_set(value, '{st}', to_jsonb(v_st))
   where campaign_id = p_campaign and id = p_id;
  return v_st;
end $$;
revoke all on function public.perseus_trade_act(uuid, text, text) from public, anon;
grant execute on function public.perseus_trade_act(uuid, text, text) to authenticated;

-- Fotos dos quadros: cada pessoa grava só os próprios 4 quadros (WebP leve, visível à campanha).
do $$ begin
  if to_regclass('public.campaign_blobs') is null then
    raise notice 'campaign_blobs não existe (rode tulpa-mesa.sql antes); fotos ficam pelo aparelho do Mestre.';
    return;
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'campaign_blobs' and policyname = 'perseus_pfoto_insert') then
    create policy perseus_pfoto_insert on public.campaign_blobs for insert to authenticated with check (
      public.is_campaign_member(campaign_id) and created_by = (select auth.uid()) and audience is null
      and key ~ ('^pfoto:' || (select auth.uid())::text || ':[1-4]$') and char_length(data) <= 90000
    );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'campaign_blobs' and policyname = 'perseus_pfoto_update') then
    create policy perseus_pfoto_update on public.campaign_blobs for update to authenticated
      using (public.is_campaign_member(campaign_id) and key ~ ('^pfoto:' || (select auth.uid())::text || ':[1-4]$'))
      with check (
        public.is_campaign_member(campaign_id) and audience is null
        and key ~ ('^pfoto:' || (select auth.uid())::text || ':[1-4]$') and char_length(data) <= 90000
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'campaign_blobs' and policyname = 'perseus_pfoto_delete') then
    create policy perseus_pfoto_delete on public.campaign_blobs for delete to authenticated using (
      public.is_campaign_member(campaign_id) and key ~ ('^pfoto:' || (select auth.uid())::text || ':[1-4]$')
    );
  end if;
end $$;

-- Tempo real: propostas e recados chegam na hora.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'perseus_social') then
    alter publication supabase_realtime add table public.perseus_social;
  end if;
end $$;


-- #####################################################################
-- OPCIONAL (não aplicado): reforço apontado pelo verificador do Supabase.
-- A função set_current_map já recusa quem não é o Mestre; isto só impede
-- que ela seja chamada sem login. Para usar, apague os dois traços.
-- #####################################################################
-- revoke execute on function public.set_current_map(uuid, text, jsonb) from public, anon;
-- grant execute on function public.set_current_map(uuid, text, jsonb) to authenticated;
