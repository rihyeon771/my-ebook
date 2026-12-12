import 'server-only';

type DbError = { code?: string; message: string };
type Result = { data: unknown; error: DbError | null; count?: number | null };

// supabase-js는 오류를 던지지 않고 돌려주므로, 놓치지 않게 여기서 던진다
export class QueryError extends Error {
  constructor(readonly code: string | undefined, message: string) { super(message); }
}
export async function run<T = any>(query: PromiseLike<Result>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new QueryError(error.code, error.message);
  return data as T;
}
export async function countOf(query: PromiseLike<Result>): Promise<number> {
  const { count, error } = await query;
  if (error) throw new QueryError(error.code, error.message || '건수 조회 실패');
  return count ?? 0;
}
export const isDbCode = (e: unknown, code: string) => e instanceof QueryError && e.code === code;
export const UNIQUE_VIOLATION = '23505';
export const FK_VIOLATION = '23503';
