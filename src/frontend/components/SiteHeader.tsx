'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useStored } from '@/lib/store';
import Icon from './Icon';
import { useToast } from './Toast';
import { Logo } from './ui';

export default function SiteHeader() {
  const path = usePathname();
  const notify = useToast();
  const [cart] = useStored<number[]>('cart', []);
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [{ href: '/books', label: '책 둘러보기' }, { href: '/library', label: '내 서재' }];
  return <header className="site-header"><div className="header-inner"><Logo/>
    <nav className="main-nav">{links.map(l => <Link key={l.href} href={l.href} className={`flex items-center text-[15px] font-[650] relative ${path.startsWith(l.href) ? 'text-[#2f4a7a] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#2f4a7a]' : 'text-[#4d4a43]'}`}>{l.label}</Link>)}</nav>
    <div className="header-actions">
      <Link className="basket-button" href="/cart" aria-label={`장바구니 ${cart.length}권`}><Icon name="basket" size={23}/>{cart.length > 0 && <span>{cart.length}</span>}</Link>
      <button className="login-button" onClick={() => notify('로그인은 준비 중이에요')}>로그인</button>
      <button className="signup-button" onClick={() => notify('회원가입은 준비 중이에요')}>회원가입</button>
      <button className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="메뉴" aria-expanded={menuOpen}><Icon name="menu"/></button>
    </div></div>
    {menuOpen && <div className="mobile-menu">{links.map(l => <Link key={l.href} href={l.href} className="py-[15px] text-sm font-bold" onClick={() => setMenuOpen(false)}>{l.label}</Link>)}</div>}
  </header>;
}
