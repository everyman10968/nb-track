'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { hasFile, uploadDeviceImage, removeDeviceImage } from '@/lib/storage';

const EDITABLE_STATUS = ['available', 'repair', 'retired'];

function text(formData, key, max = 200) {
  return String(formData.get(key) || '').trim().slice(0, max);
}

export async function saveDevice(formData) {
  const { supabase } = await requireAdmin();
  let id = Number(formData.get('id')) || null;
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
  const image = formData.get('image');
  const removeImage = formData.get('remove_image') === 'on';
  let oldImage = null;
  let error;

  if (id) {
    const { data: current } = await supabase.from('nb_devices').select('status, image_url').eq('id', id).single();
    oldImage = current?.image_url || null;
    // เครื่องที่ถูกยืมอยู่ ห้ามเปลี่ยนสถานะเอง ต้องรับคืนผ่านการสแกน
    if (current && current.status !== 'borrowed' && EDITABLE_STATUS.includes(status)) row.status = status;
    if (removeImage) row.image_url = null;
    ({ error } = await supabase.from('nb_devices').update(row).eq('id', id));
  } else {
    row.status = EDITABLE_STATUS.includes(status) ? status : 'available';
    const res = await supabase.from('nb_devices').insert(row).select('id').single();
    error = res.error;
    id = res.data?.id;
  }
  if (error) redirect(`${back}?error=${error.code === '23505' ? 'duplicate' : 'save'}`);

  // รูป: อัปโหลดใหม่ / ลบรูปเดิม
  let imageError = false;
  if (hasFile(image)) {
    try {
      const url = await uploadDeviceImage(id, image);
      await supabase.from('nb_devices').update({ image_url: url }).eq('id', id);
      await removeDeviceImage(oldImage).catch(() => {});
    } catch (e) {
      console.error('device image upload failed', e);
      imageError = true;
    }
  } else if (removeImage) {
    await removeDeviceImage(oldImage).catch(() => {});
  }

  revalidatePath('/admin', 'layout');
  if (imageError) redirect(`/admin/settings/devices/${id}?error=image`);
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

  const { data: device } = await supabase.from('nb_devices').select('image_url').eq('id', id).single();
  const { error } = await supabase.from('nb_devices').delete().eq('id', id);
  if (error) redirect(`/admin/settings/devices/${id}?error=delete`);
  await removeDeviceImage(device?.image_url).catch(() => {});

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
