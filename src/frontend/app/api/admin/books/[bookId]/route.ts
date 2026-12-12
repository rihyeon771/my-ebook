import { db } from '@/lib/db';
import { adminBookDetail, audit, linkableTermIds, loadFullBook, publishCheck, readBookInput, saveThemes } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { ApiError, invalid, ok, readBody } from '@/lib/server/http';
import { countOf, FK_VIOLATION, isDbCode, run } from '@/lib/server/query';

// API-030 책 상세
export const GET = withAdmin(async (_req, { bookId }) => ok(await adminBookDetail(bookId)));

// API-031 책 수정·판매 상태 변경
export const PATCH = withAdmin(async (req, { bookId }, admin) => {
  const body = await readBody(req);
  const book = await loadFullBook(bookId);
  const { fields, columns, themes } = await readBookInput(body, false);
  const { previewEpisodeId, status } = body;
  if (previewEpisodeId !== undefined) {
    if (!book.episodes.some((e: any) => e.id === previewEpisodeId)) fields.previewEpisodeId = '이 책의 편이 아니에요';
    else columns.preview_episode_id = previewEpisodeId;
  }
  if (status !== undefined) {
    if (!['draft', 'on_sale', 'suspended'].includes(status as string)) fields.status = '없는 판매 상태예요';
    else columns.status = status;
  }
  if (Object.keys(fields).length) throw invalid(fields);

  const opening = status === 'on_sale' && book.status !== 'on_sale';
  if (opening) {
    // 이번 요청으로 바뀔 값까지 반영해서 검사한다
    const next = { ...book, ...columns, book_themes: themes ? themes.map(theme_code => ({ theme_code })) : book.book_themes };
    const { result, checks } = publishCheck(next, await linkableTermIds());
    if (result === 'blocked') throw new ApiError('PUBLISH_BLOCKED', { checks });
    if (result === 'warning' && body.confirmWarnings !== true) throw new ApiError('PUBLISH_NEEDS_CONFIRM', { checks });
    await run(db.from('publish_check_logs').insert({ book_id: bookId, result, checks, confirmed_by: admin.id }));
    if (!book.first_on_sale_at) columns.first_on_sale_at = new Date().toISOString();
  }
  if (themes) await saveThemes(bookId, themes);
  if (Object.keys(columns).length) await run(db.from('books').update(columns).eq('id', bookId));
  const before = Object.fromEntries(Object.keys(columns).map(k => [k, book[k]]));
  if (Object.keys(columns).length || themes) {
    await audit(admin, 'book.update', 'book', bookId, {
      before: { ...before, ...(themes ? { themes: book.book_themes.map((t: any) => t.theme_code) } : {}) }, after: { ...columns, ...(themes ? { themes } : {}) },
    });
  }
  return ok(await adminBookDetail(bookId));
});

// API-032 책 삭제. 구매 이력이 있거나 결제 중인 책은 지울 수 없다
export const DELETE = withAdmin(async (_req, { bookId }, admin) => {
  const book = await run(db.from('books').select('title').eq('id', bookId).maybeSingle());
  if (!book) throw new ApiError('NOT_FOUND');
  const bought = () => new ApiError('IN_USE', undefined, '구매한 회원이 있어 삭제할 수 없어요. 판매중지로 바꿔 주세요');
  const head = { count: 'exact', head: true } as const;
  if (await countOf(db.from('library_entitlements').select('*', head).eq('book_id', bookId))) throw bought();
  if (await countOf(db.from('order_items').select('id, orders!inner(status)', head).eq('book_id', bookId).eq('orders.status', 'pending'))) {
    throw new ApiError('IN_USE', undefined, '결제 중인 주문이 있어 지금은 삭제할 수 없어요');
  }
  try {
    await run(db.from('books').delete().eq('id', bookId));
  } catch (e) {
    throw isDbCode(e, FK_VIOLATION) ? bought() : e;
  }
  await audit(admin, 'book.delete', 'book', bookId, { title: book.title });
  return ok({ bookId, deleted: true });
});
