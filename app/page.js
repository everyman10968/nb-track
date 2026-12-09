import Link from 'next/link';
import { ClipboardCheck, Laptop, ScanLine, ShieldCheck, Undo2 } from 'lucide-react';

const STEPS = [
  { Icon: ScanLine, title: 'สแกน QR', text: 'ใช้กล้องมือถือสแกน QR Code ที่ติดบนตัวเครื่อง' },
  { Icon: ClipboardCheck, title: 'กรอกข้อมูล', text: 'ใส่ชื่อ เบอร์โทร แผนก และวันกำหนดคืน แล้วกดยืนยัน' },
  { Icon: Undo2, title: 'คืนเครื่อง', text: 'นำเครื่องมาคืนให้เจ้าหน้าที่สแกนรับคืน' },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-cyan-500 text-white shadow-lg shadow-brand-500/30">
          <Laptop className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900">NB-Track</h1>
        <p className="text-slate-500">ระบบยืม-คืนโน้ตบุ๊กของโรงพยาบาล</p>
      </div>

      <ol className="card space-y-4">
        {STEPS.map(({ Icon, title, text }, i) => (
          <li key={title} className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <div className="font-bold text-slate-900">
                {i + 1}. {title}
              </div>
              <div className="text-sm text-slate-500">{text}</div>
            </div>
          </li>
        ))}
      </ol>

      <Link href="/admin" className="btn btn-light mx-auto">
        <ShieldCheck className="h-4 w-4" /> สำหรับเจ้าหน้าที่
      </Link>
    </main>
  );
}
