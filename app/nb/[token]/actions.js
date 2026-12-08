'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { bangkokDate, endOfDay } from '@/lib/format';

const TOKEN_RE = /^[a-f0-9]{32}$/;

function text(formData, key, max) {
  return String(formData.get(key) || '').trim().slice(0, max);
}

// ผู้ยืมสแกนแล้วบันทึกเอง (ไม่ต้องล็อกอิน / ไม่ต้องอนุมัติ)
export async function borrowDevice(formData) {
  const token = text(formData, 'token', 64);
  const name = text(formData, 'borrower_name', 100);
  const code = text(formData, 'borrower_code', 30);
  const department = text(formData, 'department', 100);
  const phone = text(formData, 'phone', 20).replace(/[^\d]/g, '');
  const purpose = text(formData, 'purpose', 300);
  const due = text(formData, 'due_date', 10);

  if (!TOKEN_RE.test(token)) return { error: 'QR Code ไม่ถูกต้อง' };
  if (name.length < 2) return { error: 'กรุณากรอกชื่อ-สกุล' };
  if (!department) return { error: 'กรุณาเลือกหรือกรอกแผนก' };
  if (phone.length < 9 || phone.length > 10) return { error: 'เบอร์โทรไม่ถูกต้อง (9-10 หลัก)' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < bangkokDate(0)) return { error: 'กรุณาเลือกวันกำหนดคืนตั้งแต่วันนี้เป็นต้นไป' };
  if (due > bangkokDate(90)) return { error: 'กำหนดคืนต้องไม่เกิน 90 วัน' };
  if (formData.get('consent') !== 'on') return { error: 'กรุณายินยอมให้เก็บข้อมูลเพื่อการยืม-คืน' };

  const admin = createAdminClient();
  const { error } = await admin.rpc('nb_borrow', {
    p_token: token,
    p_name: name,
    p_code: code,
    p_department: department,
    p_phone: phone,
    p_purpose: purpose,
    p_due_at: endOfDay(due),
  });

  if (error) {
    if (error.message?.includes('NB_DEVICE_NOT_AVAILABLE') || error.code === '23505') {
      return { error: 'เครื่องนี้ถูกยืมไปแล้ว หรือไม่พร้อมให้ยืม' };
    }
    if (error.message?.includes('NB_DEVICE_NOT_FOUND')) return { error: 'ไม่พบเครื่องนี้ในระบบ' };
    console.error('nb_borrow failed', error);
    return { error: 'บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง' };
  }

  revalidatePath('/admin', 'layout');
  redirect(`/nb/${token}?done=borrowed`);
}

// เจ้าหน้าที่สแกนเพื่อรับคืน
export async function returnDevice(formData) {
  const token = text(formData, 'token', 64);
  const deviceId = Number(formData.get('device_id'));
  const condition = formData.get('condition') === 'damaged' ? 'damaged' : 'normal';
  const note = text(formData, 'note', 500);
  if (!TOKEN_RE.test(token)) redirect('/');

  const supabase = await createClient();
  const { error } = await supabase.rpc('nb_return', {
    p_device_id: deviceId,
    p_condition: condition,
    p_note: note,
  });
  if (error) {
    console.error('nb_return failed', error);
    redirect(`/nb/${token}?error=return`);
  }

  revalidatePath('/admin', 'layout');
  redirect(`/nb/${token}?done=returned`);
}
