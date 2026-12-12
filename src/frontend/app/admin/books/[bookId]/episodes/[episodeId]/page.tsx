import { notFound } from 'next/navigation';
import EpisodeEditor from '@/components/EpisodeEditor';
import { getAdminEpisode, getCandidates } from '@/lib/server/admin-views';
import { requireAdmin } from '@/lib/server/auth';
import { orNotFound } from '@/lib/server/page';

export default async function AdminEpisodePage({ params }: { params: Promise<{ bookId: string; episodeId: string }> }) {
  const { bookId, episodeId } = await params;
  await requireAdmin('/admin/books');
  const [episode, candidates] = await orNotFound([bookId, episodeId], () => Promise.all([getAdminEpisode(episodeId), getCandidates(episodeId)]));
  if (episode.bookId !== bookId) notFound();
  return <EpisodeEditor key={episodeId} episode={episode} candidates={candidates}/>;
}
