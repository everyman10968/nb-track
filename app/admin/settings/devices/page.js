import Link from 'next/link';
import { Pencil, Plus, QrCode, Search } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { STATUS } from '@/lib/format';
import { Alert, Badge, DeviceThumb, EmptyState, PageHeader } from '@/components/ui';

export const metadata = { title: 'ตั้งค่าอุปกรณ์ | NB-Track' };

export default async function DevicesPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const q = String(sp.q || '').trim();
  const status = STATUS[sp.status] ? sp.status : '';

  let query = supabase
    .from('nb_devices')
    .select('id, asset_code, device_type, brand, model, serial_no, status, image_url')
    .order('asset_code');
  if (status) query = query.eq('status', status);
  if (q) {
    const safe = q.replace(/[%,()]/g, ' ');
    query = query.or(`asset_code.ilike.%${safe}%,brand.ilike.%${safe}%,model.ilike.%${safe}%,serial_no.ilike.%${safe}%`);
  }
  const { data } = await query;
  const devices = data || [];

  return (
    <>
      <PageHeader title="อุปกรณ์" sub={`ทั้งหมด ${devices.length} รายการ`}>
        <Link href="/admin/settings/devices/new" className="btn btn-primary">
          <Plus className="h-4 w-4" /> เพิ่มอุปกรณ์
        </Link>
      </PageHeader>

      {sp.saved && <Alert type="success">บันทึกเรียบร้อย</Alert>}
      {sp.deleted && <Alert type="success">ลบอุปกรณ์เรียบร้อย</Alert>}

      <form className="card flex flex-wrap items-end gap-3 p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="ค้นหาเลขครุภัณฑ์ / ยี่ห้อ / รุ่น / S/N" className="input pl-10" />
        </div>
        <select name="status" defaultValue={status} className="input w-auto">
          <option value="">ทุกสถานะ</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button className="btn btn-light h-11">ค้นหา</button>
      </form>

      <section className="card p-0">
        {devices.length === 0 ? (
          <EmptyState>ยังไม่มีอุปกรณ์ กด &quot;เพิ่มอุปกรณ์&quot; เพื่อเริ่มต้น</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {devices.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60">
                <DeviceThumb src={d.image_url} />
                <Link href={`/admin/settings/devices/${d.id}`} className="min-w-44 flex-1">
                  <div className="font-bold text-slate-900">{d.asset_code}</div>
                  <div className="text-sm text-slate-500">
                    {d.device_type} · {[d.brand, d.model].filter(Boolean).join(' ') || '-'}
                  </div>
                  {d.serial_no && <div className="text-xs text-slate-400">S/N {d.serial_no}</div>}
                </Link>
                <Badge {...STATUS[d.status]} />
                <div className="flex gap-2">
                  <Link href={`/admin/settings/qr?id=${d.id}`} className="btn btn-light btn-sm" title="พิมพ์ QR">
                    <QrCode className="h-3.5 w-3.5" /> QR
                  </Link>
                  <Link href={`/admin/settings/devices/${d.id}`} className="btn btn-light btn-sm">
                    <Pencil className="h-3.5 w-3.5" /> แก้ไข
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
