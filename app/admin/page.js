import Link from 'next/link';
import { ArrowRight, CircleCheck, Laptop, PackageOpen, Phone, Plus, Printer, TriangleAlert, Undo2, Wrench } from 'lucide-react';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime, isOverdue, deviceLabel } from '@/lib/format';
import { Alert, Badge, DeviceThumb, EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'หน้าหลัก | NB-Track' };

export default async function Dashboard({ searchParams }) {
  const sp = await searchParams;
  const { supabase, staff } = await requireStaff();
  const isAdmin = staff.role === 'admin';

  const [{ data: devicesData }, { data: openData }] = await Promise.all([
    supabase.from('nb_devices').select('status'),
    supabase
      .from('nb_loans')
      .select('id, borrower_name, department, phone, borrowed_at, due_at, returned_at, nb_devices(asset_code, brand, model, device_type, qr_token, image_url)')
      .is('returned_at', null)
      .order('due_at'),
  ]);
  const devices = devicesData || [];
  const open = openData || [];

  const count = (s) => devices.filter((d) => d.status === s).length;
  const overdue = open.filter(isOverdue).length;
  const cards = [
    { label: 'โน้ตบุ๊กทั้งหมด', value: devices.length - count('retired'), Icon: Laptop, tone: 'bg-slate-100 text-slate-600' },
    { label: 'ว่าง พร้อมยืม', value: count('available'), Icon: CircleCheck, tone: 'bg-emerald-100 text-emerald-600' },
    { label: 'ถูกยืมอยู่', value: count('borrowed'), Icon: PackageOpen, tone: 'bg-amber-100 text-amber-600' },
    { label: 'เกินกำหนดคืน', value: overdue, Icon: TriangleAlert, tone: 'bg-rose-100 text-rose-600' },
    { label: 'ส่งซ่อม', value: count('repair'), Icon: Wrench, tone: 'bg-violet-100 text-violet-600' },
  ];

  return (
    <>
      {sp.error === 'admin' && <Alert type="warn">หน้านั้นสำหรับผู้ดูแลระบบเท่านั้น</Alert>}

      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h1 className="page-title">สวัสดี, {staff.fullname} 👋</h1>
          <p className="page-sub mt-0.5">ภาพรวมโน้ตบุ๊กและรายการยืมวันนี้</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Link href="/admin/settings/qr" className="btn btn-light">
              <Printer className="h-4 w-4" /> พิมพ์ QR
            </Link>
            <Link href="/admin/settings/devices/new" className="btn btn-primary">
              <Plus className="h-4 w-4" /> เพิ่มอุปกรณ์
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(({ label, value, Icon, tone }) => (
          <div key={label} className="card flex items-center gap-4 p-4">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <div className="text-2xl leading-none font-bold text-slate-900">{value}</div>
              <div className="mt-1 text-xs text-slate-500">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="card p-0">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-slate-900">รายการที่ยังไม่คืน</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{open.length}</span>
          <Link href="/admin/reports?status=open" className="ml-auto flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
            ดูรายงาน <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {open.length === 0 ? (
          <EmptyState icon={CircleCheck}>ไม่มีรายการค้างคืน 🎉</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {open.map((l) => {
              const late = isOverdue(l);
              return (
                <li key={l.id} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${late ? 'bg-rose-50/50' : ''}`}>
                  <DeviceThumb src={l.nb_devices?.image_url} />
                  <div className="min-w-40 flex-1">
                    <div className="font-bold text-slate-900">{l.nb_devices?.asset_code}</div>
                    <div className="text-xs text-slate-500">{deviceLabel(l.nb_devices)}</div>
                  </div>
                  <div className="min-w-40 flex-1">
                    <div className="font-semibold text-slate-800">{l.borrower_name}</div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {l.department} ·
                      <a href={`tel:${l.phone}`} className="inline-flex items-center gap-1 text-brand-600">
                        <Phone className="h-3 w-3" /> {l.phone}
                      </a>
                    </div>
                  </div>
                  <div className="min-w-36 text-sm">
                    <div className="text-xs text-slate-500">กำหนดคืน</div>
                    <div className={late ? 'font-bold text-rose-600' : 'font-semibold text-slate-800'}>{fmtDateTime(l.due_at)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {late && <Badge label="เกินกำหนด" cls="bg-rose-100 text-rose-700" />}
                    <Link href={`/nb/${l.nb_devices?.qr_token}`} className="btn btn-success btn-sm">
                      <Undo2 className="h-3.5 w-3.5" /> รับคืน
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
