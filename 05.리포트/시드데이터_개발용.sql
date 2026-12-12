-- ============================================================
-- 옛이야기 책방 개발용 시드 데이터 (작성일 2026-12-12)
-- ============================================================
-- 구성: 회원 5명, 관리자 5명, 책 5권
--       + 화면 확인용 연결 데이터(편, 미리보기 본문, 옛말, 주문, 이용권, 읽기 기록)
--
-- 적용 순서
--   1. supabase/migrations/20261212150000_init_schema.sql 을 먼저 적용한다.
--   2. 아래 [설정]의 비밀번호 두 개를 바꾼다(8자 이상, 영문·숫자 포함).
--      바꾸지 않으면 실행이 중단된다. 바꾼 파일은 Git에 올리지 않는다.
--   3. Supabase 개발 프로젝트의 SQL Editor에 전체를 붙여 넣고 실행한다.
--
-- 주의: 개발 프로젝트 전용이다. 운영 프로젝트에는 실행하지 않는다.
-- 다시 실행해도 중복되지 않는다. 이미 있는 계정의 비밀번호는 바뀌지 않는다.
-- 이메일은 모두 가상 주소(example.com)이고, 책 내용·가격·교과서 표시는 예시다.
-- ============================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;

-- [설정] 따옴표 안의 값을 바꾼다 ------------------------------
SELECT set_config('seed.member_password', 'CHANGE_ME', true),   -- 회원 공통 비밀번호
       set_config('seed.admin_password',  'CHANGE_ME', true);   -- 관리자 공통 비밀번호
-- ------------------------------------------------------------

DO $$
DECLARE k text; v text;
BEGIN
  FOREACH k IN ARRAY ARRAY['seed.member_password', 'seed.admin_password'] LOOP
    v := current_setting(k);
    IF v = 'CHANGE_ME' OR length(v) < 8 OR v !~ '[A-Za-z]' OR v !~ '[0-9]' THEN
      RAISE EXCEPTION '% 값을 바꿔 주세요(8자 이상, 영문·숫자 포함)', k;
    END IF;
  END LOOP;
END $$;

-- 시드 전용 고정 ID(UUID v4 형식)를 만드는 임시 함수
CREATE OR REPLACE FUNCTION pg_temp.sid(n bigint) RETURNS uuid LANGUAGE sql IMMUTABLE AS
$$ SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

-- 1. 회원 5명 (ID 101 ~ 105): 이메일 3, 카카오 1, 구글 1 --------
INSERT INTO users (id, email, password_hash, role, signup_provider, age_confirmed_at, terms_agreed_at, privacy_agreed_at)
SELECT pg_temp.sid(n), email,
       CASE WHEN provider = 'email' THEN crypt(current_setting('seed.member_password'), gen_salt('bf', 10)) END,
       'member', provider, now(), now(), now()
  FROM (VALUES
    (101, 'member1@example.com', 'email'),
    (102, 'member2@example.com', 'email'),
    (103, 'member3@example.com', 'email'),
    (104, 'member4@example.com', 'kakao'),
    (105, 'member5@example.com', 'google')
  ) AS v(n, email, provider)
ON CONFLICT DO NOTHING;

-- 소셜 ID는 가짜 값이다. 이 두 계정으로 실제 소셜 로그인은 되지 않는다
INSERT INTO user_identities (id, user_id, provider, provider_user_id, provider_email) VALUES
  (pg_temp.sid(151), pg_temp.sid(104), 'kakao',  'seed-kakao-104',  'member4@example.com'),
  (pg_temp.sid(152), pg_temp.sid(105), 'google', 'seed-google-105', 'member5@example.com')
ON CONFLICT DO NOTHING;

INSERT INTO user_settings (user_id, font_size, theme) VALUES
  (pg_temp.sid(101), 'large',  'light'),
  (pg_temp.sid(102), 'xlarge', 'dark')
ON CONFLICT DO NOTHING;

