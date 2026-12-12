import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CartButton from '@/components/CartButton';
import Icon from '@/components/Icon';
import { Badges, Cover } from '@/components/ui';
import { books, getBook, getEpisodes, won } from '@/lib/data';

type Props = { params: Promise<{ bookId: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => books.map(b => ({ bookId: String(b.id) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = getBook((await params).bookId);
  return { title: book?.title, description: book?.subtitle };
}

export default async function BookDetailPage({ params }: Props) {
  const book = getBook((await params).bookId);
  if (!book) notFound();
  return <main className="wrap inner-page detail-page">
    <div className="breadcrumb"><Link href="/">홈</Link><Icon name="chevron" size={14}/><Link href="/books">책 둘러보기</Link><Icon name="chevron" size={14}/>{book.title}</div>
    <div className="detail-layout">
      <div className="detail-cover"><Cover book={book}/></div>
      <div className="detail-main"><Badges book={book}/><h1>{book.title}</h1><p className="detail-subtitle">{book.subtitle}</p><div className="detail-tags">{book.themes.map(t => <span key={t}>#{t}</span>)}</div><div className="detail-rule"/><p className="detail-description">교과서에서 만나는 반가운 이야기부터 오래도록 사랑받은 이야기까지. 낯선 옛말은 쉽게 풀고, 이야기의 흐름은 그림으로 담았어요.</p><div className="number-grid"><div><strong>{book.episodes}<small>편</small></strong><span>담긴 이야기</span></div><div><strong>{book.terms}<small>개</small></strong><span>쉬운 옛말 풀이</span></div><div><strong>{book.episodes * 3}<small>개</small></strong><span>이야기 도식</span></div></div></div>
      <aside className="purchase-card"><div className="purchase-label">이 책을 소장해요 <span>전자책</span></div><div className="purchase-price">한 권 소장 <strong>{won(book.price)}</strong></div><p>{book.episodes}편 모두 · 평생 소장 · 이어 읽기</p><CartButton bookId={book.id}/><Link className="outline-button full" href={`/read/${book.id}/1`}>무료로 1편 읽기 <Icon name="arrow" size={18}/></Link><div className="purchase-info"><Icon name="info" size={18}/><span>웹 브라우저에서 읽는 전자책이에요.<br/>파일로 내려받을 수는 없어요.</span></div></aside>
    </div>
    <div className="detail-lower"><div className="section-heading"><div><div className="kicker">INSIDE THIS BOOK</div><h2>이 책에 담긴 이야기</h2><p>익숙해서 더 반가운 이야기를 만나보세요.</p></div><span className="episode-count">총 {book.episodes}편</span></div>
      <div className="episode-list">{getEpisodes(book).map((ep, i) => <Link key={ep.id} href={`/read/${book.id}/${ep.id}`}><span className="episode-number">{String(ep.id).padStart(2, '0')}</span><strong>{ep.title}</strong>{i < 2 && <span className="badge textbook">교과서 수록</span>}<span className="episode-action">{ep.preview ? <>무료로 읽기 <Icon name="arrow" size={16}/></> : <Icon name="lock" size={17}/>}</span></Link>)}</div>
    </div>
  </main>;
}
