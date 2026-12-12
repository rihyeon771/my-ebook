import { db } from '@/lib/db';
import { audit } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { loadEpisodeBody } from '@/lib/server/episodes';
import { ApiError, invalid, kst, ok, readBody } from '@/lib/server/http';
import { FK_VIOLATION, isDbCode, run } from '@/lib/server/query';

async function loadEpisode(id: string) {
  const episode = await run(db.from('episodes').select('*, books!episodes_book_id_fkey(status, preview_episode_id)').eq('id', id).maybeSingle());
  if (!episode) throw new ApiError('NOT_FOUND');
  return episode;
}

// API-035 편 상세·원고 미리보기
export const GET = withAdmin(async (_req, { episodeId }) => {
  const e = await loadEpisode(episodeId);
  const body = await loadEpisodeBody(episodeId, false);
  return ok({
    episodeId, bookId: e.book_id, order: e.sort_order, title: e.title, isTextbook: e.is_textbook, isPreview: e.books.preview_episode_id === episodeId,
    manuscript: body.rawBlocks.length ? { fileName: e.manuscript_file_name, uploadedAt: kst(e.manuscript_uploaded_at), blockCount: body.rawBlocks.length } : null,
    reviewer: e.reviewer, reviewedAt: e.reviewed_at,
    blocks: body.blocks, termLinks: body.termLinks, terms: body.terms,
    diagramLinks: body.diagramLinks.map(l => ({ linkId: l.id, diagramId: l.diagrams.id, kind: l.diagrams.kind, afterBlockId: l.after_block_id, status: l.status })),
    illustrationWarnings: body.rawBlocks.filter(b => b.type === 'illustration' && !b.illustration_id).map(b => ({ marker: b.marker, reason: 'missing_file' })),
  });
});

// API-036 편 정보·검수 정보 수정
export const PATCH = withAdmin(async (req, { episodeId }, admin) => {
  const body = await readBody(req);
  const e = await loadEpisode(episodeId);
  const fields: Record<string, string> = {};
  const columns: Record<string, unknown> = {};
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 100) fields.title = '편 제목을 1~100자로 적어 주세요';
    else columns.title = body.title.trim();
  }
  if (body.isTextbook !== undefined) {
    if (typeof body.isTextbook !== 'boolean') fields.isTextbook = '교과서 수록 여부를 확인해 주세요';
    else columns.is_textbook = body.isTextbook;
  }
  if (body.reviewer !== undefined) {
    if (body.reviewer !== null && (typeof body.reviewer !== 'string' || body.reviewer.trim().length > 50)) fields.reviewer = '검수자 이름을 50자 안으로 적어 주세요';
    else columns.reviewer = (body.reviewer as string | null)?.trim() || null;
  }
  if (body.reviewedAt !== undefined) {
    const date = body.reviewedAt || null;
    const valid = date === null || (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date));
    if (!valid) fields.reviewedAt = '검수일을 YYYY-MM-DD로 적어 주세요';
    else columns.reviewed_at = date;
  }
  // 검수자를 비우면 검수일도 함께 비운다
  if (columns.reviewer === null && body.reviewedAt === undefined) columns.reviewed_at = null;
  const next = { ...e, ...columns };
  if (!fields.reviewer && !fields.reviewedAt && !next.reviewer !== !next.reviewed_at) fields.reviewedAt = '검수자와 검수일을 함께 적어 주세요';
  if (Object.keys(fields).length) throw invalid(fields);
  if (Object.keys(columns).length) {
    await run(db.from('episodes').update(columns).eq('id', episodeId));
    await audit(admin, 'episode.update', 'episode', episodeId, { before: Object.fromEntries(Object.keys(columns).map(k => [k, e[k]])), after: columns });
  }
  return ok({ episodeId, bookId: e.book_id, order: e.sort_order, title: next.title, isTextbook: next.is_textbook, hasManuscript: e.manuscript_uploaded_at !== null, reviewer: next.reviewer, reviewedAt: next.reviewed_at });
});

// API-037 편 삭제
export const DELETE = withAdmin(async (req, { episodeId }, admin) => {
  const e = await loadEpisode(episodeId);
  const isPreview = () => new ApiError('IN_USE', undefined, '미리보기 편을 먼저 바꿔 주세요');
  if (e.books.preview_episode_id === episodeId) throw isPreview();
  if (e.books.status === 'on_sale' && new URL(req.url).searchParams.get('confirm') !== 'true') throw new ApiError('PUBLISH_NEEDS_CONFIRM', undefined, '구매자의 진행률이 바뀔 수 있어요');
  try {
    await run(db.from('episodes').delete().eq('id', episodeId));
  } catch (err) {
    throw isDbCode(err, FK_VIOLATION) ? isPreview() : err;
  }
  // 남은 편의 순서를 1부터 다시 매긴다
  const rest = await run<{ id: string }[]>(db.from('episodes').select('id').eq('book_id', e.book_id).order('sort_order'));
  if (rest.length) await run(db.rpc('reorder_episodes', { p_book_id: e.book_id, p_episode_ids: rest.map(r => r.id) }));
  await audit(admin, 'episode.delete', 'episode', episodeId, { bookId: e.book_id, title: e.title });
  return ok({ episodeId, deleted: true });
});
