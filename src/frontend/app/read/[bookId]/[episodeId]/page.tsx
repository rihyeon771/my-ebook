import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Reader from '@/components/Reader';
import { books, getBook, getEpisodes } from '@/lib/data';

type Props = { params: Promise<{ bookId: string; episodeId: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => books.flatMap(b => getEpisodes(b).map(e => ({ bookId: String(b.id), episodeId: String(e.id) })));
export const metadata: Metadata = { title: '이야기 읽기' };

export default async function ReadPage({ params }: Props) {
  const { bookId, episodeId } = await params;
  const book = getBook(bookId);
  if (!book || !getEpisodes(book)[Number(episodeId) - 1]) notFound();
  return <div className="app"><Reader key={`${bookId}-${episodeId}`} bookId={book.id} episodeId={Number(episodeId)}/></div>;
}
