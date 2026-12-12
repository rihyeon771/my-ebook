import { db } from '@/lib/db';
import { audit, linkableTermIds, loadDictionary } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { loadBlocks } from '@/lib/server/episodes';
import { ApiError, invalid, ok, readBody } from '@/lib/server/http';
import { findOccurrences } from '@/lib/server/manuscript';
import { isDbCode, run, UNIQUE_VIOLATION } from '@/lib/server/query';

// API-047 연결 후보 확정·제외·되돌리기·위치 변경
export const PATCH = withAdmin(async (req, { linkId }, admin) => {
  const { action, occurrenceIndex } = await readBody(req);
  const link = await run(db.from('term_links').select('*').eq('id', linkId).maybeSingle());
  if (!link) throw new ApiError('NOT_FOUND');
  const decided = { decided_by: admin.id, decided_at: new Date().toISOString() };
  let change: Record<string, unknown>;

  if (action === 'move') {
    const places = findOccurrences(await loadBlocks(link.episode_id), await loadDictionary()).filter(o => o.termId === link.term_id);
    const to = Number.isInteger(occurrenceIndex) ? places[occurrenceIndex as number] : undefined;
    if (!to) throw invalid({ occurrenceIndex: '본문에 없는 위치예요' });
    change = { block_id: to.blockId, start_pos: to.start, length: to.length, matched_text: to.matchedText, status: link.status === 'needs_recheck' ? 'pending' : link.status };
  } else if (action === 'exclude' && !link.block_id) {
    // 원고에서 사라진 연결은 제외로 남길 위치가 없으므로 지운다
    await run(db.from('term_links').delete().eq('id', linkId));
    await audit(admin, 'term_link.exclude', 'term_link', linkId, { deleted: true });
    return ok({ linkId, status: 'excluded', blockId: null, start: link.start_pos, length: link.length });
  } else if (action === 'confirm' || action === 'exclude' || action === 'reset') {
    if (!link.block_id) throw invalid({ action: '본문에서 위치를 먼저 골라 주세요' });
    if (action === 'confirm' && !(await linkableTermIds()).has(link.term_id)) throw new ApiError('VALIDATION_ERROR', { termId: link.term_id }, '사전에서 4단을 채워 주세요');
    change = action === 'reset' ? { status: 'pending', decided_by: null, decided_at: null } : { status: action === 'confirm' ? 'confirmed' : 'excluded', ...decided };
  } else {
    throw invalid({ action: '없는 동작이에요' });
  }
  try {
    const row = await run(db.from('term_links').update(change).eq('id', linkId).select().single());
    await audit(admin, `term_link.${action}`, 'term_link', linkId, { before: link.status, after: row.status });
    return ok({ linkId, status: row.status, blockId: row.block_id, start: row.start_pos, length: row.length });
  } catch (e) {
    throw isDbCode(e, UNIQUE_VIOLATION) ? new ApiError('DUPLICATED', undefined, '이 편에 이미 연결된 옛말이에요') : e;
  }
});
