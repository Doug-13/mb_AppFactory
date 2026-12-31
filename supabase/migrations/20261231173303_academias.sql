-- Academias: cadastro, equipe e vínculo opcional do aluno.
-- Só guarda quem está ligado a quem e o que o aluno autorizou. Treinos e medidas continuam apenas em app_records,
-- na conta do aluno, e são lidos na hora. Por isso, retirar a autorização ou sair corta o acesso imediatamente.
-- Ninguém lê estas tabelas direto: RLS ligado, sem políticas e sem permissões. Tudo passa pelas funções abaixo.
create table public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null check (char_length(owner_name) between 1 and 80),
  name text not null check (char_length(name) between 1 and 80),
  city text not null default '' check (char_length(city) <= 80),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_at timestamptz not null default now()
);
create index gyms_owner on public.gyms (owner_id);

create table public.gym_staff (
  gym_id uuid not null references public.gyms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- O código só pede a entrada. Sem a aprovação do dono, o professor não vê nenhum aluno.
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (gym_id, user_id)
);
create index gym_staff_user on public.gym_staff (user_id);

create table public.gym_students (
  gym_id uuid not null references public.gyms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- Momento em que o aluno autorizou cada tipo de dado. Nulo: não autorizado.
  workouts_since timestamptz,
  measures_since timestamptz,
  created_at timestamptz not null default now(),
  primary key (gym_id, user_id)
);
create index gym_students_user on public.gym_students (user_id);

alter table public.gyms enable row level security;
alter table public.gym_staff enable row level security;
alter table public.gym_students enable row level security;
revoke all on public.gyms, public.gym_staff, public.gym_students from public, anon, authenticated;

-- Uso interno ---------------------------------------------------------------

create function public.gym_uid() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  return auth.uid();
end; $$;

-- 'owner', 'coach', 'pending' ou nulo.
create function public.gym_role(p_gym uuid, p_user uuid) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select 'owner' from public.gyms where id = p_gym and owner_id = p_user),
    (select case when approved_at is null then 'pending' else 'coach' end from public.gym_staff where gym_id = p_gym and user_id = p_user));
$$;

create function public.gym_require(p_gym uuid, p_owner boolean) returns text
language plpgsql stable set search_path = '' as $$
declare r text := public.gym_role(p_gym, public.gym_uid());
begin
  -- A mesma resposta para academia inexistente e sem acesso, para não revelar quais existem.
  if r is null or r = 'pending' or (p_owner and r <> 'owner') then raise exception 'gym_denied'; end if;
  return r;
end; $$;

-- 32 símbolos, sem I, O, 0 e 1, que se confundem. Os bytes 6 e 8 do uuid têm partes fixas e ficam de fora.
create function public.gym_make_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b.v, i) % 32 + 1, 1), '' order by i)
  from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as v) b, unnest(array[0,1,2,3,4,5,9,10]) i;
$$;

create function public.gym_by_code(p_code text) returns uuid
language plpgsql stable set search_path = '' as $$
declare g uuid;
begin
  select id into g from public.gyms where code = regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
  if g is null then raise exception 'gym_code'; end if;
  return g;
end; $$;

-- Registros do próprio treino do aluno. Se ele também é professor no app, os alunos dele nunca entram aqui.
create function public.gym_records(p_user uuid, p_kind text) returns table (data jsonb, at numeric)
language sql stable set search_path = '' as $$
  select r.data, case when jsonb_typeof(r.data -> f.field) = 'number' then (r.data ->> f.field)::numeric end
  from public.app_records p
  cross join (select case p_kind when 'sessao' then 'finishedAt' else 'at' end as field) f
  join public.app_records r on r.user_id = p.user_id and r.app = p.app and not r.deleted
    and starts_with(r.key, p_kind || ':' || (p.data ->> 'soloId') || ':')
  where p.user_id = p_user and p.app = 'treino-pro' and p.key = 'perfil' and not p.deleted
    and coalesce(p.data ->> 'soloId', '') <> '';
$$;

-- Academia e equipe ---------------------------------------------------------

create function public.gym_create(p_name text, p_city text, p_person text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.gym_uid(); g uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('gym:' || me::text, 0));
  if (select count(*) from public.gyms where owner_id = me) >= 5 then raise exception 'gym_limit'; end if;
  insert into public.gyms (owner_id, owner_name, name, city, code)
    values (me, trim(p_person), trim(p_name), trim(coalesce(p_city, '')), public.gym_make_code()) returning id into g;
  return g;
end; $$;

