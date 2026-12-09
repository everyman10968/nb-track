-- =====================================================================
-- NB-Track : ระบบติดตามและยืม-คืนโน้ตบุ๊ก
-- วิธีใช้: Supabase Dashboard > SQL Editor > วางทั้งไฟล์ > Run
-- รันซ้ำได้ (ไม่ลบข้อมูลเดิม)
-- =====================================================================

-- ---------- ตาราง ----------

-- เจ้าหน้าที่ (ผูกกับบัญชี Supabase Auth)
create table if not exists public.nb_staff (
  id          uuid primary key references auth.users(id) on delete cascade,
  fullname    text not null,
  role        text not null default 'staff' check (role in ('admin', 'staff')),
  created_at  timestamptz not null default now()
);

-- แผนก (ใช้เป็นตัวเลือกในฟอร์มยืมและรายงาน)
create table if not exists public.nb_departments (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  created_at  timestamptz not null default now()
);

-- อุปกรณ์ / โน้ตบุ๊ก
create table if not exists public.nb_devices (
  id          bigint generated always as identity primary key,
  asset_code  text not null unique,                 -- เลขครุภัณฑ์ เช่น NB-001
  device_type text not null default 'โน้ตบุ๊ก',
  brand       text,
  model       text,
  serial_no   text,
  status      text not null default 'available'
              check (status in ('available', 'borrowed', 'repair', 'retired')),
  qr_token    text not null unique default replace(gen_random_uuid()::text, '-', ''),
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- การยืม-คืน
create table if not exists public.nb_loans (
  id               bigint generated always as identity primary key,
  device_id        bigint not null references public.nb_devices(id) on delete restrict,
  borrower_name    text not null,
  borrower_code    text,                            -- รหัสพนักงาน
  department       text not null,
  phone            text not null,
  purpose          text,
  borrowed_at      timestamptz not null default now(),
  due_at           timestamptz not null,
  returned_at      timestamptz,                     -- null = ยังไม่คืน
  received_by      uuid references public.nb_staff(id),
  return_condition text check (return_condition in ('normal', 'damaged')),
  return_note      text,
  created_at       timestamptz not null default now()
);

-- 1 เครื่อง มีรายการที่ยังไม่คืนได้แค่ 1 รายการ
create unique index if not exists nb_loans_one_open_per_device
  on public.nb_loans (device_id) where returned_at is null;
create index if not exists nb_loans_borrowed_at_idx on public.nb_loans (borrowed_at desc);
create index if not exists nb_loans_device_idx on public.nb_loans (device_id);

-- ---------- updated_at อัตโนมัติ ----------
create or replace function public.nb_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists nb_devices_touch on public.nb_devices;
create trigger nb_devices_touch before update on public.nb_devices
  for each row execute function public.nb_touch_updated_at();

-- ---------- ผู้ใช้ใหม่ใน Auth -> เป็นเจ้าหน้าที่อัตโนมัติ ----------
-- สำคัญ: ปิด "Allow new users to sign up" ใน Supabase > Authentication > Sign In / Providers
-- แล้วสร้างบัญชีเจ้าหน้าที่เองที่ Authentication > Users เท่านั้น
create or replace function public.nb_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.nb_staff (id, fullname)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'fullname', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists nb_on_auth_user_created on auth.users;
create trigger nb_on_auth_user_created after insert on auth.users
  for each row execute function public.nb_handle_new_user();

-- เพิ่มบัญชีที่มีอยู่แล้วก่อนรันสคริปต์นี้
insert into public.nb_staff (id, fullname)
select id, email from auth.users
on conflict (id) do nothing;

-- ---------- ฟังก์ชันตรวจสิทธิ์ ----------
create or replace function public.nb_is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nb_staff where id = auth.uid());
$$;

create or replace function public.nb_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nb_staff where id = auth.uid() and role = 'admin');
$$;

-- ---------- Row Level Security ----------
alter table public.nb_staff       enable row level security;
alter table public.nb_departments enable row level security;
alter table public.nb_devices     enable row level security;
alter table public.nb_loans       enable row level security;

drop policy if exists nb_staff_select on public.nb_staff;
create policy nb_staff_select on public.nb_staff
  for select to authenticated using (public.nb_is_staff());

drop policy if exists nb_departments_select on public.nb_departments;
create policy nb_departments_select on public.nb_departments
  for select to authenticated using (public.nb_is_staff());
