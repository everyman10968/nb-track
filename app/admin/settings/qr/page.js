import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { requireAdmin } from '@/lib/auth';
import { PrintButton } from '@/components/buttons';
import { Alert } from '@/components/ui';

export const metadata = { title: 'พิมพ์ QR Code | NB-Track' };

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || 'http';
  return `${proto}://${host}`;
}

export default async function QrPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();

  let query = supabase
    .from('nb_devices')
    .select('id, asset_code, device_type, brand, model, qr_token')
    .neq('status', 'retired')
    .order('asset_code');
  if (sp.id) query = query.eq('id', Number(sp.id));
  const { data } = await query;
  const devices = data || [];

  const base = await siteUrl();
  const labels = await Promise.all(
    devices.map(async (d) => ({
      ...d,
      url: `${base}/nb/${d.qr_token}`,
      img: await QRCode.toDataURL(`${base}/nb/${d.qr_token}`, { margin: 1, width: 320 }),
    }))
  );
  const isLocal = /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\./.test(base);

  return (
    <>
      <div className="no-print flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">พิมพ์สติกเกอร์ QR Code</h1>
        <span className="text-sm text-slate-500">{labels.length} เครื่อง</span>
        <PrintButton className="btn btn-primary ml-auto">พิมพ์</PrintButton>
      </div>
      <div className="no-print">
        <Alert type={isLocal ? 'warn' : 'info'}>
          QR จะลิงก์ไปที่ <b>{base}</b>
          {isLocal && ' ซึ่งเป็นที่อยู่ในเครื่อง ใช้ทดสอบได้เท่านั้น ควรพิมพ์สติกเกอร์จริงจากเว็บที่ deploy แล้ว หรือตั้งค่า NEXT_PUBLIC_SITE_URL'}
        </Alert>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3 print:gap-2">
        {labels.map((d) => (
          <div key={d.id} className="break-inside-avoid rounded-lg border-2 border-dashed border-slate-300 bg-white p-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.img} alt={`QR ${d.asset_code}`} className="mx-auto w-40" />
            <div className="mt-1 text-lg font-bold">{d.asset_code}</div>
            <div className="text-xs text-slate-600">{[d.brand, d.model].filter(Boolean).join(' ') || d.device_type}</div>
            <div className="mt-1 text-xs font-semibold">สแกนเพื่อยืม / คืนเครื่อง</div>
          </div>
        ))}
      </div>
      {labels.length === 0 && <p className="text-center text-slate-500">ไม่มีอุปกรณ์</p>}
    </>
  );
}
