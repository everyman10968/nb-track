import { requireAdmin } from '@/lib/auth';
import { Alert } from '@/components/ui';
import { SubmitButton } from '@/components/buttons';
import { addDepartment, renameDepartment, deleteDepartment } from './actions';

export const metadata = { title: 'ตั้งค่าแผนก | NB-Track' };

const ERRORS = { required: 'กรุณากรอกชื่อแผนก', duplicate: 'มีชื่อแผนกนี้แล้ว', save: 'บันทึกไม่สำเร็จ' };

export default async function DepartmentsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from('nb_departments').select('id, name').order('name');
  const departments = data || [];

  return (
    <>
      <h1 className="text-xl font-bold">ตั้งค่าแผนก</h1>
      <p className="text-sm text-slate-500">
        รายชื่อแผนกจะแสดงเป็นตัวเลือกในฟอร์มยืม การลบหรือแก้ชื่อไม่กระทบประวัติการยืมเดิม
      </p>

      {ERRORS[sp.error] && <Alert type="error">{ERRORS[sp.error]}</Alert>}
      {sp.saved && <Alert type="success">บันทึกเรียบร้อย</Alert>}
      {sp.deleted && <Alert type="success">ลบเรียบร้อย</Alert>}

      <form action={addDepartment} className="card flex gap-2">
        <input name="name" required placeholder="ชื่อแผนกใหม่" className="input" />
        <SubmitButton className="btn btn-primary whitespace-nowrap">+ เพิ่ม</SubmitButton>
      </form>

      <div className="card divide-y divide-slate-100 p-0">
        {departments.map((d) => (
          <div key={d.id} className="flex items-center gap-2 px-4 py-2">
            <form action={renameDepartment} className="flex flex-1 gap-2">
              <input type="hidden" name="id" value={d.id} />
              <input name="name" defaultValue={d.name} required className="input" />
              <SubmitButton className="btn btn-light btn-sm whitespace-nowrap">บันทึก</SubmitButton>
            </form>
            <form action={deleteDepartment}>
              <input type="hidden" name="id" value={d.id} />
              <SubmitButton className="btn btn-danger btn-sm" pendingText="..." confirmText={`ลบแผนก "${d.name}" ใช่หรือไม่?`}>
                ลบ
              </SubmitButton>
            </form>
          </div>
        ))}
        {departments.length === 0 && <p className="p-6 text-center text-slate-500">ยังไม่มีแผนก</p>}
      </div>
    </>
  );
}
