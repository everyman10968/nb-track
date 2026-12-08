import { NextResponse } from 'next/server';
import { getStaff } from '@/lib/auth';
import { CONDITION, fmtDateTime, loanStatus, deviceLabel } from '@/lib/format';
import { fetchLoans, parseFilters } from '@/lib/reports';

export const dynamic = 'force-dynamic';

function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // กันสูตร Excel แทรกมาจากข้อมูลที่ผู้ยืมกรอก
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(request) {
  const { supabase, staff } = await getStaff();
  if (!staff) return new NextResponse('Unauthorized', { status: 401 });

  const f = parseFilters(Object.fromEntries(request.nextUrl.searchParams));
  const loans = await fetchLoans(supabase, f);

  const header = [
    'ลำดับ', 'ยืมเมื่อ', 'เลขครุภัณฑ์', 'เครื่อง', 'ผู้ยืม', 'รหัสพนักงาน', 'แผนก', 'เบอร์โทร',
    'ใช้ทำ', 'กำหนดคืน', 'คืนเมื่อ', 'ผู้รับคืน', 'สภาพตอนคืน', 'หมายเหตุ', 'สถานะ',
  ];
  const rows = loans.map((l, i) => [
    i + 1,
    fmtDateTime(l.borrowed_at),
    l.nb_devices?.asset_code,
    deviceLabel(l.nb_devices),
    l.borrower_name,
    l.borrower_code,
    l.department,
    l.phone,
    l.purpose,
    fmtDateTime(l.due_at),
    l.returned_at ? fmtDateTime(l.returned_at) : '',
    l.receiver?.fullname,
    CONDITION[l.return_condition] || '',
    l.return_note,
    loanStatus(l).label,
  ]);

  // BOM ทำให้ Excel อ่านภาษาไทยได้ถูกต้อง
  const csv = '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="nb-report-${f.from}-to-${f.to}.csv"`,
    },
  });
}
