import Link from 'next/link';
import { CalendarClock, CircleCheck, Laptop, LayoutDashboard, LogIn, Phone, Undo2, User } from 'lucide-react';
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
  const validToken = /^[a-f0-9]{32}$/.test(token);

  // ดึงข้อมูลทั้งหมดพร้อมกัน (ไม่รอทีละขั้น) เพื่อให้หน้าโหลดเร็ว
  const [deviceRes, loanRes, deptRes, { staff }] = await Promise.all([
    validToken
      ? admin.from('nb_devices').select('id, asset_code, device_type, brand, model, status, image_url').eq('qr_token', token).maybeSingle()
      : { data: null },
    validToken
      ? admin
          .from('nb_loans')
          .select('id, borrower_name, department, phone, purpose, borrowed_at, due_at, returned_at, nb_devices!inner(qr_token)')
          .eq('nb_devices.qr_token', token)
          .is('returned_at', null)
          .maybeSingle()
      : { data: null },
    admin.from('nb_departments').select('name').order('name'),
    getStaff(),
  ]);

  const device = deviceRes.data;
  if (!device) {
    return (
      <Shell>
        <Alert type="error">ไม่พบอุปกรณ์นี้ในระบบ QR Code อาจถูกยกเลิกแล้ว กรุณาติดต่อเจ้าหน้าที่ IT</Alert>
      </Shell>
    );
  }
  const openLoan = device.status === 'borrowed' ? loanRes.data : null;
  const departments = (deptRes.data || []).map((d) => d.name);

  return (
    <Shell>
      {/* ข้อมูลเครื่อง */}
      <div className="card overflow-hidden p-0">
        {device.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={device.image_url} alt={device.asset_code} className="aspect-[16/10] w-full object-cover" />
        ) : (
          <div className="flex aspect-[16/7] items-center justify-center bg-gradient-to-br from-brand-50 to-cyan-50 text-brand-300">
            <Laptop className="h-16 w-16" strokeWidth={1.25} />
          </div>
        )}
        <div className="flex items-center gap-3 p-4">
          <div className="flex-1">
            <div className="text-xl font-extrabold tracking-wide text-slate-900">{device.asset_code}</div>
            <div className="text-sm text-slate-500">
              {device.device_type} {[device.brand, device.model].filter(Boolean).join(' ')}
            </div>
          </div>
          <Badge {...STATUS[device.status]} />
        </div>
      </div>

      {sp.done === 'borrowed' && openLoan && (
        <div className="card border-emerald-200 bg-emerald-50 text-center">
          <CircleCheck className="mx-auto h-10 w-10 text-emerald-600" />
          <div className="mt-2 text-lg font-bold text-emerald-800">ยืมสำเร็จ</div>
          <p className="text-sm text-emerald-800">
            กรุณาคืนเครื่องภายใน <b>{fmtDateTime(openLoan.due_at)}</b>
          </p>
          <p className="mt-1 text-xs text-emerald-700">เมื่อคืน ให้นำเครื่องไปให้เจ้าหน้าที่สแกนรับคืน</p>
        </div>
      )}
      {sp.done === 'returned' && <Alert type="success"><b>รับคืนเรียบร้อย</b> เครื่องพร้อมให้ยืมต่อ</Alert>}
      {sp.error === 'return' && <Alert type="error">รับคืนไม่สำเร็จ กรุณาลองใหม่</Alert>}

      {/* ว่าง -> ฟอร์มยืม */}
      {device.status === 'available' && (
        <BorrowForm token={token} departments={departments} defaultDue={bangkokDate(1)} minDue={bangkokDate(0)} maxDue={bangkokDate(90)} />
      )}

      {/* ถูกยืม + เจ้าหน้าที่ -> รับคืน */}
      {openLoan && staff && (
        <>
          <div className="card space-y-3">
            <h2 className="font-bold text-slate-900">ข้อมูลการยืม</h2>
            <Row Icon={User} label="ผู้ยืม" value={`${openLoan.borrower_name} · ${openLoan.department}`} />
            <Row Icon={Phone} label="เบอร์โทร" value={<a href={`tel:${openLoan.phone}`} className="font-semibold text-brand-600">{openLoan.phone}</a>} />
            {openLoan.purpose && <Row Icon={Laptop} label="ใช้ทำ" value={openLoan.purpose} />}
            <Row Icon={CalendarClock} label="ยืมเมื่อ" value={fmtDateTime(openLoan.borrowed_at)} />
            <Row
              Icon={CalendarClock}
              label="กำหนดคืน"
              value={
                <span className={isOverdue(openLoan) ? 'font-bold text-rose-600' : ''}>
                  {fmtDateTime(openLoan.due_at)} {isOverdue(openLoan) && '(เกินกำหนด)'}
                </span>
              }
            />
          </div>
          <form action={returnDevice} className="card space-y-3">
            <h2 className="font-bold text-slate-900">รับคืนเครื่อง</h2>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="device_id" value={device.id} />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50 has-[:checked]:text-emerald-800">
                <input type="radio" name="condition" value="normal" defaultChecked className="accent-emerald-600" /> สภาพปกติ
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm font-semibold has-[:checked]:border-rose-500 has-[:checked]:bg-rose-50 has-[:checked]:text-rose-800">
                <input type="radio" name="condition" value="damaged" className="accent-rose-600" /> ชำรุด / มีปัญหา
              </label>
            </div>
            <textarea name="note" rows={2} maxLength={500} placeholder="หมายเหตุ (ถ้ามี) เช่น ไม่มีสายชาร์จ" className="input" />
            <p className="text-xs text-slate-500">ถ้าเลือก &quot;ชำรุด&quot; เครื่องจะเปลี่ยนสถานะเป็น &quot;ส่งซ่อม&quot; อัตโนมัติ</p>
            <SubmitButton className="btn btn-success btn-lg w-full">
              <Undo2 className="h-5 w-5" /> ยืนยันรับคืน (โดย {staff.fullname})
            </SubmitButton>
          </form>
        </>
      )}

      {/* ถูกยืม + คนทั่วไป */}
      {openLoan && !staff && (
        <div className="card space-y-2 text-center">
          <p className="text-lg font-bold text-slate-900">เครื่องนี้ถูกยืมอยู่</p>
          <p className="text-sm text-slate-600">กำหนดคืน {fmtDateTime(openLoan.due_at)}</p>
          <p className="text-sm text-slate-500">ต้องการคืนเครื่อง? นำเครื่องไปให้เจ้าหน้าที่สแกนรับคืน</p>
          <Link href={`/login?next=/nb/${token}`} className="btn btn-light mt-2">
            <LogIn className="h-4 w-4" /> เจ้าหน้าที่: เข้าสู่ระบบเพื่อรับคืน
          </Link>
        </div>
      )}

      {(device.status === 'repair' || device.status === 'retired') && (
        <Alert type="warn">เครื่องนี้ไม่พร้อมให้ยืมในขณะนี้ ({STATUS[device.status].label})</Alert>
      )}

      {staff && (
        <div className="text-center">
          <Link href="/admin" className="btn btn-ghost btn-sm">
            <LayoutDashboard className="h-4 w-4" /> ไปหน้าเจ้าหน้าที่
          </Link>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-700">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-cyan-500 text-white">
          <Laptop className="h-4 w-4" />
        </span>
        NB-Track · ระบบยืม-คืนโน้ตบุ๊ก
      </div>
      {children}
    </main>
  );
}

function Row({ Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <span className="w-20 shrink-0 text-slate-500">{label}</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}
