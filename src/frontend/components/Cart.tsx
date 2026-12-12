'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, messageOf } from '@/lib/api';
import { won } from '@/lib/labels';
import type { CartData } from '@/lib/types';
import Icon from './Icon';
import { useToast } from './Toast';
import { Cover } from './ui';

const REASON = { owned: '이미 내 서재에 있어요', not_on_sale: '지금은 판매하지 않아요' };

export default function Cart({ cart }: { cart: CartData }) {
  const notify = useToast();
  const router = useRouter();
  const [removing, setRemoving] = useState('');
  const remove = async (bookId: string) => {
    setRemoving(bookId);
    try { await api('DELETE', `/cart/items/${bookId}`); } catch (e) { notify(messageOf(e)); }
    setRemoving('');
    router.refresh();
  };
  return <div className="cart-modal"><div className="panel-heading"><div><div className="kicker">YOUR BOOKS</div><h2>장바구니 <span>{cart.itemCount}</span></h2></div></div>
    {cart.items.length ? <>
      <div className="cart-items">{cart.items.map(b => <div key={b.bookId}><Cover book={b} size="small"/><div><strong>{b.title}</strong><p>{b.reason ? REASON[b.reason] : b.gradeLabel}</p><b className={b.payable ? '' : 'line-through opacity-50'}>{won(b.price)}</b></div><button disabled={removing === b.bookId} onClick={() => remove(b.bookId)}>빼기</button></div>)}</div>
      <div className="cart-total"><span>결제할 금액</span><strong>{won(cart.payableTotal)}</strong></div>
      <button className="primary-button full" disabled={!cart.payableCount} onClick={() => notify('결제는 준비 중이에요')}>결제하기 <Icon name="arrow" size={18}/></button>
      <p className="cart-disclaimer">결제는 보호자 계정으로 진행해 주세요.</p>
    </> : <div className="cart-empty"><Icon name="basket" size={38}/><h3>장바구니가 비어 있어요</h3><p>마음에 드는 이야기를 담아 보세요.</p><Link className="primary-button" href="/books">책 둘러보기 <Icon name="arrow" size={17}/></Link></div>}
  </div>;
}
