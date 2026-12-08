import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { STATUS } from '@/lib/format';
import { Alert, Badge } from '@/components/ui';

export const metadata = { title: 'ตั้งค่าอุปกรณ์ | NB-Track' };

export default async function DevicesPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = String(sp.q || '').trim();
  const status = STATUS[sp.status] ? sp.status : '';

  let query = supabase
    .from('nb_devices')
    .select('id, asset_code, device_type, brand, model, serial_no, status, qr_token')
    .order('asset_code');
  if (status) query = query.eq('status', status);
  if (q) {
    const safe = q.replace(/[%,()]/g, ' ');
    query = query.or(
      `asset_code.ilike.%${safe}%,brand.ilike.%${safe}%,model.ilike.%${safe}%,serial_no.ilike.%${safe}%`
    );
  }
  const { data } = await query;
  const devices = data || [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">ตั้งค่าอุปกรณ์</h1>
        <span className="text-sm text-slate-500">{devices.length} รายการ</span>
        <Link href="/admin/settings/devices/new" className="btn btn-primary ml-auto">
          + เพิ่มอุปกรณ์
        </Link>
      </div>

      {sp.saved && <Alert type="success">บันทึกเรียบร้อย</Alert>}
      {sp.deleted && <Alert type="success">ลบอุปกรณ์เรียบร้อย</Alert>}

      <form className="card flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label className="label">ค้นหา</label>
          <input name="q" defaultValue={q} placeholder="เลขครุภัณฑ์ / ยี่ห้อ / รุ่น / S/N" className="input" />
        </div>
        <div>
          <label className="label">สถานะ</label>
          <select name="status" defaultValue={status} className="input">
            <option value="">ทั้งหมด</option>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-light">ค้นหา</button>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="tbl">
          <thead>
            <tr>
              <th>เลขครุภัณฑ์</th>
              <th>ประเภท</th>
              <th>ยี่ห้อ / รุ่น</th>
              <th>S/N</th>
              <th>สถานะ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.id}>
                <td className="font-semibold">{d.asset_code}</td>
                <td>{d.device_type}</td>
                <td>{[d.brand, d.model].filter(Boolean).join(' ') || '-'}</td>
                <td>{d.serial_no || '-'}</td>
                <td><Badge {...STATUS[d.status]} /></td>
                <td className="whitespace-nowrap text-right">
                  <Link href={`/admin/settings/qr?id=${d.id}`} className="btn btn-light btn-sm mr-1">QR</Link>
                  <Link href={`/admin/settings/devices/${d.id}`} className="btn btn-light btn-sm">แก้ไข</Link>
                </td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">ยังไม่มีอุปกรณ์</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
