import 'server-only';
import { createAdminClient } from './supabase/admin';

// รวมข้อมูล nb_staff กับบัญชีใน Supabase Auth (อีเมล, เข้าใช้ล่าสุด, ถูกปิดใช้งานไหม)
// เรียกหลังตรวจสิทธิ์ admin แล้วเท่านั้น
export async function listStaff() {
  const admin = createAdminClient();
  const [{ data: authData }, { data: rows }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from('nb_staff').select('id, fullname, role, created_at').order('created_at'),
  ]);
  const users = new Map((authData?.users || []).map((u) => [u.id, u]));
  return (rows || []).map((s) => {
    const u = users.get(s.id);
    return {
      ...s,
      email: u?.email || '-',
      last_sign_in_at: u?.last_sign_in_at || null,
      disabled: !!u?.banned_until && new Date(u.banned_until) > new Date(),
    };
  });
}

export async function getStaffMember(id) {
  const admin = createAdminClient();
  const [{ data: row }, { data: authData }] = await Promise.all([
    admin.from('nb_staff').select('id, fullname, role, created_at').eq('id', id).maybeSingle(),
    admin.auth.admin.getUserById(id),
  ]);
  if (!row) return null;
  const u = authData?.user;
  return {
    ...row,
    email: u?.email || '-',
    last_sign_in_at: u?.last_sign_in_at || null,
    disabled: !!u?.banned_until && new Date(u.banned_until) > new Date(),
  };
}
