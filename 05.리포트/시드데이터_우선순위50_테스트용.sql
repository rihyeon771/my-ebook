-- ============================================================
-- 옛이야기 책방 우선순위 50건 테스트용 시드 데이터 (작성일 2026-12-21)
-- ============================================================
-- 대상 시나리오: 04.검수문서/우선순위_테스트시나리오_50.md
-- 구성: 계정 10건(회원 8, 관리자 2), 콘텐츠 10건(책 10권)
--       + 책에 딸린 편·본문·옛말·도식, 주문·이용권·장바구니·읽기 기록
--
-- 적용 순서
--   1. supabase/migrations/20261212150000_init_schema.sql 을 먼저 적용한다.
--   2. 아래 [설정]의 관리자 비밀번호를 바꾼다(8자 이상, 영문·숫자 포함).
--      회원 비밀번호는 시나리오 2.2에 정한 값(Story!@#2026)을 그대로 쓴다.
--   3. Supabase 개발 프로젝트의 SQL Editor에 전체를 붙여 넣고 실행한다.
--
-- 다시 실행하면 "시험 전 상태"로 되돌린다
--   - 계정 비밀번호·권한, 책 상태·가격, 장바구니, 읽기 기록, 읽기 설정,
--     로그인 실패 기록, 로그인 세션을 처음 값으로 다시 맞춘다.
--   - 시험 중 관리자가 새로 만든 책, 기록된 이벤트는 지우지 않는다.
--
-- 주의
--   - 개발 프로젝트 전용이다. 운영 프로젝트에는 실행하지 않는다.
--   - 개발용 시드(05.리포트/시드데이터_개발용.sql)와 ID·이메일이 겹치지 않아 함께 써도 된다.
--     같은 낱말의 옛말(용궁·꾀·맷돌)이 이미 있으면 그 옛말을 그대로 연결한다.
--   - qa-*@example.com 주소로 화면에서 회원가입하지 않는다(시드 계정 ID와 어긋난다).
--   - 표지·도식 이미지 파일은 넣지 않는다. 경로만 기록하므로 Storage에 파일을
--     올리기 전까지 화면에는 이미지 자리만 보인다(아래 "이미지 경로" 참고).
-- ============================================================
--
-- [시나리오 데이터 ID 대응표]
--
-- 계정 (공통 비밀번호: 회원 Story!@#2026 / 관리자 [설정] 값)
-- | 시나리오 ID | 이메일                      | 상태                                              | 사용 TC                                  |
-- | M1          | qa-m1@example.com           | 보유 없음, 장바구니 비어 있음, 읽기 설정 없음     | 003, 004, 018, 022, 026, 054, 057, 079, 085, 094, 101(2), 120 |
-- | M2          | qa-m2@example.com           | BK-A·BK-S·BK-B 보유, EP-A1·A2 완독, EP-A3 문단 3 위치 | 018, 029, 067, 068, 073, 091, 101(1), 109 |
-- | M2-NEW      | qa-m2-new@example.com       | BK-A 보유, 읽기 기록 없음                         | 082, 087, 099, 103                       |
-- | M2-DONE5    | qa-m2-done5@example.com     | BK-A 보유, EP-A1 ~ A5 완독                        | 102                                      |
-- | M2-PC       | qa-m2-pc@example.com        | BK-A 보유, EP-A4 문단 6 위치(PC에서 읽음)         | 088                                      |
-- | CART        | qa-cart@example.com         | 장바구니에 BK-A·BK-B, 보유 없음                   | 031                                      |
-- | GUEST-LOGIN | qa-guest@example.com        | 보유 없음, 장바구니 비어 있음                     | 027(로그인 단계)                         |
-- | LOCK        | qa-lock@example.com         | 로그인 실패 기록 없음                             | 055, 056 (M1 대신 사용. M1이 잠기지 않게) |
-- | ADM         | qa-admin@example.com        | 관리자                                            | 031(1), 123, 133, 143, 154, 156          |
-- | ADM-REVOKE  | qa-admin-revoke@example.com | 관리자. 권한 회수 시험 전용                       | 121                                      |
--
-- 책 (콘텐츠)
-- | 시나리오 ID | 제목                         | 상태   | 가격  | 학년   | 주제             | 비고                                     |
-- | BK-A        | 지혜롭고 용감한 옛이야기     | 판매중 | 5,900 | grade1 | wisdom·courage   | 6편, 미리보기 EP-A1, 편마다 확정 옛말·도식 3종. 판매 시작 검사 통과 |
-- | BK-B        | 은혜를 아는 옛이야기         | 판매중 | 7,900 | grade2 | gratitude        | 6편, 미리보기 1편                         |
-- | BK-S        | 도깨비 나라 옛이야기         | 판매중지 | 5,900 | grade2 | courage        | 6편, 미리보기 1편 있음                    |
-- | BK-D        | 효심 가득 옛이야기           | 준비중 | 5,900 | grade1 | filial_piety     | 6편 중 6편째 원고 없음 (TC-154)           |
-- | CK-1 ~ CK-6 | [판매검사] ...               | 준비중 | 5,900 | grade1 | wisdom           | TC-156용. 한 권에 검사 항목 하나씩만 어김 |
--
-- TC-156 판매 시작 검사 항목별 책
-- | 책   | 어기는 항목                  | 수준  | 예상 결과 |
-- | CK-1 | required_info (표지 없음)    | block | blocked   |
-- | CK-2 | preview_episode (미리보기 없음) | block | blocked |
-- | CK-3 | episode_count (5편)          | warn  | warning   |
-- | CK-4 | diagrams_per_episode (도식 1종) | warn | warning |
-- | CK-5 | term_links (재확인 필요 1건, 4단 미완성 옛말 확정) + term_review(작성중) | block | blocked |
-- | CK-6 | term_review (작성중 옛말 확정) | warn | warning   |
-- | BK-D | manuscript (원고 없는 편)    | block | blocked   |
-- | BK-A | 없음                         | -     | pass      |
-- 남은 두 항목: diagram_alt 는 DB 제약(alt 빈 값 금지)으로 데이터를 만들 수 없고,
-- episode_review 는 시험 때 한 권의 편 검수 정보를 지워 확인한다("한 책을 바꿔 가며").
--
-- 옛말: TM-LONG = 동아줄, TM-SHORT = 줄, TM-INC = 두레박(쉬운 말 비어 있음)
-- EP-A1 옛말 연결(TC-105): 확정 2건(오누이·동아줄), 미처리 1건(줄), 제외 1건(떡)
-- 같은 옛말 두 편 확정(TC-016): 꾀(EP-A2·A6), 도깨비(EP-A4·A5)
-- 같은 도식 두 곳 연결(TC-016): EP-A2 인물 관계도를 EP-A6에도 연결
-- BK-A 책 상세 예상 값(TC-016): termCount 8, diagramCount 17
--
-- 이미지 경로 (Storage에 올릴 때 이 경로를 쓴다)
--   표지: covers 버킷 qa-seed/covers/<책 코드>.webp
--   도식: content-images 버킷 qa-seed/diagrams/<도식 번호>_<light|dark>_<480|960|1440>.webp
--   다크용 이미지는 "교훈 정리" 도식에만 있다(TC-095: 있는 도식 / 없는 도식).
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;

-- [설정] 관리자 비밀번호만 바꾼다 ------------------------------
SELECT set_config('seed.member_password', 'Story!@#2026', true),  -- 시나리오 2.2 정의값. 바꾸지 않는다
       set_config('seed.admin_password',  'CHANGE_ME',    true);  -- 관리자 공통 비밀번호
-- ------------------------------------------------------------

DO $$
DECLARE v text := current_setting('seed.admin_password');
BEGIN
  IF v = 'CHANGE_ME' OR length(v) < 8 OR v !~ '[A-Za-z]' OR v !~ '[0-9]' THEN
    RAISE EXCEPTION 'seed.admin_password 값을 바꿔 주세요(8자 이상, 영문·숫자 포함)';
  END IF;
END $$;

-- 시드 전용 고정 ID(UUID v4 형식). 개발용 시드(101 ~ 813)와 겹치지 않게 9만 번대를 쓴다
--   계정 90001 ~ 90010 / 책 91001 ~ 91010 / 편 = 책 x 10 + 순서 / 본문 블록 = 편 x 10 + 순서
--   옛말 92001 ~ / 옛말 연결 92201 ~ / 도식 93011 ~ / 도식 연결 93511 ~ / 주문 94001 ~
CREATE OR REPLACE FUNCTION pg_temp.sid(n bigint) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

-- 1. 계정 10건 ------------------------------------------------
CREATE TEMP TABLE qa_users (n int, email text, role text) ON COMMIT DROP;
INSERT INTO qa_users VALUES
  (90001, 'qa-m1@example.com',           'member'),
  (90002, 'qa-m2@example.com',           'member'),
  (90003, 'qa-m2-new@example.com',       'member'),
  (90004, 'qa-m2-done5@example.com',     'member'),
  (90005, 'qa-m2-pc@example.com',        'member'),
  (90006, 'qa-cart@example.com',         'member'),
  (90007, 'qa-guest@example.com',        'member'),
  (90008, 'qa-lock@example.com',         'member'),
  (90009, 'qa-admin@example.com',        'admin'),
  (90010, 'qa-admin-revoke@example.com', 'admin');

INSERT INTO users (id, email, password_hash, role, signup_provider, age_confirmed_at, terms_agreed_at, privacy_agreed_at)
SELECT pg_temp.sid(n), email,
       crypt(current_setting(CASE role WHEN 'admin' THEN 'seed.admin_password' ELSE 'seed.member_password' END), gen_salt('bf', 10)),
       role, 'email', now(), now(), now()
  FROM qa_users
ON CONFLICT (id) DO UPDATE
   SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role;   -- 다시 실행하면 비밀번호·권한 복구(TC-121 뒤)

-- 시험 전 상태로 되돌리기: 세션·로그인 실패·읽기 설정·장바구니·읽기 기록
DELETE FROM sessions            WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);
DELETE FROM login_attempts      WHERE email   IN (SELECT email FROM qa_users);
DELETE FROM user_settings       WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);
DELETE FROM cart_items          WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);
DELETE FROM reading_positions   WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);
DELETE FROM episode_completions WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);
DELETE FROM book_completions    WHERE user_id IN (SELECT pg_temp.sid(n) FROM qa_users);

