import 'server-only';
import { db } from '@/lib/db';
import type { Member } from './auth';
import { byOrder, coverUrl, EPISODES } from './books';
import { KIND_LABEL } from './episodes';
import { ApiError, kst } from './http';
import { countOf, run } from './query';
import type { Dictionary } from './manuscript';

export const audit = (admin: Member, action: string, targetType: string, targetId: string, changes: object = {}) =>
  run(db.from('admin_audit_logs').insert({ admin_id: admin.id, action, target_type: targetType, target_id: targetId, changes }));

const FULL_BOOK = `*, book_themes(theme_code), ${EPISODES}(id, title, sort_order, is_textbook, manuscript_uploaded_at, reviewer, reviewed_at,
  episode_blocks(count), term_links(id, status, terms(id, word, review_status)), diagram_links(id, status, diagrams(id, kind, alt)))`;

// 판매 시작 검사와 책 편집 화면에 필요한 정보를 한 번에 읽는다
export async function loadFullBooks(filter: { id?: string; status?: string } = {}): Promise<any[]> {
  let query = db.from('books').select(FULL_BOOK).order('updated_at', { ascending: false });
  if (filter.id) query = query.eq('id', filter.id);
  if (filter.status) query = query.eq('status', filter.status);
  const books = await run<any[]>(query);
  for (const b of books) b.episodes.sort(byOrder);
  return books;
}
export async function loadFullBook(id: string) {
  const [book] = await loadFullBooks({ id });
  if (!book) throw new ApiError('NOT_FOUND');
  return book;
}

export const hasManuscript = (e: any) => e.manuscript_uploaded_at !== null || (e.episode_blocks[0]?.count ?? 0) > 0;
const okDiagrams = (e: any): any[] => e.diagram_links.filter((l: any) => l.status === 'ok').map((l: any) => l.diagrams);

export async function linkableTermIds(): Promise<Set<string>> {
  const rows = await fetchAll<{ term_id: string }>((from, to) => db.from('v_terms_linkable').select('term_id').eq('linkable', true).order('term_id').range(from, to));
  return new Set(rows.map(r => r.term_id));
}

// Supabase REST는 한 번에 최대 1,000행만 준다
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<any>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const part = await run<T[]>(page(rows.length, rows.length + 999));
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}

export async function loadDictionary(): Promise<Dictionary> {
  const terms = await fetchAll<any>((from, to) => db.from('terms').select('id, word, term_aliases(alias)').order('id').range(from, to));
  return terms.map(t => ({ termId: t.id, words: [...new Set<string>([t.word, ...t.term_aliases.map((a: any) => a.alias)])] }));
}

// 판매 시작 검사 9개 항목(기능명세서 F-025)
export function publishCheck(book: any, linkable: Set<string>) {
  const episodes: any[] = book.episodes;
  const perEpisode = (detail: (e: any) => string | null) => episodes.flatMap(e => {
    const text = detail(e);
    return text ? [{ episodeId: e.id, episodeTitle: e.title, detail: text }] : [];
  });
  const confirmedTerms = [...new Map<string, any>(episodes.flatMap(e => e.term_links).filter(l => l.status === 'confirmed').map(l => [l.terms.id, l.terms])).values()];
  const missing = [
    [!book.description?.trim(), '소개'], [!book.cover_path, '표지'], [!book.book_themes.length, '주제'], [!book.grade, '학년 수준'],
  ].filter(([empty]) => empty).map(([, name]) => ({ detail: `${name}이(가) 없어요` }));

  const check = (checkId: string, level: 'block' | 'warn', items: object[]) => ({ checkId, level, passed: items.length === 0, items });
  const checks = [
    check('required_info', 'block', missing),
    check('preview_episode', 'block', book.preview_episode_id ? [] : [{ detail: '미리보기 편이 지정되지 않았어요' }]),
    check('episode_count', 'warn', episodes.length >= 6 && episodes.length <= 8 ? [] : [{ detail: `${episodes.length}편이에요. 6~8편이 기준이에요` }]),
    // 편이 하나도 없으면 원고도 없는 것이다
    check('manuscript', 'block', episodes.length ? perEpisode(e => (hasManuscript(e) ? null : '원고가 없어요')) : [{ detail: '편이 없어요' }]),
    check('diagram_alt', 'block', perEpisode(e => (okDiagrams(e).some(d => !d.alt.trim()) ? '대체 텍스트가 없는 도식이 있어요' : null))),
    check('diagrams_per_episode', 'warn', perEpisode(e => {
      const kinds = okDiagrams(e).map(d => d.kind);
      const absent = Object.keys(KIND_LABEL).filter(k => !kinds.includes(k)).map(k => KIND_LABEL[k]);
      return kinds.length >= 3 && !absent.length ? null : `도식 ${kinds.length}개${absent.length ? `, ${absent.join('·')} 없음` : ''}`;
    })),
    check('term_links', 'block', [
      ...perEpisode(e => {
        const n = e.term_links.filter((l: any) => l.status === 'needs_recheck').length;
        return n ? `재확인이 필요한 옛말 연결 ${n}건` : null;
      }),
      ...confirmedTerms.filter(t => !linkable.has(t.id)).map(t => ({ termId: t.id, word: t.word, detail: '4단이 덜 채워졌어요' })),
    ]),
    check('term_review', 'warn', confirmedTerms.filter(t => t.review_status !== 'reviewed').map(t => ({ termId: t.id, word: t.word, detail: '작성중' }))),
    check('episode_review', 'warn', perEpisode(e => (e.reviewer && e.reviewed_at ? null : '검수 정보가 없어요'))),
  ];
  const failed = checks.filter(c => !c.passed);
  const result = failed.some(c => c.level === 'block') ? 'blocked' : failed.length ? 'warning' : 'pass';
  return { result, checks };
}

