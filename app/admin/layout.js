import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { logout } from '@/app/login/actions';

export default async function AdminLayout({ children }) {
  const { staff } = await requireStaff();
  const isAdmin = staff.role === 'admin';

  const links = [
    { href: '/admin', label: 'หน้าหลัก' },
    { href: '/admin/reports', label: 'รายงาน' },
    ...(isAdmin
      ? [
          { href: '/admin/settings/devices', label: 'อุปกรณ์' },
          { href: '/admin/settings/departments', label: 'แผนก' },
          { href: '/admin/settings/qr', label: 'พิมพ์ QR' },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="text-lg font-bold text-blue-700">
            💻 NB-Track
          </Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md px-3 py-1.5 hover:bg-slate-100">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {staff.fullname} {isAdmin && <span className="text-xs text-blue-600">(ผู้ดูแล)</span>}
            </span>
            <form action={logout}>
              <button className="btn btn-light btn-sm">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-4 p-4">{children}</main>
    </div>
  );
}
