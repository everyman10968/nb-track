'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { borrowDevice } from './actions';

const STORAGE_KEY = 'nbtrack_borrower';
const REMEMBER_FIELDS = ['borrower_name', 'borrower_code', 'department', 'phone'];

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
    const form = e.currentTarget;
    const formData = new FormData(form);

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
    <form ref={formRef} onSubmit={handleSubmit} className="card space-y-3">
      <h2 className="text-lg font-bold">ลงทะเบียนยืมเครื่อง</h2>
      <input type="hidden" name="token" value={token} />

      <div>
        <label className="label">ชื่อ-สกุล *</label>
        <input name="borrower_name" required maxLength={100} autoComplete="name" className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">รหัสพนักงาน</label>
          <input name="borrower_code" maxLength={30} className="input" />
        </div>
        <div>
          <label className="label">เบอร์โทร *</label>
          <input name="phone" required type="tel" inputMode="numeric" maxLength={12} autoComplete="tel" className="input" />
        </div>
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

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4" />
        <span>ยินยอมให้โรงพยาบาลเก็บข้อมูลข้างต้น เพื่อใช้ติดตามการยืม-คืนอุปกรณ์เท่านั้น</span>
      </label>
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" name="remember" defaultChecked className="mt-1 h-4 w-4" />
        <span>จำข้อมูลของฉันไว้ในมือถือเครื่องนี้</span>
      </label>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

      <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 text-base">
        {pending ? 'กำลังบันทึก...' : 'ยืนยันการยืม'}
      </button>
    </form>
  );
}
