import { Sarabun } from 'next/font/google';
import './globals.css';

const sarabun = Sarabun({ subsets: ['thai', 'latin'], weight: ['400', '600', '700'] });

export const metadata = {
  title: 'NB-Track ระบบยืม-คืนโน้ตบุ๊ก',
  description: 'ระบบติดตามและยืม-คืนโน้ตบุ๊กของโรงพยาบาล',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body className={`${sarabun.className} min-h-screen bg-slate-50 text-slate-800 antialiased`}>{children}</body>
    </html>
  );
}
