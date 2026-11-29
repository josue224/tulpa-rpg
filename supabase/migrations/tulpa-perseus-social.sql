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