-- 2. 책 10권 ---------------------------------------------------
CREATE TEMP TABLE qa_books (
  n int, code text, title text, description text, grade text, price int, status text,
  sale_days int, cover text, themes text[], ep_titles text[]
) ON COMMIT DROP;

INSERT INTO qa_books VALUES
  (91001, 'BK-A', '지혜롭고 용감한 옛이야기', '꾀와 용기로 어려움을 이겨 내는 우리 이야기 여섯 편을 모았어요.',
   'grade1', 5900, 'on_sale', 5, 'qa-seed/covers/bk-a.webp', ARRAY['wisdom','courage'],
   ARRAY['해님 달님','토끼와 자라','팥죽 할머니와 호랑이','혹부리 영감','도깨비 방망이','토끼의 재판']),
  (91002, 'BK-B', '은혜를 아는 옛이야기', '고마운 마음을 잊지 않는 이야기 여섯 편을 모았어요.',
   'grade2', 7900, 'on_sale', 1, 'qa-seed/covers/bk-b.webp', ARRAY['gratitude'],
   ARRAY['은혜 갚은 까치','은혜 갚은 두꺼비','의좋은 형제','개와 고양이와 구슬','은혜 갚은 꿩','소금을 만드는 맷돌']),
  (91003, 'BK-S', '도깨비 나라 옛이야기', '도깨비가 나오는 신기한 이야기 여섯 편을 모았어요.',
   'grade2', 5900, 'suspended', 10, 'qa-seed/covers/bk-s.webp', ARRAY['courage'],
   ARRAY['도깨비감투','도깨비와 개암','반쪽이','주먹이','머리 아홉 달린 괴물','도깨비 다리']),
  (91004, 'BK-D', '효심 가득 옛이야기', '가족을 아끼는 마음을 담은 이야기 여섯 편을 모았어요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/bk-d.webp', ARRAY['filial_piety'],
   ARRAY['효녀 심청','호랑이 형님','청개구리 이야기','할미꽃 이야기','바리데기','효자와 산삼']),
  (91005, 'CK-1', '[판매검사] 표지 없음', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, NULL, ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5','검사 이야기 6']),
  (91006, 'CK-2', '[판매검사] 미리보기 없음', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/ck-2.webp', ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5','검사 이야기 6']),
  (91007, 'CK-3', '[판매검사] 편 수 부족', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/ck-3.webp', ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5']),
  (91008, 'CK-4', '[판매검사] 도식 부족', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/ck-4.webp', ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5','검사 이야기 6']),
  (91009, 'CK-5', '[판매검사] 옛말 연결 문제', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/ck-5.webp', ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5','검사 이야기 6']),
  (91010, 'CK-6', '[판매검사] 작성중 옛말', '판매 시작 검사 시험용 책이에요.',
   'grade1', 5900, 'draft', NULL, 'qa-seed/covers/ck-6.webp', ARRAY['wisdom'],
   ARRAY['검사 이야기 1','검사 이야기 2','검사 이야기 3','검사 이야기 4','검사 이야기 5','검사 이야기 6']);

