import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStaff } from '@/lib/auth';
import { STATUS, bangkokDate, fmtDateTime, isOverdue } from '@/lib/format';
import { Alert, Badge } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import BorrowForm from './BorrowForm';
import { returnDevice } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'ยืม-คืนโน้ตบุ๊ก | NB-Track', robots: { index: false } };

export default async function ScanPage({ params, searchParams }) {
  const { token } = await params;
  const sp = await searchParams;
  const admin = createAdminClient();

  let device = null;
  if (/^[a-f0-9]{32}$/.test(token)) {
    const { data } = await admin
      .from('nb_devices')
      .select('id, asset_code, device_type, brand, model, status')
      .eq('qr_token', token)
      .maybeSingle();
    device = data;
  }

  if (!device) {
    return (
      <Shell>
        <Alert type="error">ไม่พบอุปกรณ์นี้ในระบบ QR Code อาจถูกยกเลิกแล้ว กรุณาติดต่อเจ้าหน้าที่ IT</Alert>
      </Shell>
    );
  }

  const { staff } = await getStaff();

  let openLoan = null;
  if (device.status === 'borrowed') {
    const { data } = await admin
      .from('nb_loans')
      .select('id, borrower_name, borrower_code, department, phone, purpose, borrowed_at, due_at, returned_at')
      .eq('device_id', device.id)
      .is('returned_at', null)
      .maybeSingle();
    openLoan = data;
  }

  let departments = [];
  if (device.status === 'available') {
    const { data } = await admin.from('nb_departments').select('name').order('name');
    departments = (data || []).map((d) => d.name);
  }

  return (
    <Shell>
      {/* ข้อมูลเครื่อง */}
      <div className="card flex items-center gap-4">
        <div className="text-4xl">💻</div>
        <div className="flex-1">
          <div className="text-xl font-bold">{device.asset_code}</div>
          <div className="text-sm text-slate-600">
            {device.device_type} {[device.brand, device.model].filter(Boolean).join(' ')}
          </div>
        </div>
        <Badge {...STATUS[device.status]} />
      </div>

      {sp.done === 'borrowed' && openLoan && (
        <Alert type="success">
          <b>ยืมสำเร็จ</b> กรุณาคืนเครื่องภายใน <b>{fmtDateTime(openLoan.due_at)}</b>
          <br />เมื่อคืน ให้นำเครื่องไปให้เจ้าหน้าที่สแกนรับคืน
        </Alert>
      )}
      {sp.done === 'returned' && <Alert type="success"><b>รับคืนเรียบร้อย</b></Alert>}
      {sp.error === 'return' && <Alert type="error">รับคืนไม่สำเร็จ กรุณาลองใหม่</Alert>}

      {/* ว่าง -> ฟอร์มยืม */}
      {device.status === 'available' && (
        <BorrowForm
          token={token}
          departments={departments}
          defaultDue={bangkokDate(1)}
          minDue={bangkokDate(0)}
          maxDue={bangkokDate(90)}
        />
      )}

      {/* ถูกยืม + เจ้าหน้าที่ -> รับคืน */}
      {device.status === 'borrowed' && openLoan && staff && (
        <>
          <div className="card space-y-1 text-sm">
            <h2 className="mb-2 text-lg font-bold">ข้อมูลการยืม</h2>
            <Row label="ผู้ยืม" value={`${openLoan.borrower_name}${openLoan.borrower_code ? ` (${openLoan.borrower_code})` : ''}`} />
            <Row label="แผนก" value={openLoan.department} />
            <Row label="เบอร์โทร" value={<a href={`tel:${openLoan.phone}`} className="text-blue-600">{openLoan.phone}</a>} />
            <Row label="ใช้ทำ" value={openLoan.purpose || '-'} />
            <Row label="ยืมเมื่อ" value={fmtDateTime(openLoan.borrowed_at)} />
            <Row
              label="กำหนดคืน"
              value={
                <span className={isOverdue(openLoan) ? 'font-bold text-red-600' : ''}>
                  {fmtDateTime(openLoan.due_at)} {isOverdue(openLoan) && '(เกินกำหนด)'}
                </span>
              }
            />
          </div>
          <form action={returnDevice} className="card space-y-3">
            <h2 className="text-lg font-bold">รับคืนเครื่อง</h2>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="device_id" value={device.id} />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-slate-300 p-3 has-[:checked]:border-green-500 has-[:checked]:bg-green-50">
                <input type="radio" name="condition" value="normal" defaultChecked /> สภาพปกติ
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-slate-300 p-3 has-[:checked]:border-red-500 has-[:checked]:bg-red-50">
                <input type="radio" name="condition" value="damaged" /> ชำรุด / มีปัญหา
              </label>
            </div>
            <textarea name="note" rows={2} maxLength={500} placeholder="หมายเหตุ (ถ้ามี) เช่น ไม่มีสายชาร์จ" className="input" />
            <p className="text-xs text-slate-500">ถ้าเลือก &quot;ชำรุด&quot; เครื่องจะเปลี่ยนสถานะเป็น &quot;ส่งซ่อม&quot; อัตโนมัติ</p>
            <SubmitButton className="btn btn-success w-full py-3 text-base">ยืนยันรับคืน (โดย {staff.fullname})</SubmitButton>
          </form>
        </>
      )}

      {/* ถูกยืม + คนทั่วไป */}
      {device.status === 'borrowed' && openLoan && !staff && (
        <div className="card space-y-3 text-center">
          <p>เครื่องนี้ <b>ถูกยืมอยู่</b></p>
          <p className="text-sm text-slate-600">กำหนดคืน {fmtDateTime(openLoan.due_at)}</p>
          <p className="text-sm text-slate-600">ต้องการคืนเครื่อง? นำเครื่องไปให้เจ้าหน้าที่สแกนรับคืน</p>
          <Link href={`/login?next=/nb/${token}`} className="btn btn-light">เจ้าหน้าที่: เข้าสู่ระบบเพื่อรับคืน</Link>
        </div>
      )}

      {(device.status === 'repair' || device.status === 'retired') && (
        <Alert type="warn">เครื่องนี้ไม่พร้อมให้ยืมในขณะนี้ ({STATUS[device.status].label})</Alert>
      )}

      {staff && (
        <div className="text-center">
          <Link href="/admin" className="text-sm text-blue-600">ไปหน้าเจ้าหน้าที่ →</Link>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <div className="text-center text-sm font-semibold text-blue-700">NB-Track · ระบบยืม-คืนโน้ตบุ๊ก</div>
      {children}
    </main>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex gap-3">
      <span className="w-20 shrink-0 text-slate-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}
