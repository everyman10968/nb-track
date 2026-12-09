'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, FileChartColumn, LayoutDashboard, Laptop, QrCode, Users } from 'lucide-react';

const ITEMS = [
  { href: '/admin', label: 'หน้าหลัก', Icon: LayoutDashboard },
  { href: '/admin/reports', label: 'รายงาน', Icon: FileChartColumn },
  { href: '/admin/settings/devices', label: 'อุปกรณ์', Icon: Laptop, admin: true },
  { href: '/admin/settings/departments', label: 'แผนก', Icon: Building2, admin: true },
  { href: '/admin/settings/qr', label: 'พิมพ์ QR', Icon: QrCode, admin: true },
  { href: '/admin/settings/staff', label: 'เจ้าหน้าที่', Icon: Users, admin: true },
];

export default function NavLinks({ isAdmin }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {ITEMS.filter((i) => !i.admin || isAdmin).map(({ href, label, Icon }) => {
        const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
              active ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
