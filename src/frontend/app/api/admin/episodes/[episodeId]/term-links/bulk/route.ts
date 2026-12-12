import { db } from '@/lib/db';
import { audit, linkableTermIds } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { ApiError, invalid, isUuid, ok, readBody } from '@/lib/server/http';
import { isDbCode, run, UNIQUE_VIOLATION } from '@/lib/server/query';

// API-048 연결 후보 일괄 확정·제외. 처리할 수 없는 건은 건너뛰고 사유를 돌려준다
export const POST = withAdmin(async (req, { episodeId }, admin) => {
  const { action, linkIds, scope } = await readBody(req);
  if (action !== 'confirm' && action !== 'exclude') throw invalid({ action: '확정 또는 제외를 골라 주세요' });
  if (linkIds !== undefined ? !Array.isArray(linkIds) || !linkIds.length || !linkIds.every(isUuid) : scope !== 'all_pending') throw invalid({ linkIds: '처리할 후보를 골라 주세요' });
  if (!(await run(db.from('episodes').select('id').eq('id', episodeId).maybeSingle()))) throw new ApiError('NOT_FOUND');

  const all = await run<any[]>(db.from('term_links').select('id, term_id, block_id, status').eq('episode_id', episodeId));
  const wanted = linkIds ? new Set(linkIds as string[]) : null;
  const targets = all.filter(l => (wanted ? wanted.has(l.id) : l.status === 'pending'));
  if (wanted && targets.length !== wanted.size) throw invalid({ linkIds: '이 편의 후보가 아닌 것이 있어요' });

  const linkable = action === 'confirm' ? await linkableTermIds() : null;
  const status = action === 'confirm' ? 'confirmed' : 'excluded';
  const skipped: { linkId: string; reason: string }[] = [];
  const processed: string[] = [];
  for (const l of targets) {
    if (!l.block_id) skipped.push({ linkId: l.id, reason: 'position_missing' });
    else if (linkable && !linkable.has(l.term_id)) skipped.push({ linkId: l.id, reason: 'term_not_linkable' });
    else {
      try {
        await run(db.from('term_links').update({ status, decided_by: admin.id, decided_at: new Date().toISOString() }).eq('id', l.id));
        processed.push(l.id);
      } catch (e) {
        if (!isDbCode(e, UNIQUE_VIOLATION)) throw e;
        skipped.push({ linkId: l.id, reason: 'duplicated' });
      }
    }
  }
  if (processed.length) await audit(admin, `term_link.bulk_${action}`, 'episode', episodeId, { linkIds: processed });
  return ok({ processed: processed.length, skipped });
});
