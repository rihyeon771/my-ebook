import { getMember } from '@/lib/server/auth';
import { getEpisodeContent } from '@/lib/server/catalog';
import { ok, route } from '@/lib/server/http';

// API-019 편 본문 열람
export const GET = route(async (_req, { bookId, episodeId }) => ok(await getEpisodeContent(bookId, episodeId, await getMember())));
