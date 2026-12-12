import type { Metadata } from 'next';
import Link from 'next/link';
import Icon from '@/components/Icon';
import { Cover, Progress } from '@/components/ui';
import { getBook, library } from '@/lib/data';

export const metadata: Metadata = { title: '내 서재' };

export default function LibraryPage() {
  return <main className="wrap inner-page library-page"><div className="breadcrumb">홈 <Icon name="chevron" size={14}/> 내 서재</div><div className="page-title"><div><div className="kicker">MY LITTLE LIBRARY</div><h1>내 서재</h1><p>차곡차곡 쌓이는 나만의 이야기 시간이에요.</p></div><span className="page-ornament">나의<br/>서재</span></div><div className="continue-card"><div className="continue-copy"><span className="little-label"><Icon name="clock" size={15}/> 지난번 읽던 이야기</span><h2>우리, 이어서 읽어볼까요?</h2><p>흥부와 놀부가 기다리고 있어요.<br/>지난번 읽던 곳부터 다시 시작해요.</p><Link className="primary-button" href="/read/1/1">이어 읽기 <Icon name="arrow" size={18}/></Link></div><div className="continue-cover"><Cover book={getBook(1)!} size="small"/></div><div className="continue-pattern">BOOK<br/>TIME</div></div><div className="library-heading"><div><h2>내 책 <span>{library.length}</span>권</h2><p>오늘은 어떤 이야기를 만나볼까요?</p></div><span>최근 읽은 순 <Icon name="down" size={15}/></span></div><div className="library-grid">{library.map(({ bookId, read }) => { const b = getBook(bookId)!; const done = read >= b.episodes; return <div className="library-card" key={b.id}><Cover book={b} size="small"/><div className="library-info"><span className="badge grade">{b.grade}</span><h3>{b.title}</h3><div className="library-progress-label"><span>{done ? '다 읽었어요' : read ? '읽는 중이에요' : '아직 읽기 전이에요'}</span><strong>{read} / {b.episodes}편</strong></div><Progress value={Math.round(read / b.episodes * 100)}/><Link className="outline-button" href={`/read/${b.id}/1`}>{done ? '다시 읽기' : read ? '이어 읽기' : '처음부터 읽기'} <Icon name="arrow" size={16}/></Link></div></div>; })}</div></main>;
}
