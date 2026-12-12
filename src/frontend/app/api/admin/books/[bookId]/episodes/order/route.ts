import { db } from '@/lib/db';
import { audit } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { ApiError, invalid, isUuid, ok, readBody } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-038 편 순서 변경. 이 책의 모든 편을 새 순서대로 받는다
export const PUT = withAdmin(async (req, { bookId }, admin) => {
  const { episodeIds, confirm } = await readBody(req);
  const book = await run(db.from('books').select('status, episodes!episodes_book_id_fkey(id)').eq('id', bookId).maybeSingle());
  if (!book) throw new ApiError('NOT_FOUND');
  const current = new Set(book.episodes.map((e: any) => e.id));
  if (!Array.isArray(episodeIds) || !episodeIds.every(isUuid) || episodeIds.length !== current.size || new Set(episodeIds).size !== current.size || !episodeIds.every(id => current.has(id))) {
    throw invalid({ episodeIds: '이 책의 모든 편을 한 번씩 보내 주세요' });
  }
  if (book.status === 'on_sale' && confirm !== true) throw new ApiError('PUBLISH_NEEDS_CONFIRM', undefined, '판매 중인 책이에요. 순서를 바꿀까요?');
  await run(db.rpc('reorder_episodes', { p_book_id: bookId, p_episode_ids: episodeIds }));
  await audit(admin, 'episode.reorder', 'book', bookId, { episodeIds });
  return ok({ bookId, episodes: episodeIds.map((episodeId, i) => ({ episodeId, order: i + 1 })) });
});
