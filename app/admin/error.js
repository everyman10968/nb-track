'use client';

import { useEffect } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

export default function AdminError({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="card mx-auto max-w-lg text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <TriangleAlert className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-bold">เกิดข้อผิดพลาด</h2>
      <p className="mt-1 text-sm text-slate-500">หน้านี้โหลดไม่สำเร็จ ลองใหม่อีกครั้ง ถ้ายังไม่ได้ให้แจ้งรหัสด้านล่างกับผู้ดูแลระบบ</p>
      {error?.digest && <p className="mt-2 font-mono text-xs text-slate-400">รหัส: {error.digest}</p>}
      <button onClick={reset} className="btn btn-primary mt-4">
        <RefreshCw className="h-4 w-4" /> ลองใหม่
      </button>
    </div>
  );
}
