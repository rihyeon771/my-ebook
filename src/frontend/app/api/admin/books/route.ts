import { db } from '@/lib/db';
import { adminBookDetail, audit, readBookInput, saveThemes } from '@/lib/server/admin';
import { listAdminBooks } from '@/lib/server/admin-views';
import { withAdmin } from '@/lib/server/auth';
import { invalid, ok, okPage, readBody, readPage } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-028 책 목록
export const GET = withAdmin(async req => {
  const q = new URL(req.url).searchParams;
  const status = q.get('status');
  if (status && !['draft', 'on_sale', 'suspended'].includes(status)) throw invalid({ status: '없는 판매 상태예요' });
  const page = readPage(q);
  const books = await listAdminBooks(status, q.get('q') ?? '');
  const from = (page.page - 1) * page.size;
  return okPage(books.slice(from, from + page.size), page, books.length);
});

// API-029 책 등록. 항상 준비중으로 만든다
export const POST = withAdmin(async (req, _params, admin) => {
  const { fields, columns, themes } = await readBookInput(await readBody(req), true);
  if (Object.keys(fields).length) throw invalid(fields);
  const book = await run(db.from('books').insert(columns).select('id').single());
  if (themes) await saveThemes(book.id, themes);
  await audit(admin, 'book.create', 'book', book.id, { ...columns, ...(themes ? { themes } : {}) });
  return ok(await adminBookDetail(book.id), 201);
});
