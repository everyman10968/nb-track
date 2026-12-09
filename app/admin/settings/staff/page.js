import Link from 'next/link';
import { Pencil, UserPlus, Users } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { listStaff } from '@/lib/staff';
import { fmtDateTime } from '@/lib/format';
import { Alert, Badge, EmptyState, PageHeader } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import { addStaff } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'เจ้าหน้าที่ | NB-Track' };

const STAFF_ERRORS = {
  email: 'อีเมลไม่ถูกต้อง',
  name: 'กรุณากรอกชื่อ-สกุล',
  password: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
  weak: 'รหัสผ่านไม่ผ่านเงื่อนไขของระบบ ลองใช้รหัสที่ยาวขึ้นหรือมีตัวเลขผสม',
  exists: 'อีเมลนี้มีบัญชีอยู่แล้ว',
  create: 'สร้างบัญชีไม่สำเร็จ',
  notfound: 'ไม่พบบัญชีนี้',
};

const SAVED = {
  added: 'เพิ่มเจ้าหน้าที่เรียบร้อย แจ้งอีเมลและรหัสผ่านให้เจ้าตัวเพื่อเข้าสู่ระบบได้เลย',
  deleted: 'ลบบัญชีเรียบร้อย',
};

export default async function StaffPage({ searchParams }) {
  const sp = await searchParams;
  const { staff: me } = await requireAdmin();
  const staff = await listStaff();
  const openForm = !!STAFF_ERRORS[sp.error] || sp.add === '1';

  return (
    <>
      <PageHeader title="เจ้าหน้าที่" sub="ผู้ที่เข้าสู่ระบบได้: ผู้ดูแลระบบจัดการได้ทุกอย่าง เจ้าหน้าที่รับคืนเครื่องและดูรายงานได้" />

      {STAFF_ERRORS[sp.error] && <Alert type="error">{STAFF_ERRORS[sp.error]}</Alert>}
      {SAVED[sp.saved] && <Alert type="success">{SAVED[sp.saved]}</Alert>}

      <details open={openForm} className="card group p-0">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <UserPlus className="h-4 w-4" />
          </span>
          เพิ่มเจ้าหน้าที่ใหม่
          <span className="ml-auto text-sm font-semibold text-brand-600 group-open:hidden">เปิดฟอร์ม</span>
        </summary>
        <form action={addStaff} className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2">
          <div>
            <label className="label">ชื่อ-สกุล *</label>
            <input name="fullname" required maxLength={100} placeholder="เช่น สมชาย ใจดี" className="input" />
          </div>
          <div>
            <label className="label">อีเมล (ใช้ล็อกอิน) *</label>
            <input name="email" type="email" required autoComplete="off" placeholder="name@hospital.go.th" className="input" />
          </div>
          <div>
            <label className="label">รหัสผ่านเริ่มต้น *</label>
            <input name="password" type="text" required minLength={6} autoComplete="new-password" placeholder="อย่างน้อย 6 ตัวอักษร" className="input" />
          </div>
          <div>
            <label className="label">สิทธิ์</label>
            <select name="role" defaultValue="staff" className="input">
              <option value="staff">เจ้าหน้าที่ (รับคืน + ดูรายงาน)</option>
              <option value="admin">ผู้ดูแลระบบ (จัดการได้ทุกอย่าง)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <SubmitButton className="btn btn-primary" pendingText="กำลังสร้างบัญชี...">
              <UserPlus className="h-4 w-4" /> เพิ่มเจ้าหน้าที่
            </SubmitButton>
          </div>
        </form>
      </details>

      <section className="card p-0">
        <div className="border-b border-slate-100 px-5 py-4 font-bold">ทั้งหมด {staff.length} คน</div>
        {staff.length === 0 ? (
          <EmptyState icon={Users}>ยังไม่มีเจ้าหน้าที่</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {staff.map((s) => (
              <li key={s.id} className={`flex flex-wrap items-center gap-4 px-5 py-3.5 ${s.disabled ? 'opacity-60' : ''}`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">
                  {s.fullname?.trim()?.[0] || '?'}
                </span>
                <div className="min-w-48 flex-1">
                  <div className="font-bold text-slate-900">
                    {s.fullname} {s.id === me.id && <span className="text-xs font-semibold text-brand-600">(คุณ)</span>}
                  </div>
                  <div className="text-sm text-slate-500">{s.email}</div>
                </div>
                <div className="hidden min-w-36 text-xs text-slate-500 md:block">
                  เข้าใช้ล่าสุด
                  <div className="font-semibold text-slate-700">{s.last_sign_in_at ? fmtDateTime(s.last_sign_in_at) : 'ยังไม่เคย'}</div>
                </div>
                <div className="flex items-center gap-2">
                  {s.role === 'admin' ? (
                    <Badge label="ผู้ดูแลระบบ" cls="bg-brand-100 text-brand-700" />
                  ) : (
                    <Badge label="เจ้าหน้าที่" cls="bg-slate-100 text-slate-700" />
                  )}
                  {s.disabled && <Badge label="ปิดใช้งาน" cls="bg-rose-100 text-rose-700" />}
                </div>
                <Link href={`/admin/settings/staff/${s.id}`} className="btn btn-light btn-sm">
                  <Pencil className="h-3.5 w-3.5" /> จัดการ
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
