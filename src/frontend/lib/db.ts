import 'server-only';
import { createClient } from '@supabase/supabase-js';

// 로컬은 SUPABASE_URL·SUPABASE_KEY, Vercel은 NEXT_PUBLIC_SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY로 등록돼 있다.
const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
const key = (process.env.SUPABASE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
if (!url || !key) throw new Error('SUPABASE_URL, SUPABASE_KEY(또는 NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) 환경변수가 필요합니다.');

// service_role 키를 쓰므로 서버(Route Handler, 서버 컴포넌트)에서만 불러온다.
export const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
