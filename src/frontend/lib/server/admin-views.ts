import 'server-only';
import { db } from '@/lib/db';
import type { AdminBookSummary, AdminEpisode, Candidates } from '@/lib/types';
import { hasManuscript, linkableTermIds, loadDictionary, loadFullBooks, publishCheck } from './admin';
import { loadBlocks, loadEpisodeBody } from './episodes';
import { ApiError, invalid, kst } from './http';
import { contextOf, findOccurrences } from './manuscript';
import { countOf, run } from './query';

// 관리자 조회. 호출하는 쪽(withAdmin, requireAdmin)이 권한을 먼저 확인한다

// 책이 수십 권을 넘지 않으므로 읽은 뒤 거른다
export async function listAdminBooks(status?: string | null, search = ''): Promise<AdminBookSummary[]> {
  const [books, linkable] = await Promise.all([loadFullBooks(status ? { status } : {}), linkableTermIds()]);
  return books.filter(b => b.title.toLowerCase().includes(search.trim().toLowerCase())).map(b => ({
    bookId: b.id, title: b.title, episodeCount: b.episodes.length, status: b.status, price: b.price,
    needsAttention: b.status === 'on_sale' && publishCheck(b, linkable).result === 'blocked',
    missingManuscriptCount: b.episodes.filter((e: any) => !hasManuscript(e)).length, updatedAt: kst(b.updated_at),
  }));
}

// 출시 체크리스트. 편 기준 지표는 판매중 책의 편만 센다
export async function getLaunchChecklist() {
  const [books, linkable, reviewedTerms] = await Promise.all([
    loadFullBooks({ status: 'on_sale' }), linkableTermIds(),
    countOf(db.from('terms').select('*', { count: 'exact', head: true }).eq('review_status', 'reviewed')),
  ]);
  const episodes: any[] = books.flatMap(b => b.episodes);
  const item = (key: string, label: string, value: number, target: number, comparison: 'gte' | 'lte', reqId: string) =>
    ({ key, label, value, target, comparison, met: comparison === 'gte' ? value >= target : value <= target, reqId });
  return {
    items: [
      item('on_sale_books', '판매중 책 수', books.length, 3, 'gte', 'REQ-029'),
      item('reviewed_terms', '검수완료 옛말 수', reviewedTerms, 200, 'gte', 'REQ-030'),
      item('episodes_under_3_diagrams', '도식 3개 미만 편 수', episodes.filter(e => e.diagram_links.filter((l: any) => l.status === 'ok').length < 3).length, 0, 'lte', 'REQ-031'),
      item('episodes_without_review', '검수 정보 없는 편 수', episodes.filter(e => !e.reviewer || !e.reviewed_at).length, 0, 'lte', 'REQ-032'),
    ],
    needsAttention: books.flatMap(b => {
      const blockedChecks = publishCheck(b, linkable).checks.filter(c => c.level === 'block' && !c.passed).map(c => c.checkId);
      return blockedChecks.length ? [{ bookId: b.id, title: b.title, blockedChecks }] : [];
    }),
  };
}

export async function loadEpisode(id: string) {
  const episode = await run(db.from('episodes').select('*, books!episodes_book_id_fkey(title, status, preview_episode_id)').eq('id', id).maybeSingle());
  if (!episode) throw new ApiError('NOT_FOUND');
  return episode;
}

// 편 편집 화면
export async function getAdminEpisode(episodeId: string): Promise<AdminEpisode> {
  const e = await loadEpisode(episodeId);
  const body = await loadEpisodeBody(episodeId, false);
  return {
    episodeId, bookId: e.book_id, order: e.sort_order, bookTitle: e.books.title, title: e.title, isTextbook: e.is_textbook, isPreview: e.books.preview_episode_id === episodeId,
    manuscript: body.rawBlocks.length ? { fileName: e.manuscript_file_name, uploadedAt: kst(e.manuscript_uploaded_at), blockCount: body.rawBlocks.length } : null,
    reviewer: e.reviewer, reviewedAt: e.reviewed_at,
    blocks: body.blocks, termLinks: body.termLinks, terms: body.terms,
    diagramLinks: body.diagramLinks.map(l => ({ linkId: l.id, diagramId: l.diagrams.id, kind: l.diagrams.kind, title: l.diagrams.title, afterBlockId: l.after_block_id, status: l.status })),
    illustrationWarnings: body.rawBlocks.filter(b => b.type === 'illustration' && !b.illustration_id).map(b => ({ marker: b.marker, reason: 'missing_file' })),
  };
}

// 옛말 연결 후보
export async function getCandidates(episodeId: string, status: string | null = null): Promise<Candidates> {
  const counts: Record<string, number> = { pending: 0, confirmed: 0, excluded: 0, needs_recheck: 0 };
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
  return {
    items: links.filter(l => !status || l.status === status).sort((a, b) => order(a) - order(b)).map(l => ({
      linkId: l.id, termId: l.term_id, word: l.terms.word, matchedText: l.matched_text, status: l.status, linkable: linkable.has(l.term_id),
      blockId: l.block_id, blockNumber: block.get(l.block_id)?.sort_order ?? null, start: l.start_pos, length: l.length, context: context(l.block_id, l.start_pos, l.length),
      occurrences: occurrences.filter(o => o.termId === l.term_id).map(o => ({ blockId: o.blockId, blockNumber: o.blockNumber, start: o.start, context: context(o.blockId, o.start, o.length) })),
    })),
    counts,
  };
}
