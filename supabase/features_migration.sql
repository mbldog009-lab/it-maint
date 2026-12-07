-- =====================================================================
-- ميزات جديدة: المستخدمون والصلاحيات + قطع الغيار
-- شغّله كاملاً (محتوى الملف) في Supabase -> SQL Editor، قبل رفع الكود الجديد
-- آمن لإعادة التشغيل أكثر من مرة
-- =====================================================================

-- 1) الأدوار (حسابك الحالي يصبح "مدير" تلقائياً)
alter table public.admins add column if not exists role text not null default 'admin';
alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('admin','technician','viewer'));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid() and role = 'admin'); $$;

create or replace function public.can_write()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid() and role in ('admin','technician')); $$;

create or replace function public.can_read()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

-- 2) جداول قطع الغيار
create table if not exists public.parts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  part_no text,
  category text,
  quantity int not null default 0 check (quantity >= 0),
  min_quantity int not null default 0 check (min_quantity >= 0),
  location text,
  unit_cost numeric(10,2),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.part_movements (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references public.parts(id) on delete cascade,
  change int not null check (change <> 0),
  reason text,
  device_id uuid references public.devices(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists movements_part_idx on public.part_movements(part_id, created_at desc);

-- تحديث كمية القطعة تلقائياً عند كل حركة
create or replace function public.apply_part_movement()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.parts set quantity = quantity + new.change where id = new.part_id;
  return new;
end $$;

drop trigger if exists part_movement_apply on public.part_movements;
create trigger part_movement_apply after insert on public.part_movements
for each row execute function public.apply_part_movement();

-- 3) سياسات الأمان حسب الدور
alter table public.parts enable row level security;
alter table public.part_movements enable row level security;

do $$
declare t text;
begin
  foreach t in array array['devices','maintenance_logs','tickets','parts'] loop
    execute format('drop policy if exists "%s admin all" on public.%I', t, t);
    execute format('drop policy if exists "%s read" on public.%I', t, t);
    execute format('drop policy if exists "%s insert" on public.%I', t, t);
    execute format('drop policy if exists "%s update" on public.%I', t, t);
    execute format('drop policy if exists "%s delete" on public.%I', t, t);
    execute format('create policy "%s read" on public.%I for select using (public.can_read())', t, t);
    execute format('create policy "%s insert" on public.%I for insert with check (public.can_write())', t, t);
    execute format('create policy "%s update" on public.%I for update using (public.can_write()) with check (public.can_write())', t, t);
    execute format('create policy "%s delete" on public.%I for delete using (public.is_admin())', t, t);
  end loop;
end $$;

drop policy if exists "logs admin all" on public.maintenance_logs;
drop policy if exists "movements read" on public.part_movements;
drop policy if exists "movements insert" on public.part_movements;
create policy "movements read" on public.part_movements for select using (public.can_read());
create policy "movements insert" on public.part_movements for insert with check (public.can_write());

-- 4) إدارة المستخدمين (للمدير فقط)
create or replace function public.list_staff()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql security definer set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return query
    select a.user_id, u.email::text, a.role, a.created_at
    from public.admins a join auth.users u on u.id = a.user_id
    order by a.created_at;
end $$;

create or replace function public.set_staff(p_email text, p_role text)
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_role not in ('admin','technician','viewer') then raise exception 'bad_role'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then raise exception 'user_not_found'; end if;
  if uid = auth.uid() and p_role <> 'admin' then raise exception 'cannot_demote_self'; end if;
  insert into public.admins (user_id, role) values (uid, p_role)
  on conflict (user_id) do update set role = excluded.role;
end $$;

create or replace function public.remove_staff(p_user uuid)
returns void
language plpgsql security definer set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_user = auth.uid() then raise exception 'cannot_remove_self'; end if;
  delete from public.admins where user_id = p_user;
end $$;

-- 5) الصلاحيات (ضرورية في المشاريع الجديدة)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_write() to authenticated;
grant execute on function public.can_read() to authenticated;
revoke execute on function public.list_staff() from public, anon;
revoke execute on function public.set_staff(text, text) from public, anon;
revoke execute on function public.remove_staff(uuid) from public, anon;
grant execute on function public.list_staff() to authenticated;
grant execute on function public.set_staff(text, text) to authenticated;
grant execute on function public.remove_staff(uuid) to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
