import { getMember } from '@/lib/server/auth';
import { getBookDetail } from '@/lib/server/catalog';
import { ok, route } from '@/lib/server/http';

// API-002 책 상세
export const GET = route(async (_req, { bookId }) => ok(await getBookDetail(bookId, await getMember())));
