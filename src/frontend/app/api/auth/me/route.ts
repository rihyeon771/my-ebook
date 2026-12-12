import { db } from '@/lib/db';
import { cartCount, getMember } from '@/lib/server/auth';
import { ok, route } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-013 로그인 상태 조회
export const GET = route(async () => {
  const member = await getMember();
  if (!member) return ok({ loggedIn: false, member: null, cartCount: 0 });
  const [identities, count] = await Promise.all([
    run<{ provider: string }[]>(db.from('user_identities').select('provider').eq('user_id', member.id)),
    cartCount(member.id),
  ]);
  const providers = [...new Set([member.signup_provider, ...identities.map(i => i.provider)])];
  return ok({ loggedIn: true, member: { memberId: member.id, email: member.email, role: member.role, providers }, cartCount: count });
});
