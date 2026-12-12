import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { startSession } from '@/lib/server/auth';
import { ApiError, invalid, kst, ok, readBody, route } from '@/lib/server/http';
import { isDbCode, run, UNIQUE_VIOLATION } from '@/lib/server/query';

// API-010 이메일 회원가입. 아동 정보 필드는 받지 않는다(NFR-012)
export const POST = route(async req => {
  const body = await readBody(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const fields: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) fields.email = '이메일 형식을 확인해 주세요';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) fields.password = '영문과 숫자를 넣어 8자 이상으로 만들어 주세요';
  // bcrypt는 72바이트 뒤를 무시한다
  else if (Buffer.byteLength(password) > 72) fields.password = '비밀번호가 너무 길어요';
  if (body.passwordConfirm !== password) fields.passwordConfirm = '비밀번호가 서로 달라요';
  if (body.ageConfirmed !== true) fields.ageConfirmed = '만 14세 이상 보호자인지 확인해 주세요';
  if (body.termsAgreed !== true) fields.termsAgreed = '이용약관에 동의해 주세요';
  if (body.privacyAgreed !== true) fields.privacyAgreed = '개인정보 수집·이용에 동의해 주세요';
  if (Object.keys(fields).length) throw invalid(fields);

  const now = new Date().toISOString();
  try {
    const user = await run(db.from('users').insert({
      email, password_hash: await bcrypt.hash(password, 10), signup_provider: 'email', age_confirmed_at: now, terms_agreed_at: now, privacy_agreed_at: now,
    }).select('id, email, role, created_at').single());
    await startSession(user.id);
    return ok({ memberId: user.id, email: user.email, provider: 'email', role: user.role, createdAt: kst(user.created_at) }, 201);
  } catch (e) {
    if (!isDbCode(e, UNIQUE_VIOLATION)) throw e;
    const existing = await run(db.from('users').select('signup_provider').eq('email', email).maybeSingle());
    throw new ApiError('EMAIL_TAKEN', { provider: existing?.signup_provider ?? null });
  }
});
