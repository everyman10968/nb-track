import { requireStaff } from '@/lib/auth';
import { CONDITION, fmtDate, fmtDateTime, loanStatus, deviceLabel } from '@/lib/format';
import { REPORT_STATUS, fetchLoans, parseFilters, summarize, usesDateRange } from '@/lib/reports';
import { Badge } from '@/components/ui';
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
      <div className="no-print flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">รายงานการยืม-คืน</h1>
        <div className="ml-auto flex gap-2">
          <PrintButton>พิมพ์</PrintButton>
          <a href={`/admin/reports/export?${query}`} className="btn btn-success">ส่งออก Excel (CSV)</a>
        </div>
      </div>

      {/* ตัวกรอง */}
      <form className="no-print card grid gap-3 sm:grid-cols-6">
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
          <button className="btn btn-primary w-full">แสดงรายงาน</button>
        </div>
        {!usesDateRange(f) && (
          <p className="text-xs text-amber-700 sm:col-span-6">สถานะ &quot;{REPORT_STATUS[f.status]}&quot; แสดงรายการค้างทั้งหมด ไม่จำกัดช่วงวันที่</p>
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="ยืมทั้งหมด" value={s.total} />
        <Stat label="คืนแล้ว" value={s.returned} cls="text-green-600" />
        <Stat label="ยังไม่คืน" value={s.open} cls="text-amber-600" />
        <Stat label="เกินกำหนด" value={s.overdue} cls="text-red-600" />
        <Stat label="คืนแบบชำรุด" value={s.damaged} cls="text-slate-500" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TopList title="จำนวนครั้งตามแผนก" rows={s.byDept} />
        <TopList title="จำนวนครั้งตามเครื่อง" rows={s.byDevice} />
      </div>

      {/* รายละเอียด */}
      <div className="card overflow-x-auto p-0">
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
                <td>{i + 1}</td>
                <td className="whitespace-nowrap">{fmtDateTime(l.borrowed_at)}</td>
                <td>
                  <div className="font-semibold">{l.nb_devices?.asset_code}</div>
                  <div className="text-xs text-slate-500">{deviceLabel(l.nb_devices)}</div>
                </td>
                <td>
                  {l.borrower_name}
                  {l.borrower_code && <div className="text-xs text-slate-500">{l.borrower_code}</div>}
                </td>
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
                <td colSpan={11} className="py-8 text-center text-slate-500">ไม่มีข้อมูลตามเงื่อนไข</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Stat({ label, value, cls = 'text-slate-800' }) {
  return (
    <div className="card">
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`text-2xl font-bold ${cls}`}>{value}</div>
    </div>
  );
}

function TopList({ title, rows }) {
  const max = rows[0]?.[1] || 1;
  return (
    <div className="card">
      <h3 className="mb-2 font-semibold">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-slate-500">-</p>}
      <div className="space-y-1.5">
        {rows.slice(0, 10).map(([name, n]) => (
          <div key={name} className="text-sm">
            <div className="flex justify-between">
              <span>{name}</span>
              <span className="font-semibold">{n}</span>
            </div>
            <div className="h-1.5 rounded bg-slate-100">
              <div className="h-1.5 rounded bg-blue-500" style={{ width: `${(n / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
