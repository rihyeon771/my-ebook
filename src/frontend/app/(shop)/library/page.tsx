import type { Metadata } from 'next';
import Link from 'next/link';
import Icon from '@/components/Icon';
import { Cover, Progress } from '@/components/ui';
import { requireMember } from '@/lib/server/auth';
import { getLibrary } from '@/lib/server/catalog';
import type { LibraryBook } from '@/lib/types';

export const metadata: Metadata = { title: '내 서재' };

const readPath = (b: LibraryBook) => {
  const episodeId = b.resume?.episodeId ?? b.episodes[0]?.episodeId;
  return episodeId ? `/read/${b.bookId}/${episodeId}${b.resume?.blockId ? `#${b.resume.blockId}` : ''}` : `/books/${b.bookId}`;
};

export default async function LibraryPage() {
  const library = await getLibrary(await requireMember('/library'));
  const last = library.find(b => b.resume);
  return <main className="wrap inner-page library-page"><div className="breadcrumb">홈 <Icon name="chevron" size={14}/> 내 서재</div><div className="page-title"><div><div className="kicker">MY LITTLE LIBRARY</div><h1>내 서재</h1><p>차곡차곡 쌓이는 나만의 이야기 시간이에요.</p></div><span className="page-ornament">나의<br/>서재</span></div>{last && <div className="continue-card"><div className="continue-copy"><span className="little-label"><Icon name="clock" size={15}/> 지난번 읽던 이야기</span><h2>우리, 이어서 읽어볼까요?</h2><p>‘{last.resume!.episodeTitle}’ 이야기가 기다리고 있어요.<br/>지난번 읽던 곳부터 다시 시작해요.</p><Link className="primary-button" href={readPath(last)}>이어 읽기 <Icon name="arrow" size={18}/></Link></div><div className="continue-cover"><Cover book={last} size="small"/></div><div className="continue-pattern">BOOK<br/>TIME</div></div>}<div className="library-heading"><div><h2>내 책 <span>{library.length}</span>권</h2><p>오늘은 어떤 이야기를 만나볼까요?</p></div><span>최근 읽은 순</span></div><div className="library-grid">{library.map(b => { const read = b.completedEpisodeCount; const total = b.totalEpisodeCount; const done = b.bookCompleted || (total > 0 && read >= total); const started = read > 0 || !!b.resume; return <div className="library-card" key={b.bookId}><Cover book={b} size="small"/><div className="library-info"><span className="badge grade">{b.gradeLabel}</span><h3>{b.title}</h3><div className="library-progress-label"><span>{done ? '다 읽었어요' : started ? '읽는 중이에요' : '아직 읽기 전이에요'}</span><strong>{read} / {total}편</strong></div><Progress value={total ? Math.round(read / total * 100) : 0}/><Link className="outline-button" href={done ? `/read/${b.bookId}/${b.episodes[0].episodeId}` : readPath(b)}>{done ? '다시 읽기' : started ? '이어 읽기' : '처음부터 읽기'} <Icon name="arrow" size={16}/></Link></div></div>; })}</div>{!library.length && <div className="empty-state">아직 산 책이 없어요.<Link className="text-link" href="/books">책 둘러보기</Link></div>}</main>;
}
