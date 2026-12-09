import Link from 'next/link';
import { Laptop, LogOut } from 'lucide-react';
import { requireStaff } from '@/lib/auth';
import { logout } from '@/app/login/actions';
import NavLinks from '@/components/NavLinks';

export default async function AdminLayout({ children }) {
  const { staff } = await requireStaff();
  const isAdmin = staff.role === 'admin';

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-500 text-white shadow-md shadow-brand-500/30">
                <Laptop className="h-5 w-5" />
              </span>
              <span className="leading-tight">
                <span className="block font-bold text-slate-900">NB-Track</span>
                <span className="block text-xs text-slate-500">ระบบยืม-คืนโน้ตบุ๊ก</span>
              </span>
            </Link>

            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right leading-tight sm:block">
                <div className="text-sm font-semibold text-slate-800">{staff.fullname}</div>
                <div className="text-xs text-slate-500">{isAdmin ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่'}</div>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">
                {staff.fullname?.trim()?.[0] || '?'}
              </span>
              <form action={logout}>
                <button className="btn btn-ghost btn-sm" title="ออกจากระบบ">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">ออกจากระบบ</span>
                </button>
              </form>
            </div>
          </div>
          <NavLinks isAdmin={isAdmin} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">{children}</main>
    </div>
  );
}