-- 다시 실행하면 상태·가격을 처음 값으로 되돌린다(TC-031에서 BK-B를 판매중지한 뒤 등)
INSERT INTO books (id, title, description, grade, price, cover_path, status, first_on_sale_at)
SELECT pg_temp.sid(n), title, description, grade, price, cover, status,
       CASE WHEN sale_days IS NOT NULL THEN now() - sale_days * interval '1 day' END
  FROM qa_books
ON CONFLICT (id) DO UPDATE
   SET title = EXCLUDED.title, description = EXCLUDED.description, grade = EXCLUDED.grade,
       price = EXCLUDED.price, cover_path = EXCLUDED.cover_path, status = EXCLUDED.status,
       first_on_sale_at = EXCLUDED.first_on_sale_at;

DELETE FROM book_themes WHERE book_id IN (SELECT pg_temp.sid(n) FROM qa_books);
INSERT INTO book_themes (book_id, theme_code)
SELECT pg_temp.sid(n), unnest(themes) FROM qa_books;

-- 3. 편 (편 ID = 책 x 10 + 순서, 예: BK-A 1편 = 910011) -----------
INSERT INTO episodes (id, book_id, title, sort_order, is_textbook, reviewer, reviewed_at)
SELECT pg_temp.sid(b.n * 10 + t.ord), pg_temp.sid(b.n), t.title, t.ord::int,
       (b.code = 'BK-A' AND t.ord <= 2), '시드 검수자', current_date
  FROM qa_books b, unnest(b.ep_titles) WITH ORDINALITY AS t(title, ord)
ON CONFLICT (id) DO NOTHING;

-- 미리보기 편: 1편. CK-2만 지정하지 않는다
UPDATE books SET preview_episode_id = CASE WHEN q.code = 'CK-2' THEN NULL ELSE pg_temp.sid(q.n * 10 + 1) END
  FROM qa_books q
 WHERE books.id = pg_temp.sid(q.n);

