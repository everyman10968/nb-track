-- =====================================================================
-- สร้างบัญชีเจ้าหน้าที่ (admin) ใหม่ หรือรีเซ็ตรหัสผ่าน + ตั้งเป็น admin ถ้ามีอีเมลนี้อยู่แล้ว
-- วิธีใช้: แก้ 3 ค่าด้านล่าง > วางใน Supabase SQL Editor > Run
-- (ต้องรัน schema.sql ก่อน)
-- =====================================================================
do $$
declare
  v_email    text := 'admin@example.com';   -- << อีเมล
  v_password text := 'ChangeMe123';         -- << รหัสผ่าน (อย่างน้อย 6 ตัว)
  v_name     text := 'ผู้ดูแลระบบ';          -- << ชื่อที่แสดงในระบบ
  v_role     text := 'admin';               -- admin หรือ staff
  v_id       uuid;
begin
  v_email := lower(trim(v_email));
  select id into v_id from auth.users where email = v_email;

  if v_id is null then
    v_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      v_email, extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('fullname', v_name), now(), now(),
      '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_id, v_id::text, 'email',
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
      now(), now(), now()
    );

    raise notice 'สร้างบัญชีใหม่: %', v_email;
  else
    update auth.users
    set encrypted_password = extensions.crypt(v_password, extensions.gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
    where id = v_id;

    raise notice 'มีบัญชีอยู่แล้ว รีเซ็ตรหัสผ่านให้: %', v_email;
  end if;

  -- trigger สร้างแถวใน nb_staff ให้แล้ว แต่กันพลาดไว้อีกชั้น
  insert into public.nb_staff (id, fullname, role)
  values (v_id, v_name, v_role)
  on conflict (id) do update set fullname = excluded.fullname, role = excluded.role;
end $$;

-- ตรวจผล
select u.email, s.fullname, s.role, u.email_confirmed_at is not null as confirmed
from public.nb_staff s join auth.users u on u.id = s.id
order by s.created_at;
