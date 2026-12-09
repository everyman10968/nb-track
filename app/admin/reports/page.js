import { CircleCheck, Download, FileChartColumn, PackageOpen, Printer, TriangleAlert, Wrench } from 'lucide-react';
import { requireStaff } from '@/lib/auth';
import { CONDITION, fmtDate, fmtDateTime, loanStatus, deviceLabel } from '@/lib/format';
import { REPORT_STATUS, fetchLoans, parseFilters, summarize, usesDateRange } from '@/lib/reports';
import { Badge, EmptyState, PageHeader } from '@/components/ui';
import { PrintButton } from '@/components/buttons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'รายงาน | NB-Track' };

export default async function ReportsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();
  const f = parseFilters(sp);

  const [loans, { data: depts }, { data: devs }] = await Promise.all([
    fetchLoans(supabase, f),
    supabase.from('nb_departments').select('name').order('name'),
    supabase.from('nb_devices').select('id, asset_code').order('asset_code'),
  ]);
  const s = summarize(loans);
  const query = new URLSearchParams({
    from: f.from,
    to: f.to,
    status: f.status,
    department: f.department,
    device: String(f.device),
  }).toString();
  const deviceName = (devs || []).find((d) => d.id === f.device)?.asset_code;

  return (
    <>
      <PageHeader title="รายงานการยืม-คืน" sub="กรองข้อมูล พิมพ์ หรือส่งออกเป็นไฟล์ Excel">
        <PrintButton>
          <Printer className="h-4 w-4" /> พิมพ์
        </PrintButton>
        <a href={`/admin/reports/export?${query}`} className="btn btn-success">
          <Download className="h-4 w-4" /> ส่งออก Excel
        </a>
      </PageHeader>

      {/* ตัวกรอง */}
      <form className="no-print card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="label">ตั้งแต่วันที่</label>
          <input type="date" name="from" defaultValue={f.from} className="input" />
        </div>
        <div>
          <label className="label">ถึงวันที่</label>
          <input type="date" name="to" defaultValue={f.to} className="input" />
        </div>
        <div>
          <label className="label">สถานะ</label>
          <select name="status" defaultValue={f.status} className="input">
            {Object.entries(REPORT_STATUS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">แผนก</label>
          <select name="department" defaultValue={f.department} className="input">
            <option value="">ทุกแผนก</option>
            {(depts || []).map((d) => (
              <option key={d.name} value={d.name}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">เครื่อง</label>
          <select name="device" defaultValue={f.device} className="input">
            <option value="">ทุกเครื่อง</option>
            {(devs || []).map((d) => (
              <option key={d.id} value={d.id}>{d.asset_code}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button className="btn btn-primary h-11 w-full">แสดงรายงาน</button>
        </div>
        {!usesDateRange(f) && (
          <p className="text-xs text-amber-700 sm:col-span-3 lg:col-span-6">
            สถานะ &quot;{REPORT_STATUS[f.status]}&quot; แสดงรายการค้างทั้งหมด ไม่จำกัดช่วงวันที่
          </p>
        )}
      </form>

      {/* หัวรายงาน (แสดงตอนพิมพ์) */}
      <div className="hidden print:block">
        <h1 className="text-lg font-bold">รายงานการยืม-คืนโน้ตบุ๊ก</h1>
        <p className="text-sm">
          {usesDateRange(f) ? `ช่วงวันที่ ${fmtDate(f.from)} - ${fmtDate(f.to)}` : 'รายการค้างทั้งหมด'} · สถานะ: {REPORT_STATUS[f.status]}
          {f.department && ` · แผนก: ${f.department}`}
          {deviceName && ` · เครื่อง: ${deviceName}`}
          {` · พิมพ์เมื่อ ${fmtDateTime(new Date())}`}
        </p>
      </div>

      {/* สรุป */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="ยืมทั้งหมด" value={s.total} Icon={FileChartColumn} tone="bg-brand-50 text-brand-600" />
        <Stat label="คืนแล้ว" value={s.returned} Icon={CircleCheck} tone="bg-emerald-100 text-emerald-600" />
        <Stat label="ยังไม่คืน" value={s.open} Icon={PackageOpen} tone="bg-amber-100 text-amber-600" />
        <Stat label="เกินกำหนด" value={s.overdue} Icon={TriangleAlert} tone="bg-rose-100 text-rose-600" />
        <Stat label="คืนแบบชำรุด" value={s.damaged} Icon={Wrench} tone="bg-violet-100 text-violet-600" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TopList title="จำนวนครั้งตามแผนก" rows={s.byDept} />
        <TopList title="จำนวนครั้งตามเครื่อง" rows={s.byDevice} />
      </div>

      {/* รายละเอียด */}
      <div className="card overflow-x-auto p-0 print:overflow-visible">
        <table className="tbl text-xs sm:text-sm">
          <thead>
            <tr>
              <th>#</th>
              <th>ยืมเมื่อ</th>
              <th>เครื่อง</th>
              <th>ผู้ยืม</th>
              <th>แผนก</th>
              <th>โทร</th>
              <th>กำหนดคืน</th>
              <th>คืนเมื่อ</th>
              <th>ผู้รับคืน</th>
              <th>สภาพ</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((l, i) => (
              <tr key={l.id}>
                <td className="text-slate-400">{i + 1}</td>
                <td className="whitespace-nowrap">{fmtDateTime(l.borrowed_at)}</td>
                <td>
                  <div className="font-semibold text-slate-900">{l.nb_devices?.asset_code}</div>
                  <div className="text-xs text-slate-500">{deviceLabel(l.nb_devices)}</div>
                </td>
                <td>{l.borrower_name}</td>
                <td>{l.department}</td>
                <td>{l.phone}</td>
                <td className="whitespace-nowrap">{fmtDateTime(l.due_at)}</td>
                <td className="whitespace-nowrap">{fmtDateTime(l.returned_at)}</td>
                <td>{l.receiver?.fullname || '-'}</td>
                <td>
                  {CONDITION[l.return_condition] || '-'}
                  {l.return_note && <div className="text-xs text-slate-500">{l.return_note}</div>}
                </td>
                <td><Badge {...loanStatus(l)} /></td>
              </tr>
            ))}
            {loans.length === 0 && (
              <tr>
                <td colSpan={11}>
                  <EmptyState icon={FileChartColumn}>ไม่มีข้อมูลตามเงื่อนไข</EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Stat({ label, value, Icon, tone }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <div className="text-2xl leading-none font-bold text-slate-900">{value}</div>
        <div className="mt-1 text-xs text-slate-500">{label}</div>
      </div>
    </div>
  );
}

function TopList({ title, rows }) {
  const max = rows[0]?.[1] || 1;
  return (
    <div className="card">
      <h3 className="mb-3 font-bold text-slate-900">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-slate-500">-</p>}
      <div className="space-y-2.5">
        {rows.slice(0, 10).map(([name, n]) => (
          <div key={name} className="text-sm">
            <div className="flex justify-between">
              <span className="text-slate-700">{name}</span>
              <span className="font-bold text-slate-900">{n}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-cyan-400" style={{ width: `${(n / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