-- 4. 본문 (블록 ID = 편 x 10 + 순서, 예: EP-A1 문단 1 = 9100111) ----
-- 4-1. BK-A: 편마다 문단 6개. 옛말 위치는 5장 연결과 맞물려 있으니 문장을 바꿀 때 함께 확인한다
INSERT INTO episode_blocks (id, episode_id, type, sort_order, text_content, text_hash)
SELECT pg_temp.sid(v.ep * 10 + t.ord), pg_temp.sid(v.ep), 'paragraph', t.ord::int, t.body,
       encode(sha256(convert_to(t.body, 'UTF8')), 'hex')
  FROM (VALUES
    (910011, ARRAY[   -- EP-A1 해님 달님 (미리보기)
      '옛날 깊은 산골에 어머니와 오누이가 살았어요. 어머니는 고개 너머 잔칫집에서 일을 하고 돌아오곤 했지요.',
      '어느 날 어머니가 떡을 이고 고개를 넘는데, 커다란 호랑이가 길을 막았어요.',
      '"하나 주면 안 잡아먹지!" 호랑이는 고개마다 나타나 먹을 것을 빼앗고, 끝내 어머니까지 잡아먹었어요.',
      '호랑이는 어머니 옷을 입고 오누이가 사는 집으로 갔어요. 오누이는 문틈으로 거친 손을 보고 깜짝 놀랐지요.',
      '오누이는 뒷문으로 도망쳐 우물가 나무 위로 올라갔어요. "하느님, 저희를 살리시려거든 튼튼한 동아줄을 내려 주세요."',
      '뒤쫓던 호랑이도 "나에게도 줄을 내려 주세요." 하고 빌었어요. 썩은 동아줄을 잡은 호랑이는 수수밭에 떨어지고, 오누이는 해와 달이 되었답니다.']),
    (910012, ARRAY[   -- EP-A2 토끼와 자라 (TC-079 본문 검색어: "햇볕에 말리려고")
      '깊은 바닷속 용궁에 사는 용왕님이 큰 병에 걸렸어요. 토끼의 간을 먹어야 낫는다는 말을 들었지요.',
      '자라가 뭍으로 나가 토끼를 찾아갔어요. "바닷속에 가면 맛있는 음식이 가득하단다."',
      '토끼는 자라 등에 업혀 바닷속으로 들어갔어요. 그런데 용왕님은 토끼의 간을 내놓으라고 했어요.',
      '토끼는 얼른 꾀를 냈어요. "제 간은 햇볕에 말리려고 바위에 두고 왔어요."',
      '용왕님은 자라에게 토끼를 데리고 가서 간을 가져오라고 했어요.',
      '뭍에 닿자 토끼는 깡충 뛰어내렸어요. "간을 빼놓고 다니는 동물이 어디 있니?" 토끼는 숲속으로 달아났답니다.']),
    (910013, ARRAY[   -- EP-A3 팥죽 할머니와 호랑이
      '팥밭을 매던 할머니 앞에 호랑이가 나타났어요. "할멈, 잡아먹어야겠다!"',
      '할머니는 "동짓날 팥죽을 쑤어 먹고 나서 잡아먹으렴." 하고 부탁했어요.',
      '동짓날이 되자 할머니는 팥죽을 쑤며 엉엉 울었어요. 그때 알밤이 데굴데굴 굴러왔어요.',
      '자라, 송곳, 맷돌, 멍석, 지게가 차례로 찾아와 팥죽 한 그릇씩 얻어먹었어요.',
      '밤이 되어 호랑이가 오자 친구들은 숨어 있던 자리에서 하나씩 나섰어요.',
      '알밤이 튀고 송곳이 찌르고 멍석이 말아, 지게가 호랑이를 강물에 풍덩 빠뜨렸답니다.']),
    (910014, ARRAY[   -- EP-A4 혹부리 영감 (TC-088: 문단 6)
      '옛날 어느 마을에 볼에 커다란 혹이 달린 영감님이 살았어요.',
      '어느 날 나무를 하다 날이 저물어 산속 빈집에서 하룻밤을 묵게 되었어요.',
      '심심해진 영감님이 노래를 부르자 도깨비들이 몰려왔어요.',
      '"그 고운 노래는 어디서 나오느냐?" 영감님은 "이 혹에서 나온다오." 하고 둘러댔어요.',
      '도깨비들은 보물을 잔뜩 주고 혹을 떼어 갔어요.',
      '이 소식을 들은 이웃 욕심쟁이 영감도 산속 빈집을 찾아갔다가, 혹을 하나 더 붙이고 돌아왔답니다.']),
    (910015, ARRAY[   -- EP-A5 도깨비 방망이
      '산에서 개암을 줍던 착한 나무꾼이 날이 저물어 빈집에 들었어요.',
      '한밤중에 도깨비들이 몰려와 방망이를 두드리며 놀았어요.',
      '"금 나와라 뚝딱!" 하면 금이, "은 나와라 뚝딱!" 하면 은이 쏟아졌어요.',
      '배가 고픈 나무꾼이 개암을 딱 깨물자, 도깨비들은 집이 무너지는 소리인 줄 알고 달아났어요.',
      '나무꾼은 도깨비들이 두고 간 방망이를 들고 집으로 돌아와 부자가 되었어요.',
      '욕심 많은 이웃도 따라 했다가 도깨비들에게 혼쭐이 났답니다.']),
    (910016, ARRAY[   -- EP-A6 토끼의 재판 (마지막 편)
      '함정에 빠진 호랑이가 지나가던 나그네에게 꺼내 달라고 빌었어요.',
      '나그네가 호랑이를 꺼내 주자, 호랑이는 배가 고프다며 나그네를 잡아먹으려 했어요.',
      '나그네는 소나무와 소에게 물었지만, 모두 사람에게 서운한 일만 이야기했어요.',
      '마지막으로 토끼에게 묻자 토끼는 "처음 모습을 봐야 판단하겠어요." 하고 꾀를 냈어요.',
      '호랑이가 다시 함정 안으로 들어가 보이자, 토끼는 나그네에게 어서 가라고 했어요.',
      '은혜를 모르는 호랑이는 함정 속에 그대로 남았고, 나그네는 무사히 집으로 돌아갔답니다.'])
  ) AS v(ep, bodies), unnest(v.bodies) WITH ORDINALITY AS t(body, ord)
