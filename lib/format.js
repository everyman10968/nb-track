export const TZ = 'Asia/Bangkok';

export const STATUS = {
  available: { label: 'ว่าง', cls: 'bg-emerald-100 text-emerald-700' },
  borrowed: { label: 'ถูกยืม', cls: 'bg-amber-100 text-amber-700' },
  repair: { label: 'ส่งซ่อม', cls: 'bg-violet-100 text-violet-700' },
  retired: { label: 'ปลดระวาง', cls: 'bg-slate-200 text-slate-600' },
};

export const CONDITION = { normal: 'ปกติ', damaged: 'ชำรุด' };

export function fmtDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('th-TH', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('th-TH', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

// วันที่ปัจจุบัน (เวลาไทย) บวก n วัน ในรูปแบบ YYYY-MM-DD
export function bangkokDate(plusDays = 0) {
  return new Date(Date.now() + plusDays * 86400000).toLocaleDateString('en-CA', { timeZone: TZ });
}

export function startOfDay(ymd) {
  return `${ymd}T00:00:00+07:00`;
}

export function endOfDay(ymd) {
  return `${ymd}T23:59:59+07:00`;
}

export function isOverdue(loan) {
  return !loan.returned_at && !!loan.due_at && new Date(loan.due_at) < new Date();
}

export function loanStatus(loan) {
  if (loan.returned_at) return { label: 'คืนแล้ว', cls: 'bg-emerald-100 text-emerald-700' };
  if (isOverdue(loan)) return { label: 'เกินกำหนด', cls: 'bg-rose-100 text-rose-700' };
  return { label: 'ยังไม่คืน', cls: 'bg-amber-100 text-amber-700' };
}

export function deviceLabel(d) {
  if (!d) return '-';
  return [d.brand, d.model].filter(Boolean).join(' ') || d.device_type || '';
}
