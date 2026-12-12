'use client';
import { useRouter } from 'next/navigation';
import { useStored } from '@/lib/store';
import Icon from './Icon';
import { useToast } from './Toast';

export default function CartButton({ bookId }: { bookId: number }) {
  const router = useRouter();
  const notify = useToast();
  const [cart, setCart] = useStored<number[]>('cart', []);
  const added = cart.includes(bookId);
  const onClick = () => {
    if (added) return router.push('/cart');
    setCart([...cart, bookId]);
    notify('장바구니에 담았어요');
  };
  return <button className="primary-button full" onClick={onClick}>{added ? '장바구니 보기' : '장바구니 담기'} <Icon name="arrow" size={18}/></button>;
}
