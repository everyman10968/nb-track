-- =====================================================================
-- NB-Track อัปเดต: รูปอุปกรณ์
-- วิธีใช้: Supabase > SQL Editor > วางทั้งไฟล์ > Run (รันซ้ำได้)
-- =====================================================================

-- เก็บ URL รูปของแต่ละเครื่อง
alter table public.nb_devices add column if not exists image_url text;

-- ที่เก็บรูป (อ่านได้สาธารณะผ่าน URL, อัปโหลดได้เฉพาะ server ของเว็บ)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nb-devices', 'nb-devices', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
