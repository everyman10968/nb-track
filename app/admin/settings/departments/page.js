import { Building2, Plus, Save, Trash2 } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { Alert, EmptyState, PageHeader } from '@/components/ui';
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
      <PageHeader title="แผนก" sub="รายชื่อแผนกจะแสดงเป็นตัวเลือกในฟอร์มยืม การลบหรือแก้ชื่อไม่กระทบประวัติการยืมเดิม" />

      {ERRORS[sp.error] && <Alert type="error">{ERRORS[sp.error]}</Alert>}
      {sp.saved && <Alert type="success">บันทึกเรียบร้อย</Alert>}
      {sp.deleted && <Alert type="success">ลบเรียบร้อย</Alert>}

      <form action={addDepartment} className="card flex gap-2 p-4">
        <input name="name" required maxLength={100} placeholder="ชื่อแผนกใหม่" className="input" />
        <SubmitButton className="btn btn-primary h-11">
          <Plus className="h-4 w-4" /> เพิ่ม
        </SubmitButton>
      </form>

      <section className="card p-0">
        <div className="border-b border-slate-100 px-5 py-4 font-bold">ทั้งหมด {departments.length} แผนก</div>
        {departments.length === 0 ? (
          <EmptyState icon={Building2}>ยังไม่มีแผนก</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center gap-2 px-5 py-3">
                <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 sm:flex">
                  <Building2 className="h-4 w-4" />
                </span>
                <form action={renameDepartment} className="flex flex-1 gap-2">
                  <input type="hidden" name="id" value={d.id} />
                  <input name="name" defaultValue={d.name} required maxLength={100} className="input" />
                  <SubmitButton className="btn btn-light h-11" pendingText="...">
                    <Save className="h-4 w-4" />
                    <span className="hidden sm:inline">บันทึก</span>
                  </SubmitButton>
                </form>
                <form action={deleteDepartment}>
                  <input type="hidden" name="id" value={d.id} />
                  <SubmitButton className="btn btn-light h-11 text-rose-600" pendingText="..." confirmText={`ลบแผนก "${d.name}" ใช่หรือไม่?`}>
                    <Trash2 className="h-4 w-4" />
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
