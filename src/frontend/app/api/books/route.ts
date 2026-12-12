import { db } from '@/lib/db';
import { getMember } from '@/lib/server/auth';
import { coverUrl, EPISODES, gradeOf, GRADE_LABEL, ownedBookIds } from '@/lib/server/books';
import { invalid, okPage, readPage, route } from '@/lib/server/http';
import { countOf, run } from '@/lib/server/query';

const SORTS: Record<string, [column: string, ascending: boolean]> = {
  latest: ['first_on_sale_at', false], price_asc: ['price', true], price_desc: ['price', false],
};

// API-001 책 목록·필터
export const GET = route(async req => {
  const q = new URL(req.url).searchParams;
  const sort = q.get('sort') ?? 'latest';
  if (!Object.hasOwn(SORTS, sort)) throw invalid({ sort: '없는 정렬 방식이에요' });
  const page = readPage(q);
  const list = (key: string) => [...new Set((q.get(key) ?? '').split(',').filter(Boolean))];

  const known = new Set((await run<{ code: string }[]>(db.from('themes').select('code'))).map(t => t.code));
  const theme = list('theme').filter(t => known.has(t));
  const grade = list('grade').filter(g => Object.hasOwn(GRADE_LABEL, g));
  const inTheme = theme.length ? (await run<{ book_id: string }[]>(db.from('book_themes').select('book_id').in('theme_code', theme))).map(r => r.book_id) : null;

  const select = (columns: string, head: boolean) => {
    let query = db.from('books').select(columns, head ? { count: 'exact', head } : {}).eq('status', 'on_sale');
    if (grade.length) query = query.in('grade', grade);
    if (inTheme) query = query.in('id', inTheme);
    return query;
  };
  const total = await countOf(select('id', true));
  const from = (page.page - 1) * page.size;
  const [column, ascending] = SORTS[sort];
  const [rows, owned] = await Promise.all([
    from < total
      ? run<any[]>(select(`id, title, description, cover_path, grade, price, book_themes(themes(code, label, sort_order)), ${EPISODES}(is_textbook)`, false)
        .order(column, { ascending }).order('id').range(from, from + page.size - 1))
      : [],
    getMember().then(ownedBookIds),
  ]);
  return okPage(rows.map(b => ({
    bookId: b.id, title: b.title, description: b.description, coverUrl: coverUrl(b.cover_path), ...gradeOf(b.grade),
    themes: b.book_themes.map((t: any) => t.themes).sort((x: any, y: any) => x.sort_order - y.sort_order).map((t: any) => ({ code: t.code, label: t.label })),
    episodeCount: b.episodes.length, hasTextbookStory: b.episodes.some((e: any) => e.is_textbook), price: b.price, owned: owned.has(b.id),
  })), page, total, { appliedFilters: { theme, grade, sort } });
});
