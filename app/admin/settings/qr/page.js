import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { Printer, QrCode } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { PrintButton } from '@/components/buttons';
import { Alert, EmptyState, PageHeader } from '@/components/ui';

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
  const [{ data }, base] = await Promise.all([query, siteUrl()]);
  const devices = data || [];

  // QR เป็น SVG: คมชัดตอนพิมพ์ และสร้างเร็วกว่ารูป PNG
  const labels = await Promise.all(
    devices.map(async (d) => ({
      ...d,
      svg: await QRCode.toString(`${base}/nb/${d.qr_token}`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }),
    }))
  );
  const isLocal = /localhost|127\.0\.0\.1|192\.168\.|10\.\d+\./.test(base);

  return (
    <>
      <PageHeader title="พิมพ์สติกเกอร์ QR Code" sub={`${labels.length} เครื่อง · ตัดตามเส้นประแล้วติดที่ตัวเครื่อง`}>
        <PrintButton className="btn btn-primary">
          <Printer className="h-4 w-4" /> พิมพ์
        </PrintButton>
      </PageHeader>
      <div className="no-print">
        <Alert type={isLocal ? 'warn' : 'info'}>
          QR จะลิงก์ไปที่ <b>{base}</b>
          {isLocal && ' ซึ่งเป็นที่อยู่ในเครื่อง ใช้ทดสอบได้เท่านั้น ควรพิมพ์สติกเกอร์จริงจากเว็บที่ deploy แล้ว'}
        </Alert>
      </div>

      {labels.length === 0 ? (
        <div className="card">
          <EmptyState icon={QrCode}>ไม่มีอุปกรณ์ให้พิมพ์</EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3 print:gap-3">
          {labels.map((d) => (
            <div key={d.id} className="break-inside-avoid rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 text-center">
              <div className="mb-2 text-[11px] font-bold tracking-wide text-brand-600">NB-Track · ยืม-คืนโน้ตบุ๊ก</div>
              <div className="mx-auto w-36 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: d.svg }} />
              <div className="mt-2 text-xl font-extrabold tracking-wide text-slate-900">{d.asset_code}</div>
              <div className="text-xs text-slate-500">{[d.brand, d.model].filter(Boolean).join(' ') || d.device_type}</div>
              <div className="mt-2 rounded-lg bg-slate-900 py-1 text-xs font-semibold text-white [print-color-adjust:exact]">สแกนเพื่อยืม / คืนเครื่อง</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
