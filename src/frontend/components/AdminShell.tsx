'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Icon from './Icon';
import { Logo } from './ui';

export default function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const path = usePathname();
  const editing = path.includes('/episodes/');
  const current = editing ? '편 편집' : path.startsWith('/admin/books') ? '책 관리' : '관리자 홈';
  const nav = [
    { href: '/admin', label: '관리자 홈', icon: 'grid', num: '01' },
    { href: '/admin/books', label: '책 관리', icon: 'book', num: '02' },
    // 편 편집은 책 관리에서 편을 골라 들어간다
    ...(editing ? [{ href: path, label: '편 편집', icon: 'edit', num: '03' }] : []),
  ];
  return <div className="admin-shell"><aside className="admin-sidebar"><Logo href="/admin"/><div className="admin-workspace"><span className="workspace-icon">책</span><div><strong>옛이야기 책방</strong><small>관리자 워크스페이스</small></div></div><div className="sidebar-label">WORKSPACE</div>
    {nav.map(item => <Link key={item.href} className={`sidebar-item ${current === item.label ? 'active' : ''}`} href={item.href}><Icon name={item.icon} size={19}/>{item.label}<span>{item.num}</span></Link>)}
    <div className="sidebar-line"/><div className="sidebar-label">바로가기</div><Link className="sidebar-item muted" href="/"><Icon name="home" size={19}/> 사용자 화면으로 <Icon name="arrow" size={15}/></Link><div className="sidebar-bottom"><span className="avatar">관</span><div><strong>관리자</strong><small>{email}</small></div></div></aside>
    <div className="admin-body"><div className="admin-top"><div><span>관리자</span><Icon name="chevron" size={15}/><strong>{current}</strong></div><div><span className="admin-live"><i/> 운영 준비 중</span><span className="avatar small-avatar">관</span></div></div><div className="admin-content">{children}</div></div>
  </div>;
}
