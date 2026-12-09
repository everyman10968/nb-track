'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const PAGE = '/admin/settings/staff';
const ROLES = ['admin', 'staff'];
const UUID_RE = /^[0-9a-f-]{36}$/i;

function text(formData, key, max = 200) {
  return String(formData.get(key) || '').trim().slice(0, max);
}

function readId(formData) {
  const id = text(formData, 'id', 36);
  if (!UUID_RE.test(id)) redirect(`${PAGE}?error=notfound`);
  return id;
}

async function otherAdminCount(admin, exceptId) {
  const { count } = await admin.from('nb_staff').select('id', { count: 'exact', head: true }).eq('role', 'admin').neq('id', exceptId);
  return count || 0;
}

export async function addStaff(formData) {
  await requireAdmin();
  const email = text(formData, 'email', 200).toLowerCase();
  const fullname = text(formData, 'fullname', 100);
  const password = String(formData.get('password') || '');
  const role = ROLES.includes(formData.get('role')) ? formData.get('role') : 'staff';

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(`${PAGE}?error=email`);
  if (fullname.length < 2) redirect(`${PAGE}?error=name`);
  if (password.length < 6) redirect(`${PAGE}?error=password`);

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { fullname },
  });
  if (error) {
    console.error('create staff failed', error);
    const exists = error.code === 'email_exists' || /already/i.test(error.message || '');
    const weak = error.code === 'weak_password' || /password/i.test(error.message || '');
    redirect(`${PAGE}?error=${exists ? 'exists' : weak ? 'weak' : 'create'}`);
  }

  // trigger สร้างแถวให้แล้ว (role = staff) ตั้งชื่อและสิทธิ์ให้ตรงที่เลือก
  await admin.from('nb_staff').upsert({ id: data.user.id, fullname, role });

  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=added`);
}

export async function updateStaff(formData) {
  const { staff: me } = await requireAdmin();
  const id = readId(formData);
  const back = `${PAGE}/${id}`;
  const fullname = text(formData, 'fullname', 100);
  const role = ROLES.includes(formData.get('role')) ? formData.get('role') : 'staff';
  if (fullname.length < 2) redirect(`${back}?error=name`);

  const admin = createAdminClient();
  if (role !== 'admin') {
    if (id === me.id) redirect(`${back}?error=self`);
    if ((await otherAdminCount(admin, id)) === 0) redirect(`${back}?error=lastadmin`);
  }

  const { error } = await admin.from('nb_staff').update({ fullname, role }).eq('id', id);
  if (error) redirect(`${back}?error=save`);

  revalidatePath('/admin', 'layout');
  redirect(`${back}?saved=1`);
}

export async function resetPassword(formData) {
  await requireAdmin();
  const id = readId(formData);
  const back = `${PAGE}/${id}`;
  const password = String(formData.get('password') || '');
  if (password.length < 6) redirect(`${back}?error=password`);

  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
  if (error) {
    console.error('reset password failed', error);
    redirect(`${back}?error=weak`);
  }
  redirect(`${back}?saved=password`);
}

// ปิด/เปิดใช้งานบัญชี (ปิดแล้วล็อกอินไม่ได้ แต่ประวัติการรับคืนยังอยู่ครบ)
export async function setStaffActive(formData) {
  const { staff: me } = await requireAdmin();
  const id = readId(formData);
  const back = `${PAGE}/${id}`;
  const active = formData.get('active') === 'true';
  if (id === me.id) redirect(`${back}?error=self`);

  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: active ? 'none' : '876000h',
  });
  if (error) redirect(`${back}?error=save`);

  revalidatePath(PAGE);
  redirect(`${back}?saved=${active ? 'enabled' : 'disabled'}`);
}

export async function deleteStaff(formData) {
  const { staff: me } = await requireAdmin();
  const id = readId(formData);
  const back = `${PAGE}/${id}`;
  if (id === me.id) redirect(`${back}?error=self`);

  const admin = createAdminClient();
  const { count } = await admin.from('nb_loans').select('id', { count: 'exact', head: true }).eq('received_by', id);
  if (count > 0) redirect(`${back}?error=hasloans`);

  const { data: row } = await admin.from('nb_staff').select('role').eq('id', id).maybeSingle();
  if (row?.role === 'admin' && (await otherAdminCount(admin, id)) === 0) redirect(`${back}?error=lastadmin`);

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    console.error('delete staff failed', error);
    redirect(`${back}?error=delete`);
  }

  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=deleted`);
}
