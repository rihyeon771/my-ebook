import { db } from '@/lib/db';
import { linkableTermIds, loadFullBooks, publishCheck } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { ok } from '@/lib/server/http';
import { countOf } from '@/lib/server/query';

// API-056 출시 체크리스트. 편 기준 지표는 판매중 책의 편만 센다
export const GET = withAdmin(async () => {
  const [books, linkable, reviewedTerms] = await Promise.all([
    loadFullBooks({ status: 'on_sale' }), linkableTermIds(),
    countOf(db.from('terms').select('*', { count: 'exact', head: true }).eq('review_status', 'reviewed')),
  ]);
  const episodes: any[] = books.flatMap(b => b.episodes);
  const item = (key: string, label: string, value: number, target: number, comparison: 'gte' | 'lte', reqId: string) =>
    ({ key, label, value, target, comparison, met: comparison === 'gte' ? value >= target : value <= target, reqId });
  return ok({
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
  });
});
