import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

// คืนค่า { supabase, user, staff } โดย staff = null ถ้าไม่ใช่เจ้าหน้าที่
export async function getStaff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, staff: null };

  const { data: staff } = await supabase
    .from('nb_staff')
    .select('id, fullname, role')
    .eq('id', user.id)
    .maybeSingle();
  return { supabase, user, staff };
}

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
