import { db } from '@/lib/db';
import { getMember } from '@/lib/server/auth';
import { byOrder, coverUrl, EPISODES, gradeOf, ownedBookIds } from '@/lib/server/books';
import { ApiError, ok, route } from '@/lib/server/http';
import { countOf, run } from '@/lib/server/query';

// API-002 책 상세
export const GET = route(async (_req, { bookId }) => {
  const book = await run(db.from('books').select(`*, book_themes(themes(code, label, sort_order)),
    ${EPISODES}(id, title, sort_order, is_textbook, term_links(term_id, status), diagram_links(diagram_id, status))`).eq('id', bookId).neq('status', 'draft').maybeSingle());
  if (!book) throw new ApiError('NOT_FOUND');
  const member = await getMember();
  const [owned, inCart] = await Promise.all([
    ownedBookIds(member),
    member ? countOf(db.from('cart_items').select('*', { count: 'exact', head: true }).eq('user_id', member.id).eq('book_id', bookId)) : 0,
  ]);
  const episodes: any[] = book.episodes.sort(byOrder);
  const distinct = (ids: string[]) => new Set(ids).size;
  return ok({
    bookId, title: book.title, description: book.description, coverUrl: coverUrl(book.cover_path), ...gradeOf(book.grade),
    themes: book.book_themes.map((t: any) => t.themes).sort(byOrder).map((t: any) => ({ code: t.code, label: t.label })),
    price: book.price, status: book.status, onSale: book.status === 'on_sale',
    episodes: episodes.map(e => ({ episodeId: e.id, order: e.sort_order, title: e.title, isTextbook: e.is_textbook, isPreview: e.id === book.preview_episode_id })),
    previewEpisodeId: book.preview_episode_id,
    termCount: distinct(episodes.flatMap(e => e.term_links).filter(l => l.status === 'confirmed').map(l => l.term_id)),
    diagramCount: distinct(episodes.flatMap(e => e.diagram_links).filter(l => l.status === 'ok').map(l => l.diagram_id)),
    owned: owned.has(bookId), inCart: inCart > 0,
  });
});
