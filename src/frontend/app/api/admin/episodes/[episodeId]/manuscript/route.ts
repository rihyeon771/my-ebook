import { db } from '@/lib/db';
import { audit, loadDictionary } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { loadBlocks } from '@/lib/server/episodes';
import { ApiError, invalid, ok } from '@/lib/server/http';
import { findOccurrences, parseManuscript } from '@/lib/server/manuscript';
import { countOf, run } from '@/lib/server/query';

const MAX_BYTES = 1024 * 1024;

async function readManuscript(req: Request) {
  const form = await req.formData().catch(() => { throw new ApiError('INVALID_BODY'); });
  const file = form.get('file');
  if (!(file instanceof File)) throw invalid({ file: '원고 파일을 골라 주세요' });
  if (!file.name.toLowerCase().endsWith('.md') || file.name.length > 255) throw invalid({ file: '.md 파일만 올릴 수 있어요' });
  if (file.size > MAX_BYTES) throw invalid({ file: '1MB 이하 파일만 올릴 수 있어요' });
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw invalid({ file: 'UTF-8로 저장한 파일만 올릴 수 있어요' });
  }
  const blocks = parseManuscript(text.replaceAll('\0', ''));
  if (!blocks.some(b => b.type === 'paragraph')) throw invalid({ file: '내용이 없는 파일이에요' });
  if (blocks.some(b => b.type === 'illustration' && b.marker.length > 300)) throw invalid({ file: '삽화 파일 이름이 너무 길어요' });
  return { blocks, fileName: file.name };
}

// API-039 원고 업로드. 문장이 같은 문단은 블록 ID를 유지해 옛말·도식 연결을 지킨다
// 원본 파일은 Storage 버킷 구성이 확정된 뒤 보관한다(manuscript_path는 비워 둔다)
export const POST = withAdmin(async (req, { episodeId }, admin) => {
  const episode = await run(db.from('episodes').select('reviewer').eq('id', episodeId).maybeSingle());
  if (!episode) throw new ApiError('NOT_FOUND');
  const { blocks, fileName } = await readManuscript(req);
  const [oldBlocks, illustrations] = await Promise.all([
    loadBlocks(episodeId),
    run<{ id: string; file_name: string }[]>(db.from('illustrations').select('id, file_name').eq('episode_id', episodeId)),
  ]);

  const reusable = new Map<string, string[]>();
  for (const b of oldBlocks) {
    const key = b.text_hash ?? b.marker;
    reusable.set(key, [...(reusable.get(key) ?? []), b.id]);
  }
  let kept = 0;
  const payload = blocks.map(b => {
    const id = reusable.get(b.type === 'paragraph' ? b.hash : b.marker)?.shift() ?? null;
    if (id) kept++;
    return b.type === 'paragraph'
      ? { id, type: b.type, text: b.text, hash: b.hash }
      : { id, type: b.type, marker: b.marker, illustrationId: illustrations.find(i => i.file_name === b.fileName)?.id ?? null };
  });
  await run(db.rpc('replace_episode_blocks', { p_episode_id: episodeId, p_blocks: payload, p_path: null, p_file_name: fileName }));

  // 옛말마다 첫 등장 위치를 후보로 만든다. 이미 연결(제외 포함)이 있는 옛말은 건너뛴다
  const [newBlocks, dictionary, links] = await Promise.all([
    loadBlocks(episodeId), loadDictionary(), run<any[]>(db.from('term_links').select('term_id, status').eq('episode_id', episodeId)),
  ]);
  const linked = new Map(links.map(l => [l.term_id, l.status]));
  const found = new Map(findOccurrences(newBlocks, dictionary).reverse().map(o => [o.termId, o]));
  const candidates = [...found.values()].filter(o => !linked.has(o.termId));
  if (candidates.length) {
    await run(db.from('term_links').insert(candidates.map(o => ({ episode_id: episodeId, term_id: o.termId, block_id: o.blockId, start_pos: o.start, length: o.length, matched_text: o.matchedText }))));
  }
  const diagramsNeedsRecheck = await countOf(db.from('diagram_links').select('*', { count: 'exact', head: true }).eq('episode_id', episodeId).eq('status', 'needs_recheck'));
  await audit(admin, 'episode.manuscript', 'episode', episodeId, { fileName, blockCount: blocks.length, keptBlockCount: kept });
  return ok({
    episodeId, blockCount: blocks.length, keptBlockCount: kept, newBlockCount: blocks.length - kept,
    illustrationWarnings: newBlocks.filter(b => b.type === 'illustration' && !b.illustration_id).map(b => ({ marker: b.marker, reason: 'missing_file' })),
    termCandidates: {
      created: candidates.length, needsRecheck: links.filter(l => l.status === 'needs_recheck').length,
      skippedExcluded: [...found.keys()].filter(id => linked.get(id) === 'excluded').length,
    },
    diagramLinksNeedsRecheck: diagramsNeedsRecheck, reviewCleared: episode.reviewer !== null,
  });
});
