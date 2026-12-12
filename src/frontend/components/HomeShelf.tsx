'use client';
import Link from 'next/link';
import { useState } from 'react';
import { GRADES } from '@/lib/labels';
import type { BookSummary } from '@/lib/types';
import Icon from './Icon';
import { BookCard } from './ui';

export default function HomeShelf({ books }: { books: BookSummary[] }) {
  const [grade, setGrade] = useState('');
  const shown = books.filter(b => !grade || b.grade === grade);
  return <section className="wrap shelf-section"><div className="section-heading"><div><div className="kicker">STORIES FOR YOU</div><h2>학년에 맞는 이야기 <span className="heading-flower">✳</span></h2><p>아이의 속도에 맞춰, 한 편씩 즐겁게 읽어요.</p></div><Link className="text-link" href="/books">전체 보기 <Icon name="arrow" size={17}/></Link></div><div className="shelf-tabs">{[['', '전체'], ...GRADES].map(([code, label]) => <button key={code} onClick={() => setGrade(code)} className={grade === code ? 'active' : ''}>{label}</button>)}</div><div className="book-grid">{shown.map(b => <BookCard key={b.bookId} book={b}/>)}</div>{!shown.length && <div className="empty-state">이 학년의 책을 준비하고 있어요.</div>}</section>;
}
