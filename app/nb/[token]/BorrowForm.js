'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { CircleAlert, ClipboardCheck } from 'lucide-react';
import { borrowDevice } from './actions';

const STORAGE_KEY = 'nbtrack_borrower';
const REMEMBER_FIELDS = ['borrower_name', 'department', 'phone'];

export default function BorrowForm({ token, departments, defaultDue, minDue, maxDue }) {
  const formRef = useRef(null);
  const [error, setError] = useState(null);
  const [pending, startTransition] = useTransition();

  // เติมข้อมูลที่เคยกรอกไว้ในมือถือเครื่องนี้
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || !formRef.current) return;
      for (const key of REMEMBER_FIELDS) {
        const el = formRef.current.elements.namedItem(key);
        if (el && saved[key]) el.value = saved[key];
      }
    } catch {}
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      if (formData.get('remember') === 'on') {
        const data = Object.fromEntries(REMEMBER_FIELDS.map((k) => [k, formData.get(k) || '']));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {}

    setError(null);
    startTransition(async () => {
      const result = await borrowDevice(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <ClipboardCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900">ลงทะเบียนยืมเครื่อง</h2>
          <p className="text-xs text-slate-500">กรอกข้อมูลแล้วกดยืนยัน ไม่ต้องรออนุมัติ</p>
        </div>
      </div>
      <input type="hidden" name="token" value={token} />

      <div>
        <label className="label">ชื่อ-สกุล *</label>
        <input name="borrower_name" required maxLength={100} autoComplete="name" placeholder="ชื่อ นามสกุล" className="input" />
      </div>
      <div>
        <label className="label">เบอร์โทร *</label>
        <input name="phone" required type="tel" inputMode="numeric" maxLength={12} autoComplete="tel" placeholder="08xxxxxxxx" className="input" />
      </div>
      <div>
        <label className="label">แผนก *</label>
        <input name="department" required list="nb-departments" maxLength={100} placeholder="เลือกหรือพิมพ์ชื่อแผนก" className="input" />
        <datalist id="nb-departments">
          {departments.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
      </div>
      <div>
        <label className="label">ยืมไปใช้ทำอะไร</label>
        <input name="purpose" maxLength={300} placeholder="เช่น ประชุม, อบรม, ออกหน่วย" className="input" />
      </div>
      <div>
        <label className="label">กำหนดคืน *</label>
        <input name="due_date" type="date" required defaultValue={defaultDue} min={minDue} max={maxDue} className="input" />
        <p className="mt-1 text-xs text-slate-500">คืนภายในเวลา 23:59 น. ของวันที่เลือก</p>
      </div>

      <div className="space-y-2 rounded-xl bg-slate-50 p-3">
        <label className="flex items-start gap-2.5 text-sm text-slate-700">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 accent-brand-600" />
          <span>ยินยอมให้โรงพยาบาลเก็บข้อมูลข้างต้น เพื่อใช้ติดตามการยืม-คืนอุปกรณ์เท่านั้น</span>
        </label>
        <label className="flex items-start gap-2.5 text-sm text-slate-500">
          <input type="checkbox" name="remember" defaultChecked className="mt-0.5 h-4 w-4 accent-brand-600" />
          <span>จำข้อมูลของฉันไว้ในมือถือเครื่องนี้</span>
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
        {pending ? 'กำลังบันทึก...' : 'ยืนยันการยืม'}
      </button>
    </form>
  );
}
