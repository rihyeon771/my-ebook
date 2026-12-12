import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { loginPath } from '@/lib/api';
import { db } from '@/lib/db';
import { ApiError, route } from './http';
import { countOf, run } from './query';

const COOKIE = 'yb_session';
const MAX_AGE = 14 * 24 * 3600;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' } as const;

export type Member = { id: string; email: string; role: 'member' | 'admin'; signup_provider: string };

// 역할은 요청마다 DB에서 읽는다. 권한을 회수하면 다음 요청부터 막힌다
// 한 요청 안에서는 한 번만 조회한다
export const getMember = cache(async (): Promise<Member | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await run(db.from('sessions')
    .select('id, last_used_at, users(id, email, role, signup_provider)')
    .eq('token_hash', hash(token)).is('revoked_at', null).gt('expires_at', new Date().toISOString()).maybeSingle());
  if (!session) return null;
  if (Date.now() - Date.parse(session.last_used_at) > 3600_000) {
    await run(db.from('sessions').update({ last_used_at: new Date().toISOString() }).eq('id', session.id));
  }
  return session.users;
});

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + MAX_AGE * 1000).toISOString();
  await run(db.from('sessions').insert({ user_id: userId, token_hash: hash(token), expires_at: expires }));
  (await cookies()).set(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await run(db.from('sessions').update({ revoked_at: new Date().toISOString() }).eq('token_hash', hash(token)).is('revoked_at', null));
  jar.set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
}

type MemberHandler = (req: Request, params: Record<string, string>, member: Member) => Promise<Response>;

export const withMember = (fn: MemberHandler) => route(async (req, params) => {
  const member = await getMember();
  if (!member) throw new ApiError('UNAUTHORIZED');
  return fn(req, params, member);
});

export const withAdmin = (fn: MemberHandler) => withMember(async (req, params, member) => {
  if (member.role !== 'admin') throw new ApiError('ADMIN_ONLY');
  return fn(req, params, member);
});

export const cartCount = (userId: string) =>
  countOf(db.from('cart_items').select('*', { count: 'exact', head: true }).eq('user_id', userId));


// 화면용 검사. 레이아웃은 화면 이동 때 다시 실행되지 않으므로 페이지마다 부른다
export async function requireMember(next: string): Promise<Member> {
  return (await getMember()) ?? redirect(loginPath(next));
}
export async function requireAdmin(next: string): Promise<Member> {
  const member = await requireMember(next);
  if (member.role !== 'admin') notFound();
  return member;
}
