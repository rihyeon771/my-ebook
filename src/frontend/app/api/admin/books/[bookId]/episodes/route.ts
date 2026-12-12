import { db } from '@/lib/db';
import { audit } from '@/lib/server/admin';
import { withAdmin } from '@/lib/server/auth';
import { ApiError, invalid, ok, readBody } from '@/lib/server/http';
import { run } from '@/lib/server/query';

// API-034 편 추가(책 끝 순서)
export const POST = withAdmin(async (req, { bookId }, admin) => {
  const { title, isTextbook = false } = await readBody(req);
  const fields: Record<string, string> = {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) fields.title = '편 제목을 1~100자로 적어 주세요';
  if (typeof isTextbook !== 'boolean') fields.isTextbook = '교과서 수록 여부를 확인해 주세요';
  if (Object.keys(fields).length) throw invalid(fields);
  if (!(await run(db.from('books').select('id').eq('id', bookId).maybeSingle()))) throw new ApiError('NOT_FOUND');
  const last = await run(db.from('episodes').select('sort_order').eq('book_id', bookId).order('sort_order', { ascending: false }).limit(1).maybeSingle());
  const row = await run(db.from('episodes').insert({ book_id: bookId, title: (title as string).trim(), is_textbook: isTextbook, sort_order: (last?.sort_order ?? 0) + 1 }).select().single());
  await audit(admin, 'episode.create', 'episode', row.id, { bookId, title: row.title });
  return ok({ episodeId: row.id, bookId, order: row.sort_order, title: row.title, isTextbook: row.is_textbook, hasManuscript: false }, 201);
});
