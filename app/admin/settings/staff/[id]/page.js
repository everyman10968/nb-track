import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Ban, KeyRound, Save, Trash2, UserCheck, UserCog } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { getStaffMember } from '@/lib/staff';
import { fmtDateTime } from '@/lib/format';
import { Alert, Badge } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import { updateStaff, resetPassword, setStaffActive, deleteStaff } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'จัดการเจ้าหน้าที่ | NB-Track' };

const ERRORS = {
  name: 'กรุณากรอกชื่อ-สกุล',
  password: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
  weak: 'เปลี่ยนรหัสผ่านไม่สำเร็จ ลองใช้รหัสที่ยาวขึ้นหรือมีตัวเลขผสม',
  self: 'ทำกับบัญชีของตัวเองไม่ได้ (กันไม่ให้ล็อกตัวเองออกจากระบบ)',
  lastadmin: 'ต้องมีผู้ดูแลระบบเหลืออย่างน้อย 1 คน',
  hasloans: 'ลบไม่ได้ เพราะบัญชีนี้เคยรับคืนเครื่องแล้ว (ต้องเก็บไว้ในประวัติ) ให้ใช้ "ปิดใช้งาน" แทน',
  save: 'บันทึกไม่สำเร็จ',
  delete: 'ลบไม่สำเร็จ',
};

const SAVED = {
  1: 'บันทึกเรียบร้อย',
  password: 'เปลี่ยนรหัสผ่านเรียบร้อย แจ้งรหัสใหม่ให้เจ้าตัวได้เลย',
  disabled: 'ปิดใช้งานบัญชีแล้ว บัญชีนี้จะเข้าสู่ระบบไม่ได้',
  enabled: 'เปิดใช้งานบัญชีแล้ว',
};

export default async function StaffEditPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const { staff: me } = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await getStaffMember(id);
  if (!s) notFound();
  const isMe = s.id === me.id;

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href="/admin/settings/staff" className="btn btn-light btn-sm">
          <ArrowLeft className="h-4 w-4" /> กลับ
        </Link>
        <h1 className="page-title">จัดการเจ้าหน้าที่</h1>
      </div>

      {ERRORS[sp.error] && <Alert type="error">{ERRORS[sp.error]}</Alert>}
      {SAVED[sp.saved] && <Alert type="success">{SAVED[sp.saved]}</Alert>}

      {/* ข้อมูลบัญชี */}
      <div className="card flex flex-wrap items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700">
          {s.fullname?.trim()?.[0] || '?'}
        </span>
        <div className="flex-1">
          <div className="text-lg font-bold text-slate-900">
            {s.fullname} {isMe && <span className="text-sm font-semibold text-brand-600">(คุณ)</span>}
          </div>
          <div className="text-sm text-slate-500">{s.email}</div>
          <div className="mt-1 text-xs text-slate-400">
            เข้าใช้ล่าสุด: {s.last_sign_in_at ? fmtDateTime(s.last_sign_in_at) : 'ยังไม่เคย'}
          </div>
        </div>
        {s.disabled ? <Badge label="ปิดใช้งาน" cls="bg-rose-100 text-rose-700" /> : <Badge label="ใช้งานอยู่" cls="bg-emerald-100 text-emerald-700" />}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ชื่อและสิทธิ์ */}
        <form action={updateStaff} className="card space-y-4">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <UserCog className="h-4 w-4 text-slate-400" /> ชื่อและสิทธิ์
          </h2>
          <input type="hidden" name="id" value={s.id} />
          <div>
            <label className="label">ชื่อ-สกุล</label>
            <input name="fullname" required maxLength={100} defaultValue={s.fullname} className="input" />
          </div>
          <div>
            <label className="label">สิทธิ์</label>
            <select name="role" defaultValue={s.role} className="input">
              <option value="staff">เจ้าหน้าที่ (รับคืน + ดูรายงาน)</option>
              <option value="admin">ผู้ดูแลระบบ (จัดการได้ทุกอย่าง)</option>
            </select>
          </div>
          <SubmitButton>
            <Save className="h-4 w-4" /> บันทึก
          </SubmitButton>
        </form>

        {/* รหัสผ่าน */}
        <form action={resetPassword} className="card space-y-4">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <KeyRound className="h-4 w-4 text-slate-400" /> ตั้งรหัสผ่านใหม่
          </h2>
          <input type="hidden" name="id" value={s.id} />
          <div>
            <label className="label">รหัสผ่านใหม่</label>
            <input name="password" type="text" required minLength={6} autoComplete="new-password" placeholder="อย่างน้อย 6 ตัวอักษร" className="input" />
            <p className="mt-1 text-xs text-slate-500">ใช้เมื่อเจ้าหน้าที่ลืมรหัสผ่าน แล้วแจ้งรหัสใหม่ให้เจ้าตัว</p>
          </div>
          <SubmitButton className="btn btn-light">
            <KeyRound className="h-4 w-4" /> เปลี่ยนรหัสผ่าน
          </SubmitButton>
        </form>
      </div>

      {/* ปิดใช้งาน / ลบ */}
      {!isMe && (
        <div className="card space-y-3">
          <h2 className="font-bold text-slate-900">สถานะบัญชี</h2>
          <p className="text-sm text-slate-500">
            เมื่อเจ้าหน้าที่ย้ายหรือลาออก แนะนำให้ <b>ปิดใช้งาน</b> แทนการลบ เพื่อเก็บชื่อไว้ในประวัติการรับคืน
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={setStaffActive}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="active" value={s.disabled ? 'true' : 'false'} />
              {s.disabled ? (
                <SubmitButton className="btn btn-success">
                  <UserCheck className="h-4 w-4" /> เปิดใช้งานบัญชี
                </SubmitButton>
              ) : (
                <SubmitButton className="btn btn-light text-amber-700" confirmText={`ปิดใช้งานบัญชี ${s.fullname}? บัญชีนี้จะเข้าสู่ระบบไม่ได้`}>
                  <Ban className="h-4 w-4" /> ปิดใช้งาน
                </SubmitButton>
              )}
            </form>
            <form action={deleteStaff} className="ml-auto">
              <input type="hidden" name="id" value={s.id} />
              <SubmitButton className="btn btn-danger" pendingText="กำลังลบ..." confirmText={`ลบบัญชี ${s.fullname} ถาวร? กู้คืนไม่ได้`}>
                <Trash2 className="h-4 w-4" /> ลบบัญชี
              </SubmitButton>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
