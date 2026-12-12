// API 통합 테스트. 실행 중인 서버와 개발용 Supabase를 실제로 호출한다.
// 실행: src/frontend에서  npm run build && npx next start -p 3100  후
//       npm run test:api   (다른 주소는 API_BASE로 지정)
// 전용 계정과 책을 만들어 쓰고 끝나면 지운다. 운영 DB에는 실행하지 않는다.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';

const require = createRequire(new URL('../../src/frontend/package.json', import.meta.url));
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const BASE = process.env.API_BASE ?? 'http://localhost:3100';
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, { auth: { persistSession: false } });
const run = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };

const tag = randomUUID().slice(0, 8);
const password = 'Test!@#1234';
const email = { member: `api-${tag}@example.com`, admin: `api-admin-${tag}@example.com` };
const words = [`가온${tag}`, `가온${tag}누리`, `미완${tag}`];
const ids = { books: [], terms: [] };
let memberId, adminId, bookId, episodeIds, orderId;

function client() {
  let cookie = '';
  const call = async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const res = await fetch(`${BASE}/api${path}`, {
      method, headers: { cookie, ...(body && !form ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body === undefined || form || typeof body === 'string' ? body : JSON.stringify(body),
    });
    for (const c of res.headers.getSetCookie()) if (c.startsWith('yb_session=')) { cookie = c.split(';')[0]; call.setCookie = c; }
    return { status: res.status, ...(await res.json()) };
  };
  return call;
}
const guest = client(), member = client(), admin = client();
const expectError = (r, status, code) => assert.deepEqual([r.status, r.code], [status, code], JSON.stringify(r));
const upload = text => { const f = new FormData(); f.append('file', new File([text], 'test.md')); return f; };

before(async () => {
  const now = new Date().toISOString();
  adminId = (await run(db.from('users').insert({ email: email.admin, password_hash: bcrypt.hashSync(password, 10), role: 'admin', signup_provider: 'email', age_confirmed_at: now, terms_agreed_at: now, privacy_agreed_at: now }).select().single())).id;
  for (const [i, word] of words.entries()) {
    const full = i < 2;
    const t = await run(db.from('terms').insert({ word, ...(full ? { meaning: '뜻', easy_explanation: '쉬운 말', example: '예문', review_status: 'reviewed', reviewer: '시험' } : {}) }).select().single());
    ids.terms.push(t.id);
    if (full) await run(db.from('term_relations').insert({ term_id: t.id, related_word: '관련' }));
  }
});

after(async () => {
  const users = [memberId, adminId].filter(Boolean);
  if (memberId) {
    await run(db.from('library_entitlements').delete().eq('user_id', memberId));
    await run(db.from('orders').delete().eq('user_id', memberId));
    await run(db.from('events').delete().eq('user_id', memberId));
  }
  if (ids.books.length) await run(db.from('books').delete().in('id', ids.books));
  await run(db.from('terms').delete().in('id', ids.terms));
  await run(db.from('admin_audit_logs').delete().in('admin_id', users));
  await run(db.from('login_attempts').delete().in('email', Object.values(email)));
  await run(db.from('users').delete().in('id', users));
});

test('회원가입: 입력 검사, 특수문자 비밀번호, 중복', async () => {
  const bad = await guest('POST', '/auth/signup', { email: 'x', password: '1' });
  expectError(bad, 400, 'VALIDATION_ERROR');
  assert.deepEqual(Object.keys(bad.details.fields).sort(), ['ageConfirmed', 'email', 'password', 'passwordConfirm', 'privacyAgreed', 'termsAgreed']);
  expectError(await guest('POST', '/auth/signup', '{bad'), 400, 'INVALID_BODY');
  const body = { email: email.member.toUpperCase(), password, passwordConfirm: password, ageConfirmed: true, termsAgreed: true, privacyAgreed: true, role: 'admin' };
  const r = await member('POST', '/auth/signup', body);
  assert.equal(r.status, 201);
  assert.equal(r.data.email, email.member);
  assert.equal(r.data.role, 'member', '요청으로 관리자가 될 수 없다');
  memberId = r.data.memberId;
  assert.match(member.setCookie, /HttpOnly/i);
  assert.match(member.setCookie, /SameSite=lax/i);
  const dup = await guest('POST', '/auth/signup', body);
  expectError(dup, 409, 'EMAIL_TAKEN');
  assert.equal(dup.details.provider, 'email');
});

test('로그인 상태, 로그아웃 후 이전 세션 폐기, 재로그인', async () => {
  assert.equal((await member('GET', '/auth/me')).data.member.email, email.member);
  const old = member.setCookie.split(';')[0];
  assert.equal((await member('POST', '/auth/logout')).data.loggedOut, true);
  assert.equal((await guest('GET', '/auth/me', undefined, { cookie: old })).data.loggedIn, false);
  // "!"가 "\!"로 바뀌어 와도 읽는다
  const r = await member('POST', '/auth/login', JSON.stringify({ email: email.member, password }).replaceAll('!', '\\!'));
  assert.equal(r.status, 200);
  assert.equal((await admin('POST', '/auth/login', { email: email.admin, password })).data.role, 'admin');
});

test('다른 사이트에서 온 변경 요청 거부', async () => {
  expectError(await member('PUT', '/me/settings', { theme: 'dark' }, { origin: 'https://evil.example' }), 403, 'FORBIDDEN');
  assert.equal((await member('PUT', '/me/settings', { theme: 'dark' }, { origin: BASE })).status, 200);
});

test('읽기 설정은 보낸 항목만 바꾼다', async () => {
  assert.equal((await member('PUT', '/me/settings', { fontSize: 'xlarge' })).data.theme, 'dark');
  expectError(await member('PUT', '/me/settings', {}), 400, 'VALIDATION_ERROR');
  expectError(await guest('GET', '/me/settings'), 401, 'UNAUTHORIZED');
});

test('관리자 API 권한', async () => {
  for (const path of ['/admin/books', '/admin/launch-checklist', `/admin/books/${randomUUID()}`]) {
    expectError(await guest('GET', path), 401, 'UNAUTHORIZED');
    expectError(await member('GET', path), 403, 'ADMIN_ONLY');
  }
  expectError(await member('POST', '/admin/books', { title: 'x', price: 1 }), 403, 'ADMIN_ONLY');
  expectError(await admin('GET', `/admin/books/${randomUUID()}`), 404, 'NOT_FOUND');
});

test('관리자: 책 등록, 편 추가·순서·삭제', async () => {
  expectError(await admin('POST', '/admin/books', { title: ' ', price: 0, themes: ['none'] }), 400, 'VALIDATION_ERROR');
  const r = await admin('POST', '/admin/books', { title: `시험 책 ${tag}`, price: 5900, grade: 'grade1', description: '소개', themes: ['wisdom', 'courage'] });
  assert.equal(r.status, 201);
  bookId = r.data.bookId;
  ids.books.push(bookId);
  assert.equal(r.data.status, 'draft');
  expectError(await guest('GET', `/books/${bookId}`), 404, 'NOT_FOUND');
  episodeIds = [];
  for (const title of ['하나', '둘', '셋']) episodeIds.push((await admin('POST', `/admin/books/${bookId}/episodes`, { title })).data.episodeId);
  expectError(await admin('PUT', `/admin/books/${bookId}/episodes/order`, { episodeIds: episodeIds.slice(1) }), 400, 'VALIDATION_ERROR');
  assert.equal((await admin('PUT', `/admin/books/${bookId}/episodes/order`, { episodeIds: [...episodeIds].reverse() })).status, 200);
  assert.equal((await admin('DELETE', `/admin/episodes/${episodeIds[2]}`)).data.deleted, true);
  episodeIds = [episodeIds[1], episodeIds[0]];
  const detail = await admin('GET', `/admin/books/${bookId}`);
  assert.deepEqual(detail.data.episodes.map(e => [e.episodeId, e.order]), episodeIds.map((id, i) => [id, i + 1]));
  assert.deepEqual((await admin('PATCH', `/admin/books/${bookId}`, { themes: ['gratitude'], previewEpisodeId: episodeIds[0] })).data.themes, ['gratitude']);
  expectError(await admin('DELETE', `/admin/episodes/${episodeIds[0]}`), 409, 'IN_USE');
});

test('원고 업로드, 옛말 후보, 확정, 재업로드', async () => {
  const path = `/admin/episodes/${episodeIds[0]}`;
  expectError(await admin('POST', `${path}/manuscript`, upload(' \n ')), 400, 'VALIDATION_ERROR');
  expectError(await admin('POST', `${path}/manuscript`, upload(new Uint8Array([0xff, 0xfe, 0x41]))), 400, 'VALIDATION_ERROR');
  expectError(await admin('PATCH', path, { reviewer: '검수자' }), 400, 'VALIDATION_ERROR');
  assert.equal((await admin('PATCH', path, { reviewer: '검수자', reviewedAt: '2026-12-11' })).status, 200);
  const [short, long, incomplete] = words;
  const r = await admin('POST', `${path}/manuscript`, upload(`옛날 ${long} 이야기예요.\n\n[삽화:없음.png]\n\n여기 ${short}와 ${incomplete}도 있어요.\n\n다시 ${short}예요.`));
  assert.equal(r.status, 200, JSON.stringify(r));
  assert.equal(r.data.blockCount, 4);
  assert.equal(r.data.termCandidates.created, 3);
  assert.equal(r.data.reviewCleared, true);
  assert.equal(r.data.illustrationWarnings.length, 1);

  const list = (await admin('GET', `${path}/term-candidates`)).data;
  const find = w => list.items.find(i => i.word === w);
  assert.equal(find(short).blockNumber, 3, '긴 낱말 안의 짧은 낱말은 맞추지 않는다');
  assert.equal(find(short).occurrences.length, 2);
  expectError(await admin('PATCH', `/admin/term-links/${find(incomplete).linkId}`, { action: 'confirm' }), 400, 'VALIDATION_ERROR');
  const bulk = await admin('POST', `${path}/term-links/bulk`, { action: 'confirm', scope: 'all_pending' });
  assert.equal(bulk.data.processed, 2);
  assert.equal(bulk.data.skipped[0].reason, 'term_not_linkable');
  await admin('PATCH', `/admin/term-links/${find(incomplete).linkId}`, { action: 'exclude' });

  const again = await admin('POST', `${path}/manuscript`, upload(`옛날 ${long} 이야기예요.\n\n바뀐 문단이에요.\n\n다시 ${short}예요.`));
  assert.equal(again.data.keptBlockCount, 2);
  assert.equal(again.data.termCandidates.needsRecheck, 1);
  const blocked = await admin('GET', `/admin/books/${bookId}/publish-check`);
  assert.equal(blocked.data.checks.find(c => c.checkId === 'term_links').passed, false);
  expectError(await admin('PATCH', `/admin/term-links/${find(short).linkId}`, { action: 'confirm' }), 400, 'VALIDATION_ERROR');
  assert.equal((await admin('PATCH', `/admin/term-links/${find(short).linkId}`, { action: 'move', occurrenceIndex: 0 })).data.status, 'pending');
  assert.equal((await admin('PATCH', `/admin/term-links/${find(short).linkId}`, { action: 'confirm' })).data.status, 'confirmed');
  assert.equal((await admin('GET', path)).data.manuscript.blockCount, 3);
});

test('판매 시작 검사: 차단, 경고 확인, 판매중 전환', async () => {
  expectError(await admin('PATCH', `/admin/books/${bookId}`, { status: 'on_sale' }), 409, 'PUBLISH_BLOCKED');
  await admin('POST', `/admin/episodes/${episodeIds[1]}/manuscript`, upload('둘째 이야기예요.\n\n끝이에요.'));
  await run(db.from('books').update({ cover_path: 'test.webp' }).eq('id', bookId));
  const warn = await admin('PATCH', `/admin/books/${bookId}`, { status: 'on_sale' });
  expectError(warn, 409, 'PUBLISH_NEEDS_CONFIRM');
  assert.ok(warn.details.checks.length === 9);
  const r = await admin('PATCH', `/admin/books/${bookId}`, { status: 'on_sale', confirmWarnings: true });
  assert.equal(r.data.status, 'on_sale');
  assert.equal(r.data.publishConfirmedBy, email.admin);
});

test('책 목록·상세와 필터', async () => {
  const all = await guest('GET', '/books?size=100');
  const mine = all.data.find(b => b.bookId === bookId);
  assert.equal(mine.episodeCount, 2);
  assert.equal(mine.owned, false);
  assert.equal(all.data[0].bookId, bookId, '최신순');
  const filtered = await guest('GET', '/books?theme=gratitude,nope&grade=grade1&sort=price_asc&size=100');
  assert.deepEqual(filtered.appliedFilters, { theme: ['gratitude'], grade: ['grade1'], sort: 'price_asc' });
  assert.ok(filtered.data.every(b => b.grade === 'grade1' && b.themes.some(t => t.code === 'gratitude')));
  assert.deepEqual((await guest('GET', '/books?page=999')).data, []);
  expectError(await guest('GET', '/books?sort=x'), 400, 'VALIDATION_ERROR');
  expectError(await guest('GET', '/books/1'), 404, 'NOT_FOUND');
  const detail = (await guest('GET', `/books/${bookId}`)).data;
  assert.equal(detail.termCount, 2);
  assert.equal(detail.previewEpisodeId, episodeIds[0]);
});

test('본문 열람 권한: 미리보기만 공개', async () => {
  const content = id => `/books/${bookId}/episodes/${id}/content`;
  const free = await guest('GET', content(episodeIds[0]));
  assert.equal(free.data.access, 'preview');
  assert.deepEqual(free.data.toc.map(t => t.locked), [false, true]);
  assert.equal(free.data.termLinks.length, 2);
  for (const l of free.data.termLinks) {
    const text = free.data.blocks.find(b => b.blockId === l.blockId).text;
    assert.equal(text.substr(l.start, l.length), free.data.terms[l.termId].word);
  }
  const no = await guest('GET', content(episodeIds[1]));
  expectError(no, 401, 'UNAUTHORIZED');
  assert.equal(no.data, undefined);
  expectError(await member('GET', content(episodeIds[1])), 403, 'PURCHASE_REQUIRED');
  expectError(await guest('GET', content(randomUUID())), 404, 'NOT_FOUND');
});

test('장바구니', async () => {
  expectError(await guest('POST', '/cart/items', { bookId }), 401, 'UNAUTHORIZED');
  assert.equal((await member('POST', '/cart/items', { bookId })).data.payableTotal, 5900);
  expectError(await member('POST', '/cart/items', { bookId }), 409, 'ALREADY_IN_CART');
  expectError(await member('POST', '/cart/items', { bookId: 'x' }), 404, 'NOT_FOUND');
  assert.equal((await member('GET', '/auth/me')).data.cartCount, 1);
  await admin('PATCH', `/admin/books/${bookId}`, { status: 'suspended' });
  const stopped = (await member('GET', '/cart')).data;
  assert.deepEqual([stopped.items[0].reason, stopped.payableTotal], ['not_on_sale', 0]);
  await admin('PATCH', `/admin/books/${bookId}`, { status: 'on_sale', confirmWarnings: true });
  assert.equal((await member('DELETE', `/cart/items/${bookId}`)).data.itemCount, 0);
  assert.equal((await member('DELETE', `/cart/items/${bookId}`)).status, 200);
});

test('구매 후 서재·읽기 위치·완독', async () => {
  expectError(await member('GET', `/reading/${bookId}/position`), 403, 'PURCHASE_REQUIRED');
  await run(db.from('cart_items').insert({ user_id: memberId, book_id: bookId }));
  orderId = await run(db.rpc('create_order_from_cart', { p_user_id: memberId, p_expected_amount: 5900 }));
  await run(db.rpc('confirm_order_paid', { p_order_id: orderId, p_payment_key: `test-${tag}`, p_method: '카드', p_easy_pay_provider: null, p_approved_at: new Date().toISOString() }));
  expectError(await member('POST', '/cart/items', { bookId }), 409, 'ALREADY_OWNED');

  const body = (await member('GET', `/books/${bookId}/episodes/${episodeIds[1]}/content`)).data;
  assert.equal(body.access, 'owned');
  assert.equal((await member('GET', `/reading/${bookId}/position`)).data, null);
  const position = { episodeId: episodeIds[1], blockId: body.blocks[0].blockId, savedAt: new Date().toISOString() };
  assert.equal((await member('PUT', `/reading/${bookId}/position`, position)).data.applied, true);
  assert.equal((await member('PUT', `/reading/${bookId}/position`, { ...position, savedAt: '2026-01-01T00:00:00Z' })).data.applied, false);
  expectError(await member('PUT', `/reading/${bookId}/position`, { ...position, episodeId: randomUUID() }), 400, 'VALIDATION_ERROR');
  assert.equal((await member('GET', `/reading/${bookId}/position`)).data.adjusted, false);

  const complete = `/reading/${bookId}/episodes/${episodeIds[1]}/complete`;
  expectError(await member('POST', complete, { lastBlockId: body.blocks[0].blockId }), 400, 'VALIDATION_ERROR');
  const done = (await member('POST', complete, { lastBlockId: body.lastBlockId })).data;
  assert.deepEqual([done.alreadyCompleted, done.bookCompleted, done.completedEpisodeCount], [false, true, 1]);
  assert.equal((await member('POST', complete, { lastBlockId: body.lastBlockId })).data.alreadyCompleted, true);

  const [book] = (await member('GET', '/library')).data.books;
  assert.deepEqual([book.bookId, book.completedEpisodeCount, book.resume.episodeId], [bookId, 1, episodeIds[1]]);
  expectError(await admin('DELETE', `/admin/books/${bookId}`), 409, 'IN_USE');
});

test('관리자 목록·체크리스트·변경 이력', async () => {
  const list = await admin('GET', `/admin/books?q=${tag}`);
  assert.equal(list.page.totalCount, 1);
  const check = (await admin('GET', '/admin/launch-checklist')).data;
  assert.equal(check.items.length, 4);
  assert.ok(!check.needsAttention.some(b => b.bookId === bookId));
  const temp = (await admin('POST', '/admin/books', { title: `지울 책 ${tag}`, price: 1 })).data.bookId;
  ids.books.push(temp);
  assert.equal((await admin('DELETE', `/admin/books/${temp}`)).data.deleted, true);
  const logs = await run(db.from('admin_audit_logs').select('action').eq('admin_id', adminId));
  for (const action of ['book.create', 'book.update', 'book.delete', 'episode.manuscript', 'term_link.confirm']) assert.ok(logs.some(l => l.action === action), action);
});

test('로그인 5회 실패하면 잠긴다', async () => {
  const wrong = { email: email.member, password: 'wrong' };
  for (let i = 0; i < 4; i++) expectError(await guest('POST', '/auth/login', wrong), 401, 'INVALID_CREDENTIALS');
  expectError(await guest('POST', '/auth/login', wrong), 429, 'LOGIN_LOCKED');
  const r = await guest('POST', '/auth/login', { email: email.member, password });
  expectError(r, 429, 'LOGIN_LOCKED');
  assert.ok(r.details.retryAfterSeconds > 500);
});
