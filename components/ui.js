import { CircleAlert, CircleCheck, Info, Laptop, TriangleAlert } from 'lucide-react';

// คอมโพเนนต์เล็ก ๆ ที่ใช้ได้ทั้งฝั่ง server
export function Badge({ label, cls }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

const ALERT = {
  info: { cls: 'border-sky-200 bg-sky-50 text-sky-800', Icon: Info },
  success: { cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', Icon: CircleCheck },
  error: { cls: 'border-rose-200 bg-rose-50 text-rose-800', Icon: CircleAlert },
  warn: { cls: 'border-amber-200 bg-amber-50 text-amber-800', Icon: TriangleAlert },
};

export function Alert({ type = 'info', children }) {
  const { cls, Icon } = ALERT[type];
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${cls}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

// รูปอุปกรณ์ (ไม่มีรูป = ไอคอนโน้ตบุ๊ก)
export function DeviceThumb({ src, size = 'md', className = '' }) {
  const sizes = { sm: 'h-10 w-10 rounded-lg', md: 'h-14 w-14 rounded-xl', lg: 'h-20 w-20 rounded-2xl' };
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 ${sizes[size]} ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Laptop className="h-1/2 w-1/2" strokeWidth={1.5} />
      )}
    </div>
  );
}

export function PageHeader({ title, sub, children }) {
  return (
    <div className="no-print flex flex-wrap items-end gap-3">
      <div className="mr-auto">
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub mt-0.5">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ icon: Icon = Laptop, children }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-500">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
        <Icon className="h-6 w-6 text-slate-400" />
      </div>
      <div className="text-sm">{children}</div>
    </div>
  );
}
