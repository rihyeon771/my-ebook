import { linkableTermIds, loadFullBook, publishCheck } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { kst, ok } from '@/lib/server/http';

// API-055 판매 시작 검사. 상태는 바꾸지 않는다
export const GET = withAdmin(async (_req, { bookId }) => {
  const [book, linkable] = await Promise.all([loadFullBook(bookId), linkableTermIds()]);
  return ok({ bookId, ...publishCheck(book, linkable), checkedAt: kst(new Date().toISOString()) });
});
