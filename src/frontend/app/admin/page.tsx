import Link from 'next/link';
import Icon from '@/components/Icon';
import { Progress } from '@/components/ui';
import { CHECK_LABEL } from '@/lib/labels';
import { getLaunchChecklist } from '@/lib/server/admin-views';
import { requireAdmin } from '@/lib/server/auth';

const ICON: Record<string, string> = { on_sale_books: 'book', reviewed_terms: 'spark', episodes_under_3_diagrams: 'diagram', episodes_without_review: 'edit' };
const UNIT: Record<string, string> = { on_sale_books: '권', reviewed_terms: '개' };

export default async function AdminHomePage() {
  await requireAdmin('/admin');
  const { items, needsAttention } = await getLaunchChecklist();
  const today = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium' }).format(new Date());
  return <><div className="admin-page-heading"><div><div className="kicker">OVERVIEW</div><h1>안녕하세요, 관리자님</h1><p>오늘도 좋은 이야기를 함께 만들어가요.</p></div><Link className="outline-button admin-btn" href="/admin/books"><Icon name="book" size={17}/> 책 관리</Link></div><div className="admin-intro"><div><span className="little-label">LAUNCH CHECKLIST</span><h2>우리 이야기, 세상에 나갈 준비</h2><p>출시까지 필요한 콘텐츠 현황을 한눈에 확인해 보세요.</p></div><div className="admin-intro-mark"><Icon name="book" size={38}/></div></div><div className="admin-section-title"><div><h2>출시 체크리스트</h2><p>목표 달성 현황을 확인해 주세요.</p></div><span>기준일 {today}</span></div>
    <div className="stats-grid">{items.map(s => { const unit = UNIT[s.key] ?? '편'; const atLeast = s.comparison === 'gte'; return <Link className="stat-card" key={s.key} href="/admin/books"><div className="stat-top"><span>{s.label}</span><Icon name={ICON[s.key]} size={19}/></div><div className="stat-value">{s.value} <small>{atLeast ? `/ ${s.target}${unit}` : unit}</small></div><Progress value={atLeast ? Math.min(100, Math.round(s.value / s.target * 100)) : s.met ? 100 : 0}/><div className="stat-caption"><span>● &nbsp; {s.met ? '달성' : '확인 필요'}</span><small>{s.met ? '' : atLeast ? `${s.target - s.value}${unit} 더 필요해요` : `목표 ${s.target}${unit}`}</small></div></Link>; })}</div>
    <div className="admin-section-title attention-title"><div><h2>확인이 필요한 책 <span>{needsAttention.length}</span></h2><p>판매 중이지만 필수 항목이 비어 있는 책이에요.</p></div><Link className="text-link" href="/admin/books">전체 보기 <Icon name="arrow" size={16}/></Link></div>
    {needsAttention.length ? <div className="admin-table-wrap"><table><thead><tr><th>책 제목</th><th>판매 상태</th><th>확인이 필요한 내용</th><th></th></tr></thead><tbody>{needsAttention.map(b => <tr key={b.bookId}><td><strong>{b.title}</strong></td><td><span className="status success">● &nbsp; 판매중</span></td><td>{b.blockedChecks.map(c => CHECK_LABEL[c]).join(', ')}</td><td><Link href={`/admin/books/${b.bookId}`}>바로가기 →</Link></td></tr>)}</tbody></table></div> : <p className="text-sm text-[#746e63]">확인이 필요한 책이 없어요.</p>}</>;
}
