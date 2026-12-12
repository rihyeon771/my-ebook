-- 전래동화 전자책 초기 스키마
-- 원본: 03.구현문서/데이터베이스설계서.md 부록 A (DDL)

-- A.1 회원·인증
CREATE TABLE users (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email            varchar(255) NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash    varchar(100),
  role             varchar(10)  NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
  signup_provider  varchar(10)  NOT NULL CHECK (signup_provider IN ('email','kakao','google')),
  age_confirmed_at  timestamptz NOT NULL,
  terms_agreed_at   timestamptz NOT NULL,
  privacy_agreed_at timestamptz NOT NULL,
  created_at       timestamptz  NOT NULL DEFAULT now(),
  updated_at       timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT ck_users_email_password CHECK (signup_provider <> 'email' OR password_hash IS NOT NULL)
);

CREATE TABLE user_identities (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider         varchar(10)  NOT NULL CHECK (provider IN ('kakao','google')),
  provider_user_id varchar(255) NOT NULL,
  provider_email   varchar(255),
  linked_at        timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_identities_provider_uid UNIQUE (provider, provider_user_id),
  CONSTRAINT uq_user_identities_user_provider UNIQUE (user_id, provider)
);

CREATE TABLE sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash   char(64)    NOT NULL UNIQUE,
  expires_at   timestamptz NOT NULL,
  revoked_at   timestamptz,
  last_used_at timestamptz NOT NULL DEFAULT now(),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_attempts (
  email          varchar(255) PRIMARY KEY,
  fail_count     integer      NOT NULL DEFAULT 0 CHECK (fail_count >= 0),
  locked_until   timestamptz,
  last_failed_at timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE user_settings (
  user_id    uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  font_size  varchar(10) NOT NULL DEFAULT 'large' CHECK (font_size IN ('normal','large','xlarge')),
  theme      varchar(10) NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- A.2 책·편·원고
CREATE TABLE themes (
  code       varchar(30) PRIMARY KEY,
  label      varchar(30) NOT NULL UNIQUE,
  sort_order integer     NOT NULL DEFAULT 0
);

CREATE TABLE books (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title              varchar(100) NOT NULL CHECK (btrim(title) <> ''),
  description        text,
  grade              varchar(10)  CHECK (grade IN ('grade1','grade2','together')),
  price              integer      NOT NULL CHECK (price >= 1),
  cover_path         text,
  status             varchar(10)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','on_sale','suspended')),
  preview_episode_id uuid,
  first_on_sale_at   timestamptz,
  created_at         timestamptz  NOT NULL DEFAULT now(),
  updated_at         timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE book_themes (
  book_id    uuid        NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  theme_code varchar(30) NOT NULL REFERENCES themes(code) ON UPDATE CASCADE,
  PRIMARY KEY (book_id, theme_code)
);

CREATE TABLE episodes (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id                uuid         NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title                  varchar(100) NOT NULL CHECK (btrim(title) <> ''),
  sort_order             integer      NOT NULL CHECK (sort_order >= 1),
  is_textbook            boolean      NOT NULL DEFAULT false,
  manuscript_path        text,
  manuscript_file_name   varchar(255),
  manuscript_uploaded_at timestamptz,
  reviewer               varchar(50),
  reviewed_at            date,
  created_at             timestamptz  NOT NULL DEFAULT now(),
  updated_at             timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT uq_episodes_book_id UNIQUE (book_id, id),
  CONSTRAINT uq_episodes_book_order UNIQUE (book_id, sort_order) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT ck_episodes_review CHECK ((reviewer IS NULL) = (reviewed_at IS NULL))
);

-- 미리보기 편은 반드시 같은 책의 편이어야 하고, 지정된 동안 삭제할 수 없다
ALTER TABLE books ADD CONSTRAINT fk_books_preview_episode
  FOREIGN KEY (id, preview_episode_id) REFERENCES episodes (book_id, id);

CREATE TABLE illustrations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id      uuid         NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  file_name       varchar(255) NOT NULL,
  alt             text         NOT NULL CHECK (btrim(alt) <> ''),
  original_path   text         NOT NULL,
  asset_base_path text         NOT NULL,
  created_at      timestamptz  NOT NULL DEFAULT now(),
  updated_at      timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT uq_illustrations_file UNIQUE (episode_id, file_name)
);

CREATE TABLE episode_blocks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id      uuid        NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  type            varchar(20) NOT NULL CHECK (type IN ('paragraph','illustration')),
  sort_order      integer     NOT NULL CHECK (sort_order >= 1),
  text_content    text,
  text_hash       char(64),
  illustration_id uuid        REFERENCES illustrations(id) ON DELETE SET NULL,
  marker          varchar(300),
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_episode_blocks_episode_id UNIQUE (episode_id, id),
  CONSTRAINT uq_episode_blocks_order UNIQUE (episode_id, sort_order) DEFERRABLE INITIALLY DEFERRED,
  CONSTRAINT ck_episode_blocks_type CHECK (
    (type = 'paragraph'    AND text_content IS NOT NULL AND text_hash IS NOT NULL AND illustration_id IS NULL AND marker IS NULL) OR
    (type = 'illustration' AND text_content IS NULL AND text_hash IS NULL AND marker IS NOT NULL))
);

-- A.3 옛말
CREATE TABLE terms (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  word             varchar(50) NOT NULL UNIQUE CHECK (btrim(word) <> ''),
  meaning          varchar(200),
  easy_explanation text,
  example          text,
  review_status    varchar(10) NOT NULL DEFAULT 'drafting' CHECK (review_status IN ('drafting','reviewed')),
  reviewer         varchar(50),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_terms_reviewer CHECK (review_status <> 'reviewed' OR reviewer IS NOT NULL)
);

CREATE TABLE term_aliases (
  term_id uuid        NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  alias   varchar(50) NOT NULL CHECK (btrim(alias) <> ''),
  PRIMARY KEY (term_id, alias)
);

CREATE TABLE term_relations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id         uuid    NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  related_term_id uuid    REFERENCES terms(id),
  related_word    varchar(50),
  sort_order      integer NOT NULL DEFAULT 1,
  CONSTRAINT ck_term_relations_one CHECK (num_nonnulls(related_term_id, related_word) = 1),
  CONSTRAINT ck_term_relations_self CHECK (related_term_id <> term_id),
  CONSTRAINT uq_term_relations_term UNIQUE (term_id, related_term_id)
);