ON CONFLICT (id) DO NOTHING;

-- 4-2. 나머지 9권: 편마다 같은 틀의 문단 6개. BK-D 6편만 원고를 넣지 않는다(TC-154)
--      문단 1에 "도깨비", 문단 2에 "두레박", 문단 3에 "곶감"이 들어 있다(판매검사 책 옛말 연결용)
INSERT INTO episode_blocks (id, episode_id, type, sort_order, text_content, text_hash)
SELECT pg_temp.sid(e.ep * 10 + p.ord), pg_temp.sid(e.ep), 'paragraph', p.ord, x.body,
       encode(sha256(convert_to(x.body, 'UTF8')), 'hex')
  FROM (SELECT b.n * 10 + t.ord AS ep, b.code, t.ord AS ep_ord, t.title
          FROM qa_books b, unnest(b.ep_titles) WITH ORDINALITY AS t(title, ord)
         WHERE b.code <> 'BK-A') e
  CROSS JOIN generate_series(1, 6) AS p(ord)
  CROSS JOIN LATERAL (SELECT CASE p.ord
      WHEN 1 THEN '옛날 옛적 깊은 산속에 도깨비가 살았어요. 「' || e.title || '」가 시작돼요.'
      WHEN 2 THEN '마을 사람들은 아침마다 우물에서 두레박으로 물을 길었어요.'
      WHEN 3 THEN '할머니는 겨울이 오기 전에 처마 밑에 곶감을 매달았어요.'
      ELSE '「' || e.title || '」의 ' || p.ord || '번째 장면이에요. 이야기는 조금씩 이어져요.'
    END AS body) x
 WHERE NOT (e.code = 'BK-D' AND e.ep_ord = 6)
ON CONFLICT (id) DO NOTHING;

-- 5. 옛말 --------------------------------------------------------
-- 같은 낱말이 이미 있으면(개발용 시드의 용궁·꾀·맷돌 등) 새로 넣지 않고 기존 옛말을 쓴다
INSERT INTO terms (id, word, meaning, easy_explanation, example, review_status, reviewer) VALUES
  (pg_temp.sid(92001), '동아줄', '굵고 튼튼하게 꼰 줄',               '여러 가닥을 꼬아 만든 아주 튼튼한 밧줄이에요.',      '하늘에서 동아줄이 내려왔어요.',     'reviewed', '시드 검수자'),  -- TM-LONG
  (pg_temp.sid(92002), '줄',     '무엇을 묶거나 매는 데 쓰는 긴 물건', '노끈이나 밧줄처럼 길게 늘어진 것이에요.',             '호랑이가 썩은 줄을 잡았어요.',      'reviewed', '시드 검수자'),  -- TM-SHORT
  (pg_temp.sid(92003), '두레박',  '우물물을 퍼 올리는 데 쓰는 그릇',   NULL,                                                  '두레박으로 물을 길었어요.',         'drafting', NULL),           -- TM-INC (쉬운 말 비어 있음)
  (pg_temp.sid(92004), '오누이', '오빠와 여동생, 또는 누나와 남동생', '남자 형제와 여자 형제를 함께 부르는 말이에요.',       '오누이가 나무 위로 올라갔어요.',    'reviewed', '시드 검수자'),
  (pg_temp.sid(92005), '용궁',   '바닷속에 있다는 용왕의 궁궐',       '바다 임금님이 사는 커다란 집이에요.',                 '자라는 용궁에 살아요.',             'reviewed', '시드 검수자'),
  (pg_temp.sid(92006), '꾀',     '일을 풀어 가는 묘한 생각',           '머릿속에 반짝 떠오른 좋은 방법이에요.',               '토끼가 꾀를 냈어요.',               'reviewed', '시드 검수자'),
  (pg_temp.sid(92007), '맷돌',   '곡식을 가는 데 쓰는 돌 도구',       '둥근 돌 두 개를 돌려 콩을 가는 옛날 믹서예요.',       '맷돌이 할머니를 도왔어요.',         'reviewed', '시드 검수자'),
  (pg_temp.sid(92008), '혹',     '살가죽에 불룩하게 내민 덩어리',     '몸에 동그랗게 툭 튀어나온 살덩이예요.',               '영감님 볼에 혹이 달렸어요.',        'reviewed', '시드 검수자'),
  (pg_temp.sid(92009), '방망이', '두드리거나 치는 데 쓰는 막대',       '손에 쥐고 두드리는 짧고 굵은 몽둥이예요.',            '도깨비가 방망이를 두드렸어요.',     'reviewed', '시드 검수자'),
  (pg_temp.sid(92010), '도깨비', '사람 모습을 한 옛이야기 속 존재',   '장난을 좋아하고 신기한 힘을 가진 옛이야기 친구예요.', '도깨비들이 몰려왔어요.',            'reviewed', '시드 검수자'),
  (pg_temp.sid(92011), '곶감',   '껍질을 벗겨 말린 감',               '감을 깎아 햇볕에 말려 쫀득하게 만든 간식이에요.',     '처마 밑에 곶감을 매달았어요.',      'drafting', NULL),           -- 4단은 있지만 작성중(CK-6)
  (pg_temp.sid(92012), '떡',     '곡식 가루를 쪄서 만든 음식',         '쌀가루를 쪄서 쫀득하게 만든 음식이에요.',             '어머니가 떡을 이고 갔어요.',        'reviewed', '시드 검수자')   -- EP-A1 제외 연결
