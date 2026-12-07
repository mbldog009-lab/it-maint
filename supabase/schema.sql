-- =====================================================================
-- مخطط قاعدة البيانات: نظام صيانة الأجهزة والدعم الفني
-- شغّله كاملاً (محتوى الملف) في Supabase -> SQL Editor
-- =====================================================================

create extension if not exists pgcrypto;

-- المسؤولون (أنت فقط)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

-- الأجهزة
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  device_type text,
  location text,
  serial text,
  notes text,
  interval_days int check (interval_days is null or interval_days > 0),
  last_maintenance date,
  next_maintenance date,
  created_at timestamptz not null default now()
);

-- سجل الصيانة والملاحظات لكل جهاز
create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  kind text not null default 'note' check (kind in ('maintenance','repair','note')),
  note text not null,
  performed_at date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists logs_device_idx on public.maintenance_logs(device_id, performed_at desc);

-- تذاكر الدعم الفني
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  device_id uuid references public.devices(id) on delete set null,
  title text not null,
  description text,
  reporter text,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  resolution text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists tickets_device_idx on public.tickets(device_id);
create index if not exists tickets_status_idx on public.tickets(status, created_at desc);

-- الأمان: كل شيء للمسؤول فقط، ولا يستطيع أي زائر القراءة أو التعديل
alter table public.admins enable row level security;
alter table public.devices enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.tickets enable row level security;

drop policy if exists "admins read own" on public.admins;
create policy "admins read own" on public.admins for select using (user_id = auth.uid());

drop policy if exists "devices admin all" on public.devices;
create policy "devices admin all" on public.devices for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "logs admin all" on public.maintenance_logs;
create policy "logs admin all" on public.maintenance_logs for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "tickets admin all" on public.tickets;
create policy "tickets admin all" on public.tickets for all using (public.is_admin()) with check (public.is_admin());

-- بيانات تجريبية (يمكنك حذفها لاحقاً من داخل البرنامج)
insert into public.devices (name, device_type, location, serial, interval_days, last_maintenance, next_maintenance, notes)
select * from (values
  ('PC-LAB-01', 'حاسب مكتبي', 'معمل 1', 'SN-1001', 90, current_date - 100, current_date - 10, 'يحتاج تنظيف المراوح'),
  ('LAPTOP-ADMIN', 'لابتوب', 'الإدارة', 'SN-2002', 180, current_date - 175, current_date + 5, null),
  ('PRINTER-HALL', 'طابعة', 'الممر الرئيسي', 'SN-3003', 60, current_date - 20, current_date + 40, 'تغيير الحبر عند الحاجة')
) as v(name, device_type, location, serial, interval_days, last_maintenance, next_maintenance, notes)
where not exists (select 1 from public.devices);
