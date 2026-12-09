import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

// คืนค่า { supabase, user, staff } โดย staff = null ถ้าไม่ใช่เจ้าหน้าที่
// ใช้ cache() ให้ layout กับ page ใน request เดียวกันเรียกฐานข้อมูลแค่ครั้งเดียว
// ใช้ getClaims() ตรวจ JWT ในเครื่อง (เร็วกว่า getUser() ที่ต้องยิงไปถาม Supabase ทุกครั้ง)
export const getStaff = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { supabase, user: null, staff: null };

  const { data: staff } = await supabase
    .from('nb_staff')
    .select('id, fullname, role')
    .eq('id', claims.sub)
    .maybeSingle();
  return { supabase, user: { id: claims.sub, email: claims.email }, staff };
});

export async function requireStaff() {
  const result = await getStaff();
  if (!result.user) redirect('/login');
  if (!result.staff) redirect('/login?error=notstaff');
  return result;
}

export async function requireAdmin() {
  const result = await requireStaff();
  if (result.staff.role !== 'admin') redirect('/admin?error=admin');
  return result;
}