ON CONFLICT (word) DO NOTHING;

-- 관련 말(4단 중 ④). 이미 관련 말이 있는 옛말에는 넣지 않는다
INSERT INTO term_relations (id, term_id, related_word)
SELECT pg_temp.sid(92100 + v.n), t.id, v.related
  FROM (VALUES (1,'동아줄','밧줄'),(2,'줄','끈'),(3,'두레박','우물'),(4,'오누이','남매'),(5,'용궁','용왕'),(6,'꾀','지혜'),
               (7,'맷돌','절구'),(8,'혹','혹부리'),(9,'방망이','도깨비감투'),(10,'도깨비','도깨비불'),(11,'곶감','감'),(12,'떡','떡국')) AS v(n, word, related)
  JOIN terms t ON t.word = v.word
 WHERE NOT EXISTS (SELECT 1 FROM term_relations r WHERE r.term_id = t.id)
ON CONFLICT (id) DO NOTHING;

-- 6. 옛말 연결 ----------------------------------------------------
-- 시작 위치는 본문에서 낱말을 찾아 계산한다(0부터 셈). block 0 = 블록 없이 "재확인 필요"
DELETE FROM term_links WHERE episode_id IN (SELECT e.id FROM episodes e JOIN qa_books q ON e.book_id = pg_temp.sid(q.n));

INSERT INTO term_links (id, episode_id, term_id, block_id, start_pos, length, matched_text, status, decided_by, decided_at)
SELECT pg_temp.sid(v.link_n), pg_temp.sid(v.ep), t.id,
       CASE WHEN v.blk > 0 THEN pg_temp.sid(v.ep * 10 + v.blk) END,
       CASE WHEN v.blk > 0 THEN strpos(b.text_content, v.word) - 1 ELSE 0 END,
       length(v.word), v.word, v.status,
       CASE WHEN v.status IN ('confirmed', 'excluded') THEN pg_temp.sid(90009) END,
       CASE WHEN v.status IN ('confirmed', 'excluded') THEN now() END
  FROM (VALUES
    -- BK-A
    (92201, 910011, 1, '오누이', 'confirmed'),
    (92202, 910011, 5, '동아줄', 'confirmed'),
    (92203, 910011, 6, '줄',     'pending'),
    (92204, 910011, 2, '떡',     'excluded'),
    (92205, 910012, 1, '용궁',   'confirmed'),
    (92206, 910012, 4, '꾀',     'confirmed'),
    (92207, 910013, 4, '맷돌',   'confirmed'),
    (92208, 910014, 1, '혹',     'confirmed'),
    (92209, 910014, 3, '도깨비', 'confirmed'),
    (92210, 910015, 2, '도깨비', 'confirmed'),
    (92211, 910015, 2, '방망이', 'confirmed'),
    (92212, 910016, 4, '꾀',     'confirmed'),
    -- CK-5: 4단 미완성 옛말 확정 + 재확인 필요 1건 / CK-6: 작성중 옛말 확정
    (92251, 910091, 2, '두레박', 'confirmed'),
    (92252, 910092, 0, '오누이', 'needs_recheck'),
    (92261, 910101, 3, '곶감',   'confirmed')
  ) AS v(link_n, ep, blk, word, status)
  JOIN terms t ON t.word = v.word
  LEFT JOIN episode_blocks b ON b.id = pg_temp.sid(v.ep * 10 + v.blk)
ON CONFLICT (id) DO NOTHING;

-- 판매검사 책(CK-1 ~ CK-6)은 편마다 문단 1의 "도깨비"를 확정 연결한다
INSERT INTO term_links (id, episode_id, term_id, block_id, start_pos, length, matched_text, status, decided_by, decided_at)
SELECT pg_temp.sid(600000000 + e.n), pg_temp.sid(e.n), t.id, pg_temp.sid(e.n * 10 + 1),
       strpos(b.text_content, '도깨비') - 1, 3, '도깨비', 'confirmed', pg_temp.sid(90009), now()
  FROM (SELECT q.n * 10 + s.ord AS n FROM qa_books q, generate_series(1, cardinality(q.ep_titles)) AS s(ord)
         WHERE q.code LIKE 'CK-%') e
  JOIN terms t ON t.word = '도깨비'
  JOIN episode_blocks b ON b.id = pg_temp.sid(e.n * 10 + 1)
ON CONFLICT (id) DO NOTHING;

