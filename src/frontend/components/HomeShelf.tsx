'use client';
import Link from 'next/link';
import { useState } from 'react';
import { books, GRADES } from '@/lib/data';
import Icon from './Icon';
import { BookCard } from './ui';

export default function HomeShelf() {
  const [grade, setGrade] = useState<string>('전체');
  return <section className="wrap shelf-section"><div className="section-heading"><div><div className="kicker">STORIES FOR YOU</div><h2>학년에 맞는 이야기 <span className="heading-flower">✳</span></h2><p>아이의 속도에 맞춰, 한 편씩 즐겁게 읽어요.</p></div><Link className="text-link" href="/books">전체 보기 <Icon name="arrow" size={17}/></Link></div><div className="shelf-tabs">{GRADES.map(g => <button key={g} onClick={() => setGrade(g)} className={grade === g ? 'active' : ''}>{g}</button>)}</div><div className="book-grid">{books.filter(b => grade === '전체' || b.grade === grade).map(b => <BookCard key={b.id} book={b}/>)}</div></section>;
}
