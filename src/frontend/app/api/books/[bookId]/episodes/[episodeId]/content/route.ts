import { db } from '@/lib/db';
import { getMember } from '@/lib/server/auth';
import { byOrder, EPISODES, ownedBookIds, purchaseRequired } from '@/lib/server/books';
import { loadEpisodeBody } from '@/lib/server/episodes';
import { ApiError, kst, ok, route } from '@/lib/server/http';
import { countOf, run } from '@/lib/server/query';

// API-019 편 본문 열람. 권한 판정(API스펙 1.3)을 통과하기 전에는 본문을 읽지 않는다
export const GET = route(async (_req, { bookId, episodeId }) => {
  const member = await getMember();
  const [book, ownedIds] = await Promise.all([
    run(db.from('books').select(`id, title, price, status, preview_episode_id, ${EPISODES}(id, title, sort_order)`).eq('id', bookId).maybeSingle()),
    ownedBookIds(member),
  ]);
  const owned = ownedIds.has(bookId);
  const episodes: any[] = book?.episodes.sort(byOrder) ?? [];
  const index = episodes.findIndex(e => e.id === episodeId);
  if (index < 0 || (book.status === 'draft' && !owned)) throw new ApiError('NOT_FOUND');
  const isPreview = (id: string) => id === book.preview_episode_id;
  if (!owned && !isPreview(episodeId)) throw member ? purchaseRequired(book) : new ApiError('UNAUTHORIZED');

  const [body, done, inCart] = await Promise.all([
    loadEpisodeBody(episodeId, true),
    owned ? run<{ episode_id: string }[]>(db.from('episode_completions').select('episode_id').eq('user_id', member!.id).eq('book_id', bookId)) : [],
    member && !owned ? countOf(db.from('cart_items').select('*', { count: 'exact', head: true }).eq('user_id', member.id).eq('book_id', bookId)) : 0,
  ]);
  const completed = new Set(done.map(d => d.episode_id));
  const episode = episodes[index];
  return ok({
    access: owned ? 'owned' : 'preview',
    book: { bookId, title: book.title },
    episode: { episodeId, order: episode.sort_order, title: episode.title, isPreview: isPreview(episodeId), prevEpisodeId: episodes[index - 1]?.id ?? null, nextEpisodeId: episodes[index + 1]?.id ?? null },
    blocks: body.blocks, lastBlockId: body.lastBlockId, termLinks: body.termLinks, terms: body.terms,
    toc: episodes.map(e => ({ episodeId: e.id, order: e.sort_order, title: e.title, isPreview: isPreview(e.id), locked: !owned && !isPreview(e.id), completed: completed.has(e.id) })),
    purchase: owned ? null : { price: book.price, onSale: book.status === 'on_sale', owned: false, inCart: inCart > 0 },
    imageUrlExpiresAt: kst(body.imageUrlExpiresAt),
  });
});
