'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { api, messageOf } from '@/lib/api';
import Icon from './Icon';
import { useToast } from './Toast';
import { Logo } from './ui';

export default function SiteHeader({ role, cartCount }: { role: 'member' | 'admin' | null; cartCount: number }) {
  const path = usePathname();
  const notify = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [{ href: '/books', label: '책 둘러보기' }, { href: '/library', label: '내 서재' }, ...(role === 'admin' ? [{ href: '/admin', label: '관리자' }] : [])];
  const auth = ['/login', '/signup'].includes(path) ? '' : `?${new URLSearchParams({ next: path })}`;
  const logout = async () => {
    try {
      await api('POST', '/auth/logout');
      window.location.assign('/');
    } catch (e) { notify(messageOf(e)); }
  };
  const item = 'py-[15px] text-sm font-bold text-left';
  return <header className="site-header"><div className="header-inner"><Logo/>
    <nav className="main-nav">{links.map(l => <Link key={l.href} href={l.href} className={`flex items-center text-[15px] font-[650] relative ${path.startsWith(l.href) ? 'text-[#2f4a7a] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#2f4a7a]' : 'text-[#4d4a43]'}`}>{l.label}</Link>)}</nav>
    <div className="header-actions">
      <Link className="basket-button" href="/cart" aria-label={`장바구니 ${cartCount}권`}><Icon name="basket" size={23}/>{cartCount > 0 && <span>{cartCount}</span>}</Link>
      {role ? <button className="login-button" onClick={logout}>로그아웃</button> : <>
        <Link className="login-button flex items-center" href={`/login${auth}`}>로그인</Link>
        <Link className="signup-button flex items-center justify-center" href={`/signup${auth}`}>회원가입</Link>
      </>}
      <button className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="메뉴" aria-expanded={menuOpen}><Icon name="menu"/></button>
    </div></div>
    {menuOpen && <div className="mobile-menu">{links.map(l => <Link key={l.href} href={l.href} className={item} onClick={() => setMenuOpen(false)}>{l.label}</Link>)}
      {role ? <button className={item} onClick={logout}>로그아웃</button> : <><Link className={item} href={`/login${auth}`} onClick={() => setMenuOpen(false)}>로그인</Link><Link className={item} href={`/signup${auth}`} onClick={() => setMenuOpen(false)}>회원가입</Link></>}</div>}
  </header>;
}
