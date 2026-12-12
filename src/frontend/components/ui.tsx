import Link from 'next/link';
import { won } from '@/lib/labels';
import type { BookSummary, CoverInfo } from '@/lib/types';
import Icon from './Icon';

const COVER_CLASS: Record<string, string> = { grade1: 'cover-gold', grade2: 'cover-blue', together: 'cover-coral' };

export function Logo({ href = '/' }: { href?: string }) {
  return <Link className="logo" href={href} aria-label="옛이야기 책방 홈"><span className="logo-mark"><Icon name="book" size={21}/></span><span>옛이야기 책방<small>STORY BOOKSHOP</small></span></Link>;
}
export function Cover({ book, size = 'normal' }: { book: Pick<CoverInfo, 'title' | 'description' | 'grade' | 'coverUrl'>; size?: 'normal' | 'small' }) {
  if (book.coverUrl) return <img className={`book-cover cover-${size} object-cover`} src={book.coverUrl} alt={`${book.title} 표지`}/>;
  return <div className={`book-cover ${COVER_CLASS[book.grade ?? ''] ?? 'cover-gold'} cover-${size}`} role="img" aria-label={`${book.title} 표지`}>
    <div className="cover-border"><div className="cover-series">마음에 담는 우리 이야기</div><div className="cover-title">{book.title}</div><div className="cover-subtitle">{book.description}</div><div className="cover-art"/><div className="cover-publisher">옛이야기 책방</div></div>
  </div>;
}
export function Badges({ gradeLabel, textbook, owned }: { gradeLabel: string | null; textbook: boolean; owned?: boolean }) {
  return <div className="card-badges">{gradeLabel && <span className="badge grade">{gradeLabel}</span>}{textbook && <span className="badge textbook">교과서 수록</span>}{owned && <span className="badge grade">보유 중</span>}</div>;
}
export function BookCard({ book }: { book: BookSummary }) {
  return <Link className="book-card" href={`/books/${book.bookId}`}><Cover book={book}/><div className="book-card-info"><Badges gradeLabel={book.gradeLabel} textbook={book.hasTextbookStory} owned={book.owned}/><h3>{book.title}</h3><p>{book.themes.map(t => `#${t.label}`).join('  ')}</p><strong>{won(book.price)}</strong></div></Link>;
}
export function Progress({ value }: { value: number }) {
  return <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{ width: `${value}%` }}/></div>;
}
