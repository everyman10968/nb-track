import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, History, QrCode, RefreshCw, Save, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { fmtDateTime, loanStatus } from '@/lib/format';
import { Alert, Badge, EmptyState } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import ImagePicker from '@/components/ImagePicker';
import { saveDevice, deleteDevice, regenerateQr } from '../actions';

export const metadata = { title: 'อุปกรณ์ | NB-Track' };

const ERRORS = {
  required: 'กรุณากรอกเลขครุภัณฑ์',
  duplicate: 'เลขครุภัณฑ์นี้มีอยู่แล้ว',
  save: 'บันทึกไม่สำเร็จ',
  delete: 'ลบไม่สำเร็จ',
  image: 'บันทึกข้อมูลแล้ว แต่อัปโหลดรูปไม่สำเร็จ (รองรับ JPG / PNG / WEBP ไม่เกิน 5MB)',
  hasloans: 'ลบไม่ได้ เพราะเครื่องนี้มีประวัติการยืมแล้ว ให้เปลี่ยนสถานะเป็น "ปลดระวาง" แทน',
};

export default async function DeviceFormPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const isNew = id === 'new';

  let device = { device_type: 'โน้ตบุ๊ก', status: 'available' };
  let loans = [];
  if (!isNew) {
    const [{ data }, { data: history }] = await Promise.all([
      supabase.from('nb_devices').select('*').eq('id', Number(id)).maybeSingle(),
      supabase
        .from('nb_loans')
        .select('id, borrower_name, department, borrowed_at, due_at, returned_at, return_condition')
        .eq('device_id', Number(id))
        .order('borrowed_at', { ascending: false })
        .limit(20),
    ]);
    if (!data) notFound();
    device = data;
    loans = history || [];
  }
  const borrowed = device.status === 'borrowed';

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href="/admin/settings/devices" className="btn btn-light btn-sm">
          <ArrowLeft className="h-4 w-4" /> กลับ
        </Link>
        <h1 className="page-title">{isNew ? 'เพิ่มอุปกรณ์' : device.asset_code}</h1>
      </div>

      {ERRORS[sp.error] && <Alert type="error">{ERRORS[sp.error]}</Alert>}
      {sp.qr && <Alert type="success">สร้าง QR ใหม่แล้ว กรุณาพิมพ์สติกเกอร์ใหม่ไปติดแทนอันเดิม</Alert>}

      <form action={saveDevice} className="card grid gap-6 md:grid-cols-[280px_1fr]">
        {!isNew && <input type="hidden" name="id" value={device.id} />}
        <div>
          <span className="label">รูปเครื่อง</span>
          <ImagePicker initialUrl={device.image_url} />
        </div>

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <div>
            <label className="label">เลขครุภัณฑ์ *</label>
            <input name="asset_code" required defaultValue={device.asset_code} placeholder="เช่น NB-001" className="input" />
          </div>
          <div>
            <label className="label">ประเภท</label>
            <input name="device_type" defaultValue={device.device_type} className="input" />
          </div>
          <div>
            <label className="label">ยี่ห้อ</label>
            <input name="brand" defaultValue={device.brand || ''} placeholder="เช่น Dell, Lenovo" className="input" />
          </div>
          <div>
            <label className="label">รุ่น</label>
            <input name="model" defaultValue={device.model || ''} className="input" />
          </div>
          <div>
            <label className="label">Serial Number</label>
            <input name="serial_no" defaultValue={device.serial_no || ''} className="input" />
          </div>
          <div>
            <label className="label">สถานะ</label>
            {borrowed ? (
              <p className="flex h-11 items-center text-sm font-semibold text-amber-700">ถูกยืมอยู่ (เปลี่ยนได้หลังรับคืน)</p>
            ) : (
              <select name="status" defaultValue={device.status} className="input">
                <option value="available">ว่าง (พร้อมให้ยืม)</option>
                <option value="repair">ส่งซ่อม</option>
                <option value="retired">ปลดระวาง</option>
              </select>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="label">หมายเหตุ</label>
            <textarea name="note" rows={2} defaultValue={device.note || ''} className="input" />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton className="btn btn-primary w-full sm:w-auto">
              <Save className="h-4 w-4" /> บันทึก
            </SubmitButton>
          </div>
        </div>
      </form>

      {!isNew && (
        <>
          <div className="card flex flex-wrap gap-2 p-4">
            <Link href={`/admin/settings/qr?id=${device.id}`} className="btn btn-light">
              <QrCode className="h-4 w-4" /> พิมพ์ QR
            </Link>
            <Link href={`/nb/${device.qr_token}`} className="btn btn-light">
              <ExternalLink className="h-4 w-4" /> เปิดหน้าสแกน
            </Link>
            <form action={regenerateQr}>
              <input type="hidden" name="id" value={device.id} />
              <SubmitButton className="btn btn-light" confirmText="QR เดิมจะใช้ไม่ได้อีก ต้องการสร้างใหม่หรือไม่?">
                <RefreshCw className="h-4 w-4" /> สร้าง QR ใหม่
              </SubmitButton>
            </form>
            <form action={deleteDevice} className="ml-auto">
              <input type="hidden" name="id" value={device.id} />
              <SubmitButton className="btn btn-danger" pendingText="กำลังลบ..." confirmText={`ลบ ${device.asset_code} ใช่หรือไม่?`}>
                <Trash2 className="h-4 w-4" /> ลบอุปกรณ์
              </SubmitButton>
            </form>
          </div>

          <section className="card p-0">
            <h2 className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-bold">
              <History className="h-4 w-4 text-slate-400" /> ประวัติการยืม (20 รายการล่าสุด)
            </h2>
            {loans.length === 0 ? (
              <EmptyState icon={History}>ยังไม่เคยถูกยืม</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>ยืมเมื่อ</th>
                      <th>ผู้ยืม</th>
                      <th>แผนก</th>
                      <th>กำหนดคืน</th>
                      <th>คืนเมื่อ</th>
                      <th>สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loans.map((l) => (
                      <tr key={l.id}>
                        <td className="whitespace-nowrap">{fmtDateTime(l.borrowed_at)}</td>
                        <td>{l.borrower_name}</td>
                        <td>{l.department}</td>
                        <td className="whitespace-nowrap">{fmtDateTime(l.due_at)}</td>
                        <td className="whitespace-nowrap">{fmtDateTime(l.returned_at)}</td>
                        <td><Badge {...loanStatus(l)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
