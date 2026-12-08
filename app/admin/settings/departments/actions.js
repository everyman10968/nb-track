'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';

const PAGE = '/admin/settings/departments';

export async function addDepartment(formData) {
  const { supabase } = await requireAdmin();
  const name = String(formData.get('name') || '').trim().slice(0, 100);
  if (!name) redirect(`${PAGE}?error=required`);
  const { error } = await supabase.from('nb_departments').insert({ name });
  if (error) redirect(`${PAGE}?error=${error.code === '23505' ? 'duplicate' : 'save'}`);
  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=1`);
}

export async function renameDepartment(formData) {
  const { supabase } = await requireAdmin();
  const id = Number(formData.get('id'));
  const name = String(formData.get('name') || '').trim().slice(0, 100);
  if (!name) redirect(`${PAGE}?error=required`);
  const { error } = await supabase.from('nb_departments').update({ name }).eq('id', id);
  if (error) redirect(`${PAGE}?error=${error.code === '23505' ? 'duplicate' : 'save'}`);
  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=1`);
}

export async function deleteDepartment(formData) {
  const { supabase } = await requireAdmin();
  const id = Number(formData.get('id'));
  const { error } = await supabase.from('nb_departments').delete().eq('id', id);
  if (error) redirect(`${PAGE}?error=save`);
  revalidatePath(PAGE);
  redirect(`${PAGE}?deleted=1`);
}
