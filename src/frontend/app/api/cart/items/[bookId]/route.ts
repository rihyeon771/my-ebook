import { db } from '@/lib/db';
import { withMember } from '@/lib/server/auth';
import { loadCart } from '@/lib/server/books';
import { ok } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-005 장바구니 빼기(멱등)
export const DELETE = withMember(async (_req, { bookId }, member) => {
  await run(db.from('cart_items').delete().eq('user_id', member.id).eq('book_id', bookId));
  const { itemCount, payableTotal } = await loadCart(member);
  return ok({ bookId, itemCount, payableTotal });
});