-- 2. 관리자 5명 (ID 201 ~ 205) ----------------------------------
INSERT INTO users (id, email, password_hash, role, signup_provider, age_confirmed_at, terms_agreed_at, privacy_agreed_at)
SELECT pg_temp.sid(200 + n), 'admin' || n || '@example.com',
       crypt(current_setting('seed.admin_password'), gen_salt('bf', 10)), 'admin', 'email', now(), now(), now()
  FROM generate_series(1, 5) AS n
ON CONFLICT DO NOTHING;

-- 3. 책 5권 (ID 301 ~ 305): 판매중 3, 판매중지 1, 준비중 1 ------
-- 표지 파일이 없으므로 cover_path는 비워 둔다
INSERT INTO themes (code, label, sort_order) VALUES ('friendship', '우정', 5) ON CONFLICT DO NOTHING;

INSERT INTO books (id, title, description, grade, price, status, first_on_sale_at) VALUES
  (pg_temp.sid(301), '교과서에 나오는 옛이야기', '처음 만나는 우리 이야기 일곱 편을 모았어요.',       'grade1',   5900, 'on_sale',   now() - interval '3 days'),
  (pg_temp.sid(302), '지혜로운 옛이야기',       '생각이 자라는 우리 이야기 여섯 편을 모았어요.',     'grade2',   5900, 'on_sale',   now() - interval '2 days'),
  (pg_temp.sid(303), '은혜 갚은 옛이야기',      '마음이 따뜻해지는 우리 이야기 여덟 편을 모았어요.', 'together', 5900, 'on_sale',   now() - interval '1 day'),
  (pg_temp.sid(304), '용감한 옛이야기',         '씩씩한 주인공이 나오는 이야기 여섯 편을 모았어요.', 'grade2',   5900, 'suspended', now() - interval '10 days'),
  (pg_temp.sid(305), '효성 깊은 옛이야기',      '가족을 아끼는 마음을 담은 이야기 여섯 편을 모았어요.', 'grade1', 5900, 'draft',     NULL)
ON CONFLICT DO NOTHING;

INSERT INTO book_themes (book_id, theme_code) VALUES
  (pg_temp.sid(301), 'filial_piety'), (pg_temp.sid(301), 'gratitude'),
  (pg_temp.sid(302), 'wisdom'),       (pg_temp.sid(302), 'courage'),
  (pg_temp.sid(303), 'gratitude'),    (pg_temp.sid(303), 'friendship'),
  (pg_temp.sid(304), 'courage'),      (pg_temp.sid(304), 'wisdom'),
  (pg_temp.sid(305), 'filial_piety')
ON CONFLICT DO NOTHING;

-- 4. 편 33개 (ID = 책 ID x 100 + 순서, 예: 30101) ---------------
INSERT INTO episodes (id, book_id, title, sort_order, is_textbook)
SELECT pg_temp.sid(b.n * 100 + t.ord), pg_temp.sid(b.n), t.title, t.ord::int, (b.n = 301 AND t.ord <= 2)
  FROM (VALUES
    (301, ARRAY['흥부와 놀부','해님 달님','은혜 갚은 까치','혹부리 영감','금도끼 은도끼','호랑이와 곶감','견우와 직녀']),
    (302, ARRAY['토끼와 자라','토끼의 재판','떡 먹기 내기','젊어지는 샘물','자린고비','재주 많은 다섯 친구']),
    (303, ARRAY['은혜 갚은 호랑이','은혜 갚은 두꺼비','선녀와 나무꾼','우렁이 각시','의좋은 형제','개와 고양이와 구슬','은혜 갚은 꿩','소금을 만드는 맷돌']),
    (304, ARRAY['팥죽 할머니와 호랑이','도깨비 방망이','도깨비감투','반쪽이','머리 아홉 달린 괴물','주먹이']),
    (305, ARRAY['효녀 심청','호랑이 형님','청개구리 이야기','할미꽃 이야기','바리데기','효자와 산삼'])
  ) AS b(n, titles), unnest(b.titles) WITH ORDINALITY AS t(title, ord)