-- 7. 도식 ---------------------------------------------------------
-- BK-A: 편마다 인물 관계도(문단 2 뒤), 이야기 흐름도(문단 4 뒤), 교훈 정리(문단 6 뒤)
--   도식 ID = 93000 + 편 순서 x 10 + 종류(1 관계도, 2 흐름도, 3 교훈). EP-A6 관계도는 EP-A2 것(93021)을 함께 쓴다
--   교훈 정리 도식에만 다크용 이미지가 있다
-- 판매검사 책: 공용 도식 3개(93901 ~ 93903)를 편마다 연결. CK-4는 관계도 1개만
INSERT INTO diagrams (id, title, kind, alt, original_path, dark_original_path)
SELECT pg_temp.sid(93000 + t.ord * 10 + k.i),
       t.title || ' ' || k.label, k.kind,
       '「' || t.title || '」 ' || k.alt_tail,
       'qa-seed/diagrams/original/' || (93000 + t.ord * 10 + k.i) || '.png',
       CASE WHEN k.kind = 'lesson' THEN 'qa-seed/diagrams/original/' || (93000 + t.ord * 10 + k.i) || '_dark.png' END
  FROM qa_books q, unnest(q.ep_titles) WITH ORDINALITY AS t(title, ord),
       (VALUES (1, 'character_map', '인물 관계도', '등장인물의 관계를 보여 주는 그림이에요.'),
               (2, 'story_flow',    '이야기 흐름도', '사건이 일어난 차례를 보여 주는 그림이에요.'),
               (3, 'lesson',        '교훈 정리',   '이야기가 알려 주는 교훈을 정리한 그림이에요.')) AS k(i, kind, label, alt_tail)
 WHERE q.code = 'BK-A' AND NOT (t.ord = 6 AND k.i = 1)
UNION ALL
SELECT pg_temp.sid(93900 + k.i), '[판매검사] ' || k.label, k.kind, '판매 시작 검사용 ' || k.label || '이에요.',
       'qa-seed/diagrams/original/' || (93900 + k.i) || '.png', NULL
  FROM (VALUES (1, 'character_map', '인물 관계도'), (2, 'story_flow', '이야기 흐름도'), (3, 'lesson', '교훈 정리')) AS k(i, kind, label)
ON CONFLICT (id) DO NOTHING;

INSERT INTO diagram_assets (diagram_id, mode, width, path)
SELECT d.id, m.mode, w.width,
       'qa-seed/diagrams/' || right(d.id::text, 5) || '_' || m.mode || '_' || w.width || '.webp'
  FROM diagrams d
  CROSS JOIN (VALUES ('light'), ('dark')) AS m(mode)
  CROSS JOIN (VALUES (480), (960), (1440)) AS w(width)
 WHERE d.id IN (SELECT pg_temp.sid(93000 + o * 10 + i) FROM generate_series(1, 6) o, generate_series(1, 3) i
                UNION ALL SELECT pg_temp.sid(93900 + i) FROM generate_series(1, 3) i)
   AND (m.mode = 'light' OR d.dark_original_path IS NOT NULL)
ON CONFLICT DO NOTHING;

DELETE FROM diagram_links WHERE episode_id IN (SELECT e.id FROM episodes e JOIN qa_books q ON e.book_id = pg_temp.sid(q.n));

INSERT INTO diagram_links (id, episode_id, diagram_id, after_block_id, sort_order, status)
SELECT pg_temp.sid(93500 + t.ord * 10 + k.i), pg_temp.sid(910010 + t.ord),
       pg_temp.sid(CASE WHEN t.ord = 6 AND k.i = 1 THEN 93021 ELSE 93000 + t.ord * 10 + k.i END),
       pg_temp.sid((910010 + t.ord) * 10 + k.i * 2), k.i, 'ok'
  FROM generate_series(1, 6) AS t(ord), generate_series(1, 3) AS k(i)
UNION ALL
SELECT pg_temp.sid(500000000 + (q.n * 10 + s.ord) * 10 + k.i), pg_temp.sid(q.n * 10 + s.ord),
       pg_temp.sid(93900 + k.i), pg_temp.sid((q.n * 10 + s.ord) * 10 + k.i * 2), k.i, 'ok'
  FROM qa_books q, generate_series(1, cardinality(q.ep_titles)) AS s(ord), generate_series(1, 3) AS k(i)
 WHERE q.code LIKE 'CK-%' AND (q.code <> 'CK-4' OR k.i = 1)
ON CONFLICT (id) DO NOTHING;

-- 8. 주문·이용권 --------------------------------------------------
-- 결제 완료는 실제 서비스와 같은 함수로 처리한다. 토스에 없는 결제이므로 환불 API 시험에는 쓸 수 없다
INSERT INTO orders (id, user_id, order_name, amount) VALUES
  (pg_temp.sid(94001), pg_temp.sid(90002), '지혜롭고 용감한 옛이야기 외 2권', 19700),
  (pg_temp.sid(94002), pg_temp.sid(90003), '지혜롭고 용감한 옛이야기', 5900),
  (pg_temp.sid(94003), pg_temp.sid(90004), '지혜롭고 용감한 옛이야기', 5900),
  (pg_temp.sid(94004), pg_temp.sid(90005), '지혜롭고 용감한 옛이야기', 5900)
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, book_id, book_title, price) VALUES
  (pg_temp.sid(94101), pg_temp.sid(94001), pg_temp.sid(91001), '지혜롭고 용감한 옛이야기', 5900),
  (pg_temp.sid(94102), pg_temp.sid(94001), pg_temp.sid(91003), '도깨비 나라 옛이야기',     5900),
  (pg_temp.sid(94103), pg_temp.sid(94001), pg_temp.sid(91002), '은혜를 아는 옛이야기',     7900),
  (pg_temp.sid(94104), pg_temp.sid(94002), pg_temp.sid(91001), '지혜롭고 용감한 옛이야기', 5900),
  (pg_temp.sid(94105), pg_temp.sid(94003), pg_temp.sid(91001), '지혜롭고 용감한 옛이야기', 5900),
  (pg_temp.sid(94106), pg_temp.sid(94004), pg_temp.sid(91001), '지혜롭고 용감한 옛이야기', 5900)
