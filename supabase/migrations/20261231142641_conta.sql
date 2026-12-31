-- Conta única da fábrica. Os usuários ficam em auth.users, mantida pelo Supabase.
-- A Play Store exige que a pessoa consiga excluir a própria conta dentro do app.
-- Tabelas futuras devem referenciar auth.users(id) com "on delete cascade" e ter RLS ligado.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
