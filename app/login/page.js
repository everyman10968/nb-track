import { Laptop, LogIn } from 'lucide-react';
import { login, logout } from './actions';
import { SubmitButton } from '@/components/buttons';
import { Alert } from '@/components/ui';

export const metadata = { title: 'เข้าสู่ระบบ | NB-Track' };

const ERRORS = {
  invalid: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  notstaff: 'บัญชีนี้ยังไม่ได้ลงทะเบียนเป็นเจ้าหน้าที่',
};

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const error = ERRORS[sp.error];

  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-cyan-500 text-white shadow-lg shadow-brand-500/30">
            <Laptop className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">NB-Track</h1>
          <p className="text-sm text-slate-500">เข้าสู่ระบบสำหรับเจ้าหน้าที่</p>
        </div>

        <div className="card space-y-4 p-6">
          {error && <Alert type="error">{error}</Alert>}
          <form action={login} className="space-y-4">
            <input type="hidden" name="next" value={sp.next || '/admin'} />
            <div>
              <label className="label" htmlFor="email">อีเมล</label>
              <input id="email" name="email" type="email" required autoComplete="username" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="password">รหัสผ่าน</label>
              <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
            </div>
            <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="กำลังเข้าสู่ระบบ...">
              <LogIn className="h-5 w-5" /> เข้าสู่ระบบ
            </SubmitButton>
          </form>
          {sp.error === 'notstaff' && (
            <form action={logout}>
              <button className="btn btn-light w-full">ออกจากระบบบัญชีนี้</button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
