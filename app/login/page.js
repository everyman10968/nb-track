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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <div className="card space-y-4">
        <div className="text-center">
          <div className="text-4xl">💻</div>
          <h1 className="text-xl font-bold">NB-Track</h1>
          <p className="text-sm text-slate-500">เข้าสู่ระบบสำหรับเจ้าหน้าที่</p>
        </div>
        {error && <Alert type="error">{error}</Alert>}
        <form action={login} className="space-y-3">
          <input type="hidden" name="next" value={sp.next || '/admin'} />
          <div>
            <label className="label" htmlFor="email">อีเมล</label>
            <input id="email" name="email" type="email" required autoComplete="username" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">รหัสผ่าน</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
          </div>
          <SubmitButton className="btn btn-primary w-full" pendingText="กำลังเข้าสู่ระบบ...">
            เข้าสู่ระบบ
          </SubmitButton>
        </form>
        {sp.error === 'notstaff' && (
          <form action={logout}>
            <button className="btn btn-light w-full">ออกจากระบบบัญชีนี้</button>
          </form>
        )}
      </div>
    </main>
  );
}
