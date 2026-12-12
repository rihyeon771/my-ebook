import { db } from '@/lib/db';
import { adminBookDetail, audit, hasManuscript, linkableTermIds, loadFullBooks, publishCheck, readBookInput, saveThemes } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { invalid, kst, ok, okPage, readBody, readPage } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-028 책 목록. 책이 수십 권을 넘지 않으므로 읽은 뒤 거른다
export const GET = withAdmin(async req => {
  const q = new URL(req.url).searchParams;
  const status = q.get('status');
  if (status && !['draft', 'on_sale', 'suspended'].includes(status)) throw invalid({ status: '없는 판매 상태예요' });
  const search = (q.get('q') ?? '').trim().toLowerCase();
  const page = readPage(q);
  const [all, linkable] = await Promise.all([loadFullBooks(status ? { status } : {}), linkableTermIds()]);
  const books = all.filter(b => b.title.toLowerCase().includes(search));
  const from = (page.page - 1) * page.size;
  return okPage(books.slice(from, from + page.size).map(b => ({
    bookId: b.id, title: b.title, episodeCount: b.episodes.length, status: b.status, price: b.price,
    needsAttention: b.status === 'on_sale' && publishCheck(b, linkable).result === 'blocked',
    missingManuscriptCount: b.episodes.filter((e: any) => !hasManuscript(e)).length, updatedAt: kst(b.updated_at),
  })), page, books.length);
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
