import { withMember } from '@/lib/server/auth';
import { loadCart } from '@/lib/server/books';
import { ok } from '@/lib/server/http';

// API-003 장바구니 조회
export const GET = withMember(async (_req, _params, member) => ok(await loadCart(member)));
