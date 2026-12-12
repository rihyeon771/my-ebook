import type { ReactNode } from 'react';
import SiteHeader from '@/components/SiteHeader';
import { Logo } from '@/components/ui';
import { cartCount, getMember } from '@/lib/server/auth';

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const member = await getMember();
  return <div className="app"><SiteHeader role={member?.role ?? null} cartCount={member ? await cartCount(member.id) : 0}/>{children}
    <footer className="footer"><div className="wrap footer-inner"><div><Logo/><p>옛말도 술술, 끝까지 읽는 우리 옛이야기</p></div><div className="footer-right"><div>이용약관 <span/> 개인정보처리방침 <span/> 고객 문의</div><p>© 2026 옛이야기 책방. All rights reserved.</p></div></div></footer>
  </div>;
}
