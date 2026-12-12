'use client';
import { useState } from 'react';
import { books, GRADES, THEMES } from '@/lib/data';
import Icon from './Icon';
import { BookCard } from './ui';

export default function BookCatalog({ initialGrade, initialTheme }: { initialGrade: string; initialTheme: string }) {
  const [grade, setGrade] = useState(initialGrade);
  const [theme, setTheme] = useState(initialTheme);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('추천순');
  const reset = () => { setGrade('전체'); setTheme('전체'); setSearch(''); };
  const filtered = books.filter(b => (grade === '전체' || b.grade === grade) && (theme === '전체' || b.themes.includes(theme)) && b.title.includes(search.trim()));
  if (sort === '최신순') filtered.sort((a, b) => b.id - a.id);
  if (sort === '가격 낮은순') filtered.sort((a, b) => a.price - b.price);
  return <main className="wrap inner-page"><div className="breadcrumb">홈 <Icon name="chevron" size={14}/> 책 둘러보기</div><div className="page-title"><div><div className="kicker">OUR STORY COLLECTION</div><h1>책 둘러보기</h1><p>아이와 함께 읽고 싶은 우리 이야기를 찾아보세요.</p></div><span className="page-ornament">이야기<br/>한 권</span></div><div className="catalog-layout"><aside className="filters"><div className="filter-heading"><strong>이야기 고르기</strong><button onClick={reset}>초기화</button></div><div className="filter-group"><h3>학년 수준</h3>{GRADES.map(g => <label key={g}><input type="radio" name="grade" checked={grade === g} onChange={() => setGrade(g)}/>{g}</label>)}</div><div className="filter-group"><h3>이야기 주제</h3>{THEMES.map(t => <label key={t}><input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)}/>{t}</label>)}</div></aside><div className="catalog-results"><div className="catalog-toolbar"><span>모두 <strong>{filtered.length}</strong>권의 이야기가 있어요</span><div className="catalog-search"><Icon name="search" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="책 제목 검색" aria-label="책 제목 검색"/></div><select aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}><option>추천순</option><option>최신순</option><option>가격 낮은순</option></select></div><div className="book-grid catalog-grid">{filtered.map(b => <BookCard key={b.id} book={b}/>)}</div>{filtered.length === 0 && <div className="empty-state">조건에 맞는 책이 없어요.<button className="text-link" onClick={reset}>필터 초기화</button></div>}</div></div></main>;
}
