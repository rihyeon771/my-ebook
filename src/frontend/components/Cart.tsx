'use client';
import Link from 'next/link';
import { books, won } from '@/lib/data';
import { useStored } from '@/lib/store';
import Icon from './Icon';
import { useToast } from './Toast';
import { Cover } from './ui';

export default function Cart() {
  const notify = useToast();
  const [cart, setCart] = useStored<number[]>('cart', []);
  const items = books.filter(b => cart.includes(b.id));
  return <div className="cart-modal"><div className="panel-heading"><div><div className="kicker">YOUR BOOKS</div><h2>장바구니 <span>{items.length}</span></h2></div></div>
    {items.length ? <>
      <div className="cart-items">{items.map(b => <div key={b.id}><Cover book={b} size="small"/><div><strong>{b.title}</strong><p>{b.grade}</p><b>{won(b.price)}</b></div><button onClick={() => setCart(cart.filter(id => id !== b.id))}>빼기</button></div>)}</div>
      <div className="cart-total"><span>결제할 금액</span><strong>{won(items.reduce((sum, b) => sum + b.price, 0))}</strong></div>
      <button className="primary-button full" onClick={() => notify('결제는 준비 중이에요')}>결제하기 <Icon name="arrow" size={18}/></button>
      <p className="cart-disclaimer">결제는 보호자 계정으로 진행해 주세요.</p>
    </> : <div className="cart-empty"><Icon name="basket" size={38}/><h3>장바구니가 비어 있어요</h3><p>마음에 드는 이야기를 담아 보세요.</p><Link className="primary-button" href="/books">책 둘러보기 <Icon name="arrow" size={17}/></Link></div>}
  </div>;
}