ON CONFLICT (id) DO NOTHING;

UPDATE books SET preview_episode_id = pg_temp.sid(n * 100 + 1)
  FROM generate_series(301, 305) AS n
 WHERE books.id = pg_temp.sid(n) AND preview_episode_id IS NULL;

-- 5. 미리보기 편 본문 (책마다 첫 편, 문단 4개씩) -----------------
INSERT INTO episode_blocks (id, episode_id, type, sort_order, text_content, text_hash)
SELECT pg_temp.sid(v.ep * 100 + t.ord), pg_temp.sid(v.ep), 'paragraph', t.ord::int, t.body,
       encode(sha256(convert_to(t.body, 'UTF8')), 'hex')
  FROM (VALUES
    (30101, ARRAY[
      '옛날 어느 마을에 흥부와 놀부 형제가 살았어요. 형 놀부는 심술보가 덕지덕지 붙은 욕심쟁이였어요.',
      '어느 봄날, 흥부는 다리를 다친 제비를 보았어요. 흥부는 헝겊으로 제비 다리를 꼭 감싸 주었어요.',
      '이듬해 봄, 제비가 박씨 하나를 물고 돌아왔어요. 흥부는 박씨를 마당에 정성껏 심었지요.',
      '가을이 되자 커다란 박이 열렸어요. 박을 타니 쌀과 보물이 와르르 쏟아졌답니다.']),
    (30201, ARRAY[
      '깊은 바닷속 용궁에 사는 용왕님이 큰 병에 걸렸어요. 토끼의 간을 먹어야 낫는다고 했지요.',
      '자라는 뭍으로 나가 토끼를 만났어요. "바닷속에 가면 맛있는 음식이 아주 많단다." 하고 말했어요.',
      '용왕님 앞에 선 토끼는 얼른 꾀를 냈어요. "제 간은 햇볕에 말리려고 바위에 두고 왔어요."',
      '자라는 토끼를 다시 뭍으로 데려다주었어요. 토끼는 깡충깡충 숲속으로 달아났답니다.']),
    (30301, ARRAY[
      '한 나무꾼이 산길을 가다가 끙끙 앓는 호랑이를 만났어요. 호랑이는 입을 크게 벌리고 있었지요.',
      '들여다보니 목에 비녀가 걸려 있었어요. 나무꾼은 무서웠지만 손을 넣어 살며시 빼 주었어요.',
      '그날부터 아침마다 마당에 땔감이 쌓여 있었어요. 호랑이가 밤새 가져다 놓은 것이었어요.',
      '나무꾼과 호랑이는 서로를 아끼는 좋은 친구가 되었답니다.']),
    (30401, ARRAY[
      '팥밭을 매던 할머니 앞에 호랑이가 나타났어요. "동짓날 팥죽을 먹고 나서 할멈을 잡아먹겠다!"',
      '동짓날이 되자 할머니는 팥죽을 쑤며 엉엉 울었어요. 그때 맷돌과 밤톨이 다가왔어요.',
      '"팥죽 한 그릇 주면 우리가 도와줄게요." 지게와 멍석도 팥죽을 먹고 자리를 잡았지요.',
      '친구들은 힘을 모아 호랑이를 멀리 쫓아냈어요. 할머니는 오래오래 행복하게 살았답니다.']),
    (30501, ARRAY[
      '옛날에 심청이라는 아이가 앞을 못 보는 아버지와 살았어요. 심청이는 아버지를 정성껏 모셨어요.',
      '어느 날 공양미 삼백 석을 바치면 아버지가 눈을 뜬다는 말을 들었어요.',
      '심청이는 쌀을 얻으려고 뱃사람을 따라가 인당수에 몸을 던졌어요. 용왕님은 심청이를 구해 주었지요.',
      '연꽃을 타고 돌아온 심청이는 아버지를 다시 만났어요. 아버지는 깜짝 놀라 눈을 번쩍 떴답니다.'])
  ) AS v(ep, bodies), unnest(v.bodies) WITH ORDINALITY AS t(body, ord)