create function public.gym_update(p_gym uuid, p_name text, p_city text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gym_require(p_gym, true);
  update public.gyms set name = trim(p_name), city = trim(coalesce(p_city, '')) where id = p_gym;
end; $$;

create function public.gym_new_code(p_gym uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gym_require(p_gym, true);
  update public.gyms set code = public.gym_make_code() where id = p_gym;
end; $$;

create function public.gym_delete(p_gym uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gym_require(p_gym, true);
  delete from public.gyms where id = p_gym;
end; $$;

create function public.gym_join_staff(p_code text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.gym_uid(); g uuid := public.gym_by_code(p_code);
begin
  if public.gym_role(g, me) is not null then raise exception 'gym_already'; end if;
  insert into public.gym_staff (gym_id, user_id, name) values (g, me, trim(p_name));
end; $$;

create function public.gym_approve_staff(p_gym uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gym_require(p_gym, true);
  update public.gym_staff set approved_at = now() where gym_id = p_gym and user_id = p_user and approved_at is null;
end; $$;

create function public.gym_remove_staff(p_gym uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- O próprio professor pode sair ou desistir do pedido; os outros, só o dono tira.
  if p_user is distinct from public.gym_uid() then perform public.gym_require(p_gym, true); end if;
  delete from public.gym_staff where gym_id = p_gym and user_id = p_user;
end; $$;

-- Aluno ---------------------------------------------------------------------

-- O aluno confere o nome da academia antes de autorizar qualquer coisa.
create function public.gym_preview(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g uuid;
begin
  perform public.gym_uid();
  g := public.gym_by_code(p_code);
  return (select jsonb_build_object('id', id, 'name', name, 'city', city) from public.gyms where id = g);
end; $$;

create function public.gym_join(p_code text, p_name text, p_workouts boolean, p_measures boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.gym_uid(); g uuid := public.gym_by_code(p_code);
begin
  if exists (select 1 from public.gym_students where gym_id = g and user_id = me) then raise exception 'gym_already'; end if;
  insert into public.gym_students (gym_id, user_id, name, workouts_since, measures_since)
    values (g, me, trim(p_name), case when p_workouts then now() end, case when p_measures then now() end);
end; $$;

create function public.gym_share(p_gym uuid, p_workouts boolean, p_measures boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.gym_uid();
begin
  update public.gym_students set
    workouts_since = case when p_workouts then coalesce(workouts_since, now()) end,
    measures_since = case when p_measures then coalesce(measures_since, now()) end
  where gym_id = p_gym and user_id = me;
  if not found then raise exception 'gym_denied'; end if;
end; $$;

create function public.gym_remove_student(p_gym uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is distinct from public.gym_uid() then perform public.gym_require(p_gym, false); end if;
  delete from public.gym_students where gym_id = p_gym and user_id = p_user;
end; $$;

-- Leitura -------------------------------------------------------------------

-- training: onde a pessoa treina, com os nomes de quem pode ver os dados dela. working: onde trabalha.
create function public.my_gyms() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.gym_uid();
begin
  return jsonb_build_object(
    'training', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'city', g.city,
        'workouts', s.workouts_since is not null, 'measures', s.measures_since is not null,
        'team', jsonb_build_array(g.owner_name) || coalesce((select jsonb_agg(t.name order by t.name) from public.gym_staff t where t.gym_id = g.id and t.approved_at is not null), '[]'))
        order by g.name, g.id)
      from public.gym_students s join public.gyms g on g.id = s.gym_id where s.user_id = me), '[]'),
    'working', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'city', g.city, 'role', r.role,
        'requests', case when r.role = 'owner' then (select count(*) from public.gym_staff t where t.gym_id = g.id and t.approved_at is null) else 0 end)
        order by g.name, g.id)
      from public.gyms g cross join lateral (select public.gym_role(g.id, me) as role) r
      where g.owner_id = me or g.id in (select gym_id from public.gym_staff where user_id = me)), '[]'));
end; $$;

create function public.gym_panel(p_gym uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r text := public.gym_require(p_gym, false);
begin
  return (select jsonb_build_object('id', g.id, 'name', g.name, 'city', g.city, 'code', g.code, 'role', r, 'owner', g.owner_name,
    'staff', coalesce((select jsonb_agg(jsonb_build_object('user', t.user_id, 'name', t.name, 'approved', t.approved_at is not null) order by t.approved_at is not null, t.name)
      from public.gym_staff t where t.gym_id = g.id and (r = 'owner' or t.approved_at is not null)), '[]'),
    'students', coalesce((select jsonb_agg(jsonb_build_object('user', s.user_id, 'name', s.name,
        'workouts', s.workouts_since is not null, 'measures', s.measures_since is not null, 'last', w.last, 'month', coalesce(w.month, 0)) order by s.name, s.user_id)
      from public.gym_students s
      left join lateral (select max(x.at) as last, count(*) filter (where x.at > extract(epoch from now()) * 1000 - 2592000000) as month
        from public.gym_records(s.user_id, 'sessao') x where s.workouts_since is not null) w on true
      where s.gym_id = g.id), '[]'))
    from public.gyms g where g.id = p_gym);
end; $$;

-- Devolve só os campos necessários e só do que o aluno autorizou agora. Nulo: não autorizado.
create function public.gym_student(p_gym uuid, p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.gym_students;
begin
  perform public.gym_require(p_gym, false);
  select * into s from public.gym_students where gym_id = p_gym and user_id = p_user;
  if not found then raise exception 'gym_denied'; end if;
  return jsonb_build_object('user', s.user_id, 'name', s.name, 'since', s.created_at,
    'sessions', case when s.workouts_since is not null then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.data -> 'id', 'letter', x.data -> 'letter', 'workoutName', x.data -> 'workoutName',
        'startedAt', x.data -> 'startedAt', 'finishedAt', x.data -> 'finishedAt', 'entries', x.data -> 'entries') order by x.at)
      from (select * from public.gym_records(p_user, 'sessao') where at is not null order by at desc limit 60) x), '[]') end,
    'measures', case when s.measures_since is not null then coalesce((
      select jsonb_agg(jsonb_build_object('id', x.data -> 'id', 'at', x.data -> 'at', 'values', x.data -> 'values') order by x.at)
      from (select * from public.gym_records(p_user, 'medida') where at is not null order by at desc limit 60) x), '[]') end);
end; $$;

-- O Supabase libera funções novas para todos por padrão. Aqui, só as de uso do app e só para quem entrou.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.prosecdef as open from pg_proc p
    where p.pronamespace = 'public'::regnamespace and (p.proname like 'gym\_%' or p.proname = 'my_gyms')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.open then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end; $$;
