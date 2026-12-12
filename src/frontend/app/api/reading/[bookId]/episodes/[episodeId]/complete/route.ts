import { db } from '@/lib/db';
import { withMember } from '@/lib/server/auth';
import { requireOwned } from '@/lib/server/books';
import { loadBlockIds } from '@/lib/server/episodes';
import { ApiError, invalid, kst, ok, readBody } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-023 편 완독 기록(멱등). 마지막 편이면 책 완독까지 기록한다
export const POST = withMember(async (req, { bookId, episodeId }, member) => {
  await requireOwned(member, bookId);
  const episodes = await run<{ id: string }[]>(db.from('episodes').select('id').eq('book_id', bookId).order('sort_order'));
  const index = episodes.findIndex(e => e.id === episodeId);
  if (index < 0) throw new ApiError('NOT_FOUND');
  const { lastBlockId } = await readBody(req);
  const lastBlock = (await loadBlockIds(episodeId)).at(-1);
  if (!lastBlock || lastBlockId !== lastBlock) throw invalid({ lastBlockId: '이야기의 끝까지 읽어 주세요' });

  const first = await run<boolean>(db.rpc('complete_episode', { p_user_id: member.id, p_book_id: bookId, p_episode_id: episodeId }));
  const [done, book] = await Promise.all([
    run<any[]>(db.from('episode_completions').select('episode_id, completed_at').eq('user_id', member.id).eq('book_id', bookId)),
    run(db.from('book_completions').select('completed_at').eq('user_id', member.id).eq('book_id', bookId).maybeSingle()),
  ]);
  return ok({
    episodeId, episodeCompleted: true, firstCompletedAt: kst(done.find(d => d.episode_id === episodeId)?.completed_at), alreadyCompleted: !first,
    bookCompleted: !!book, bookCompletedAt: kst(book?.completed_at),
    completedEpisodeCount: done.length, totalEpisodeCount: episodes.length, nextEpisodeId: episodes[index + 1]?.id ?? null,
  });
});