ON CONFLICT (id) DO NOTHING;

-- 6. 옛말 10개와 본문 연결 (ID 601 ~ 610) ------------------------
INSERT INTO terms (id, word, meaning, easy_explanation, example, review_status, reviewer) VALUES
  (pg_temp.sid(601), '심술보', '심술이 가득한 사람이나 그런 마음',   '심술을 부리는 마음이 주머니처럼 불룩하게 찼다는 말이에요.',     '놀부는 심술보가 덕지덕지 붙었어요.',   'reviewed', '시드 검수자'),
  (pg_temp.sid(602), '박씨',   '박의 씨앗',                           '심으면 둥근 박이 열리는 작은 씨앗이에요.',                       '제비가 박씨를 물고 왔어요.',           'reviewed', '시드 검수자'),
  (pg_temp.sid(603), '용궁',   '바닷속에 있다는 용왕의 궁궐',         '바다 임금님이 사는 커다란 집이에요.',                             '자라는 용궁에 살아요.',                'reviewed', '시드 검수자'),
  (pg_temp.sid(604), '꾀',     '일을 풀어 가는 묘한 생각',             '머릿속에 반짝 떠오른 좋은 방법이에요.',                           '토끼가 꾀를 냈어요.',                  'reviewed', '시드 검수자'),
  (pg_temp.sid(605), '비녀',   '쪽 찐 머리를 고정하는 긴 장신구',     '머리가 풀리지 않게 꽂는 긴 막대 모양 머리핀이에요.',             '목에 비녀가 걸렸어요.',                'reviewed', '시드 검수자'),
  (pg_temp.sid(606), '땔감',   '불을 때는 데 쓰는 나무',               '방을 따뜻하게 하거나 밥을 지을 때 태우는 나무예요.',             '마당에 땔감이 쌓였어요.',              'reviewed', '시드 검수자'),
  (pg_temp.sid(607), '맷돌',   '곡식을 가는 데 쓰는 돌 도구',         '둥근 돌 두 개를 빙글빙글 돌려 콩을 가는 옛날 믹서예요.',         '맷돌이 할머니를 도왔어요.',            'reviewed', '시드 검수자'),
  (pg_temp.sid(608), '지게',   '짐을 얹어 등에 지는 나무 도구',       '무거운 짐을 싣고 등에 메는 나무 가방이에요.',                     '지게가 호랑이를 날랐어요.',            'reviewed', '시드 검수자'),
  (pg_temp.sid(609), '공양미', '부처님께 바치는 쌀',                   '소원을 빌며 절에 드리는 쌀이에요.',                               '공양미 삼백 석을 바쳤어요.',           'reviewed', '시드 검수자'),
  (pg_temp.sid(610), '인당수', '심청이 몸을 던졌다는 이야기 속 바다', '물살이 아주 세서 뱃사람들이 무서워한 바다예요.',                 '배가 인당수에 닿았어요.',              'reviewed', '시드 검수자')
ON CONFLICT DO NOTHING;

INSERT INTO term_relations (id, term_id, related_word)
SELECT pg_temp.sid(650 + v.n), pg_temp.sid(600 + v.n), v.word
  FROM (VALUES (1,'욕심쟁이'),(2,'박'),(3,'용왕'),(4,'지혜'),(5,'쪽머리'),(6,'장작'),(7,'절구'),(8,'나무꾼'),(9,'절'),(10,'바다')) AS v(n, word)
 WHERE EXISTS (SELECT 1 FROM terms WHERE id = pg_temp.sid(600 + v.n))
ON CONFLICT DO NOTHING;

