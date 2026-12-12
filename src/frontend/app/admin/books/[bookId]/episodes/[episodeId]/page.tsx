import { notFound } from 'next/navigation';
import EpisodeEditor from '@/components/EpisodeEditor';
import { books, getBook, getEpisodes } from '@/lib/data';

export const dynamicParams = false;
export const generateStaticParams = () => books.flatMap(b => getEpisodes(b).map(e => ({ bookId: String(b.id), episodeId: String(e.id) })));

export default async function AdminEpisodePage({ params }: { params: Promise<{ bookId: string; episodeId: string }> }) {
  const { bookId, episodeId } = await params;
  const book = getBook(bookId);
  if (!book || !getEpisodes(book)[Number(episodeId) - 1]) notFound();
  return <EpisodeEditor key={`${bookId}-${episodeId}`} bookId={book.id} episodeId={Number(episodeId)}/>;
}
