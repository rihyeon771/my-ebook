import type { Metadata } from 'next';
import BookCatalog from '@/components/BookCatalog';
import { GRADES, THEMES } from '@/lib/data';

export const metadata: Metadata = { title: '책 둘러보기' };

const pick = (value: unknown, options: readonly string[]) => (typeof value === 'string' && options.includes(value) ? value : '전체');

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ grade?: string; theme?: string }> }) {
  const { grade, theme } = await searchParams;
  const initialGrade = pick(grade, GRADES);
  const initialTheme = pick(theme, THEMES);
  return <BookCatalog key={`${initialGrade}-${initialTheme}`} initialGrade={initialGrade} initialTheme={initialTheme}/>;
}
