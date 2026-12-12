import { notFound } from 'next/navigation';
import BookManager from '@/components/BookManager';
import { books, getBook } from '@/lib/data';

export const dynamicParams = false;
export const generateStaticParams = () => books.map(b => ({ bookId: String(b.id) }));

export default async function AdminBookPage({ params }: { params: Promise<{ bookId: string }> }) {
  const book = getBook((await params).bookId);
  if (!book) notFound();
  return <BookManager bookId={book.id}/>;
}