export async function adminBookDetail(id: string) {
  const book = await loadFullBook(id);
  const [buyers, log] = await Promise.all([
    countOf(db.from('library_entitlements').select('*', { count: 'exact', head: true }).eq('book_id', id).is('refunded_at', null)),
    run(db.from('publish_check_logs').select('confirmed_at, users(email)').eq('book_id', id).order('confirmed_at', { ascending: false }).limit(1).maybeSingle()),
  ]);
  return {
    bookId: book.id, title: book.title, description: book.description, themes: book.book_themes.map((t: any) => t.theme_code),
    grade: book.grade, price: book.price, coverUrl: coverUrl(book.cover_path), status: book.status, previewEpisodeId: book.preview_episode_id, buyerCount: buyers,
    episodes: book.episodes.map((e: any) => {
      const kinds = okDiagrams(e).map(d => d.kind);
      return {
        episodeId: e.id, order: e.sort_order, title: e.title, isTextbook: e.is_textbook, hasManuscript: hasManuscript(e),
        termLinkCount: e.term_links.filter((l: any) => l.status === 'confirmed').length,
        termLinkNeedsRecheck: e.term_links.filter((l: any) => l.status === 'needs_recheck').length,
        diagramCount: kinds.length,
        diagramKinds: Object.fromEntries(Object.keys(KIND_LABEL).map(k => [k, kinds.filter(x => x === k).length])),
        reviewer: e.reviewer, reviewedAt: e.reviewed_at,
      };
    }),
    publishConfirmedBy: log?.users.email ?? null, publishConfirmedAt: kst(log?.confirmed_at), updatedAt: kst(book.updated_at),
  };
}

// 책 등록·수정 입력 검사. 보낸 항목만 DB 컬럼 이름으로 돌려준다
export async function readBookInput(body: Record<string, unknown>, creating: boolean) {
  const fields: Record<string, string> = {};
  const columns: Record<string, unknown> = {};
  const { title, description, grade, price, themes } = body;
  if (creating || title !== undefined) {
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) fields.title = '제목을 1~100자로 적어 주세요';
    else columns.title = title.trim();
  }
  if (description !== undefined) {
    if (description !== null && typeof description !== 'string') fields.description = '소개를 다시 확인해 주세요';
    else columns.description = description?.trim() || null;
  }
  if (grade !== undefined) {
    if (grade !== null && !['grade1', 'grade2', 'together'].includes(grade as string)) fields.grade = '없는 학년 수준이에요';
    else columns.grade = grade;
  }
  if (creating || price !== undefined) {
    if (!Number.isInteger(price) || (price as number) < 1 || (price as number) > 10_000_000) fields.price = '가격은 1원 이상 정수로 적어 주세요';
    else columns.price = price;
  }
  if (themes !== undefined) {
    const known = new Set((await run<{ code: string }[]>(db.from('themes').select('code'))).map(t => t.code));
    if (!Array.isArray(themes) || !themes.every(t => known.has(t))) fields.themes = '없는 주제가 있어요';
  }
  // 표지 업로드(API-033)는 Storage 버킷 구성이 확정된 뒤에 지원한다
  if (body.coverUploadPath !== undefined) fields.coverUploadPath = '표지 올리기는 아직 준비 중이에요';
  return { fields, columns, themes: themes === undefined || fields.themes ? undefined : [...new Set(themes as string[])] };
}

export async function saveThemes(bookId: string, themes: string[]) {
  if (themes.length) await run(db.from('book_themes').upsert(themes.map(theme_code => ({ book_id: bookId, theme_code }))));
  const current = await run<{ theme_code: string }[]>(db.from('book_themes').select('theme_code').eq('book_id', bookId));
  const removed = current.map(t => t.theme_code).filter(t => !themes.includes(t));
  if (removed.length) await run(db.from('book_themes').delete().eq('book_id', bookId).in('theme_code', removed));
}
