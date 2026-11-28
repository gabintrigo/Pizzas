-- App «Compras» (PWA no iPhone): aplicada no Supabase goohkjdmrwehuwkmekel a 28 nov 2026 (migração compras_stock_app)
create table if not exists public.cs_docs (
  col text not null check (col in ('itens','stock','passos','feitas','config')),
  id text not null check (length(id) between 1 and 200),
  data jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now(),
  primary key (col, id)
);
create or replace function public.cs_tocar() returns trigger language plpgsql set search_path = public as $$
begin new.atualizado := now(); return new; end $$;
create trigger cs_docs_tocar before update on public.cs_docs for each row execute function public.cs_tocar();
create or replace function public.cs_pode() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role::text from public.profiles where id = auth.uid()) in ('admin','stock_manager','socio'), false)
$$;
revoke all on function public.cs_pode() from public, anon;
grant execute on function public.cs_pode() to authenticated;
alter table public.cs_docs enable row level security;
create policy cs_docs_ler on public.cs_docs for select to authenticated using (public.cs_pode());
create policy cs_docs_inserir on public.cs_docs for insert to authenticated with check (public.cs_pode());
create policy cs_docs_mudar on public.cs_docs for update to authenticated using (public.cs_pode()) with check (public.cs_pode());
create policy cs_docs_apagar on public.cs_docs for delete to authenticated using (public.cs_pode());
revoke all on public.cs_docs from anon;
grant select, insert, update, delete on public.cs_docs to authenticated;
create or replace function public.cs_atualizar(p_col text, p_id text, p_campos jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare r jsonb;
begin
  update public.cs_docs set data = data || coalesce(p_campos, '{}'::jsonb) where col = p_col and id = p_id returning data into r;
  if r is null then raise exception 'not-found' using errcode = 'P0002'; end if;
  return r;
end $$;
revoke all on function public.cs_atualizar(text, text, jsonb) from public, anon;
grant execute on function public.cs_atualizar(text, text, jsonb) to authenticated;
alter publication supabase_realtime add table public.cs_docs;
