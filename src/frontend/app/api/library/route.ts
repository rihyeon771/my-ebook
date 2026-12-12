import { db } from '@/lib/db';
import { withMember } from '@/lib/server/auth';
import { byOrder, coverUrl, EPISODES, gradeOf } from '@/lib/server/books';
import { kst, ok } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-018 내 서재: 최근 읽은 순, 안 읽은 책은 뒤에 최근 구매순
export const GET = withMember(async (_req, _params, member) => {
  const [rows, positions, episodeDone, bookDone] = await Promise.all([
    run<any[]>(db.from('library_entitlements').select(`granted_at, books(id, title, description, grade, cover_path, ${EPISODES}(id, title, sort_order))`).eq('user_id', member.id).is('refunded_at', null)),
    run<any[]>(db.from('reading_positions').select('*').eq('user_id', member.id)),
    run<any[]>(db.from('episode_completions').select('episode_id').eq('user_id', member.id)),
    run<any[]>(db.from('book_completions').select('book_id, completed_at').eq('user_id', member.id)),
  ]);
  const completed = new Set(episodeDone.map(e => e.episode_id));
  const books = rows.map(({ granted_at, books: b }) => {
    const episodes: any[] = b.episodes.sort(byOrder);
    const position = positions.find(p => p.book_id === b.id);
    const current = episodes.find(e => e.id === position?.episode_id);
    const resumeAt = current ?? episodes[0];
    const finished = bookDone.find(d => d.book_id === b.id);
    return {
      sortKey: [position ? Date.parse(position.saved_at) : 0, Date.parse(granted_at)],
      bookId: b.id, title: b.title, description: b.description, ...gradeOf(b.grade), coverUrl: coverUrl(b.cover_path),
      purchasedAt: kst(granted_at), lastReadAt: kst(position?.saved_at),
      completedEpisodeCount: episodes.filter(e => completed.has(e.id)).length, totalEpisodeCount: episodes.length,
      bookCompleted: !!finished, bookCompletedAt: kst(finished?.completed_at),
      resume: position && resumeAt ? { episodeId: resumeAt.id, blockId: current ? position.block_ref : null, episodeTitle: resumeAt.title } : null,
      episodes: episodes.map(e => ({ episodeId: e.id, order: e.sort_order, title: e.title, completed: completed.has(e.id) })),
    };
  });
  books.sort((a, b) => b.sortKey[0] - a.sortKey[0] || b.sortKey[1] - a.sortKey[1]);
  return ok({ books: books.map(({ sortKey: _, ...book }) => book) });
});
