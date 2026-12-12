import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Reader from '@/components/Reader';
import { getMember } from '@/lib/server/auth';
import { getBookDetail, getEpisodeContent } from '@/lib/server/catalog';
import { loadSettings } from '@/lib/server/episodes';
import { ApiError } from '@/lib/server/http';
import { orNotFound } from '@/lib/server/page';

export const metadata: Metadata = { title: '이야기 읽기' };

export default async function ReadPage({ params }: { params: Promise<{ bookId: string; episodeId: string }> }) {
  const { bookId, episodeId } = await params;
  const member = await getMember();
  const [content, settings] = await Promise.all([
    orNotFound([bookId, episodeId], () => getEpisodeContent(bookId, episodeId, member).catch(e => {
      // 권한이 없으면 본문 없이 안내 화면을 보여준다
      if (e instanceof ApiError && (e.code === 'UNAUTHORIZED' || e.code === 'PURCHASE_REQUIRED')) return null;
      throw e;
    })),
    member ? loadSettings(member.id) : null,
  ]);
  if (content) {
    const { book, episode, toc } = content;
    return <div className="app"><Reader key={episodeId} book={book} episode={episode} toc={toc} content={content} settings={settings}/></div>;
  }
  const book = await orNotFound([bookId], () => getBookDetail(bookId, member));
  const episode = book.episodes.find(e => e.episodeId === episodeId);
  if (!episode) notFound();
  const toc = book.episodes.map(e => ({ ...e, locked: !e.isPreview, completed: false }));
  return <div className="app"><Reader key={episodeId} book={book} episode={episode} toc={toc} content={null} settings={settings}/></div>;
}