drop policy if exists nb_departments_admin on public.nb_departments;
create policy nb_departments_admin on public.nb_departments
  for all to authenticated using (public.nb_is_admin()) with check (public.nb_is_admin());

drop policy if exists nb_devices_select on public.nb_devices;
create policy nb_devices_select on public.nb_devices
  for select to authenticated using (public.nb_is_staff());
drop policy if exists nb_devices_admin on public.nb_devices;
create policy nb_devices_admin on public.nb_devices
  for all to authenticated using (public.nb_is_admin()) with check (public.nb_is_admin());

-- รายการยืม: เจ้าหน้าที่อ่านได้อย่างเดียว การเขียนทำผ่านฟังก์ชันด้านล่างเท่านั้น
drop policy if exists nb_loans_select on public.nb_loans;
create policy nb_loans_select on public.nb_loans
  for select to authenticated using (public.nb_is_staff());

-- ---------- ยืม (เรียกจาก server ของเว็บด้วย service role เท่านั้น) ----------
create or replace function public.nb_borrow(
  p_token text, p_name text, p_code text, p_department text,
  p_phone text, p_purpose text, p_due_at timestamptz
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_device_id bigint;
  v_status    text;
  v_loan_id   bigint;
begin
  select id, status into v_device_id, v_status
  from public.nb_devices where qr_token = p_token for update;

  if v_device_id is null then raise exception 'NB_DEVICE_NOT_FOUND'; end if;
  if v_status <> 'available' then raise exception 'NB_DEVICE_NOT_AVAILABLE'; end if;
  if p_due_at <= now() then raise exception 'NB_DUE_IN_PAST'; end if;

  insert into public.nb_loans
    (device_id, borrower_name, borrower_code, department, phone, purpose, due_at)
  values
    (v_device_id, p_name, nullif(p_code, ''), p_department, p_phone, nullif(p_purpose, ''), p_due_at)
  returning id into v_loan_id;

  update public.nb_devices set status = 'borrowed' where id = v_device_id;
  return v_loan_id;
end;
$$;

revoke execute on function public.nb_borrow(text, text, text, text, text, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.nb_borrow(text, text, text, text, text, text, timestamptz)
  to service_role;

-- ---------- รับคืน (เจ้าหน้าที่ที่ล็อกอินเท่านั้น) ----------
create or replace function public.nb_return(
  p_device_id bigint, p_condition text, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_loan_id bigint;
begin
  if not public.nb_is_staff() then raise exception 'NB_NOT_STAFF'; end if;
  if p_condition not in ('normal', 'damaged') then raise exception 'NB_BAD_CONDITION'; end if;

  perform 1 from public.nb_devices where id = p_device_id for update;

  select id into v_loan_id from public.nb_loans
  where device_id = p_device_id and returned_at is null;
  if v_loan_id is null then raise exception 'NB_NO_OPEN_LOAN'; end if;

  update public.nb_loans
  set returned_at = now(),
      received_by = auth.uid(),
      return_condition = p_condition,
      return_note = nullif(p_note, '')
  where id = v_loan_id;

  -- ชำรุด -> ส่งซ่อม, ปกติ -> ว่าง
  update public.nb_devices
  set status = case when p_condition = 'damaged' then 'repair' else 'available' end
  where id = p_device_id;
end;
$$;

revoke execute on function public.nb_return(bigint, text, text) from public, anon;
grant execute on function public.nb_return(bigint, text, text) to authenticated;

-- ---------- ข้อมูลตั้งต้น ----------
insert into public.nb_departments (name) values
  ('ห้องฉุกเฉิน (ER)'), ('ผู้ป่วยนอก (OPD)'), ('ผู้ป่วยใน (IPD)'), ('ICU'),
  ('ห้องปฏิบัติการ (LAB)'), ('รังสีวิทยา'), ('เภสัชกรรม'), ('การเงิน'), ('IT')
on conflict (name) do nothing;

-- ตั้งตัวเองเป็น admin (แก้อีเมลแล้วรันบรรทัดนี้แยก หลังสร้างบัญชีแล้ว)
-- update public.nb_staff set role = 'admin', fullname = 'ชื่อของคุณ'
-- where id = (select id from auth.users where email = 'you@example.com');

-- ---------- รูปอุปกรณ์ (เหมือนไฟล์ 002_device_images.sql) ----------
alter table public.nb_devices add column if not exists image_url text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nb-devices', 'nb-devices', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
