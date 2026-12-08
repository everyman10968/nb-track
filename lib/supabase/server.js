import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Supabase client ที่ใช้ session ของเจ้าหน้าที่ (อยู่ภายใต้ RLS)
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // เรียกจาก Server Component แก้ cookie ไม่ได้ ให้ middleware จัดการแทน
          }
        },
      },
    }
  );
}
