// 화면에서 API를 부르는 공통 함수. 실패하면 API가 준 안내 문구를 담아 던진다
export class ApiFailure extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details?: any) { super(message); }
  get fields(): Record<string, string> { return this.details?.fields ?? {}; }
}

export async function api<T = any>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, init: RequestInit = {}): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method, ...init, ...(body === undefined ? {} : form ? { body } : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiFailure(0, 'NETWORK', '인터넷 연결을 확인해 주세요');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) throw new ApiFailure(res.status, json?.code ?? 'UNKNOWN', json?.message ?? '잠시 후 다시 시도해 주세요', json?.details);
  return json.data;
}

// 입력 오류는 첫 항목의 사유를, 나머지는 기본 문구를 보여준다
export const messageOf = (e: unknown) =>
  e instanceof ApiFailure ? Object.values(e.fields)[0] ?? e.message : '잠시 후 다시 시도해 주세요';

// 로그인 뒤 돌아갈 주소는 이 사이트 안의 경로만 받는다
export function safeNext(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return '/';
  const url = URL.canParse(next, 'http://local') ? new URL(next, 'http://local') : null;
  return url?.origin === 'http://local' ? url.pathname + url.search + url.hash : '/';
}
export const loginPath = (next: string, cart?: string) => `/login?${new URLSearchParams({ next, ...(cart ? { cart } : {}) })}`;
