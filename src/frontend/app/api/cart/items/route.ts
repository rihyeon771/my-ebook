import { db } from '@/lib/db';
import { withMember } from '@/lib/server/auth';
import { loadCart, ownedBookIds } from '@/lib/server/books';
import { ApiError, invalid, isUuid, ok, readBody } from '@/lib/server/http';
import { isDbCode, run, UNIQUE_VIOLATION } from '@/lib/server/query';

// API-004 장바구니 담기
export const POST = withMember(async (req, _params, member) => {
  const { bookId } = await readBody(req);
  if (typeof bookId !== 'string' || !bookId) throw invalid({ bookId: '책을 골라 주세요' });
  const book = isUuid(bookId) ? await run(db.from('books').select('status').eq('id', bookId).maybeSingle()) : null;
  if (!book || book.status === 'draft') throw new ApiError('NOT_FOUND');
  if ((await ownedBookIds(member)).has(bookId)) throw new ApiError('ALREADY_OWNED', { bookId });
  if (book.status !== 'on_sale') throw new ApiError('NOT_ON_SALE', { bookId });
  try {
    await run(db.from('cart_items').insert({ user_id: member.id, book_id: bookId }));
  } catch (e) {
    throw isDbCode(e, UNIQUE_VIOLATION) ? new ApiError('ALREADY_IN_CART', { bookId }) : e;
  }
  const { itemCount, payableTotal } = await loadCart(member);
  return ok({ bookId, itemCount, payableTotal }, 201);
});
