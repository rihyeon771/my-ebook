import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import CartButton from '@/components/CartButton';
import Icon from '@/components/Icon';
import { Badges, Cover } from '@/components/ui';
import { won } from '@/lib/labels';
import { getMember } from '@/lib/server/auth';
import { getBookDetail } from '@/lib/server/catalog';
import { orNotFound } from '@/lib/server/page';

type Props = { params: Promise<{ bookId: string }> };

const load = cache(async (bookId: string) => orNotFound([bookId], async () => getBookDetail(bookId, await getMember())));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await load((await params).bookId);
  return { title: book.title, description: book.description };
}

export default async function BookDetailPage({ params }: Props) {
  const book = await load((await params).bookId);
  const start = book.owned ? book.episodes[0]?.episodeId : book.previewEpisodeId;
  return <main className="wrap inner-page detail-page">
    <div className="breadcrumb"><Link href="/">홈</Link><Icon name="chevron" size={14}/><Link href="/books">책 둘러보기</Link><Icon name="chevron" size={14}/>{book.title}</div>
    <div className="detail-layout">
      <div className="detail-cover"><Cover book={book}/></div>
      <div className="detail-main"><Badges gradeLabel={book.gradeLabel} textbook={book.episodes.some(e => e.isTextbook)} owned={book.owned}/><h1>{book.title}</h1><p className="detail-subtitle">{book.description}</p><div className="detail-tags">{book.themes.map(t => <span key={t.code}>#{t.label}</span>)}</div><div className="detail-rule"/><p className="detail-description">교과서에서 만나는 반가운 이야기부터 오래도록 사랑받은 이야기까지. 낯선 옛말은 쉽게 풀고, 이야기의 흐름은 그림으로 담았어요.</p><div className="number-grid"><div><strong>{book.episodes.length}<small>편</small></strong><span>담긴 이야기</span></div><div><strong>{book.termCount}<small>개</small></strong><span>쉬운 옛말 풀이</span></div><div><strong>{book.diagramCount}<small>개</small></strong><span>이야기 도식</span></div></div></div>
      <aside className="purchase-card"><div className="purchase-label">이 책을 소장해요 <span>전자책</span></div><div className="purchase-price">한 권 소장 <strong>{won(book.price)}</strong></div><p>{book.episodes.length}편 모두 · 평생 소장 · 이어 읽기</p>{book.owned ? start && <Link className="primary-button full" href={`/read/${book.bookId}/${start}`}>바로 읽기 <Icon name="arrow" size={18}/></Link> : <>{book.onSale ? <CartButton bookId={book.bookId} inCart={book.inCart}/> : <button className="primary-button full" disabled>지금은 판매하지 않는 책이에요</button>}{start && <Link className="outline-button full" href={`/read/${book.bookId}/${start}`}>무료로 1편 읽기 <Icon name="arrow" size={18}/></Link>}</>}<div className="purchase-info"><Icon name="info" size={18}/><span>웹 브라우저에서 읽는 전자책이에요.<br/>파일로 내려받을 수는 없어요.</span></div></aside>
    </div>
    <div className="detail-lower"><div className="section-heading"><div><div className="kicker">INSIDE THIS BOOK</div><h2>이 책에 담긴 이야기</h2><p>익숙해서 더 반가운 이야기를 만나보세요.</p></div><span className="episode-count">총 {book.episodes.length}편</span></div>
      <div className="episode-list">{book.episodes.map(ep => <Link key={ep.episodeId} href={`/read/${book.bookId}/${ep.episodeId}`}><span className="episode-number">{String(ep.order).padStart(2, '0')}</span><strong>{ep.title}</strong>{ep.isTextbook && <span className="badge textbook">교과서 수록</span>}<span className="episode-action">{book.owned ? <>읽기 <Icon name="arrow" size={16}/></> : ep.isPreview ? <>무료로 읽기 <Icon name="arrow" size={16}/></> : <Icon name="lock" size={17}/>}</span></Link>)}</div>
    </div>
  </main>;
}
