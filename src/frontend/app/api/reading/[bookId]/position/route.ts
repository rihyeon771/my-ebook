import { db } from '@/lib/db';
import { withMember } from '@/lib/server/auth';
import { requireOwned } from '@/lib/server/books';
import { loadBlockIds } from '@/lib/server/episodes';
import { invalid, isUuid, kst, ok, readBody } from '@/lib/server/http';
import { run } from '@/lib/server/query';

const loadPosition = (userId: string, bookId: string) =>
  run(db.from('reading_positions').select('episode_id, block_ref, saved_at').eq('user_id', userId).eq('book_id', bookId).maybeSingle());

// API-021 마지막 읽은 위치. 사라진 편·블록은 가장 가까운 처음 위치로 보정한다
export const GET = withMember(async (_req, { bookId }, member) => {
  await requireOwned(member, bookId);
  const position = await loadPosition(member.id, bookId);
  if (!position) return ok(null);
  let episodeId: string | null = position.episode_id;
  let blockId: string | null = position.block_ref;
  if (!episodeId) {
    const first = await run(db.from('episodes').select('id').eq('book_id', bookId).order('sort_order').limit(1).maybeSingle());
    episodeId = first?.id ?? null;
    blockId = null;
  } else if (blockId && !(await loadBlockIds(episodeId)).includes(blockId)) {
    blockId = null;
  }
  return ok({ bookId, episodeId, blockId, savedAt: kst(position.saved_at), adjusted: episodeId !== position.episode_id || blockId !== position.block_ref });
});

// API-022 읽은 위치 저장
export const PUT = withMember(async (req, { bookId }, member) => {
  await requireOwned(member, bookId);
  const { episodeId, blockId, savedAt } = await readBody(req);
  const fields: Record<string, string> = {};
  if (!isUuid(episodeId)) fields.episodeId = '편을 확인해 주세요';
  if (typeof blockId !== 'string' || !blockId || blockId.length > 50) fields.blockId = '읽은 위치를 확인해 주세요';
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) fields.savedAt = '시각을 확인해 주세요';
  if (!fields.episodeId && !(await run(db.from('episodes').select('id').eq('id', episodeId as string).eq('book_id', bookId).maybeSingle()))) fields.episodeId = '이 책의 편이 아니에요';
  if (Object.keys(fields).length) throw invalid(fields);
  const applied = await run<boolean>(db.rpc('save_reading_position', {
    p_user_id: member.id, p_book_id: bookId, p_episode_id: episodeId, p_block_ref: blockId, p_saved_at: new Date(savedAt as string).toISOString(),
  }));
  const current = await loadPosition(member.id, bookId);
  return ok({ applied, current: { episodeId: current.episode_id, blockId: current.block_ref, savedAt: kst(current.saved_at) } });
});
