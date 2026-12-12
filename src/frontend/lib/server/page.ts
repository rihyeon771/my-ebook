import 'server-only';
import { notFound } from 'next/navigation';
import { ApiError, isUuid } from './http';

// 화면에서 서버 함수를 부를 때 "없음"을 404 화면으로 바꾼다
export async function orNotFound<T>(ids: string[], load: () => Promise<T>): Promise<T> {
  if (!ids.every(isUuid)) notFound();
  try {
    return await load();
  } catch (e) {
    if (e instanceof ApiError && e.code === 'NOT_FOUND') notFound();
    throw e;
  }
}
