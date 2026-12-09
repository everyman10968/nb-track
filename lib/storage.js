import 'server-only';
import { createAdminClient } from './supabase/admin';

export const BUCKET = 'nb-devices';
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function hasFile(file) {
  return file && typeof file === 'object' && 'size' in file && file.size > 0;
}

// อัปโหลดรูปอุปกรณ์ คืนค่า public URL (เรียกหลังตรวจสิทธิ์ admin แล้วเท่านั้น)
export async function uploadDeviceImage(deviceId, file) {
  const ext = TYPES[file.type];
  if (!ext) throw new Error('NB_IMAGE_TYPE');
  if (file.size > MAX_BYTES) throw new Error('NB_IMAGE_SIZE');

  const path = `${deviceId}/${Date.now()}.${ext}`;
  const storage = createAdminClient().storage.from(BUCKET);
  const { error } = await storage.upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  return storage.getPublicUrl(path).data.publicUrl;
}

export async function removeDeviceImage(url) {
  if (!url) return;
  const marker = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return;
  await createAdminClient().storage.from(BUCKET).remove([decodeURIComponent(url.slice(i + marker.length))]);
}
