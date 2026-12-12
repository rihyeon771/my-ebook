import 'server-only';
import { db } from '@/lib/db';
import type { BookDetail, BookSummary, EpisodeContent, LibraryBook, Theme } from '@/lib/types';
import type { Member } from './auth';
import { byOrder, coverUrl, EPISODES, gradeOf, GRADE_LABEL, ownedBookIds, purchaseRequired } from './books';
import { loadEpisodeBody } from './episodes';
import { ApiError, kst, type Page } from './http';
import { countOf, run } from './query';

export const SORTS: Record<string, [column: string, ascending: boolean]> = {
  latest: ['first_on_sale_at', false], price_asc: ['price', true], price_desc: ['price', false],
};
export type BookQuery = { themes: string[]; grades: string[]; sort: string; page: Page };

// 판매중인 책 목록
export async function listBooks(query: BookQuery, member: Member | null) {
  const known = new Set((await run<{ code: string }[]>(db.from('themes').select('code'))).map(t => t.code));
  const theme = query.themes.filter(t => known.has(t));
  const grade = query.grades.filter(g => Object.hasOwn(GRADE_LABEL, g));
  const inTheme = theme.length ? (await run<{ book_id: string }[]>(db.from('book_themes').select('book_id').in('theme_code', theme))).map(r => r.book_id) : null;

  const select = (columns: string, head: boolean) => {
    let q = db.from('books').select(columns, head ? { count: 'exact', head } : {}).eq('status', 'on_sale');
    if (grade.length) q = q.in('grade', grade);
    if (inTheme) q = q.in('id', inTheme);
    return q;
  };
  const total = await countOf(select('id', true));
  const from = (query.page.page - 1) * query.page.size;
  const [column, ascending] = SORTS[query.sort];
  const [rows, owned] = await Promise.all([
    from < total
      ? run<any[]>(select(`id, title, description, cover_path, grade, price, book_themes(themes(code, label, sort_order)), ${EPISODES}(is_textbook)`, false)
        .order(column, { ascending }).order('id').range(from, from + query.page.size - 1))
      : [],
    ownedBookIds(member),
  ]);
  const data: BookSummary[] = rows.map(b => ({
    bookId: b.id, title: b.title, description: b.description, coverUrl: coverUrl(b.cover_path), ...gradeOf(b.grade),
    themes: b.book_themes.map((t: any) => t.themes).sort((x: any, y: any) => x.sort_order - y.sort_order).map((t: any) => ({ code: t.code, label: t.label })),
    episodeCount: b.episodes.length, hasTextbookStory: b.episodes.some((e: any) => e.is_textbook), price: b.price, owned: owned.has(b.id),
  }));
  return { data, total, appliedFilters: { theme, grade, sort: query.sort } };
}

// 화면은 한 번에 받아 브라우저에서 거른다(판매 책이 100권을 넘으면 페이지 나누기가 필요하다)
export const listAllBooks = async (member: Member | null) => (await listBooks({ themes: [], grades: [], sort: 'latest', page: { page: 1, size: 100 } }, member)).data;

export const listThemes = () => run<Theme[]>(db.from('themes').select('code, label').order('sort_order'));

// 책 상세. 준비중 책은 없는 책으로 다룬다
export async function getBookDetail(bookId: string, member: Member | null): Promise<BookDetail> {
  const book = await run(db.from('books').select(`*, book_themes(themes(code, label, sort_order)),
    ${EPISODES}(id, title, sort_order, is_textbook, term_links(term_id, status), diagram_links(diagram_id, status))`).eq('id', bookId).neq('status', 'draft').maybeSingle());
  if (!book) throw new ApiError('NOT_FOUND');
  const [owned, inCart] = await Promise.all([
    ownedBookIds(member),
    member ? countOf(db.from('cart_items').select('*', { count: 'exact', head: true }).eq('user_id', member.id).eq('book_id', bookId)) : 0,
  ]);
  const episodes: any[] = book.episodes.sort(byOrder);
  const distinct = (ids: string[]) => new Set(ids).size;
  return {
    bookId, title: book.title, description: book.description, coverUrl: coverUrl(book.cover_path), ...gradeOf(book.grade),
    themes: book.book_themes.map((t: any) => t.themes).sort(byOrder).map((t: any) => ({ code: t.code, label: t.label })),
    price: book.price, status: book.status, onSale: book.status === 'on_sale',
    episodes: episodes.map(e => ({ episodeId: e.id, order: e.sort_order, title: e.title, isTextbook: e.is_textbook, isPreview: e.id === book.preview_episode_id })),
    previewEpisodeId: book.preview_episode_id,
    termCount: distinct(episodes.flatMap(e => e.term_links).filter(l => l.status === 'confirmed').map(l => l.term_id)),
    diagramCount: distinct(episodes.flatMap(e => e.diagram_links).filter(l => l.status === 'ok').map(l => l.diagram_id)),
    owned: owned.has(bookId), inCart: inCart > 0,
  };
}

// 편 본문. 권한 판정(API스펙 1.3)을 통과하기 전에는 본문을 읽지 않는다
export async function getEpisodeContent(bookId: string, episodeId: string, member: Member | null): Promise<EpisodeContent> {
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
  return {
    access: owned ? 'owned' : 'preview',
    book: { bookId, title: book.title },
    episode: { episodeId, order: episode.sort_order, title: episode.title, isPreview: isPreview(episodeId), prevEpisodeId: episodes[index - 1]?.id ?? null, nextEpisodeId: episodes[index + 1]?.id ?? null },
    blocks: body.blocks, lastBlockId: body.lastBlockId, termLinks: body.termLinks, terms: body.terms,
    toc: episodes.map(e => ({ episodeId: e.id, order: e.sort_order, title: e.title, isPreview: isPreview(e.id), locked: !owned && !isPreview(e.id), completed: completed.has(e.id) })),
    purchase: owned ? null : { price: book.price, onSale: book.status === 'on_sale', owned: false, inCart: inCart > 0 },
    imageUrlExpiresAt: kst(body.imageUrlExpiresAt),
  };
}

// 내 서재: 최근 읽은 순, 안 읽은 책은 뒤에 최근 구매순
export async function getLibrary(member: Member): Promise<LibraryBook[]> {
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
  return books.map(({ sortKey: _, ...book }) => book);
}
