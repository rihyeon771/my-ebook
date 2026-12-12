import Link from 'next/link';
import type { Book } from '@/lib/data';
import { won } from '@/lib/data';
import Icon from './Icon';

export function Logo({ href = '/' }: { href?: string }) {
  return <Link className="logo" href={href} aria-label="옛이야기 책방 홈"><span className="logo-mark"><Icon name="book" size={21}/></span><span>옛이야기 책방<small>STORY BOOKSHOP</small></span></Link>;
}
export function Cover({ book, size = 'normal' }: { book: Book; size?: 'normal' | 'small' }) {
  return <div className={`book-cover ${book.className} cover-${size}`} role="img" aria-label={`${book.title} 표지`}>
    <div className="cover-border"><div className="cover-series">마음에 담는 우리 이야기 <span>0{book.id}</span></div><div className="cover-title">{book.title}</div><div className="cover-subtitle">{book.subtitle}</div><div className="cover-art"/><div className="cover-publisher">옛이야기 책방</div></div>
  </div>;
}
export function Badges({ book }: { book: Book }) {
  return <div className="card-badges"><span className="badge grade">{book.grade}</span>{book.id === 1 && <span className="badge textbook">교과서 수록</span>}</div>;
}
export function BookCard({ book }: { book: Book }) {
  return <Link className="book-card" href={`/books/${book.id}`}><Cover book={book}/><div className="book-card-info"><Badges book={book}/><h3>{book.title}</h3><p>{book.themes.map(t => `#${t}`).join('  ')}</p><strong>{won(book.price)}</strong></div></Link>;
}
export function Progress({ value }: { value: number }) {
  return <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{ width: `${value}%` }}/></div>;
}
