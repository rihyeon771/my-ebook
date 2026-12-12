import { withMember } from '@/lib/server/auth';
import { getLibrary } from '@/lib/server/catalog';
import { ok } from '@/lib/server/http';

// API-018 내 서재
export const GET = withMember(async (_req, _params, member) => ok({ books: await getLibrary(member) }));
