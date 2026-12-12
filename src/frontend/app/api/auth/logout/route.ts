import { endSession } from '@/lib/server/auth';
import { ok, route } from '@/lib/server/http';

// API-012 로그아웃
export const POST = route(async () => {
  await endSession();
  return ok({ loggedOut: true });
});
