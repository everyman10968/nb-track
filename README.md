# NB-Track ระบบติดตามและยืม-คืนโน้ตบุ๊ก

ติด QR Code ที่โน้ตบุ๊ก → **ผู้ยืม** สแกนแล้วกรอกข้อมูลเอง (ไม่ต้องล็อกอิน ไม่ต้องอนุมัติ) → **เจ้าหน้าที่** สแกน QR เดิมเพื่อรับคืน

เทคโนโลยี: Next.js (เว็บ) + Supabase (ฐานข้อมูล + ล็อกอิน) + Vercel (โฮสต์) + GitHub (เก็บโค้ด)

## หน้าในระบบ

| URL | ผู้ใช้ | ใช้ทำอะไร |
|---|---|---|
| `/nb/<qr>` | ทุกคน | หน้าที่เปิดเมื่อสแกน QR: ฟอร์มยืม หรือปุ่มรับคืน (เจ้าหน้าที่) |
| `/login` | เจ้าหน้าที่ | เข้าสู่ระบบ |
| `/admin` | เจ้าหน้าที่ | จำนวนเครื่องทั้งหมด/ว่าง/ถูกยืม/เกินกำหนด + รายการค้างคืน |
| `/admin/reports` | เจ้าหน้าที่ | รายงานกรองตามวันที่/สถานะ/แผนก/เครื่อง พิมพ์ได้ ส่งออก CSV |
| `/admin/settings/devices` | ผู้ดูแล | เพิ่ม/แก้ไข/ลบอุปกรณ์ ดูประวัติ |
| `/admin/settings/departments` | ผู้ดูแล | เพิ่ม/แก้ไข/ลบแผนก |
| `/admin/settings/qr` | ผู้ดูแล | พิมพ์สติกเกอร์ QR |
| `/admin/settings/staff` | ผู้ดูแล | เพิ่มเจ้าหน้าที่ เปลี่ยนสิทธิ์ ตั้งรหัสผ่านใหม่ ปิดใช้งาน/ลบบัญชี |

ตารางในฐานข้อมูล: `nb_staff`, `nb_departments`, `nb_devices`, `nb_loans` (ดู [supabase/schema.sql](supabase/schema.sql))

## ติดตั้งและรันในเครื่อง (local)

### 1. ติดตั้งโปรแกรม
- Node.js LTS: https://nodejs.org (หรือ `winget install OpenJS.NodeJS.LTS`)
- Git (มีแล้ว)

### 2. สร้างโปรเจกต์ Supabase
1. สมัครที่ https://supabase.com แล้วกด **New project** (เลือก Region: Singapore)
2. ไปที่ **SQL Editor** วางเนื้อหาไฟล์ `supabase/schema.sql` ทั้งหมดแล้วกด **Run**
3. ไปที่ **Authentication > Sign In / Providers** แล้ว **ปิด "Allow new users to sign up"** (สำคัญ: ทุกบัญชีที่สร้างจะเป็นเจ้าหน้าที่)
4. ไปที่ **Authentication > Users > Add user** สร้างบัญชีเจ้าหน้าที่ (อีเมล + รหัสผ่าน ติ๊ก Auto Confirm)
5. ตั้งตัวเองเป็นผู้ดูแล: รันใน SQL Editor
   ```sql
   update public.nb_staff set role = 'admin', fullname = 'ชื่อของคุณ'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
   และตั้งชื่อเจ้าหน้าที่คนอื่นด้วยคำสั่งเดียวกัน (ไม่ต้องใส่ `role = 'admin'`)

### 3. ตั้งค่าและรัน
```powershell
copy .env.local.example .env.local
```
แก้ `.env.local` ใส่ค่าจาก Supabase > **Project Settings > API Keys** (Project URL, anon/publishable key, service_role/secret key)

```powershell
npm install
npm run dev
```
เปิด http://localhost:3000/login

### 4. ทดสอบสแกนด้วยมือถือ
- ให้มือถือและคอมอยู่ Wi-Fi เดียวกัน แล้วเปิด `http://<IP ของคอม>:3000` (ดู IP ได้จากคำสั่ง `ipconfig`)
- เข้าหน้า พิมพ์ QR **ผ่าน IP นั้น** แล้วสแกนจากหน้าจอได้เลย
- ถ้า Windows Firewall ถาม ให้อนุญาต Node.js ในเครือข่าย Private

## ขึ้นออนไลน์ (GitHub + Vercel)

1. สร้าง repository ใหม่ (แนะนำแบบ Private) ใน GitHub แล้ว push โค้ด
   ```powershell
   git init
   git add .
   git commit -m "NB-Track first version"
   git branch -M main
   git remote add origin https://github.com/<user>/nb-track.git
   git push -u origin main
   ```
   ไฟล์ `.env.local` จะไม่ถูกอัปโหลด (อยู่ใน `.gitignore`)
2. ที่ https://vercel.com กด **Add New > Project** เลือก repo นี้
3. ใส่ Environment Variables ทั้ง 3 ตัวเหมือนใน `.env.local` และเพิ่ม `NEXT_PUBLIC_SITE_URL=https://<ชื่อ>.vercel.app`
4. กด Deploy ต่อจากนี้ทุกครั้งที่ `git push` Vercel จะอัปเดตเว็บให้อัตโนมัติ
5. **พิมพ์สติกเกอร์ QR จริงจากเว็บบน Vercel** (QR ที่พิมพ์จาก local จะชี้ไปที่เครื่องคอมของคุณ)

## หมายเหตุด้านความปลอดภัย
- `SUPABASE_SERVICE_ROLE_KEY` ใช้ฝั่ง server เท่านั้น ห้ามใส่ในโค้ดฝั่งเบราว์เซอร์หรือแชร์ให้ใคร
- ผู้ยืมบันทึกข้อมูลผ่านฟังก์ชัน `nb_borrow` บน server เท่านั้น ส่วนข้อมูลส่วนตัวของผู้ยืมมีแค่เจ้าหน้าที่ที่ล็อกอินแล้วที่เห็น
- QR แต่ละเครื่องเป็นรหัสสุ่มที่เดาไม่ได้ ถ้าสติกเกอร์หาย กด "สร้าง QR ใหม่" ในหน้าแก้ไขอุปกรณ์
