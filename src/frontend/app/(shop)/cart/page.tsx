import type { Metadata } from 'next';
import Cart from '@/components/Cart';

export const metadata: Metadata = { title: '장바구니' };

export default function CartPage() {
  return <main className="wrap inner-page"><div className="cart-page"><Cart/></div></main>;
}