CREATE TABLE term_links (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id   uuid        NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  term_id      uuid        NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  block_id     uuid,
  start_pos    integer     NOT NULL CHECK (start_pos >= 0),
  length       integer     NOT NULL CHECK (length >= 1),
  matched_text varchar(50) NOT NULL,
  status       varchar(15) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','excluded','needs_recheck')),
  decided_by   uuid        REFERENCES users(id),
  decided_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_term_links_block FOREIGN KEY (episode_id, block_id) REFERENCES episode_blocks (episode_id, id),
  CONSTRAINT uq_term_links_position UNIQUE (term_id, block_id, start_pos),
  CONSTRAINT ck_term_links_block CHECK (block_id IS NOT NULL OR status = 'needs_recheck')
);

-- A.4 도식
CREATE TABLE diagrams (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title              varchar(100) NOT NULL CHECK (btrim(title) <> ''),
  kind               varchar(20)  NOT NULL CHECK (kind IN ('character_map','story_flow','lesson')),
  alt                text         NOT NULL CHECK (btrim(alt) <> ''),
  original_path      text         NOT NULL,
  dark_original_path text,
  created_at         timestamptz  NOT NULL DEFAULT now(),
  updated_at         timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE diagram_assets (
  diagram_id uuid       NOT NULL REFERENCES diagrams(id) ON DELETE CASCADE,
  mode       varchar(5) NOT NULL CHECK (mode IN ('light','dark')),
  width      integer    NOT NULL CHECK (width > 0),
  path       text       NOT NULL UNIQUE,
  PRIMARY KEY (diagram_id, mode, width)
);

CREATE TABLE diagram_links (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id     uuid        NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  diagram_id     uuid        NOT NULL REFERENCES diagrams(id),
  after_block_id uuid,
  sort_order     integer     NOT NULL DEFAULT 1,
  status         varchar(15) NOT NULL DEFAULT 'ok' CHECK (status IN ('ok','needs_recheck')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_diagram_links_block FOREIGN KEY (episode_id, after_block_id) REFERENCES episode_blocks (episode_id, id),
  CONSTRAINT uq_diagram_links_episode_diagram UNIQUE (episode_id, diagram_id),
  CONSTRAINT ck_diagram_links_block CHECK (after_block_id IS NOT NULL OR status = 'needs_recheck')
);

-- A.5 장바구니·주문·이용권
CREATE TABLE cart_items (
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id    uuid        NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);

CREATE TABLE orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid         NOT NULL REFERENCES users(id),
  order_name         varchar(150) NOT NULL,
  amount             integer      NOT NULL CHECK (amount >= 1),
  refunded_amount    integer      NOT NULL DEFAULT 0,
  status             varchar(20)  NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','paid','failed','canceled','expired','refunded','partially_refunded')),
  expires_at         timestamptz  NOT NULL DEFAULT now() + interval '30 minutes',
  payment_key        varchar(200) UNIQUE,
  payment_method     varchar(30),
  easy_pay_provider  varchar(30),
  approved_at        timestamptz,
  fail_code          varchar(100),
  fail_message       text,
  needs_manual_check boolean      NOT NULL DEFAULT false,
  created_at         timestamptz  NOT NULL DEFAULT now(),
  updated_at         timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT ck_orders_paid CHECK (status NOT IN ('paid','refunded','partially_refunded')
                                   OR (payment_key IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT ck_orders_refunded_amount CHECK (CASE status
    WHEN 'refunded'           THEN refunded_amount = amount
    WHEN 'partially_refunded' THEN refunded_amount > 0 AND refunded_amount < amount
    ELSE refunded_amount = 0 END)
);

CREATE TABLE order_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    uuid         NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  book_id     uuid         REFERENCES books(id) ON DELETE SET NULL,
  book_title  varchar(100) NOT NULL,
  price       integer      NOT NULL CHECK (price >= 1),
  refunded_at timestamptz,
  CONSTRAINT uq_order_items_order_book UNIQUE (order_id, book_id)
);

CREATE TABLE order_status_history (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id    uuid        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status varchar(20),
  to_status   varchar(20) NOT NULL,
  actor_id    uuid        REFERENCES users(id),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE refunds (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid         NOT NULL REFERENCES orders(id),
  amount           integer      NOT NULL CHECK (amount >= 1),
  reason           varchar(200) NOT NULL CHECK (btrim(reason) <> ''),
  status           varchar(25)  NOT NULL DEFAULT 'requested'
                   CHECK (status IN ('requested','completed','failed','pg_canceled_db_pending','unknown')),
  requested_by     uuid         NOT NULL REFERENCES users(id),
  pg_error_code    varchar(100),
  pg_error_message text,
  pg_canceled_at   timestamptz,
  completed_at     timestamptz,
  created_at       timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE refund_items (
  refund_id     uuid NOT NULL REFERENCES refunds(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES order_items(id),
  PRIMARY KEY (refund_id, order_item_id)
);

CREATE TABLE library_entitlements (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid        NOT NULL REFERENCES users(id),
  book_id       uuid        NOT NULL REFERENCES books(id),
  order_item_id uuid        NOT NULL REFERENCES order_items(id),
  granted_at    timestamptz NOT NULL DEFAULT now(),
  refunded_at   timestamptz,
  CONSTRAINT uq_entitlements_item_book UNIQUE (order_item_id, book_id)
);

-- A.6 읽기 기록
CREATE TABLE reading_positions (
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id    uuid        NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  episode_id uuid        REFERENCES episodes(id) ON DELETE SET NULL,
  block_ref  varchar(50),
  saved_at   timestamptz NOT NULL,
  PRIMARY KEY (user_id, book_id)
);

CREATE TABLE episode_completions (
  user_id      uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  episode_id   uuid        NOT NULL,
  book_id      uuid        NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, episode_id),
  CONSTRAINT fk_episode_completions_episode FOREIGN KEY (book_id, episode_id)
    REFERENCES episodes (book_id, id) ON DELETE CASCADE
);

CREATE TABLE book_completions (
  user_id                 uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id                 uuid        NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  completed_at            timestamptz NOT NULL DEFAULT now(),
  completed_episode_count integer     NOT NULL CHECK (completed_episode_count >= 1),
  total_episode_count     integer     NOT NULL CHECK (total_episode_count >= 1),
  PRIMARY KEY (user_id, book_id)
);

-- A.7 이벤트·로그 (events는 FK를 두지 않는다: 5.4절)
CREATE TABLE events (
  id           uuid PRIMARY KEY,
  type         varchar(30) NOT NULL CHECK (type IN ('episode_open','preview_open','term_popup_open',
                 'diagram_zoom_open','episode_complete','book_complete','payment_complete')),
  user_id      uuid,
  anonymous_id uuid,
  book_id      uuid,
  episode_id   uuid,
  target_id    uuid,
  properties   jsonb       NOT NULL DEFAULT '{}'::jsonb,
  occurred_at  timestamptz NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_events_actor CHECK (num_nonnulls(user_id, anonymous_id) = 1),
  CONSTRAINT ck_events_target CHECK (type NOT IN ('term_popup_open','diagram_zoom_open') OR target_id IS NOT NULL),
  CONSTRAINT ck_events_book CHECK (type = 'payment_complete' OR book_id IS NOT NULL)
);

CREATE TABLE publish_check_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id      uuid        NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  result       varchar(10) NOT NULL CHECK (result IN ('pass','warning')),
  checks       jsonb       NOT NULL,
  confirmed_by uuid        NOT NULL REFERENCES users(id),
  confirmed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_audit_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id    uuid        NOT NULL REFERENCES users(id),
  action      varchar(50) NOT NULL,
  target_type varchar(30) NOT NULL,
  target_id   uuid        NOT NULL,
  changes     jsonb       NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_error_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        varchar(50) NOT NULL,
  message     text        NOT NULL,
  context     jsonb       NOT NULL DEFAULT '{}'::jsonb,
  resolved_at timestamptz,
  resolved_by uuid        REFERENCES users(id),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- A.8 인덱스 (PK·UNIQUE 제약으로 생기는 인덱스 제외)
CREATE INDEX idx_users_created            ON users (created_at DESC);
CREATE INDEX idx_sessions_user            ON sessions (user_id);
CREATE INDEX idx_sessions_expires         ON sessions (expires_at);
CREATE INDEX idx_books_status_sale        ON books (status, first_on_sale_at DESC);
CREATE INDEX idx_book_themes_theme        ON book_themes (theme_code);
CREATE INDEX idx_episode_blocks_illust    ON episode_blocks (illustration_id);
CREATE INDEX idx_term_relations_related   ON term_relations (related_term_id);
CREATE UNIQUE INDEX uq_term_links_confirmed ON term_links (episode_id, term_id) WHERE status = 'confirmed';
CREATE INDEX idx_term_links_episode       ON term_links (episode_id, status);
CREATE INDEX idx_term_links_block         ON term_links (block_id);
CREATE INDEX idx_diagram_links_diagram    ON diagram_links (diagram_id);
CREATE INDEX idx_diagram_links_block      ON diagram_links (after_block_id);
CREATE INDEX idx_cart_items_book          ON cart_items (book_id);
CREATE INDEX idx_orders_user              ON orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status            ON orders (status, created_at DESC);
CREATE INDEX idx_orders_created           ON orders (created_at DESC);
CREATE INDEX idx_orders_pending_expires   ON orders (expires_at) WHERE status = 'pending';
CREATE INDEX idx_order_items_book         ON order_items (book_id);
CREATE INDEX idx_order_status_history     ON order_status_history (order_id, created_at);
CREATE INDEX idx_refunds_order            ON refunds (order_id);
CREATE UNIQUE INDEX uq_refunds_in_progress ON refunds (order_id)
  WHERE status IN ('requested','pg_canceled_db_pending','unknown');
CREATE INDEX idx_refund_items_item        ON refund_items (order_item_id);
CREATE UNIQUE INDEX uq_entitlements_active ON library_entitlements (user_id, book_id) WHERE refunded_at IS NULL;
CREATE INDEX idx_entitlements_book        ON library_entitlements (book_id);
CREATE INDEX idx_reading_positions_episode ON reading_positions (episode_id);
CREATE INDEX idx_episode_completions_book ON episode_completions (book_id, episode_id);
CREATE INDEX idx_book_completions_book    ON book_completions (book_id);
CREATE INDEX idx_events_type_book_time    ON events (type, book_id, occurred_at);
CREATE INDEX idx_events_time              ON events (occurred_at);
CREATE INDEX idx_publish_check_logs_book  ON publish_check_logs (book_id, confirmed_at DESC);
CREATE INDEX idx_admin_audit_logs_target  ON admin_audit_logs (target_type, target_id, created_at DESC);
CREATE INDEX idx_app_error_logs_open      ON app_error_logs (created_at DESC) WHERE resolved_at IS NULL;

-- A.9 트리거
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER trg_users_updated         BEFORE UPDATE ON users         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_user_settings_updated BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_books_updated         BEFORE UPDATE ON books         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_episodes_updated      BEFORE UPDATE ON episodes      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_illustrations_updated BEFORE UPDATE ON illustrations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_terms_updated         BEFORE UPDATE ON terms         FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_diagrams_updated      BEFORE UPDATE ON diagrams      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated        BEFORE UPDATE ON orders        FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 블록이 지워지면 확정 연결·도식 연결은 "재확인 필요"로, 미처리·제외 후보는 삭제
CREATE FUNCTION detach_block_links() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  DELETE FROM term_links WHERE block_id = OLD.id AND status IN ('pending','excluded');
  UPDATE term_links    SET status = 'needs_recheck', block_id = NULL       WHERE block_id = OLD.id;
  UPDATE diagram_links SET status = 'needs_recheck', after_block_id = NULL WHERE after_block_id = OLD.id;
  RETURN OLD;
END $$;
CREATE TRIGGER trg_episode_blocks_detach BEFORE DELETE ON episode_blocks FOR EACH ROW EXECUTE FUNCTION detach_block_links();

-- 옛말이 지워지면 이를 관련 말로 쓰던 항목은 자유 입력 낱말로 남긴다(다른 옛말의 4단 유지)
CREATE FUNCTION keep_related_word() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE term_relations SET related_word = OLD.word, related_term_id = NULL WHERE related_term_id = OLD.id;
  RETURN OLD;
END $$;
CREATE TRIGGER trg_terms_keep_related BEFORE DELETE ON terms FOR EACH ROW EXECUTE FUNCTION keep_related_word();

-- 주문 상태 전이 검사와 이력 기록
CREATE FUNCTION guard_order_status() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status <> NEW.status AND NOT (
       (OLD.status = 'pending' AND NEW.status IN ('paid','failed','canceled','expired'))
    OR (OLD.status = 'paid' AND NEW.status IN ('refunded','partially_refunded'))
    OR (OLD.status = 'partially_refunded' AND NEW.status = 'refunded')) THEN
    RAISE EXCEPTION 'INVALID_ORDER_STATUS: % -> %', OLD.status, NEW.status;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_orders_guard BEFORE UPDATE OF status ON orders FOR EACH ROW EXECUTE FUNCTION guard_order_status();

CREATE FUNCTION log_order_status() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO order_status_history (order_id, to_status) VALUES (NEW.id, NEW.status);
  ELSIF OLD.status <> NEW.status THEN
    INSERT INTO order_status_history (order_id, from_status, to_status, actor_id)
    VALUES (NEW.id, OLD.status, NEW.status, NULLIF(current_setting('app.actor_id', true), '')::uuid);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER trg_orders_history AFTER INSERT OR UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION log_order_status();

-- A.10 RPC 함수
CREATE FUNCTION create_order_from_cart(p_user_id uuid, p_expected_amount integer DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_order uuid; v_count integer; v_amount integer; v_first text;
BEGIN
  PERFORM 1 FROM cart_items WHERE user_id = p_user_id FOR UPDATE;
  SELECT count(*), sum(b.price), (array_agg(b.title ORDER BY c.created_at, b.id))[1]
    INTO v_count, v_amount, v_first
    FROM cart_items c JOIN books b ON b.id = c.book_id
   WHERE c.user_id = p_user_id AND b.status = 'on_sale'
     AND NOT EXISTS (SELECT 1 FROM library_entitlements e
                      WHERE e.user_id = p_user_id AND e.book_id = b.id AND e.refunded_at IS NULL);
  IF v_count = 0 THEN RAISE EXCEPTION 'NOTHING_TO_PAY'; END IF;
  IF p_expected_amount IS NOT NULL AND p_expected_amount <> v_amount THEN
    RAISE EXCEPTION 'CART_CHANGED: %', v_amount;
  END IF;
  INSERT INTO orders (user_id, order_name, amount)
  VALUES (p_user_id, v_first || CASE WHEN v_count > 1 THEN format(' 외 %s권', v_count - 1) ELSE '' END, v_amount)
  RETURNING id INTO v_order;
  INSERT INTO order_items (order_id, book_id, book_title, price)
  SELECT v_order, b.id, b.title, b.price
    FROM cart_items c JOIN books b ON b.id = c.book_id
   WHERE c.user_id = p_user_id AND b.status = 'on_sale'
     AND NOT EXISTS (SELECT 1 FROM library_entitlements e
                      WHERE e.user_id = p_user_id AND e.book_id = b.id AND e.refunded_at IS NULL);
  IF v_amount <> (SELECT sum(price) FROM order_items WHERE order_id = v_order) THEN
    RAISE EXCEPTION 'CART_CHANGED';  -- 합산과 품목 저장 사이에 가격이 바뀐 경우
  END IF;
  RETURN v_order;
END $$;

-- 반환: true = 이번 호출이 paid 처리, false = 이미 처리된 주문(멱등)
CREATE FUNCTION confirm_order_paid(p_order_id uuid, p_payment_key text, p_method text,
                                   p_easy_pay_provider text, p_approved_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_order orders;
BEGIN
  UPDATE orders SET status = 'paid', payment_key = p_payment_key, payment_method = p_method,
         easy_pay_provider = p_easy_pay_provider, approved_at = p_approved_at, needs_manual_check = false
   WHERE id = p_order_id AND status = 'pending' RETURNING * INTO v_order;
  IF NOT FOUND THEN
    PERFORM 1 FROM orders WHERE id = p_order_id AND payment_key = p_payment_key;
    IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_ORDER_STATUS'; END IF;
    RETURN false;
  END IF;
  INSERT INTO library_entitlements (user_id, book_id, order_item_id)
  SELECT v_order.user_id, i.book_id, i.id FROM order_items i WHERE i.order_id = p_order_id;
  DELETE FROM cart_items c USING order_items i
   WHERE i.order_id = p_order_id AND c.user_id = v_order.user_id AND c.book_id = i.book_id;
  INSERT INTO events (id, type, user_id, properties, occurred_at)
  VALUES (gen_random_uuid(), 'payment_complete', v_order.user_id,
          jsonb_build_object('orderId', p_order_id, 'amount', v_order.amount), p_approved_at);
  RETURN true;
END $$;

-- p_order_item_ids가 NULL이면 남은 품목 전체
CREATE FUNCTION request_refund(p_order_id uuid, p_order_item_ids uuid[], p_reason text, p_admin_id uuid)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_status text; v_items uuid[]; v_amount integer; v_refund uuid;
BEGIN
  SELECT status INTO v_status FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF v_status NOT IN ('paid','partially_refunded') THEN RAISE EXCEPTION 'INVALID_ORDER_STATUS'; END IF;
  IF EXISTS (SELECT 1 FROM order_items WHERE id = ANY (p_order_item_ids)
              AND order_id = p_order_id AND refunded_at IS NOT NULL) THEN
    RAISE EXCEPTION 'ALREADY_REFUNDED';
  END IF;
  SELECT array_agg(id), sum(price) INTO v_items, v_amount FROM order_items
   WHERE order_id = p_order_id AND refunded_at IS NULL
     AND (p_order_item_ids IS NULL OR id = ANY (p_order_item_ids));
  IF v_items IS NULL OR cardinality(v_items) <> cardinality(COALESCE(p_order_item_ids, v_items)) THEN
    RAISE EXCEPTION 'VALIDATION_ERROR';
  END IF;
  INSERT INTO refunds (order_id, amount, reason, requested_by)
  VALUES (p_order_id, v_amount, p_reason, p_admin_id) RETURNING id INTO v_refund;
  INSERT INTO refund_items (refund_id, order_item_id) SELECT v_refund, unnest(v_items);
  RETURN v_refund;
END $$;

-- PG 취소 성공 후 호출. 재처리(API-060)도 같은 함수를 쓴다
CREATE FUNCTION apply_refund(p_refund_id uuid, p_pg_canceled_at timestamptz, p_admin_id uuid)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_refund refunds; v_status text;
BEGIN
  PERFORM set_config('app.actor_id', p_admin_id::text, true);
  PERFORM 1 FROM orders WHERE id = (SELECT order_id FROM refunds WHERE id = p_refund_id) FOR UPDATE;
  SELECT * INTO v_refund FROM refunds WHERE id = p_refund_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF v_refund.status = 'completed' THEN
    RETURN (SELECT status FROM orders WHERE id = v_refund.order_id);
  END IF;
  IF v_refund.status = 'failed' THEN RAISE EXCEPTION 'INVALID_ORDER_STATUS'; END IF;
  UPDATE order_items SET refunded_at = p_pg_canceled_at
   WHERE id IN (SELECT order_item_id FROM refund_items WHERE refund_id = p_refund_id);
  UPDATE library_entitlements SET refunded_at = p_pg_canceled_at
   WHERE refunded_at IS NULL
     AND order_item_id IN (SELECT order_item_id FROM refund_items WHERE refund_id = p_refund_id);
  UPDATE orders SET refunded_amount = refunded_amount + v_refund.amount, needs_manual_check = false,
         status = CASE WHEN refunded_amount + v_refund.amount = amount THEN 'refunded' ELSE 'partially_refunded' END
   WHERE id = v_refund.order_id RETURNING status INTO v_status;
  UPDATE refunds SET status = 'completed', pg_canceled_at = p_pg_canceled_at, completed_at = now() WHERE id = p_refund_id;
  INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, changes)
  VALUES (p_admin_id, 'order.refund', 'order', v_refund.order_id,
          jsonb_build_object('refundId', p_refund_id, 'amount', v_refund.amount, 'reason', v_refund.reason));
  RETURN v_status;
END $$;

CREATE FUNCTION expire_pending_orders() RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_count integer;
BEGIN
  UPDATE orders SET status = 'expired'
   WHERE status = 'pending' AND expires_at < now() AND NOT needs_manual_check;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $$;

-- p_blocks: [{"id", "type", "text", "hash", "illustrationId", "marker"}] 순서대로. 문장이 같은 문단은 기존 id를 넣는다
CREATE FUNCTION replace_episode_blocks(p_episode_id uuid, p_blocks jsonb, p_path text, p_file_name text)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM 1 FROM episodes WHERE id = p_episode_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  DELETE FROM episode_blocks WHERE episode_id = p_episode_id
     AND id NOT IN (SELECT (b->>'id')::uuid FROM jsonb_array_elements(p_blocks) b WHERE b->>'id' IS NOT NULL);
  INSERT INTO episode_blocks (id, episode_id, type, sort_order, text_content, text_hash, illustration_id, marker)
  SELECT COALESCE((b->>'id')::uuid, gen_random_uuid()), p_episode_id, b->>'type', n,
         b->>'text', b->>'hash', (b->>'illustrationId')::uuid, b->>'marker'
    FROM jsonb_array_elements(p_blocks) WITH ORDINALITY AS t(b, n)
  ON CONFLICT (id) DO UPDATE SET sort_order = EXCLUDED.sort_order, illustration_id = EXCLUDED.illustration_id
   WHERE episode_blocks.episode_id = p_episode_id;
  UPDATE episodes SET manuscript_path = p_path, manuscript_file_name = p_file_name, manuscript_uploaded_at = now(),
         reviewer = NULL, reviewed_at = NULL WHERE id = p_episode_id;
END $$;

CREATE FUNCTION reorder_episodes(p_book_id uuid, p_episode_ids uuid[]) RETURNS void
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM 1 FROM books WHERE id = p_book_id FOR UPDATE;
  IF (SELECT array_agg(id ORDER BY id) FROM episodes WHERE book_id = p_book_id)
     IS DISTINCT FROM (SELECT array_agg(x ORDER BY x) FROM unnest(p_episode_ids) x) THEN
    RAISE EXCEPTION 'VALIDATION_ERROR';
  END IF;
  UPDATE episodes e SET sort_order = o.n
    FROM unnest(p_episode_ids) WITH ORDINALITY AS o(id, n) WHERE e.id = o.id;
END $$;

-- 반환: true = 저장됨, false = 서버에 더 최신 위치가 있음
CREATE FUNCTION save_reading_position(p_user_id uuid, p_book_id uuid, p_episode_id uuid,
                                      p_block_ref text, p_saved_at timestamptz)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO reading_positions AS r (user_id, book_id, episode_id, block_ref, saved_at)
  VALUES (p_user_id, p_book_id, p_episode_id, p_block_ref,
          CASE WHEN p_saved_at > now() + interval '5 minutes' THEN now() ELSE p_saved_at END)
  ON CONFLICT (user_id, book_id) DO UPDATE
     SET episode_id = EXCLUDED.episode_id, block_ref = EXCLUDED.block_ref, saved_at = EXCLUDED.saved_at
   WHERE r.saved_at < EXCLUDED.saved_at;
  RETURN FOUND;
END $$;

-- 반환: true = 첫 완독, false = 이미 완독(멱등)
CREATE FUNCTION complete_episode(p_user_id uuid, p_book_id uuid, p_episode_id uuid)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_first boolean; v_done integer; v_total integer;
BEGIN
  INSERT INTO episode_completions (user_id, episode_id, book_id)
  VALUES (p_user_id, p_episode_id, p_book_id) ON CONFLICT DO NOTHING;
  v_first := FOUND;
  IF v_first THEN
    INSERT INTO events (id, type, user_id, book_id, episode_id, occurred_at)
    VALUES (gen_random_uuid(), 'episode_complete', p_user_id, p_book_id, p_episode_id, now());
  END IF;
  IF p_episode_id = (SELECT id FROM episodes WHERE book_id = p_book_id ORDER BY sort_order DESC LIMIT 1) THEN
    SELECT count(*) INTO v_done  FROM episode_completions WHERE user_id = p_user_id AND book_id = p_book_id;
    SELECT count(*) INTO v_total FROM episodes WHERE book_id = p_book_id;
    INSERT INTO book_completions (user_id, book_id, completed_episode_count, total_episode_count)
    VALUES (p_user_id, p_book_id, v_done, v_total) ON CONFLICT DO NOTHING;
    IF FOUND THEN
      INSERT INTO events (id, type, user_id, book_id, episode_id, properties, occurred_at)
      VALUES (gen_random_uuid(), 'book_complete', p_user_id, p_book_id, p_episode_id,
              jsonb_build_object('completedEpisodeCount', v_done, 'totalEpisodeCount', v_total), now());
    END IF;
  END IF;
  RETURN v_first;
END $$;

-- 반환: 잠금 해제 시각(잠기지 않았으면 NULL). 로그인 성공 시 API가 해당 행을 삭제한다
CREATE FUNCTION record_login_failure(p_email text) RETURNS timestamptz
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_locked timestamptz;
BEGIN
  INSERT INTO login_attempts AS l (email, fail_count) VALUES (lower(p_email), 1)
  ON CONFLICT (email) DO UPDATE SET
    fail_count     = CASE WHEN l.locked_until <= now() THEN 1 ELSE l.fail_count + 1 END,
    locked_until   = CASE WHEN l.locked_until <= now() THEN NULL
                          WHEN l.locked_until IS NULL AND l.fail_count + 1 >= 5 THEN now() + interval '10 minutes'
                          ELSE l.locked_until END,
    last_failed_at = now()
  RETURNING locked_until INTO v_locked;
  RETURN v_locked;
END $$;

-- A.11 뷰
CREATE VIEW v_terms_linkable WITH (security_invoker = true) AS
SELECT t.id AS term_id,
       (COALESCE(btrim(t.meaning), '') <> '' AND COALESCE(btrim(t.easy_explanation), '') <> ''
        AND COALESCE(btrim(t.example), '') <> ''
        AND EXISTS (SELECT 1 FROM term_relations r WHERE r.term_id = t.id)) AS linkable
  FROM terms t;

CREATE VIEW v_kpi_book_completion WITH (security_invoker = true) AS
SELECT e.book_id, count(*) AS buyer_count, count(c.user_id) AS completed_count,
       round(100.0 * count(c.user_id) / count(*), 1) AS completion_rate
  FROM library_entitlements e
  LEFT JOIN book_completions c ON c.user_id = e.user_id AND c.book_id = e.book_id
 WHERE e.refunded_at IS NULL GROUP BY e.book_id;

CREATE VIEW v_kpi_term_popup WITH (security_invoker = true) AS
SELECT b.book_id, b.buyer_count, count(v.id) AS popup_count,
       round(count(v.id)::numeric / b.buyer_count, 1) AS popup_per_buyer
  FROM v_kpi_book_completion b
  LEFT JOIN events v ON v.book_id = b.book_id AND v.type = 'term_popup_open'
 GROUP BY b.book_id, b.buyer_count;

CREATE VIEW v_kpi_diagram_zoom WITH (security_invoker = true) AS
SELECT count(DISTINCT e.user_id) AS buyer_count, count(DISTINCT v.user_id) AS zoom_user_count,
       round(100.0 * count(DISTINCT v.user_id) / NULLIF(count(DISTINCT e.user_id), 0), 1) AS zoom_user_rate
  FROM library_entitlements e
  LEFT JOIN events v ON v.user_id = e.user_id AND v.book_id = e.book_id AND v.type = 'diagram_zoom_open'
 WHERE e.refunded_at IS NULL;

-- A.12 접근 통제: 서버(service_role)만 접근
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT ALL ON ALL TABLES    IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- A.13 초기 데이터
INSERT INTO themes (code, label, sort_order) VALUES
  ('wisdom', '지혜', 1), ('courage', '용기', 2), ('filial_piety', '효', 3), ('gratitude', '은혜', 4);
