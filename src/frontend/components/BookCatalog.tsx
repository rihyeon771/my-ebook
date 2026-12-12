'use client';
import { useState } from 'react';
import { GRADES } from '@/lib/labels';
import type { BookSummary, Theme } from '@/lib/types';
import Icon from './Icon';
import { BookCard } from './ui';

export default function BookCatalog({ books, themes, initialGrade, initialTheme }: { books: BookSummary[]; themes: Theme[]; initialGrade: string; initialTheme: string }) {
  const [grade, setGrade] = useState(initialGrade);
  const [theme, setTheme] = useState(initialTheme);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('최신순');
  const reset = () => { setGrade(''); setTheme(''); setSearch(''); };
  const filtered = books.filter(b => (!grade || b.grade === grade) && (!theme || b.themes.some(t => t.code === theme)) && b.title.includes(search.trim()));
  // 받은 순서가 최신순이다
  if (sort === '가격 낮은순') filtered.sort((a, b) => a.price - b.price);
  if (sort === '가격 높은순') filtered.sort((a, b) => b.price - a.price);
  return <main className="wrap inner-page"><div className="breadcrumb">홈 <Icon name="chevron" size={14}/> 책 둘러보기</div><div className="page-title"><div><div className="kicker">OUR STORY COLLECTION</div><h1>책 둘러보기</h1><p>아이와 함께 읽고 싶은 우리 이야기를 찾아보세요.</p></div><span className="page-ornament">이야기<br/>한 권</span></div><div className="catalog-layout"><aside className="filters"><div className="filter-heading"><strong>이야기 고르기</strong><button onClick={reset}>초기화</button></div><div className="filter-group"><h3>학년 수준</h3>{[['', '전체'], ...GRADES].map(([code, label]) => <label key={code}><input type="radio" name="grade" checked={grade === code} onChange={() => setGrade(code)}/>{label}</label>)}</div><div className="filter-group"><h3>이야기 주제</h3>{[{ code: '', label: '전체' }, ...themes].map(t => <label key={t.code}><input type="radio" name="theme" checked={theme === t.code} onChange={() => setTheme(t.code)}/>{t.label}</label>)}</div></aside><div className="catalog-results"><div className="catalog-toolbar"><span>모두 <strong>{filtered.length}</strong>권의 이야기가 있어요</span><div className="catalog-search"><Icon name="search" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="책 제목 검색" aria-label="책 제목 검색"/></div><select aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}><option>최신순</option><option>가격 낮은순</option><option>가격 높은순</option></select></div><div className="book-grid catalog-grid">{filtered.map(b => <BookCard key={b.bookId} book={b}/>)}</div>{filtered.length === 0 && <div className="empty-state">조건에 맞는 책이 없어요.<button className="text-link" onClick={reset}>필터 초기화</button></div>}</div></div></main>;
}
