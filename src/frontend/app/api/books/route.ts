import { getMember } from '@/lib/server/auth';
import { listBooks, SORTS } from '@/lib/server/catalog';
import { invalid, okPage, readPage, route } from '@/lib/server/http';

// API-001 책 목록·필터
export const GET = route(async req => {
  const q = new URL(req.url).searchParams;
  const sort = q.get('sort') ?? 'latest';
  if (!Object.hasOwn(SORTS, sort)) throw invalid({ sort: '없는 정렬 방식이에요' });
  const list = (key: string) => [...new Set((q.get(key) ?? '').split(',').filter(Boolean))];
  const page = readPage(q);
  const { data, total, appliedFilters } = await listBooks({ themes: list('theme'), grades: list('grade'), sort, page }, await getMember());
  return okPage(data, page, total, { appliedFilters });
});
