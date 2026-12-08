import 'server-only';
import { createClient } from '@supabase/supabase-js';

// ใช้ service role (ข้าม RLS) เฉพาะฝั่ง server สำหรับหน้าสแกนของผู้ยืมที่ไม่ได้ล็อกอิน
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
