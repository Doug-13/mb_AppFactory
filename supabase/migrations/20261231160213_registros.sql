-- Cópia dos dados de cada pessoa, para todos os apps. Uma linha por registro (aluno, sessão, medida...).
-- São dados pessoais, inclusive de saúde: cada pessoa só lê e grava os próprios.
create sequence public.app_records_seq;
revoke all on sequence public.app_records_seq from public, anon, authenticated;

create table public.app_records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  app text not null check (app ~ '^[a-z][a-z-]{0,39}$'),
  key text not null check (char_length(key) between 1 and 200),
  data jsonb,
  deleted boolean not null default false,
  seq bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, app, key),
  -- Registro excluído não guarda conteúdo.
  constraint app_records_deleted check (deleted = (data is null)),
  constraint app_records_size check (data is null or octet_length(data::text) <= 262144)
);
create index app_records_pull on public.app_records (user_id, app, seq);

-- O servidor numera cada gravação. A trava por pessoa garante que os números apareçam em ordem:
-- sem ela, um aparelho poderia avançar a leitura e nunca ver uma gravação que terminou depois.
create function public.app_records_stamp() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  new.seq := pg_catalog.nextval('public.app_records_seq'::regclass);
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
revoke all on function public.app_records_stamp() from public, anon, authenticated;
create trigger app_records_stamp before insert or update on public.app_records
  for each row execute function public.app_records_stamp();

alter table public.app_records enable row level security;
revoke all on public.app_records from public, anon, authenticated;
grant select on public.app_records to authenticated;
grant insert (app, key, data, deleted) on public.app_records to authenticated;
grant update (app, key, data, deleted) on public.app_records to authenticated;
create policy "ler os próprios" on public.app_records for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar os próprios" on public.app_records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "alterar os próprios" on public.app_records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
