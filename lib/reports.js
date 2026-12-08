import { bangkokDate, startOfDay, endOfDay, isOverdue } from './format';

export const REPORT_STATUS = {
  all: 'ทั้งหมด',
  open: 'ยังไม่คืน',
  overdue: 'เกินกำหนด',
  returned: 'คืนแล้ว',
};

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function parseFilters(sp = {}) {
  const today = bangkokDate(0);
  return {
    from: YMD.test(sp.from || '') ? sp.from : `${today.slice(0, 8)}01`, // ต้นเดือน
    to: YMD.test(sp.to || '') ? sp.to : today,
    status: REPORT_STATUS[sp.status] ? sp.status : 'all',
    department: String(sp.department || '').slice(0, 100),
    device: Number(sp.device) || '',
  };
}

// สถานะ "ยังไม่คืน" และ "เกินกำหนด" แสดงทุกรายการที่ค้าง ไม่จำกัดช่วงวันที่
export function usesDateRange(f) {
  return f.status === 'all' || f.status === 'returned';
}

export async function fetchLoans(supabase, f) {
  let q = supabase
    .from('nb_loans')
    .select(
      'id, borrower_name, borrower_code, department, phone, purpose, borrowed_at, due_at, returned_at, return_condition, return_note, nb_devices(asset_code, device_type, brand, model), receiver:nb_staff(fullname)'
    )
    .order('borrowed_at', { ascending: false })
    .limit(5000);

  if (usesDateRange(f)) q = q.gte('borrowed_at', startOfDay(f.from)).lte('borrowed_at', endOfDay(f.to));
  if (f.status === 'open' || f.status === 'overdue') q = q.is('returned_at', null);
  if (f.status === 'overdue') q = q.lt('due_at', new Date().toISOString());
  if (f.status === 'returned') q = q.not('returned_at', 'is', null);
  if (f.department) q = q.eq('department', f.department);
  if (f.device) q = q.eq('device_id', f.device);

  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export function summarize(loans) {
  const byDept = {};
  const byDevice = {};
  for (const l of loans) {
    byDept[l.department] = (byDept[l.department] || 0) + 1;
    const key = l.nb_devices?.asset_code || '-';
    byDevice[key] = (byDevice[key] || 0) + 1;
  }
  const sort = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);
  return {
    total: loans.length,
    returned: loans.filter((l) => l.returned_at).length,
    open: loans.filter((l) => !l.returned_at).length,
    overdue: loans.filter(isOverdue).length,
    damaged: loans.filter((l) => l.return_condition === 'damaged').length,
    byDept: sort(byDept),
    byDevice: sort(byDevice),
  };
}