ON CONFLICT (id) DO NOTHING;

-- 이미 결제 완료된 주문이면 false를 돌려주고 넘어간다(다시 실행해도 안전)
SELECT confirm_order_paid(pg_temp.sid(94000 + n), 'qa-seed-payment-' || (94000 + n), '카드', NULL, now() - interval '3 days')
  FROM generate_series(1, 4) AS n;

-- TC-067: M2의 구매 시각. BK-A 3일 전, BK-B 어제, BK-S 오늘
UPDATE library_entitlements SET granted_at = now() - interval '3 days' WHERE order_item_id = pg_temp.sid(94101);
UPDATE library_entitlements SET granted_at = now() - interval '1 hour' WHERE order_item_id = pg_temp.sid(94102);
UPDATE library_entitlements SET granted_at = now() - interval '1 day'  WHERE order_item_id = pg_temp.sid(94103);

-- 9. 장바구니 -----------------------------------------------------
-- CART: BK-A·BK-B (TC-031). M1·GUEST-LOGIN은 비워 둔다(TC-026·027)
INSERT INTO cart_items (user_id, book_id) VALUES
  (pg_temp.sid(90006), pg_temp.sid(91001)),
  (pg_temp.sid(90006), pg_temp.sid(91002))
ON CONFLICT DO NOTHING;

-- 10. 읽기 기록 ---------------------------------------------------
-- M2: EP-A1·A2 완독, EP-A3 문단 3에서 멈춤(어제) → TC-067·068·091
SELECT complete_episode(pg_temp.sid(90002), pg_temp.sid(91001), pg_temp.sid(910011)),
       complete_episode(pg_temp.sid(90002), pg_temp.sid(91001), pg_temp.sid(910012)),
       save_reading_position(pg_temp.sid(90002), pg_temp.sid(91001), pg_temp.sid(910013),
                             pg_temp.sid(9100133)::text, now() - interval '1 day');

-- M2-DONE5: EP-A1 ~ A5 완독, 마지막 편(EP-A6)만 남음 → TC-102
SELECT complete_episode(pg_temp.sid(90004), pg_temp.sid(91001), pg_temp.sid(910010 + n))
  FROM generate_series(1, 5) AS n;

-- M2-PC: PC에서 EP-A4 문단 6까지 읽음 → TC-088
SELECT save_reading_position(pg_temp.sid(90005), pg_temp.sid(91001), pg_temp.sid(910014),
                             pg_temp.sid(9100146)::text, now() - interval '2 hours');

COMMIT;

-- 결과 확인 --------------------------------------------------------
-- 시드 계정·책 기준 집계. 처음 적용했을 때 기대값:
--   계정 10 / 책 10 / 편 59 / 본문 블록 348 / 옛말 연결 50 / 도식 연결 111 / 이용권 6 / 장바구니 2 / 완독 7
SELECT (SELECT count(*) FROM users u WHERE u.email LIKE 'qa-%@example.com')                     AS "계정",
       (SELECT count(*) FROM books b WHERE b.id::text LIKE '00000000-0000-4000-8000-0000000910%') AS "책",
       (SELECT count(*) FROM episodes e WHERE e.book_id::text LIKE '00000000-0000-4000-8000-0000000910%') AS "편",
       (SELECT count(*) FROM episode_blocks k JOIN episodes e ON e.id = k.episode_id
         WHERE e.book_id::text LIKE '00000000-0000-4000-8000-0000000910%')                        AS "본문 블록",
       (SELECT count(*) FROM term_links l JOIN episodes e ON e.id = l.episode_id
         WHERE e.book_id::text LIKE '00000000-0000-4000-8000-0000000910%')                        AS "옛말 연결",
       (SELECT count(*) FROM diagram_links l JOIN episodes e ON e.id = l.episode_id
         WHERE e.book_id::text LIKE '00000000-0000-4000-8000-0000000910%')                        AS "도식 연결",
       (SELECT count(*) FROM library_entitlements x JOIN users u ON u.id = x.user_id
         WHERE u.email LIKE 'qa-%@example.com' AND x.refunded_at IS NULL)                         AS "이용권",
       (SELECT count(*) FROM cart_items c JOIN users u ON u.id = c.user_id
         WHERE u.email LIKE 'qa-%@example.com')                                                   AS "장바구니",
       (SELECT count(*) FROM episode_completions c JOIN users u ON u.id = c.user_id
         WHERE u.email LIKE 'qa-%@example.com')                                                   AS "완독";
