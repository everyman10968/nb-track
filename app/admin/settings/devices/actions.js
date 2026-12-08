'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';

const EDITABLE_STATUS = ['available', 'repair', 'retired'];

function text(formData, key, max = 200) {
  return String(formData.get(key) || '').trim().slice(0, max);
}

export async function saveDevice(formData) {
  const { supabase } = await requireAdmin();
  const id = Number(formData.get('id')) || null;
  const back = id ? `/admin/settings/devices/${id}` : '/admin/settings/devices/new';

  const row = {
    asset_code: text(formData, 'asset_code', 50),
    device_type: text(formData, 'device_type', 50) || 'โน้ตบุ๊ก',
    brand: text(formData, 'brand', 100) || null,
    model: text(formData, 'model', 100) || null,
    serial_no: text(formData, 'serial_no', 100) || null,
    note: text(formData, 'note', 500) || null,
  };
  if (!row.asset_code) redirect(`${back}?error=required`);

  const status = text(formData, 'status', 20);
  let error;

  if (id) {
    const { data: current } = await supabase.from('nb_devices').select('status').eq('id', id).single();
    // เครื่องที่ถูกยืมอยู่ ห้ามเปลี่ยนสถานะเอง ต้องรับคืนผ่านการสแกน
    if (current && current.status !== 'borrowed' && EDITABLE_STATUS.includes(status)) row.status = status;
    ({ error } = await supabase.from('nb_devices').update(row).eq('id', id));
  } else {
    row.status = EDITABLE_STATUS.includes(status) ? status : 'available';
    ({ error } = await supabase.from('nb_devices').insert(row));
  }

  if (error) redirect(`${back}?error=${error.code === '23505' ? 'duplicate' : 'save'}`);

  revalidatePath('/admin', 'layout');
  redirect('/admin/settings/devices?saved=1');
}

export async function deleteDevice(formData) {
  const { supabase } = await requireAdmin();
  const id = Number(formData.get('id'));

  const { count } = await supabase
    .from('nb_loans')
    .select('id', { count: 'exact', head: true })
    .eq('device_id', id);
  if (count > 0) redirect(`/admin/settings/devices/${id}?error=hasloans`);

  const { error } = await supabase.from('nb_devices').delete().eq('id', id);
  if (error) redirect(`/admin/settings/devices/${id}?error=delete`);

  revalidatePath('/admin', 'layout');
  redirect('/admin/settings/devices?deleted=1');
}

// สร้าง QR ใหม่ (ใช้เมื่อสติกเกอร์หาย/ต้องการยกเลิก QR เดิม)
export async function regenerateQr(formData) {
  const { supabase } = await requireAdmin();
  const id = Number(formData.get('id'));
  const token = crypto.randomUUID().replace(/-/g, '');
  const { error } = await supabase.from('nb_devices').update({ qr_token: token }).eq('id', id);
  if (error) redirect(`/admin/settings/devices/${id}?error=save`);
  revalidatePath('/admin', 'layout');
  redirect(`/admin/settings/devices/${id}?qr=1`);
}
