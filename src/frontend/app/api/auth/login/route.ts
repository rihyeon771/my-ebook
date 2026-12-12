import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { cartCount, startSession } from '@/lib/server/auth';
import { ApiError, invalid, ok, readBody, route } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// 없는 계정도 같은 시간이 걸리게 비교할 해시
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 10);

const locked = (until: string) =>
  new ApiError('LOGIN_LOCKED', { retryAfterSeconds: Math.max(1, Math.ceil((Date.parse(until) - Date.now()) / 1000)) });

// API-011 이메일 로그인
export const POST = route(async req => {
  const body = await readBody(req);
  const fields: Record<string, string> = {};
  if (typeof body.email !== 'string' || !body.email.trim() || body.email.length > 255) fields.email = '이메일을 적어 주세요';
  if (typeof body.password !== 'string' || !body.password) fields.password = '비밀번호를 적어 주세요';
  if (Object.keys(fields).length) throw invalid(fields);
  const email = (body.email as string).trim().toLowerCase();

  const attempt = await run(db.from('login_attempts').select('locked_until').eq('email', email).maybeSingle());
  if (attempt?.locked_until && Date.parse(attempt.locked_until) > Date.now()) throw locked(attempt.locked_until);

  const user = await run(db.from('users').select('id, email, role, password_hash').eq('email', email).maybeSingle());
  const matched = await bcrypt.compare(body.password as string, user?.password_hash ?? DUMMY_HASH);
  if (!matched || !user?.password_hash) {
    const until = await run<string | null>(db.rpc('record_login_failure', { p_email: email }));
    throw until ? locked(until) : new ApiError('INVALID_CREDENTIALS');
  }
  await run(db.from('login_attempts').delete().eq('email', email));
  await startSession(user.id);
  return ok({ memberId: user.id, email: user.email, role: user.role, cartCount: await cartCount(user.id) });
});
