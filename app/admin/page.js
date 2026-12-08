import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { fmtDateTime, isOverdue, deviceLabel } from '@/lib/format';
import { Alert, Badge } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'หน้าหลัก | NB-Track' };

export default async function Dashboard({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();

  const [{ data: devicesData }, { data: openData }] = await Promise.all([
    supabase.from('nb_devices').select('status'),
    supabase
      .from('nb_loans')
      .select('id, borrower_name, department, phone, borrowed_at, due_at, returned_at, nb_devices(asset_code, brand, model, device_type, qr_token)')
      .is('returned_at', null)
      .order('due_at'),
  ]);
  const devices = devicesData || [];
  const open = openData || [];

  const count = (s) => devices.filter((d) => d.status === s).length;
  const overdue = open.filter(isOverdue).length;
  const cards = [
    { label: 'โน้ตบุ๊กทั้งหมด', value: devices.length - count('retired'), cls: 'text-slate-800' },
    { label: 'ว่าง พร้อมยืม', value: count('available'), cls: 'text-green-600' },
    { label: 'ถูกยืมอยู่', value: count('borrowed'), cls: 'text-amber-600' },
    { label: 'เกินกำหนดคืน', value: overdue, cls: 'text-red-600' },
    { label: 'ส่งซ่อม', value: count('repair'), cls: 'text-slate-500' },
  ];

  return (
    <>
      {sp.error === 'admin' && <Alert type="warn">หน้านั้นสำหรับผู้ดูแลระบบเท่านั้น</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="text-sm text-slate-500">{c.label}</div>
            <div className={`text-3xl font-bold ${c.cls}`}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto p-0">
        <div className="flex items-center px-4 pt-4 pb-2">
          <h2 className="font-semibold">รายการที่ยังไม่คืน ({open.length})</h2>
          <Link href="/admin/reports?status=open" className="ml-auto text-sm text-blue-600">ดูรายงาน →</Link>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>เครื่อง</th>
              <th>ผู้ยืม</th>
              <th>แผนก</th>
              <th>โทร</th>
              <th>ยืมเมื่อ</th>
              <th>กำหนดคืน</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {open.map((l) => {
              const late = isOverdue(l);
              return (
                <tr key={l.id} className={late ? 'bg-red-50' : ''}>
                  <td>
                    <div className="font-semibold">{l.nb_devices?.asset_code}</div>
                    <div className="text-xs text-slate-500">{deviceLabel(l.nb_devices)}</div>
                  </td>
                  <td>{l.borrower_name}</td>
                  <td>{l.department}</td>
                  <td><a href={`tel:${l.phone}`} className="text-blue-600">{l.phone}</a></td>
                  <td className="whitespace-nowrap">{fmtDateTime(l.borrowed_at)}</td>
                  <td className="whitespace-nowrap">
                    {fmtDateTime(l.due_at)}{' '}
                    {late && <Badge label="เกินกำหนด" cls="bg-red-100 text-red-800" />}
                  </td>
                  <td>
                    <Link href={`/nb/${l.nb_devices?.qr_token}`} className="btn btn-success btn-sm">รับคืน</Link>
                  </td>
                </tr>
              );
            })}
            {open.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">ไม่มีรายการค้างคืน 🎉</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
