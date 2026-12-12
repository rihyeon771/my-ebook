import type { Metadata } from 'next';
import Cart from '@/components/Cart';
import { requireMember } from '@/lib/server/auth';
import { loadCart } from '@/lib/server/books';

export const metadata: Metadata = { title: '장바구니' };

export default async function CartPage() {
  const cart = await loadCart(await requireMember('/cart'));
  return <main className="wrap inner-page"><div className="cart-page"><Cart cart={cart}/></div></main>;
}
