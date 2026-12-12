import 'server-only';

// 오류 코드와 기본 문구: API스펙 1.5
const ERRORS = {
  VALIDATION_ERROR: [400, '입력한 내용을 다시 확인해 주세요'],
  INVALID_BODY: [400, '요청을 읽지 못했어요'],
  UNAUTHORIZED: [401, '로그인이 필요해요'],
  INVALID_CREDENTIALS: [401, '이메일 또는 비밀번호가 맞지 않아요'],
  FORBIDDEN: [403, '접근 권한이 없어요'],
  ADMIN_ONLY: [403, '접근 권한이 없어요'],
  PURCHASE_REQUIRED: [403, '이 책을 사면 모든 이야기를 읽을 수 있어요'],
  NOT_FOUND: [404, '찾을 수 없어요'],
  ALREADY_OWNED: [409, '이미 내 서재에 있어요'],
  ALREADY_IN_CART: [409, '이미 장바구니에 있어요'],
  NOT_ON_SALE: [409, '지금은 판매하지 않는 책이에요'],
  EMAIL_TAKEN: [409, '이미 가입된 이메일이에요'],
  DUPLICATED: [409, '이미 같은 이름이 있어요'],
  IN_USE: [409, '사용 중이라 삭제할 수 없어요'],
  PUBLISH_BLOCKED: [409, '판매를 시작하려면 아래 항목을 채워 주세요'],
  PUBLISH_NEEDS_CONFIRM: [409, '확인이 필요한 항목이 있어요'],
  LOGIN_LOCKED: [429, '10분 뒤에 다시 시도해 주세요'],
  INTERNAL_ERROR: [500, '잠시 후 다시 시도해 주세요'],
} as const;
export type ErrorCode = keyof typeof ERRORS;

export class ApiError extends Error {
  constructor(readonly code: ErrorCode, readonly details?: unknown, message?: string) {
    super(message ?? ERRORS[code][1]);
  }
}
export const invalid = (fields: Record<string, string>) => new ApiError('VALIDATION_ERROR', { fields });

const headers = { 'Cache-Control': 'private, no-store' };
export const ok = (data: unknown, status = 200) => Response.json({ data }, { status, headers });
export const okPage = (data: unknown, page: Page, totalCount: number, extra: object = {}) =>
  Response.json({ data, page: { ...page, totalCount, totalPages: Math.ceil(totalCount / page.size) }, ...extra }, { headers });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

// 상태를 바꾸는 요청은 같은 사이트에서 온 것만 받는다(CSRF, API스펙 1.2)
function checkOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin || ['GET', 'HEAD'].includes(req.method)) return;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const allowed = site ? origin === new URL(site).origin : URL.canParse(origin) && new URL(origin).host === req.headers.get('host');
  if (!allowed) throw new ApiError('FORBIDDEN');
}

type Params = Record<string, string>;
export type Handler = (req: Request, params: Params) => Promise<Response>;

// 모든 Route Handler의 공통 처리. 경로 파라미터는 전부 UUID다
export const route = (fn: Handler) => async (req: Request, ctx: { params: Promise<any> }): Promise<Response> => {
  try {
    checkOrigin(req);
    const params: Params = (await ctx.params) ?? {};
    if (!Object.values(params).every(isUuid)) throw new ApiError('NOT_FOUND');
    return await fn(req, params);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('INTERNAL_ERROR');
    if (err !== e) console.error(`[api] ${req.method} ${new URL(req.url).pathname}`, e);
    return Response.json(
      { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
      { status: ERRORS[err.code][0], headers },
    );
  }
};

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // 일부 환경에서 "!"가 "\!"로 바뀌어 오는 문제 대응
    try { body = JSON.parse(text.replace(/\\!/g, '!')); } catch { throw new ApiError('INVALID_BODY'); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError('INVALID_BODY');
  return body as Record<string, unknown>;
}

export type Page = { page: number; size: number };
export function readPage(q: URLSearchParams): Page {
  const int = (key: string, fallback: number, max: number) => {
    const n = Number.parseInt(q.get(key) ?? '', 10);
    return Number.isNaN(n) ? fallback : Math.min(Math.max(n, 1), max);
  };
  return { page: int('page', 1, 100_000), size: int('size', 20, 100) };
}

// KST 오프셋을 붙인 ISO 8601
export const kst = (value: string | null | undefined) =>
  value ? new Date(Date.parse(value) + 9 * 3600_000).toISOString().slice(0, 19) + '+09:00' : null;
