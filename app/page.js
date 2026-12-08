import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="text-5xl">💻</div>
      <h1 className="text-2xl font-bold">NB-Track</h1>
      <p className="text-slate-600">
        ต้องการยืมโน้ตบุ๊ก? ใช้กล้องมือถือ <b>สแกน QR Code</b> ที่ติดอยู่บนตัวเครื่อง
      </p>
      <Link href="/admin" className="btn btn-light mt-4">
        สำหรับเจ้าหน้าที่
      </Link>
    </main>
  );
}
