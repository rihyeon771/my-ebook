import 'server-only';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_KEY;
if (!url || !key) throw new Error('SUPABASE_URL, SUPABASE_KEY 환경변수가 필요합니다.');

// service_role 키를 쓰므로 서버(Route Handler, 서버 컴포넌트)에서만 불러온다.
export const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
