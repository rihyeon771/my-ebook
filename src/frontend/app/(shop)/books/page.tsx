import type { Metadata } from 'next';
import BookCatalog from '@/components/BookCatalog';
import { GRADES } from '@/lib/labels';
import { getMember } from '@/lib/server/auth';
import { listAllBooks, listThemes } from '@/lib/server/catalog';

export const metadata: Metadata = { title: '책 둘러보기' };

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ grade?: string; theme?: string }> }) {
  const [{ grade, theme }, books, themes] = await Promise.all([searchParams, getMember().then(listAllBooks), listThemes()]);
  const initialGrade = GRADES.find(([code]) => code === grade)?.[0] ?? '';
  const initialTheme = themes.find(t => t.code === theme)?.code ?? '';
  return <BookCatalog key={`${initialGrade}-${initialTheme}`} books={books} themes={themes} initialGrade={initialGrade} initialTheme={initialTheme}/>;
}
