import { db } from '@/lib/db';
import { linkableTermIds, loadDictionary } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { loadBlocks } from '@/lib/server/episodes';
import { ApiError, invalid, ok } from '@/lib/server/http';
import { contextOf, findOccurrences } from '@/lib/server/manuscript';
import { run } from '@/lib/server/query';

// API-046 옛말 연결 후보 목록
export const GET = withAdmin(async (req, { episodeId }) => {
  const counts: Record<string, number> = { pending: 0, confirmed: 0, excluded: 0, needs_recheck: 0 };
  const status = new URL(req.url).searchParams.get('status');
  if (status && !Object.hasOwn(counts, status)) throw invalid({ status: '없는 연결 상태예요' });
  if (!(await run(db.from('episodes').select('id').eq('id', episodeId).maybeSingle()))) throw new ApiError('NOT_FOUND');
  const [links, blocks, dictionary, linkable] = await Promise.all([
    run<any[]>(db.from('term_links').select('*, terms(word)').eq('episode_id', episodeId)), loadBlocks(episodeId), loadDictionary(), linkableTermIds(),
  ]);
  const block = new Map<string, any>(blocks.map(b => [b.id, b]));
  const context = (blockId: string | null, start: number, length: number) => (blockId ? contextOf(block.get(blockId)?.text_content ?? '', start, length) : null);
  const occurrences = findOccurrences(blocks, dictionary);
  for (const l of links) counts[l.status]++;
  const order = (l: any) => (block.get(l.block_id)?.sort_order ?? 0) * 1e6 + l.start_pos;
  return ok({
    items: links.filter(l => !status || l.status === status).sort((a, b) => order(a) - order(b)).map(l => ({
      linkId: l.id, termId: l.term_id, word: l.terms.word, matchedText: l.matched_text, status: l.status, linkable: linkable.has(l.term_id),
      blockId: l.block_id, blockNumber: block.get(l.block_id)?.sort_order ?? null, start: l.start_pos, length: l.length, context: context(l.block_id, l.start_pos, l.length),
      occurrences: occurrences.filter(o => o.termId === l.term_id).map(o => ({ blockId: o.blockId, blockNumber: o.blockNumber, start: o.start, context: context(o.blockId, o.start, o.length) })),
    })),
    counts,
  });
});
