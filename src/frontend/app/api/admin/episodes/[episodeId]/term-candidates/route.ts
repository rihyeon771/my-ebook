import { getCandidates } from '@/lib/server/admin-views';
import { withAdmin } from '@/lib/server/auth';
import { ok } from '@/lib/server/http';

// API-046 옛말 연결 후보 목록
export const GET = withAdmin(async (req, { episodeId }) => ok(await getCandidates(episodeId, new URL(req.url).searchParams.get('status'))));
