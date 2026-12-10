-- Aplicado na produção em 10/12/2026. set_current_map já recusa quem não é o
-- Mestre; isto só impede que seja chamada sem login.
revoke execute on function public.set_current_map(uuid, text, jsonb) from public, anon;
grant execute on function public.set_current_map(uuid, text, jsonb) to authenticated;