-- 편마다 첫 등장 위치 1곳에 확정 연결. 시작 위치는 본문에서 찾아 계산한다
INSERT INTO term_links (id, episode_id, term_id, block_id, start_pos, length, matched_text, status, decided_by, decided_at)
SELECT DISTINCT ON (t.id) pg_temp.sid(700 + v.n), b.episode_id, t.id, b.id, strpos(b.text_content, t.word) - 1,
       length(t.word), t.word, 'confirmed', pg_temp.sid(201), now()
  FROM (VALUES (1,30101),(2,30101),(3,30201),(4,30201),(5,30301),(6,30301),(7,30401),(8,30401),(9,30501),(10,30501)) AS v(n, ep)
  JOIN terms t ON t.id = pg_temp.sid(600 + v.n)
  JOIN episode_blocks b ON b.episode_id = pg_temp.sid(v.ep) AND strpos(b.text_content, t.word) > 0
 ORDER BY t.id, b.sort_order
ON CONFLICT DO NOTHING;

-- 7. 주문·이용권·장바구니 ----------------------------------------
-- 회원1: 1·2권 구매 / 회원2: 3권 구매 / 회원3: 장바구니에 1·3권 / 회원4·5: 구매 없음
-- 결제 완료는 실제 서비스와 같은 함수로 처리한다. 토스에 없는 결제이므로 환불 API 시험에는 쓸 수 없다
INSERT INTO orders (id, user_id, order_name, amount) VALUES
  (pg_temp.sid(801), pg_temp.sid(101), '교과서에 나오는 옛이야기 외 1권', 11800),
  (pg_temp.sid(802), pg_temp.sid(102), '은혜 갚은 옛이야기', 5900)
ON CONFLICT DO NOTHING;

INSERT INTO order_items (id, order_id, book_id, book_title, price) VALUES
  (pg_temp.sid(811), pg_temp.sid(801), pg_temp.sid(301), '교과서에 나오는 옛이야기', 5900),
  (pg_temp.sid(812), pg_temp.sid(801), pg_temp.sid(302), '지혜로운 옛이야기', 5900),
  (pg_temp.sid(813), pg_temp.sid(802), pg_temp.sid(303), '은혜 갚은 옛이야기', 5900)
ON CONFLICT DO NOTHING;

SELECT confirm_order_paid(pg_temp.sid(801), 'seed-payment-801', '카드', NULL, now()),
       confirm_order_paid(pg_temp.sid(802), 'seed-payment-802', '간편결제', '카카오페이', now());

INSERT INTO cart_items (user_id, book_id) VALUES
  (pg_temp.sid(103), pg_temp.sid(301)),
  (pg_temp.sid(103), pg_temp.sid(303))
ON CONFLICT DO NOTHING;

-- 8. 읽기 기록: 회원1이 1권 첫 편을 완독, 2권 첫 편은 읽는 중 -----
SELECT complete_episode(pg_temp.sid(101), pg_temp.sid(301), pg_temp.sid(30101)),
       save_reading_position(pg_temp.sid(101), pg_temp.sid(301), pg_temp.sid(30101), pg_temp.sid(3010104)::text, now() - interval '1 hour'),
       save_reading_position(pg_temp.sid(101), pg_temp.sid(302), pg_temp.sid(30201), pg_temp.sid(3020102)::text, now());

COMMIT;

-- 결과 확인: 5 / 5 / 5 / 33 / 20 / 10 / 10 / 3 이면 정상(빈 DB에 처음 적용한 경우)
SELECT (SELECT count(*) FROM users WHERE role = 'member')  AS "회원",
       (SELECT count(*) FROM users WHERE role = 'admin')   AS "관리자",
       (SELECT count(*) FROM books)                        AS "책",
       (SELECT count(*) FROM episodes)                     AS "편",
       (SELECT count(*) FROM episode_blocks)               AS "본문 블록",
       (SELECT count(*) FROM terms)                        AS "옛말",
       (SELECT count(*) FROM term_links)                   AS "옛말 연결",
       (SELECT count(*) FROM library_entitlements)         AS "이용권";

-- 시드를 지우고 싶으면 개발 프로젝트를 초기화(supabase db reset)한 뒤 마이그레이션부터 다시 적용한다.
