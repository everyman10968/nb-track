import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { STATUS, fmtDateTime, loanStatus } from '@/lib/format';
import { Alert, Badge } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import { saveDevice, deleteDevice, regenerateQr } from '../actions';

export const metadata = { title: 'อุปกรณ์ | NB-Track' };

const ERRORS = {
  required: 'กรุณากรอกเลขครุภัณฑ์',
  duplicate: 'เลขครุภัณฑ์นี้มีอยู่แล้ว',
  save: 'บันทึกไม่สำเร็จ',
  delete: 'ลบไม่สำเร็จ',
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
    const { data } = await supabase.from('nb_devices').select('*').eq('id', Number(id)).maybeSingle();
    if (!data) notFound();
    device = data;
    const { data: history } = await supabase
      .from('nb_loans')
      .select('id, borrower_name, department, borrowed_at, due_at, returned_at, return_condition')
      .eq('device_id', device.id)
      .order('borrowed_at', { ascending: false })
      .limit(20);
    loans = history || [];
  }
  const borrowed = device.status === 'borrowed';

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href="/admin/settings/devices" className="text-sm text-blue-600">← กลับ</Link>
        <h1 className="text-xl font-bold">{isNew ? 'เพิ่มอุปกรณ์' : `แก้ไข ${device.asset_code}`}</h1>
      </div>

      {ERRORS[sp.error] && <Alert type="error">{ERRORS[sp.error]}</Alert>}
      {sp.qr && <Alert type="success">สร้าง QR ใหม่แล้ว กรุณาพิมพ์สติกเกอร์ใหม่ไปติดแทนอันเดิม</Alert>}

      <form action={saveDevice} className="card grid gap-4 sm:grid-cols-2">
        {!isNew && <input type="hidden" name="id" value={device.id} />}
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
          <input name="brand" defaultValue={device.brand || ''} className="input" />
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
            <p className="py-2 text-sm text-amber-700">ถูกยืมอยู่ (เปลี่ยนได้หลังรับคืน)</p>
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
          <SubmitButton>บันทึก</SubmitButton>
        </div>
      </form>

      {!isNew && (
        <>
          <div className="card flex flex-wrap gap-2">
            <Link href={`/admin/settings/qr?id=${device.id}`} className="btn btn-light">พิมพ์ QR</Link>
            <Link href={`/nb/${device.qr_token}`} className="btn btn-light">เปิดหน้าสแกน</Link>
            <form action={regenerateQr}>
              <input type="hidden" name="id" value={device.id} />
              <SubmitButton className="btn btn-light" confirmText="QR เดิมจะใช้ไม่ได้อีก ต้องการสร้างใหม่หรือไม่?">
                สร้าง QR ใหม่
              </SubmitButton>
            </form>
            <form action={deleteDevice} className="ml-auto">
              <input type="hidden" name="id" value={device.id} />
              <SubmitButton className="btn btn-danger" pendingText="กำลังลบ..." confirmText={`ลบ ${device.asset_code} ใช่หรือไม่?`}>
                ลบอุปกรณ์
              </SubmitButton>
            </form>
          </div>

          <div className="card overflow-x-auto p-0">
            <h2 className="px-4 pt-4 pb-2 font-semibold">ประวัติการยืม (20 รายการล่าสุด)</h2>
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
                    <td>{fmtDateTime(l.borrowed_at)}</td>
                    <td>{l.borrower_name}</td>
                    <td>{l.department}</td>
                    <td>{fmtDateTime(l.due_at)}</td>
                    <td>{fmtDateTime(l.returned_at)}</td>
                    <td><Badge {...loanStatus(l)} /></td>
                  </tr>
                ))}
                {loans.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">ยังไม่เคยถูกยืม</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
