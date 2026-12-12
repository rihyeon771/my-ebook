'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiFailure, loginPath, messageOf } from '@/lib/api';
import Icon from './Icon';
import { useToast } from './Toast';

export default function CartButton({ bookId, inCart }: { bookId: string; inCart: boolean }) {
  const router = useRouter();
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  if (inCart) return <Link className="primary-button full" href="/cart">장바구니 보기 <Icon name="arrow" size={18}/></Link>;
  const add = async () => {
    setBusy(true);
    try {
      await api('POST', '/cart/items', { bookId });
      notify('장바구니에 담았어요');
      router.refresh();
    } catch (e) {
      if (e instanceof ApiFailure && e.status === 401) return router.push(loginPath(`/books/${bookId}`, bookId));
      notify(messageOf(e));
      router.refresh();
    } finally { setBusy(false); }
  };
  return <button className="primary-button full" onClick={add} disabled={busy}>장바구니 담기 <Icon name="arrow" size={18}/></button>;
}
