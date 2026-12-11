# API 스펙

**프로젝트명**: 어린이 전래동화 전자책 서비스 (가칭 "옛이야기 책방")
**작성일**: 2026-12-11
**버전**: v1.0
**근거 문서**: [기능명세서.md](기능명세서.md) v1.0, [요구사항정의서.md](요구사항정의서.md) v1.0, [서비스기획서.md](서비스기획서.md) v1.0

> **작성 기준**
>
> - 기능명세서 P0 기능(F-001 ~ F-028)의 "관련 API (안)"을 모두 확정하고, 명세 과정에서 빠진 API는 "(추가)"로 표시해 새로 정의했다. 추가 API는 12장 확인 필요 사항에 함께 올렸다.
> - P1 기능(F-029 ~ F-038)은 예정 엔드포인트 표만 둔다(9장).
> - 기능명세서 2장 공통 규칙(권한, 열람 권한 판정, 주문 상태, 공통 처리 원칙)을 그대로 따른다. 이 문서와 기능명세서가 다르면 기능명세서가 우선이며, 차이는 12장에 적는다.
> - 모든 API는 M1~M4 기준 Next.js Route Handlers(`src/frontend/app/api/*`)로 구현하고 Vercel에 프론트엔드와 함께 배포한다. `src/backend/`는 사용하지 않는다(M5+ Express 분리 검토 대상).
> - 예시 JSON의 ID는 읽기 쉽게 줄여 적었다(`bk-01`, `ep-01` 등). 실제 ID는 UUID v4 문자열이다.

---

## 1. API 공통 사항

### 1.1 기본 정보

| 항목        | 내용                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Base URL    | 운영: `https://{서비스 도메인}/api` / 로컬: `http://localhost:3000/api` (`NEXT_PUBLIC_SITE_URL` 기준) |
| 구현 위치   | `src/frontend/app/api/**/route.ts` (Next.js App Router Route Handlers)                           |
| 프로토콜    | HTTPS (운영), REST, JSON                                                                          |
| 요청 형식   | `Content-Type: application/json; charset=utf-8` (파일 업로드는 10.3 Supabase Storage 직접 업로드)  |
| 응답 형식   | JSON, UTF-8                                                                                       |
| 요청 본문   | 커스텀 바디 파서를 공통 적용해 `!` 등 특수문자가 든 본문이 깨지지 않게 한다(Vercel Body Escaping 대응) |
| ID 형식     | UUID v4 문자열. 주문번호(`orderId`)도 UUID이며 토스페이먼츠 `orderId`로 그대로 쓴다              |
| 문구        | `message`는 보호자·아이가 함께 보는 화면에 그대로 띄울 수 있도록 "~어요" 체로 쓴다                |

### 1.2 인증

| 항목            | 내용                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 방식            | httpOnly 세션 쿠키. 이름 `yb_session`, 속성 `HttpOnly; Secure; SameSite=Lax; Path=/`, 만료 14일                                     |
| 쿠키 값         | 32바이트 이상 무작위 세션 토큰. 서버는 SHA-256 해시만 `sessions` 테이블에 저장하고, 요청마다 해시로 세션(만료·폐기)과 `users.role`을 확인한다(시스템정의서 9.1절) |
| 발급            | API-010 가입, API-011 로그인, API-015 소셜 로그인 콜백, API-016 소셜 가입, API-017 계정 연결 성공 시                                  |
| 폐기            | API-012 로그아웃 시 `sessions`의 해당 세션을 폐기하고 쿠키 만료(`Max-Age=0`). 폐기된 토큰은 즉시 401                                 |
| CSRF            | `SameSite=Lax` + 상태 변경 요청(POST/PUT/PATCH/DELETE)에서 `Origin` 헤더가 `NEXT_PUBLIC_SITE_URL`과 다르면 403 `FORBIDDEN`           |
| 비회원 식별     | 이벤트 기록(API-027)에만 브라우저가 만든 익명 ID(`anonymousId`, UUID)를 쓴다. 비회원의 읽기 위치·설정은 서버에 저장하지 않는다      |
| 관리자 경로     | `/api/admin/*`는 `middleware.ts`와 각 Route Handler의 `withAdmin()` 래퍼가 함께 검사한다(1.3)                                        |

### 1.3 권한 등급과 판정

| 표기   | 대상                         | 판정                                                                                     |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------- |
| 공개   | 비회원 포함 누구나           | 세션 없이 호출 가능. 세션이 있으면 회원 전용 필드(보유 여부 등)를 함께 채운다            |
| 회원   | 로그인한 보호자              | 세션 없음 또는 만료: 401 `UNAUTHORIZED`                                                  |
| 관리자 | `role = admin` 회원          | 세션 없음: 401 `UNAUTHORIZED` / 세션은 있으나 `role != admin`: 403 `ADMIN_ONLY` (NFR-010) |
| 시스템 | Vercel Cron                  | `Authorization: Bearer {CRON_SECRET}` 불일치: 401                                        |

**열람 권한 판정 (기능명세서 2.2, API-019·API-020 공통)**

| 순서 | 조건                                                         | 결과                                     |
| ---- | ------------------------------------------------------------ | ---------------------------------------- |
| 1    | 요청한 편이 해당 책의 미리보기 편이다                        | 허용 (`access = "preview"`)              |
| 2    | 로그인하지 않았다                                            | 401 `UNAUTHORIZED` (본문 미반환)         |
| 3    | 회원의 내 서재에 해당 책 이용권이 있고 환불되지 않았다       | 허용 (`access = "owned"`, 판매중지 책 포함) |
| 4    | 그 외                                                        | 403 `PURCHASE_REQUIRED` (본문 미반환, 구매 안내 정보만 반환) |

### 1.4 응답 형식

**성공 (단건)**

```json
{
  "data": { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음" }
}
```

**성공 (목록, 페이지네이션)**

```json
{
  "data": [ { "bookId": "bk-01" }, { "bookId": "bk-02" } ],
  "page": { "page": 1, "size": 20, "totalCount": 42, "totalPages": 3 }
}
```

**오류**

```json
{
  "code": "ALREADY_OWNED",
  "message": "이미 내 서재에 있어요",
  "details": { "bookId": "bk-01" }
}
```

> 오류 응답은 기능명세서 2.4의 `{ code, message }` 형식이다. `details`는 화면 처리에 필요한 경우(입력 오류 항목, 구매 안내 정보, 판매 시작 검사 결과 등)에만 붙는 선택 필드다.

### 1.5 공통 오류 코드

| HTTP | code                     | 기본 message                                  | 발생 조건                                                       |
| ---- | ------------------------ | --------------------------------------------- | --------------------------------------------------------------- |
| 400  | `VALIDATION_ERROR`       | 입력한 내용을 다시 확인해 주세요              | 필수값 누락, 형식 오류. `details.fields`에 항목별 사유          |
| 400  | `INVALID_BODY`           | 요청을 읽지 못했어요                          | JSON 파싱 실패                                                  |
| 400  | `AMOUNT_MISMATCH`        | 결제 정보가 맞지 않아요                       | 결제 승인 요청 금액과 주문 금액이 다름 (API-008)                |
| 400  | `PAYMENT_REJECTED`       | (PG 사유를 쉬운 말로 바꾼 문구)               | 토스페이먼츠가 승인을 거절함 (잔액 부족, 한도 초과 등)           |
| 401  | `UNAUTHORIZED`           | 로그인이 필요해요                             | 세션 없음·만료                                                  |
| 401  | `INVALID_CREDENTIALS`    | 이메일 또는 비밀번호가 맞지 않아요            | 로그인 실패 (어느 쪽이 틀렸는지 밝히지 않음)                    |
| 403  | `FORBIDDEN`              | 접근 권한이 없어요                            | 다른 회원의 리소스, Origin 불일치                               |
| 403  | `ADMIN_ONLY`             | 접근 권한이 없어요                            | 관리자 API를 일반 회원이 호출 (NFR-010)                         |
| 403  | `PURCHASE_REQUIRED`      | 이 책을 사면 모든 이야기를 읽을 수 있어요     | 미구매자의 비미리보기 편 요청 (NFR-007)                         |
| 404  | `NOT_FOUND`              | 찾을 수 없어요                                | 없는 리소스, 비공개(준비중) 책을 일반 사용자가 요청             |
| 409  | `ALREADY_OWNED`          | 이미 내 서재에 있어요                         | 보유한 책을 장바구니에 담기                                     |
| 409  | `ALREADY_IN_CART`        | 이미 장바구니에 있어요                        | 담긴 책을 다시 담기                                             |
| 409  | `NOT_ON_SALE`            | 지금은 판매하지 않는 책이에요                 | 판매중이 아닌 책 담기                                           |
| 409  | `NOTHING_TO_PAY`         | 결제할 책이 없어요                            | 결제 대상 0건으로 주문 생성                                     |
| 409  | `CART_CHANGED`           | 장바구니 금액이 바뀌었어요. 다시 확인해 주세요 | 클라이언트가 본 합계와 서버 계산 합계가 다름 (API-006)          |
| 409  | `INVALID_ORDER_STATUS`   | 지금은 처리할 수 없는 주문이에요              | 주문 상태 전이 규칙 위반 (만료·실패 주문 승인, 환불 불가 상태 등) |
| 409  | `ALREADY_REFUNDED`       | 이미 환불된 책이에요                          | 환불된 품목 재환불                                              |
| 409  | `EMAIL_TAKEN`            | 이미 가입된 이메일이에요                      | 가입 이메일 중복                                                |
| 409  | `DUPLICATED`             | 이미 같은 이름이 있어요                       | 옛말 이름 중복 등                                               |
| 409  | `IN_USE`                 | (리소스별 문구)                               | 사용 중인 리소스 삭제 (구매자 있는 책, 미리보기 편, 연결된 옛말) |
| 409  | `PUBLISH_BLOCKED`        | 판매를 시작하려면 아래 항목을 채워 주세요     | 판매 시작 검사에서 차단 항목 존재 (F-025)                        |
| 409  | `PUBLISH_NEEDS_CONFIRM`  | 확인이 필요한 항목이 있어요                   | 경고 항목만 있고 관리자 확인값 없음 (F-025)                      |
| 429  | `LOGIN_LOCKED`           | 10분 뒤에 다시 시도해 주세요                  | 로그인 5회 연속 실패 (기능명세서 F-007 (안))                     |
| 500  | `INTERNAL_ERROR`         | 잠시 후 다시 시도해 주세요                    | 서버 오류                                                       |
| 502  | `PG_ERROR`               | 결제 확인이 늦어지고 있어요. 잠시 후 다시 시도해 주세요 | 토스페이먼츠 통신 실패·시간 초과 후 조회로도 결과 확인 불가     |

> 기능명세서 2.4는 400/401/403/404/409/500만 정의한다. 로그인 제한(429)과 PG 통신 장애(502)는 이 문서에서 추가했다(12장 #1).

### 1.6 페이지네이션·정렬

| 파라미터 | 타입    | 기본값 | 설명                                           |
| -------- | ------- | ------ | ---------------------------------------------- |
| `page`   | integer | 1      | 1부터 시작                                     |
| `size`   | integer | 20     | 1 ~ 100. 범위를 벗어나면 가장 가까운 값으로 보정 |

- 응답의 `page` 객체: `page`, `size`, `totalCount`, `totalPages`
- 사용자 화면의 책 목록(API-001)과 관리자 목록 API에 적용한다. 장바구니·내 서재·편 목록처럼 건수가 작은 목록은 페이지네이션하지 않는다.

### 1.7 데이터 형식

| 항목        | 규칙                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| 일시        | ISO 8601, KST 오프셋 포함: `2026-12-11T14:30:00+09:00`                                                           |
| 날짜        | `YYYY-MM-DD` (조회 기간 필터 등). 기간 필터는 시작일 00:00 ~ 종료일 23:59:59 KST                                  |
| 금액        | 원 단위 정수(`integer`). 소수점 없음. 토스페이먼츠에 넘길 때 100을 곱하지 않는다(KRW zero-decimal)               |
| 금액 계산   | 결제·환불 금액은 항상 서버가 DB 가격(주문 품목의 주문 당시 금액)으로 계산한다. 클라이언트 금액은 검증용으로만 쓴다 |
| 글자 위치   | 옛말 연결 위치(`start`, `length`)는 블록 `text`의 UTF-16 코드 단위 기준(JavaScript 문자열 인덱스와 같음)          |
| 열거값      | 소문자 스네이크 케이스 영문(`on_sale`, `partially_refunded`). 화면 표시 이름은 프론트엔드가 매핑하거나 `*Label` 필드로 함께 준다 |
| null        | 값이 없는 선택 필드는 생략하지 않고 `null`로 내려준다                                                             |

### 1.8 주요 열거값

| 이름                 | 값                                                                                     | 표시 이름                                          |
| -------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 책 판매 상태 `status` | `draft` / `on_sale` / `suspended`                                                       | 준비중 / 판매중 / 판매중지                         |
| 주제 `theme`          | `wisdom` / `courage` / `filial_piety` / `gratitude` / ... (관리자가 확장)              | 지혜 / 용기 / 효 / 은혜                            |
| 학년 수준 `grade`     | `grade1` / `grade2` / `together`                                                        | 초등 1학년 / 초등 2학년 / 함께 읽기               |
| 주문 상태            | `pending` / `paid` / `failed` / `canceled` / `expired` / `refunded` / `partially_refunded` | 기능명세서 2.3                                     |
| 도식 종류 `kind`      | `character_map` / `story_flow` / `lesson`                                                | 인물 관계도 / 이야기 흐름도 / 교훈 정리            |
| 블록 종류 `type`      | `paragraph` / `illustration` / `diagram`                                                 | 문단 / 삽화 / 도식                                 |
| 옛말 연결 상태       | `pending` / `confirmed` / `excluded` / `needs_recheck`                                  | 미처리 / 확정 / 제외 / 재확인 필요                 |
| 옛말 검수 상태       | `drafting` / `reviewed`                                                                  | 작성중 / 검수완료                                  |
| 가입 경로 `provider`  | `email` / `kakao` / `google`                                                             | 이메일 / 카카오 / 구글                             |
| 글자 크기 `fontSize`  | `normal` / `large` / `xlarge`                                                           | 보통 / 크게(기본) / 아주 크게 (픽셀 값은 디자인스타일가이드) |
| 화면 모드 `theme`     | `light` / `dark`                                                                         | 라이트(기본) / 다크                                |

---

## 2. API 엔드포인트 목록

권한 열: O = 호출 가능, X = 거부(401 또는 403), - = 해당 없음.

### 2.1 쇼핑몰·주문·결제

| API-ID  | Method | URL                                   | 설명                                   | 비회원 | 회원 | 관리자 | 관련 F-ID    |
| ------- | ------ | ------------------------------------- | -------------------------------------- | ------ | ---- | ------ | ------------ |
| API-001 | GET    | `/api/books`                          | 책 목록·필터                           | O      | O    | O      | F-001        |
| API-002 | GET    | `/api/books/{bookId}`                 | 책 상세                                | O      | O    | O      | F-002, F-003 |
| API-003 | GET    | `/api/cart`                           | 장바구니 조회                          | X      | O    | O      | F-004        |
| API-004 | POST   | `/api/cart/items`                     | 장바구니 담기                          | X      | O    | O      | F-004        |
| API-005 | DELETE | `/api/cart/items/{bookId}`            | 장바구니 빼기                          | X      | O    | O      | F-004        |
| API-006 | POST   | `/api/orders`                         | 주문 생성(pending)·결제창 정보 반환    | X      | O    | O      | F-005        |
| API-007 | POST   | `/api/orders/{orderId}/fail`          | 결제창 취소·실패 반영 (추가)           | X      | O    | O      | F-005        |
| API-008 | POST   | `/api/payments/confirm`               | 결제 승인·내 서재 지급                 | X      | O    | O      | F-006        |
| API-009 | GET    | `/api/orders/{orderId}`               | 내 주문 조회(결제 완료 화면) (추가)    | X      | O    | O      | F-006        |

### 2.2 회원·인증

| API-ID  | Method | URL                                      | 설명                                 | 비회원 | 회원 | 관리자 | 관련 F-ID    |
| ------- | ------ | ---------------------------------------- | ------------------------------------ | ------ | ---- | ------ | ------------ |
| API-010 | POST   | `/api/auth/signup`                       | 이메일 회원가입                      | O      | -    | -      | F-007        |
| API-011 | POST   | `/api/auth/login`                        | 이메일 로그인                        | O      | -    | -      | F-007        |
| API-012 | POST   | `/api/auth/logout`                       | 로그아웃                             | O      | O    | O      | F-007        |
| API-013 | GET    | `/api/auth/me`                           | 로그인 상태·헤더 정보 조회 (추가)    | O      | O    | O      | F-007, F-008 |
| API-014 | GET    | `/api/auth/oauth/{provider}`             | 소셜 로그인 시작(제공자로 이동)      | O      | O    | O      | F-008        |
| API-015 | GET    | `/api/auth/oauth/{provider}/callback`    | 소셜 로그인 콜백                     | O      | O    | O      | F-008        |
| API-016 | POST   | `/api/auth/oauth/signup`                 | 소셜 첫 가입 완료(동의) (추가)       | O      | -    | -      | F-008        |
| API-017 | POST   | `/api/auth/oauth/link`                   | 같은 이메일 기존 계정과 연결         | O      | -    | -      | F-008        |

### 2.3 내 서재·뷰어·이벤트

| API-ID  | Method | URL                                                      | 설명                                         | 비회원         | 회원 | 관리자 | 관련 F-ID                                  |
| ------- | ------ | -------------------------------------------------------- | -------------------------------------------- | -------------- | ---- | ------ | ------------------------------------------ |
| API-018 | GET    | `/api/library`                                           | 내 서재                                      | X              | O    | O      | F-009                                      |
| API-019 | GET    | `/api/books/{bookId}/episodes/{episodeId}/content`       | 편 본문(블록·옛말 4단·도식·목차) 열람        | 미리보기 편만  | 판정 | 판정   | F-003, F-010, F-012, F-015, F-016, F-017, F-018 |
| API-020 | GET    | `/api/books/{bookId}/episodes/{episodeId}/images`        | 이미지 서명 URL 재발급 (추가)                | 미리보기 편만  | 판정 | 판정   | F-010, F-017, F-018                        |
| API-021 | GET    | `/api/reading/{bookId}/position`                         | 마지막 읽은 위치 조회                        | X              | O    | O      | F-011                                      |
| API-022 | PUT    | `/api/reading/{bookId}/position`                         | 읽은 위치 저장                               | X              | O    | O      | F-011                                      |
| API-023 | POST   | `/api/reading/{bookId}/episodes/{episodeId}/complete`    | 편 완독 기록(책 완독 판정 포함)              | X              | O    | O      | F-014                                      |
| API-024 | GET    | `/api/me/settings`                                       | 읽기 설정 조회                               | X              | O    | O      | F-013                                      |
| API-025 | PUT    | `/api/me/settings`                                       | 읽기 설정 저장                               | X              | O    | O      | F-013                                      |
| API-026 | GET    | `/api/terms/{termId}`                                    | 옛말 4단 풀이 단건 조회(예비용)              | O (조건부)     | O    | O      | F-016                                      |
| API-027 | POST   | `/api/events`                                            | 이용 이벤트 일괄 기록                        | O              | O    | O      | F-028                                      |

> "판정" = 1.3 열람 권한 판정 규칙을 따른다. 관리자도 판정 예외가 아니다(관리자 미리보기는 API-035 원고 미리보기를 쓴다).

### 2.4 관리자 (`/api/admin/*`, 비회원 401 / 일반 회원 403)

| API-ID  | Method | URL                                                         | 설명                                         | 관련 F-ID           |
| ------- | ------ | ----------------------------------------------------------- | -------------------------------------------- | ------------------- |
| API-028 | GET    | `/api/admin/books`                                          | 책 목록                                      | F-020               |
| API-029 | POST   | `/api/admin/books`                                          | 책 등록(준비중)                              | F-020               |
| API-030 | GET    | `/api/admin/books/{bookId}`                                 | 책 상세(편 목록 포함)                        | F-020, F-021        |
| API-031 | PATCH  | `/api/admin/books/{bookId}`                                 | 책 수정·판매 상태 변경(판매 시작 검증)       | F-020, F-025        |
| API-032 | DELETE | `/api/admin/books/{bookId}`                                 | 책 삭제(구매자 없는 책만) (추가)             | F-020               |
| API-033 | POST   | `/api/admin/uploads`                                        | 파일 업로드용 서명 URL 발급 (추가)           | F-020, F-021, F-024 |
| API-034 | POST   | `/api/admin/books/{bookId}/episodes`                        | 편 추가                                      | F-021               |
| API-035 | GET    | `/api/admin/episodes/{episodeId}`                           | 편 상세·원고 미리보기 (추가)                 | F-021, F-023, F-024 |
| API-036 | PATCH  | `/api/admin/episodes/{episodeId}`                           | 편 정보·검수 정보 수정                       | F-021               |
| API-037 | DELETE | `/api/admin/episodes/{episodeId}`                           | 편 삭제 (추가)                               | F-021               |
| API-038 | PUT    | `/api/admin/books/{bookId}/episodes/order`                  | 편 순서 변경                                 | F-021               |
| API-039 | POST   | `/api/admin/episodes/{episodeId}/manuscript`                | 원고 업로드·블록 분리·옛말 후보 생성         | F-021, F-023        |
| API-040 | POST   | `/api/admin/episodes/{episodeId}/illustrations`             | 삽화 등록 (추가)                             | F-021               |
| API-041 | GET    | `/api/admin/terms`                                          | 옛말 사전 목록                               | F-022               |
| API-042 | POST   | `/api/admin/terms`                                          | 옛말 등록                                    | F-022               |
| API-043 | GET    | `/api/admin/terms/{termId}`                                 | 옛말 상세(연결된 책·편 포함)                 | F-022               |
| API-044 | PATCH  | `/api/admin/terms/{termId}`                                 | 옛말 수정                                    | F-022               |
| API-045 | DELETE | `/api/admin/terms/{termId}`                                 | 옛말 삭제(연결 해제 포함)                    | F-022               |
| API-046 | GET    | `/api/admin/episodes/{episodeId}/term-candidates`           | 옛말 연결 후보 목록                          | F-023               |
| API-047 | PATCH  | `/api/admin/term-links/{linkId}`                            | 연결 후보 확정·제외·위치 변경                | F-023               |
| API-048 | POST   | `/api/admin/episodes/{episodeId}/term-links/bulk`           | 연결 후보 일괄 확정·제외                     | F-023               |
| API-049 | GET    | `/api/admin/diagrams`                                       | 도식 목록                                    | F-024               |
| API-050 | POST   | `/api/admin/diagrams`                                       | 도식 등록(워터마크·크기별 생성)              | F-024               |
| API-051 | PATCH  | `/api/admin/diagrams/{diagramId}`                           | 도식 수정                                    | F-024               |
| API-052 | DELETE | `/api/admin/diagrams/{diagramId}`                           | 도식 삭제                                    | F-024               |
| API-053 | POST   | `/api/admin/episodes/{episodeId}/diagram-links`             | 도식을 편 위치에 연결                        | F-024               |
| API-054 | DELETE | `/api/admin/episodes/{episodeId}/diagram-links/{linkId}`    | 도식 연결 해제                               | F-024               |
| API-055 | GET    | `/api/admin/books/{bookId}/publish-check`                   | 판매 시작 검사                               | F-025               |
| API-056 | GET    | `/api/admin/launch-checklist`                               | 출시 체크리스트                              | F-025               |
| API-057 | GET    | `/api/admin/orders`                                         | 주문 목록                                    | F-026               |
| API-058 | GET    | `/api/admin/orders/{orderId}`                               | 주문 상세                                    | F-026               |
| API-059 | POST   | `/api/admin/orders/{orderId}/refund`                        | 환불(토스페이먼츠 취소)                      | F-026               |
| API-060 | POST   | `/api/admin/orders/{orderId}/refunds/{refundId}/resync`     | PG 취소 성공·DB 실패 건 재처리 (추가)        | F-026               |
| API-061 | GET    | `/api/admin/members`                                        | 회원 목록                                    | F-027               |
| API-062 | GET    | `/api/admin/members/{memberId}`                             | 회원 상세                                    | F-027               |

### 2.5 시스템

| API-ID  | Method | URL                          | 설명                                          | 권한                  | 관련 F-ID |
| ------- | ------ | ---------------------------- | --------------------------------------------- | --------------------- | --------- |
| API-063 | GET    | `/api/cron/expire-orders`    | 30분 지난 pending 주문을 expired로 (추가)     | 시스템(`CRON_SECRET`) | F-005     |

**합계**: P0 엔드포인트 63개 (사용자 27, 관리자 35, 시스템 1). 이 중 기능명세서에 없던 추가 API 12개(목록의 "(추가)" 표시).

### 2.6 관리자 API 공통 규칙 (F-019, NFR-010)

```mermaid
flowchart TD
    A["/api/admin/* 요청"] --> B{세션 쿠키 유효?}
    B -- 아니오 --> E1["401 UNAUTHORIZED"]
    B -- 예 --> C{"DB의 member.role = admin?"}
    C -- 아니오 --> E2["403 ADMIN_ONLY"]
    C -- 예 --> D["Route Handler 실행"]
    D --> L["변경 API는 변경 이력 기록<br/>(관리자 ID, 시각, 항목)"]
```

| 규칙        | 내용                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 이중 검사   | `middleware.ts`의 `matcher: ['/api/admin/:path*', '/admin/:path*']`에서 1차 검사, 각 Route Handler의 `withAdmin()`에서 DB 역할을 다시 확인 |
| 역할 확인   | 토큰의 역할을 믿지 않고 요청마다 DB의 `role`을 읽는다. DB에서 권한을 회수하면 다음 요청부터 403                                       |
| 응답 원칙   | 화면 숨김이 아니라 API가 거부한다. 403 응답에는 데이터를 담지 않는다                                                                 |
| 변경 이력   | POST/PATCH/PUT/DELETE 성공 시 변경자·시각·대상·변경 항목을 이력 테이블에 남긴다(F-020 처리 4)                                         |
| 민감 정보   | 비밀번호 해시, 세션 토큰, 소셜 제공자 토큰은 어떤 관리자 응답에도 내보내지 않는다(F-027)                                              |

> 아래 관리자 API 상세의 오류 표에는 401/403을 반복해 적지 않는다. 모든 관리자 API는 이 표의 401/403 규칙을 따른다.

---

## 3. API 상세: 쇼핑몰

### API-001. 책 목록·필터

| 항목     | 내용                                                                                          |
| -------- | --------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                           |
| URL      | `/api/books`                                                                                  |
| 권한     | 공개 (로그인 시 `owned` 판정)                                                                 |
| 설명     | 판매중(`on_sale`) 책만 조회. 같은 조건 안은 OR, 주제와 학년 수준 사이는 AND. 없는 필터 값은 무시 |
| 관련 F-ID | F-001                                                                                        |

**Request (Query)**

| 파라미터 | 타입    | 필수 | 설명                                                             |
| -------- | ------- | ---- | ---------------------------------------------------------------- |
| `theme`  | string  | N    | 주제. 쉼표로 여러 개 (`wisdom,courage`)                          |
| `grade`  | string  | N    | 학년 수준. 쉼표로 여러 개 (`grade1,together`)                    |
| `sort`   | string  | N    | `latest`(기본) / `price_asc` / `price_desc`                      |
| `page`   | integer | N    | 기본 1                                                           |
| `size`   | integer | N    | 기본 20                                                          |

**Response (200 OK)**

```json
{
  "data": [
    {
      "bookId": "bk-01",
      "title": "흥부와 놀부 이야기 모음",
      "coverUrl": "https://{supabase}/storage/v1/object/public/covers/bk-01.webp",
      "grade": "grade1",
      "gradeLabel": "초등 1학년",
      "themes": [{ "code": "gratitude", "label": "은혜" }, { "code": "wisdom", "label": "지혜" }],
      "hasTextbookStory": true,
      "price": 5900,
      "owned": false
    }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 3, "totalPages": 1 },
  "appliedFilters": { "theme": ["gratitude"], "grade": [], "sort": "latest" }
}
```

- `owned`: 비회원은 항상 `false`. 결과 0건이면 `data: []` (200). "조건에 맞는 책이 없어요" 안내는 화면이 처리한다.
- `appliedFilters`: 무시된 값을 뺀 실제 적용 필터. 화면이 URL 쿼리를 정리하는 데 쓴다.

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                  |
| --------- | ------------------ | ------------------------------------- |
| 400       | `VALIDATION_ERROR` | `sort`가 허용값이 아님                |
| 500       | `INTERNAL_ERROR`   | 서버 오류                             |

### API-002. 책 상세

| 항목     | 내용                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Method   | GET                                                                                                          |
| URL      | `/api/books/{bookId}`                                                                                        |
| 권한     | 공개                                                                                                         |
| 설명     | 책 정보, 편 목록, 확정 연결 옛말 수(중복 제외), 연결 도식 수, 로그인 시 보유·장바구니 여부. 준비중 책은 404  |
| 관련 F-ID | F-002, F-003                                                                                                |

**Request (Path)**

| 파라미터 | 타입   | 필수 | 설명  |
| -------- | ------ | ---- | ----- |
| `bookId` | string | Y    | 책 ID |

**Response (200 OK)**

```json
{
  "data": {
    "bookId": "bk-01",
    "title": "흥부와 놀부 이야기 모음",
    "description": "착한 마음과 욕심에 대한 이야기 일곱 편을 모았어요.",
    "coverUrl": "https://{supabase}/storage/v1/object/public/covers/bk-01.webp",
    "grade": "grade1",
    "gradeLabel": "초등 1학년",
    "themes": [{ "code": "gratitude", "label": "은혜" }],
    "price": 5900,
    "status": "on_sale",
    "onSale": true,
    "episodes": [
      { "episodeId": "ep-01", "order": 1, "title": "흥부와 놀부", "isTextbook": true, "isPreview": true },
      { "episodeId": "ep-02", "order": 2, "title": "혹부리 영감", "isTextbook": false, "isPreview": false }
    ],
    "previewEpisodeId": "ep-01",
    "termCount": 34,
    "diagramCount": 21,
    "owned": false,
    "inCart": false
  }
}
```

- 판매중지 책: `onSale: false`. 미보유자에게 화면은 "지금은 판매하지 않는 책이에요"와 구매 버튼 비활성, 보유자는 "바로 읽기" 유지.
- `previewEpisodeId`가 `null`이면 "무료로 1편 읽기" 버튼을 숨긴다.

**에러 Response**

| 상태 코드 | 에러 코드   | 조건                                    |
| --------- | ----------- | --------------------------------------- |
| 404       | `NOT_FOUND` | 없는 책 ID, 준비중(`draft`) 책          |

### API-003. 장바구니 조회

| 항목     | 내용                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                     |
| URL      | `/api/cart`                                                                                             |
| 권한     | 회원                                                                                                    |
| 설명     | 회원별 서버 장바구니. 현재 가격으로 합계를 다시 계산하고, 그사이 구매했거나 판매중지된 책은 결제 대상에서 뺀다 |
| 관련 F-ID | F-004                                                                                                  |

**Response (200 OK)**

```json
{
  "data": {
    "items": [
      { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "coverUrl": "https://.../bk-01.webp", "price": 5900, "payable": true, "reason": null },
      { "bookId": "bk-03", "title": "해와 달이 된 오누이 모음", "coverUrl": "https://.../bk-03.webp", "price": 5900, "payable": false, "reason": "not_on_sale" }
    ],
    "itemCount": 2,
    "payableCount": 1,
    "payableTotal": 5900
  }
}
```

- `reason`: `null` / `owned`(이미 보유) / `not_on_sale`(판매중지). `payable: false` 품목은 화면에 사유를 표시하고 결제 대상에서 뺀다.
- 빈 장바구니: `items: []`, `payableTotal: 0` (200).

**에러 Response**

| 상태 코드 | 에러 코드      | 조건     |
| --------- | -------------- | -------- |
| 401       | `UNAUTHORIZED` | 비로그인 |

### API-004. 장바구니 담기

| 항목     | 내용                                                                                    |
| -------- | --------------------------------------------------------------------------------------- |
| Method   | POST                                                                                    |
| URL      | `/api/cart/items`                                                                       |
| 권한     | 회원                                                                                    |
| 설명     | 보유 여부, 판매중 여부, 중복 담김을 확인하고 담는다. 비로그인 401을 받으면 화면은 로그인 후 같은 요청을 다시 보낸다 |
| 관련 F-ID | F-004                                                                                  |

**Request (Body)**

| 파라미터 | 타입   | 필수 | 설명  |
| -------- | ------ | ---- | ----- |
| `bookId` | string | Y    | 책 ID |

**Response (201 Created)**

```json
{
  "data": { "bookId": "bk-01", "itemCount": 2, "payableTotal": 11800 }
}
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                         |
| --------- | ------------------ | ---------------------------- |
| 400       | `VALIDATION_ERROR` | `bookId` 누락                |
| 401       | `UNAUTHORIZED`     | 비로그인                     |
| 404       | `NOT_FOUND`        | 없는 책, 준비중 책           |
| 409       | `ALREADY_OWNED`    | 이미 내 서재에 있음          |
| 409       | `ALREADY_IN_CART`  | 이미 장바구니에 있음         |
| 409       | `NOT_ON_SALE`      | 판매중지 책                  |

### API-005. 장바구니 빼기

| 항목     | 내용                               |
| -------- | ---------------------------------- |
| Method   | DELETE                             |
| URL      | `/api/cart/items/{bookId}`         |
| 권한     | 회원                               |
| 설명     | 장바구니에서 책을 뺀다. 없는 책이어도 성공(멱등) |
| 관련 F-ID | F-004                             |

**Response (200 OK)**

```json
{
  "data": { "bookId": "bk-01", "itemCount": 1, "payableTotal": 5900 }
}
```

**에러 Response**

| 상태 코드 | 에러 코드      | 조건     |
| --------- | -------------- | -------- |
| 401       | `UNAUTHORIZED` | 비로그인 |

---

## 4. API 상세: 주문·결제 (토스페이먼츠)

### 4.1 결제 흐름

```mermaid
sequenceDiagram
    autonumber
    participant U as 보호자 브라우저
    participant A as Next.js API
    participant DB as PostgreSQL(Supabase)
    participant T as 토스페이먼츠

    U->>A: POST /api/orders (API-006)
    A->>DB: 장바구니 재확인, DB 가격 합산, 주문 생성(pending)
    A-->>U: orderId, amount, orderName, customerKey
    U->>T: 결제창 열기 (NEXT_PUBLIC_TOSS_CLIENT_KEY, successUrl, failUrl)
    alt 결제창 인증 성공
        T-->>U: successUrl?paymentKey&orderId&amount
        U->>A: POST /api/payments/confirm (API-008)
        A->>DB: 주문 조회, 주문자 확인, 상태 확인(paid면 즉시 성공)
        A->>A: amount == 주문 금액 확인
        A->>T: POST /v1/payments/confirm (TOSS_SECRET_KEY, Idempotency-Key=orderId)
        T-->>A: 승인 결과
        A->>DB: 트랜잭션: pending인 경우만 paid, 이용권 생성, 장바구니 정리
        A-->>U: 결제 완료 데이터
    else 사용자 취소·결제창 실패
        T-->>U: failUrl?code&message&orderId
        U->>A: POST /api/orders/{orderId}/fail (API-007)
        A->>DB: canceled 또는 failed
    end
```

### API-006. 주문 생성·결제 요청

| 항목     | 내용                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                                                                   |
| URL      | `/api/orders`                                                                                                                                          |
| 권한     | 회원                                                                                                                                                   |
| 설명     | 서버가 장바구니를 다시 읽어 결제 대상(판매중·미보유)을 고르고 DB 가격으로 합산해 pending 주문을 만든다. 결제창은 반환값으로 클라이언트가 연다          |
| 관련 F-ID | F-005                                                                                                                                                 |

**Request (Body)**

| 파라미터         | 타입    | 필수 | 설명                                                                                                   |
| ---------------- | ------- | ---- | ------------------------------------------------------------------------------------------------------ |
| `expectedAmount` | integer | N    | 화면에 보인 합계(원). 보내면 서버 계산값과 비교만 하고, 다르면 409 `CART_CHANGED`. 결제 금액으로 쓰지 않는다 |

> 책 ID 목록은 받지 않는다. 결제 대상은 항상 서버의 장바구니에서 다시 읽는다(기능명세서 F-005 입력).

**처리**

1. 장바구니 품목마다 판매중·미보유를 확인하고 결제 대상만 남긴다.
2. DB 가격으로 합산한다(원 단위 정수). `expectedAmount`가 있고 다르면 409.
3. 주문(`status = pending`, `orderId` = UUID, `amount`, `expiresAt` = 생성 + 30분)과 주문 품목(책 ID, 주문 당시 금액)을 만든다.
4. 주문명: 첫 책 제목 + 나머지가 있으면 " 외 N권" (예: "흥부와 놀부 이야기 모음 외 1권").

**Response (201 Created)**

```json
{
  "data": {
    "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c",
    "orderName": "흥부와 놀부 이야기 모음 외 1권",
    "amount": 11800,
    "currency": "KRW",
    "status": "pending",
    "expiresAt": "2026-12-11T15:00:00+09:00",
    "customerKey": "c-7d1e0f2a-91b4-4c55-8e2b-0a1b2c3d4e5f",
    "successUrl": "https://{서비스 도메인}/checkout/success",
    "failUrl": "https://{서비스 도메인}/checkout/fail",
    "items": [
      { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "price": 5900 },
      { "bookId": "bk-02", "title": "토끼와 자라 이야기 모음", "price": 5900 }
    ],
    "excludedItems": [
      { "bookId": "bk-03", "reason": "not_on_sale" }
    ]
  }
}
```

- `customerKey`: 회원 ID에서 만든 토스페이먼츠 구매자 식별값. 이메일 등 개인정보를 쓰지 않는다.
- `successUrl`·`failUrl`: `NEXT_PUBLIC_SITE_URL` 기준. 결제창 호출 시 `amount`는 `{ currency: "KRW", value: 11800 }`으로 그대로 넘긴다(100 곱하지 않음).

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                              |
| --------- | ------------------ | ------------------------------------------------- |
| 401       | `UNAUTHORIZED`     | 비로그인                                          |
| 409       | `NOTHING_TO_PAY`   | 결제 대상 0건(빈 장바구니, 모두 보유·판매중지). 주문을 만들지 않음 |
| 409       | `CART_CHANGED`     | `expectedAmount`와 서버 합계 불일치. `details.amount`에 서버 합계 |

### API-007. 결제창 취소·실패 반영 (추가)

| 항목     | 내용                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                         |
| URL      | `/api/orders/{orderId}/fail`                                                                                                 |
| 권한     | 회원 (주문자 본인)                                                                                                           |
| 설명     | failUrl로 돌아온 화면이 호출한다. 사용자 취소(`PAY_PROCESS_CANCELED`)면 canceled, 그 외 결제창 오류면 failed로 바꾼다. 장바구니는 유지 |
| 관련 F-ID | F-005                                                                                                                       |

**Request (Body)**

| 파라미터  | 타입   | 필수 | 설명                                         |
| --------- | ------ | ---- | -------------------------------------------- |
| `code`    | string | Y    | failUrl 쿼리의 토스페이먼츠 오류 코드         |
| `message` | string | N    | failUrl 쿼리의 오류 메시지(기록용)           |

**Response (200 OK)**

```json
{
  "data": {
    "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c",
    "status": "canceled",
    "displayMessage": "결제를 취소했어요"
  }
}
```

- 주문이 이미 `pending`이 아니면 상태를 바꾸지 않고 현재 상태를 그대로 반환한다(멱등).

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                     |
| --------- | ------------------ | ------------------------ |
| 400       | `VALIDATION_ERROR` | `code` 누락              |
| 401       | `UNAUTHORIZED`     | 비로그인                 |
| 403       | `FORBIDDEN`        | 다른 회원의 주문         |
| 404       | `NOT_FOUND`        | 없는 주문                |

### API-008. 결제 승인·내 서재 지급

| 항목     | 내용                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                    |
| URL      | `/api/payments/confirm`                                                                                 |
| 권한     | 회원 (주문자 본인)                                                                                      |
| 설명     | successUrl 화면이 호출한다. 멱등성·금액 검증 후 토스페이먼츠 승인 API를 호출하고 이용권을 지급한다      |
| 관련 F-ID | F-006 (REQ-005, REQ-006, NFR-011)                                                                      |

**Request (Body)**

| 파라미터     | 타입    | 필수 | 설명                                   |
| ------------ | ------- | ---- | -------------------------------------- |
| `paymentKey` | string  | Y    | successUrl 쿼리의 `paymentKey`         |
| `orderId`    | string  | Y    | successUrl 쿼리의 `orderId`            |
| `amount`     | integer | Y    | successUrl 쿼리의 `amount` (원)        |

**처리 순서**

| 단계 | 처리                                                                                                                                              | 결과                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1    | 주문 조회, 요청자 = 주문자 확인                                                                                                                   | 없으면 404, 다른 회원이면 403                   |
| 2    | 주문 상태가 `paid`(또는 이후 상태)이고 저장된 `paymentKey`가 같으면 승인 API를 다시 호출하지 않는다                                               | 200, `alreadyProcessed: true` (멱등성)          |
| 3    | 상태가 `failed`/`canceled`/`expired`                                                                                                              | 409 `INVALID_ORDER_STATUS`                      |
| 4    | `amount` == 주문 금액 확인                                                                                                                        | 다르면 승인 API 호출 없이 주문 `failed`, 400 `AMOUNT_MISMATCH` |
| 5    | 토스페이먼츠 `POST /v1/payments/confirm` 호출 (`Authorization: Basic base64(TOSS_SECRET_KEY + ":")`, `Idempotency-Key: {orderId}`, 제한 시간 10초) | 10.1 참조                                       |
| 6    | 승인 성공: 하나의 트랜잭션에서 `UPDATE orders SET status='paid' ... WHERE id=? AND status='pending'`(조건부 갱신). 갱신 1건이면 `paymentKey`·결제 수단 종류·승인 시각 저장, 품목마다 이용권 생성, 장바구니에서 해당 책 삭제, `payment_complete` 이벤트 기록 | 200                                             |
| 7    | 조건부 갱신 0건(동시 요청이 먼저 처리함): 주문을 다시 읽어 `paid`면 성공 응답                                                                    | 200, `alreadyProcessed: true`                   |
| 8    | 승인 거절(토스 4xx): 주문 `failed`, PG 코드·사유 저장, 장바구니 유지                                                                             | 400 `PAYMENT_REJECTED`                          |
| 9    | 승인 시간 초과·5xx: 주문을 `pending`으로 두고 결제 조회 API(`GET /v1/payments/orders/{orderId}`)로 재확인. `DONE`이면 6단계 처리                | 200 또는 502 `PG_ERROR`                         |

> 저장 항목은 `paymentKey`, 결제 수단 종류(`method`, 간편결제 제공자), 금액, 승인 시각뿐이다. 카드 번호 등 토스 응답의 카드 정보는 저장하지 않는다(NFR-011).
> `paymentKey`에는 DB 유니크 제약을 둬 같은 결제가 두 주문에 붙지 않게 한다.

**Response (200 OK)**

```json
{
  "data": {
    "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c",
    "status": "paid",
    "amount": 11800,
    "method": "간편결제",
    "easyPayProvider": "카카오페이",
    "approvedAt": "2026-12-11T14:32:10+09:00",
    "alreadyProcessed": false,
    "items": [
      { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "coverUrl": "https://.../bk-01.webp", "firstEpisodeId": "ep-01" },
      { "bookId": "bk-02", "title": "토끼와 자라 이야기 모음", "coverUrl": "https://.../bk-02.webp", "firstEpisodeId": "ep-11" }
    ]
  }
}
```

**에러 Response**

| 상태 코드 | 에러 코드              | 조건                                                                                   |
| --------- | ---------------------- | -------------------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR`     | 필수값 누락, `amount`가 정수가 아님                                                    |
| 400       | `AMOUNT_MISMATCH`      | 요청 금액 ≠ 주문 금액. 주문 `failed`. 메시지 "결제 정보가 맞지 않아요"                 |
| 400       | `PAYMENT_REJECTED`     | 토스 승인 거절. 주문 `failed`. `details.pgCode`에 토스 코드, `message`는 쉬운 말로 변환 |
| 401       | `UNAUTHORIZED`         | 비로그인(세션 만료 시 화면은 로그인 후 successUrl로 복귀해 재호출)                     |
| 403       | `FORBIDDEN`            | 다른 회원의 주문번호                                                                   |
| 404       | `NOT_FOUND`            | 없는 주문                                                                              |
| 409       | `INVALID_ORDER_STATUS` | 주문이 `failed`/`canceled`/`expired`                                                   |
| 502       | `PG_ERROR`             | 승인 시간 초과 후 조회로도 결과 확인 불가. 주문 `pending` 유지, 같은 요청 재시도 가능   |

**토스 거절 코드 → 안내 문구 (예시)**

| 토스 코드(예)                  | message                                         |
| ------------------------------ | ----------------------------------------------- |
| `REJECT_CARD_PAYMENT`, `EXCEED_MAX_DAILY_PAYMENT_COUNT`, `EXCEED_MAX_AMOUNT` | 카드 한도를 넘었어요. 다른 결제 수단을 써 주세요 |
| `NOT_ENOUGH_BALANCE`(간편결제 잔액 부족 계열) | 잔액이 부족해요                                 |
| `INVALID_CARD_EXPIRATION`, `INVALID_STOPPED_CARD` | 카드를 쓸 수 없어요. 다른 카드를 써 주세요     |
| `ALREADY_PROCESSED_PAYMENT`    | (오류 아님: 결제 조회로 확인 후 6단계 처리)     |
| 그 외                          | 결제가 되지 않았어요. 다시 시도해 주세요        |

> 정확한 코드 목록은 토스페이먼츠 개발자센터의 오류 코드 문서를 기준으로 구현 시 확정한다.

### API-009. 내 주문 조회 (추가)

| 항목     | 내용                                                                                    |
| -------- | --------------------------------------------------------------------------------------- |
| Method   | GET                                                                                     |
| URL      | `/api/orders/{orderId}`                                                                 |
| 권한     | 회원 (주문자 본인)                                                                      |
| 설명     | 결제 완료·실패 화면을 새로고침하거나 다시 열 때 주문 결과를 다시 보여준다. 조회 시점에 30분 지난 pending이면 expired로 바꾼 뒤 반환 |
| 관련 F-ID | F-006, F-005                                                                           |

**Response (200 OK)**: API-008 응답의 `data`와 같은 구조. `status`가 `failed`면 `failReason`(쉬운 말) 필드를 함께 준다.

**에러 Response**

| 상태 코드 | 에러 코드      | 조건             |
| --------- | -------------- | ---------------- |
| 401       | `UNAUTHORIZED` | 비로그인         |
| 403       | `FORBIDDEN`    | 다른 회원의 주문 |
| 404       | `NOT_FOUND`    | 없는 주문        |

---

## 5. API 상세: 회원·인증

### API-010. 이메일 회원가입

| 항목     | 내용                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                  |
| URL      | `/api/auth/signup`                                                                                                                    |
| 권한     | 공개                                                                                                                                  |
| 설명     | 이메일 형식·중복, 비밀번호 규칙, 만 14세 이상 확인과 필수 동의를 서버에서 다시 검사한다. bcryptjs 해시 저장, 동의 일시 기록, 가입 직후 세션 발급(자동 로그인) |
| 관련 F-ID | F-007 (REQ-007, REQ-009, NFR-012)                                                                                                    |

**Request (Body)**

| 파라미터          | 타입    | 필수 | 설명                                                           |
| ----------------- | ------- | ---- | -------------------------------------------------------------- |
| `email`           | string  | Y    | 이메일. 소문자로 정규화해 저장                                 |
| `password`        | string  | Y    | 8자 이상, 영문·숫자 포함, 특수문자 허용(`!@#` 등 그대로 저장·비교) |
| `passwordConfirm` | string  | Y    | `password`와 같아야 함                                         |
| `ageConfirmed`    | boolean | Y    | 만 14세 이상 보호자 확인. `true`여야 함                        |
| `termsAgreed`     | boolean | Y    | 이용약관 동의. `true`여야 함                                   |
| `privacyAgreed`   | boolean | Y    | 개인정보 수집·이용 동의. `true`여야 함                         |

> 아이의 이름·나이·사진 등 아동 정보 필드는 받지 않는다. 알 수 없는 필드는 무시하고 저장하지 않는다(NFR-012).

**Response (201 Created)** + `Set-Cookie: yb_session=...`

```json
{
  "data": {
    "memberId": "mb-01",
    "email": "parent@example.com",
    "provider": "email",
    "role": "member",
    "createdAt": "2026-12-11T14:00:00+09:00"
  }
}
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                                                   |
| --------- | ------------------ | ------------------------------------------------------------------------------------------------------ |
| 400       | `VALIDATION_ERROR` | 이메일 형식, 비밀번호 규칙, 확인 불일치, `ageConfirmed`·필수 동의 미체크. `details.fields`에 항목별 사유 |
| 409       | `EMAIL_TAKEN`      | 이메일 중복. `details.provider`에 기존 가입 경로(`email`/`kakao`/`google`)를 담아 로그인 방법 안내      |

### API-011. 이메일 로그인

| 항목     | 내용                                                                                 |
| -------- | ------------------------------------------------------------------------------------ |
| Method   | POST                                                                                 |
| URL      | `/api/auth/login`                                                                    |
| 권한     | 공개                                                                                 |
| 설명     | bcryptjs로 비교하고 세션을 발급한다. 로그인 전 하던 동작은 화면이 `returnTo`로 이어서 처리 |
| 관련 F-ID | F-007                                                                               |

**Request (Body)**

| 파라미터   | 타입   | 필수 | 설명     |
| ---------- | ------ | ---- | -------- |
| `email`    | string | Y    | 이메일   |
| `password` | string | Y    | 비밀번호 |

**Response (200 OK)** + `Set-Cookie: yb_session=...`

```json
{
  "data": { "memberId": "mb-01", "email": "parent@example.com", "role": "member", "cartCount": 1 }
}
```

**에러 Response**

| 상태 코드 | 에러 코드             | 조건                                                                 |
| --------- | --------------------- | -------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR`    | 필수값 누락                                                          |
| 401       | `INVALID_CREDENTIALS` | 이메일 없음 또는 비밀번호 불일치(구분하지 않음), 소셜 전용 계정      |
| 429       | `LOGIN_LOCKED`        | 같은 이메일 5회 연속 실패 후 10분 이내. `details.retryAfterSeconds` |

### API-012. 로그아웃

| 항목     | 내용                                                  |
| -------- | ----------------------------------------------------- |
| Method   | POST                                                  |
| URL      | `/api/auth/logout`                                    |
| 권한     | 공개 (세션이 없어도 200)                              |
| 설명     | `yb_session` 쿠키를 만료시킨다                        |
| 관련 F-ID | F-007                                                |

**Response (200 OK)** + `Set-Cookie: yb_session=; Max-Age=0`

```json
{ "data": { "loggedOut": true } }
```

### API-013. 로그인 상태 조회 (추가)

| 항목     | 내용                                                                                   |
| -------- | -------------------------------------------------------------------------------------- |
| Method   | GET                                                                                    |
| URL      | `/api/auth/me`                                                                         |
| 권한     | 공개                                                                                   |
| 설명     | 헤더 메뉴(내 서재·로그아웃·관리자), 장바구니 개수 표시용. 비로그인도 200으로 응답       |
| 관련 F-ID | F-007, F-008, F-004                                                                   |

**Response (200 OK)**

```json
{
  "data": {
    "loggedIn": true,
    "member": { "memberId": "mb-01", "email": "parent@example.com", "role": "member", "providers": ["email", "kakao"] },
    "cartCount": 1
  }
}
```

비로그인: `{ "data": { "loggedIn": false, "member": null, "cartCount": 0 } }`

### API-014. 소셜 로그인 시작

| 항목     | 내용                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------ |
| Method   | GET                                                                                                                |
| URL      | `/api/auth/oauth/{provider}`                                                                                       |
| 권한     | 공개                                                                                                               |
| 설명     | `state`(CSRF 방지 난수)와 `returnTo`를 서명 쿠키(`yb_oauth_state`, 10분)에 넣고 제공자 인가 화면으로 302 이동     |
| 관련 F-ID | F-008                                                                                                             |

**Request**

| 파라미터   | 위치  | 타입   | 필수 | 설명                                                                     |
| ---------- | ----- | ------ | ---- | ------------------------------------------------------------------------ |
| `provider` | Path  | string | Y    | `kakao` / `google`                                                       |
| `returnTo` | Query | string | N    | 로그인 후 돌아갈 서비스 내 상대 경로. 외부 URL은 무시하고 `/`로 대체     |
| `intent`   | Query | string | N    | `login`(기본) / `link`(API-017 소셜 본인 확인용)                         |

**Response**: `302 Found`, `Location: https://kauth.kakao.com/oauth/authorize?...` 또는 `https://accounts.google.com/o/oauth2/v2/auth?...`

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                     |
| --------- | ------------------ | ------------------------ |
| 404       | `NOT_FOUND`        | 지원하지 않는 `provider` |

### API-015. 소셜 로그인 콜백

| 항목     | 내용                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                     |
| URL      | `/api/auth/oauth/{provider}/callback`                                                                   |
| 권한     | 공개                                                                                                    |
| 설명     | 제공자가 리디렉트하는 주소. 인가 코드로 토큰을 받아 제공자 사용자 ID·이메일을 조회한 뒤 결과에 따라 화면으로 302 이동한다. 제공자 토큰은 프로필 조회에만 쓰고 저장하지 않는다 |
| 관련 F-ID | F-008                                                                                                  |

**Request (Query)**: 제공자가 붙이는 `code`, `state`, 취소 시 `error`

**분기**

| 경우                                             | 처리                                                                                         | 이동(302)                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `state` 불일치                                   | 처리 중단                                                                                    | `/login?error=invalid_state`                 |
| 사용자가 동의 화면에서 취소(`error` 존재)        | 처리 중단                                                                                    | `/login?error=oauth_canceled` ("로그인을 취소했어요") |
| 제공자 ID로 연결된 계정 있음                     | 세션 발급                                                                                    | `returnTo`                                   |
| `intent=link`이고 연결 대기 정보 있음            | 이 소셜 계정이 연결 대상 기존 계정에 이미 연결되어 있으면 본인 확인 성공으로 보고 새 제공자를 연결, 세션 발급 | `returnTo`                                   |
| 연결 계정 없음, 같은 이메일 기존 계정 없음       | 제공자 정보를 서명 쿠키 `yb_oauth_pending`(10분)에 담음                                      | `/signup/social` (만 14세·동의 화면)         |
| 같은 이메일 기존 계정 있음                       | 위와 같이 `yb_oauth_pending` 저장                                                            | `/account/link` (계정 연결 안내 화면)        |
| 제공자가 이메일을 주지 않음                      | `yb_oauth_pending`에 `emailRequired: true`                                                   | `/signup/social?needEmail=1`                 |

> 이메일은 제공자가 "검증된 이메일"로 표시한 경우에만 자동 연결 판정에 쓴다(카카오 `is_email_verified`, 구글 `email_verified`).

### API-016. 소셜 첫 가입 완료 (추가)

| 항목     | 내용                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                |
| URL      | `/api/auth/oauth/signup`                                                                                                            |
| 권한     | 공개 (`yb_oauth_pending` 쿠키 필요)                                                                                                 |
| 설명     | 소셜 가입 동의 화면의 제출. 만 14세 확인·필수 동의를 검사하고 회원을 만든다. 직접 입력한 이메일이 기존 계정과 같으면 연결 흐름으로 보낸다 |
| 관련 F-ID | F-008 (REQ-008, REQ-009)                                                                                                           |

**Request (Body)**

| 파라미터        | 타입    | 필수               | 설명                                       |
| --------------- | ------- | ------------------ | ------------------------------------------ |
| `email`         | string  | 조건부             | 제공자가 이메일을 주지 않은 경우에만 필수  |
| `ageConfirmed`  | boolean | Y                  | `true`여야 함                              |
| `termsAgreed`   | boolean | Y                  | `true`여야 함                              |
| `privacyAgreed` | boolean | Y                  | `true`여야 함                              |

**Response (201 Created)** + `Set-Cookie: yb_session=...`, `yb_oauth_pending` 삭제

```json
{
  "data": { "memberId": "mb-02", "email": "parent2@example.com", "provider": "kakao", "returnTo": "/books/bk-01" }
}
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                                     |
| --------- | ------------------ | ---------------------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 만 14세 확인·필수 동의 미체크(이때 `yb_oauth_pending`을 삭제해 받은 정보 폐기), 이메일 형식 오류 |
| 401       | `UNAUTHORIZED`     | `yb_oauth_pending` 없음·만료 ("처음부터 다시 로그인해 주세요")                           |
| 409       | `EMAIL_TAKEN`      | 입력한 이메일의 기존 계정 있음. `details.next = "/account/link"`                         |

### API-017. 기존 계정과 연결

| 항목     | 내용                                                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                                          |
| URL      | `/api/auth/oauth/link`                                                                                                                                        |
| 권한     | 공개 (`yb_oauth_pending` 쿠키 필요)                                                                                                                           |
| 설명     | "이미 가입된 계정이 있어요. 연결할까요?" 화면의 제출. 기존 계정이 이메일 계정이면 비밀번호로 확인한다. 기존 계정이 소셜 전용이면 `method = oauth`로 해당 소셜 로그인(API-014 `intent=link`)을 거치게 한다 |
| 관련 F-ID | F-008                                                                                                                                                        |

**Request (Body)**

| 파라미터   | 타입   | 필수   | 설명                                                                 |
| ---------- | ------ | ------ | -------------------------------------------------------------------- |
| `method`   | string | Y      | `password` / `oauth`                                                 |
| `password` | string | 조건부 | `method = password`일 때 필수                                        |

**Response (200 OK)**

`method = password` 성공: 세션 발급, 제공자 연결 완료

```json
{ "data": { "linked": true, "memberId": "mb-01", "providers": ["email", "kakao"], "returnTo": "/library" } }
```

`method = oauth`: 연결하지 않고 다음 이동 주소를 준다

```json
{ "data": { "linked": false, "redirectTo": "/api/auth/oauth/google?intent=link" } }
```

**에러 Response**

| 상태 코드 | 에러 코드             | 조건                                                               |
| --------- | --------------------- | ------------------------------------------------------------------ |
| 400       | `VALIDATION_ERROR`    | `method` 값 오류, 비밀번호 누락                                    |
| 401       | `UNAUTHORIZED`        | `yb_oauth_pending` 없음·만료                                       |
| 401       | `INVALID_CREDENTIALS` | 비밀번호 불일치: 연결하지 않음, "기존 계정으로 로그인해 주세요"    |
| 429       | `LOGIN_LOCKED`        | 비밀번호 5회 연속 실패 (API-011과 실패 횟수 공유)                  |

---

## 6. API 상세: 내 서재·뷰어

### API-018. 내 서재

| 항목     | 내용                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                                                |
| URL      | `/api/library`                                                                                                                     |
| 권한     | 회원                                                                                                                               |
| 설명     | 환불되지 않은 이용권의 책, 편별 완독, 마지막 위치를 합친다. 정렬: 최근 읽은 순, 한 번도 안 읽은 책은 뒤에 구매일순                  |
| 관련 F-ID | F-009 (REQ-010)                                                                                                                   |

**Response (200 OK)**

```json
{
  "data": {
    "books": [
      {
        "bookId": "bk-01",
        "title": "흥부와 놀부 이야기 모음",
        "coverUrl": "https://.../bk-01.webp",
        "purchasedAt": "2026-12-11T14:32:10+09:00",
        "lastReadAt": "2026-12-11T20:10:00+09:00",
        "completedEpisodeCount": 3,
        "totalEpisodeCount": 7,
        "bookCompleted": false,
        "bookCompletedAt": null,
        "resume": { "episodeId": "ep-04", "blockId": "b-0012", "episodeTitle": "도깨비 방망이" },
        "episodes": [
          { "episodeId": "ep-01", "order": 1, "title": "흥부와 놀부", "completed": true },
          { "episodeId": "ep-04", "order": 4, "title": "도깨비 방망이", "completed": false }
        ]
      }
    ]
  }
}
```

- `resume`: 마지막 위치가 없으면 `null`("처음부터 읽기"). 마지막 위치의 편이 삭제됐으면 첫 편, `blockId: null`로 내려준다.
- 구매한 책이 없으면 `books: []`.

**에러 Response**

| 상태 코드 | 에러 코드      | 조건     |
| --------- | -------------- | -------- |
| 401       | `UNAUTHORIZED` | 비로그인 |

### API-019. 편 본문 열람

| 항목     | 내용                                                                                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                                                                                                                  |
| URL      | `/api/books/{bookId}/episodes/{episodeId}/content`                                                                                                                                                   |
| 권한     | 1.3 열람 권한 판정(미리보기 편은 공개)                                                                                                                                                               |
| 설명     | 편 본문을 블록 배열로 반환하고, 확정 옛말 연결 위치와 4단 풀이 데이터, 도식 블록과 서명 이미지 URL, 목차를 한 응답에 담는다. 팝업은 추가 요청 없이 열린다(NFR-001) |
| 관련 F-ID | F-003, F-010, F-012, F-015, F-016, F-017, F-018 (REQ-003, REQ-011, REQ-013, REQ-017 ~ REQ-021, NFR-001, NFR-002, NFR-006, NFR-007, NFR-009)                                                         |

**Request (Path)**

| 파라미터    | 타입   | 필수 | 설명  |
| ----------- | ------ | ---- | ----- |
| `bookId`    | string | Y    | 책 ID |
| `episodeId` | string | Y    | 편 ID |

**응답 구성 규칙**

| 항목            | 규칙                                                                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `blocks`        | 편 순서대로 문단·삽화·도식 블록. 도식 블록은 관리자가 연결한 위치(`afterBlockId` 뒤)에 끼워 넣는다                                            |
| `termLinks`     | `confirmed` 연결만 담는다. `needs_recheck`·`pending`·`excluded`는 제외. 서버가 `text.substr(start, length)`가 옛말·다른 표기와 맞는지 검사해 맞지 않으면 빼고 오류 로그를 남긴다(F-015) |
| `terms`         | `termLinks`가 참조하는 옛말의 4단 데이터를 `termId` 키 맵으로 담는다                                                                          |
| 이미지 URL      | 삽화·도식은 Supabase Storage 비공개 버킷의 서명 URL(유효 1시간, `SIGNED_URL_TTL_SECONDS`). 도식은 워터마크 합성본만(NFR-009), 원본 버킷 경로는 절대 내려주지 않는다      |
| 도식 크기       | `srcset` 480 / 960 / 1440px WebP. `zoom`은 확대 화면용 고해상도(1440px 이상). 다크용 이미지가 없으면 `dark: null`                             |
| `toc`           | 책의 전체 편 목록. `locked`는 열람 권한 판정 결과(미리보기 모드에서 미리보기 외 편은 `true`), `completed`는 회원만 채움                      |
| `lastBlockId`   | 편의 마지막 블록 ID. 뷰어가 완독 판정(F-014)에 쓴다. 정상 편은 교훈 정리 도식 블록이다                                                       |
| 캐시            | `Cache-Control: private, no-store` (권한에 따라 응답이 달라지므로 공유 캐시 금지)                                                             |

**Response (200 OK)**

```json
{
  "data": {
    "access": "owned",
    "book": { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음" },
    "episode": {
      "episodeId": "ep-01",
      "order": 1,
      "title": "흥부와 놀부",
      "isPreview": true,
      "prevEpisodeId": null,
      "nextEpisodeId": "ep-02"
    },
    "blocks": [
      { "blockId": "b-0001", "type": "paragraph", "text": "옛날 어느 마을에 흥부와 놀부 형제가 살았어요. 놀부는 심술보가 덕지덕지 붙은 욕심쟁이였어요." },
      {
        "blockId": "b-0002",
        "type": "illustration",
        "alt": "초가집 앞에 선 흥부 가족",
        "image": {
          "src": "https://{supabase}/storage/v1/object/sign/content-images/bk-01/ep-01/ill-01_960.webp?token=...",
          "srcset": [
            { "width": 480, "url": "https://.../ill-01_480.webp?token=..." },
            { "width": 960, "url": "https://.../ill-01_960.webp?token=..." },
            { "width": 1440, "url": "https://.../ill-01_1440.webp?token=..." }
          ]
        }
      },
      {
        "blockId": "d-dl-01",
        "type": "diagram",
        "diagramId": "dg-01",
        "kind": "character_map",
        "kindLabel": "인물 관계도",
        "alt": "흥부와 놀부는 형제예요. 제비는 흥부에게 박씨를 주어 은혜를 갚아요.",
        "image": {
          "light": {
            "srcset": [
              { "width": 480, "url": "https://.../dg-01_light_480.webp?token=..." },
              { "width": 960, "url": "https://.../dg-01_light_960.webp?token=..." },
              { "width": 1440, "url": "https://.../dg-01_light_1440.webp?token=..." }
            ],
            "zoom": "https://.../dg-01_light_2400.webp?token=..."
          },
          "dark": null
        }
      }
    ],
    "lastBlockId": "d-dl-03",
    "termLinks": [
      { "linkId": "tl-01", "blockId": "b-0001", "start": 26, "length": 3, "termId": "tm-001" }
    ],
    "terms": {
      "tm-001": {
        "termId": "tm-001",
        "word": "심술보",
        "meaning": "심술이 가득 들어 있다고 여기는 마음 주머니",
        "easyExplanation": "남이 잘되는 걸 못 보고 괜히 심술을 부리는 마음이 주머니처럼 불룩하게 차 있다는 뜻이에요.",
        "example": "놀부는 심술보가 덕지덕지 붙은 욕심쟁이였어요.",
        "related": [
          { "termId": "tm-014", "word": "심술" },
          { "termId": null, "word": "욕심쟁이" }
        ]
      }
    },
    "toc": [
      { "episodeId": "ep-01", "order": 1, "title": "흥부와 놀부", "isPreview": true, "locked": false, "completed": true },
      { "episodeId": "ep-02", "order": 2, "title": "혹부리 영감", "isPreview": false, "locked": false, "completed": false }
    ],
    "purchase": null,
    "imageUrlExpiresAt": "2026-12-11T15:02:00+09:00"
  }
}
```

- `access = "preview"`(미리보기)일 때: `toc[].completed`는 모두 `false`, 미리보기 외 편은 `locked: true`, `purchase`에 편 끝 구매 안내 카드용 `{ "price": 5900, "onSale": true, "owned": false, "inCart": false }`를 담는다. 미리보기 편은 보유자가 열어도 `access = "owned"`로 응답한다.
- 서버는 응답 시 이벤트를 기록하지 않는다. 편 열기·미리보기 열기 이벤트는 뷰어가 API-027로 보낸다.

**에러 Response**

| 상태 코드 | 에러 코드           | 조건                                                                                                                       |
| --------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 401       | `UNAUTHORIZED`      | 비로그인 + 미리보기 외 편. 본문 미반환                                                                                    |
| 403       | `PURCHASE_REQUIRED` | 미보유(또는 환불됨) + 미리보기 외 편. 본문 미반환. `details`: `{ "bookId", "price", "onSale", "previewEpisodeId" }`       |
| 404       | `NOT_FOUND`         | 없는 책·편, 편이 해당 책 소속이 아님, 준비중 책(미보유자 기준)                                                            |

### API-020. 이미지 서명 URL 재발급 (추가)

| 항목     | 내용                                                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                                         |
| URL      | `/api/books/{bookId}/episodes/{episodeId}/images`                                                                           |
| 권한     | 1.3 열람 권한 판정 (API-019와 같음)                                                                                          |
| 설명     | 서명 URL 만료로 이미지 로딩이 실패했을 때 본문 재요청 없이 이미지 URL만 다시 발급한다(F-010 예외, F-017 예외)               |
| 관련 F-ID | F-010, F-017, F-018                                                                                                        |

**Request (Query)**

| 파라미터   | 타입   | 필수 | 설명                                                    |
| ---------- | ------ | ---- | ------------------------------------------------------- |
| `blockIds` | string | N    | 쉼표로 구분한 블록 ID. 없으면 편의 모든 이미지 블록     |

**Response (200 OK)**

```json
{
  "data": {
    "images": {
      "b-0002": { "src": "https://.../ill-01_960.webp?token=...", "srcset": [ { "width": 480, "url": "https://...?token=..." } ] },
      "d-dl-01": { "light": { "srcset": [ { "width": 960, "url": "https://...?token=..." } ], "zoom": "https://...?token=..." }, "dark": null }
    },
    "imageUrlExpiresAt": "2026-12-11T15:35:00+09:00"
  }
}
```

**에러 Response**: API-019와 같음 (401 / 403 `PURCHASE_REQUIRED` / 404)

### API-021. 마지막 읽은 위치 조회

| 항목     | 내용                                                                                      |
| -------- | ----------------------------------------------------------------------------------------- |
| Method   | GET                                                                                       |
| URL      | `/api/reading/{bookId}/position`                                                          |
| 권한     | 회원 (이용권 보유 책)                                                                     |
| 설명     | 회원·책 단위 최신 위치 1건. 저장된 편이 삭제됐으면 첫 편, 블록이 사라졌으면 같은 편 처음으로 보정해 반환 |
| 관련 F-ID | F-011 (REQ-012)                                                                          |

**Response (200 OK)**

```json
{
  "data": {
    "bookId": "bk-01",
    "episodeId": "ep-04",
    "blockId": "b-0012",
    "savedAt": "2026-12-11T20:10:00+09:00",
    "adjusted": false
  }
}
```

- 저장된 위치가 없으면 `data: null` (200). `adjusted: true`면 보정된 위치다.

**에러 Response**

| 상태 코드 | 에러 코드           | 조건                 |
| --------- | ------------------- | -------------------- |
| 401       | `UNAUTHORIZED`      | 비로그인             |
| 403       | `PURCHASE_REQUIRED` | 이용권 없음          |
| 404       | `NOT_FOUND`         | 없는 책              |

### API-022. 읽은 위치 저장

| 항목     | 내용                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------- |
| Method   | PUT                                                                                                                        |
| URL      | `/api/reading/{bookId}/position`                                                                                           |
| 권한     | 회원 (이용권 보유 책)                                                                                                      |
| 설명     | 스크롤 멈춤 3초 후, 편 이동, 화면 숨김 시 호출. 화면 숨김 시에는 `fetch(..., { keepalive: true })`로 보낸다. `savedAt`이 서버 값보다 최신일 때만 덮어쓴다 |
| 관련 F-ID | F-011                                                                                                                     |

**Request (Body)**

| 파라미터    | 타입   | 필수 | 설명                                                   |
| ----------- | ------ | ---- | ------------------------------------------------------ |
| `episodeId` | string | Y    | 편 ID                                                  |
| `blockId`   | string | Y    | 화면 맨 위에 보이는 블록 ID                            |
| `savedAt`   | string | Y    | 기기에서 위치를 기록한 시각(ISO 8601)                  |

**Response (200 OK)**

```json
{
  "data": { "applied": true, "current": { "episodeId": "ep-04", "blockId": "b-0012", "savedAt": "2026-12-11T20:10:00+09:00" } }
}
```

- `applied: false`: 서버에 더 최신 위치가 있어 덮어쓰지 않음(두 기기 동시 읽기). `current`는 서버의 최신 위치.
- `savedAt`이 서버 시각보다 5분 넘게 미래이면 서버 수신 시각으로 바꿔 저장한다(기기 시계 오차 대응).

**에러 Response**

| 상태 코드 | 에러 코드           | 조건                                   |
| --------- | ------------------- | -------------------------------------- |
| 400       | `VALIDATION_ERROR`  | 필수값 누락, 편이 해당 책 소속이 아님  |
| 401       | `UNAUTHORIZED`      | 비로그인                               |
| 403       | `PURCHASE_REQUIRED` | 이용권 없음                            |

### API-023. 편 완독 기록

| 항목     | 내용                                                                                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                                                                                                             |
| URL      | `/api/reading/{bookId}/episodes/{episodeId}/complete`                                                                                                                                            |
| 권한     | 회원 (이용권 보유 책). 미리보기 비회원은 호출하지 않는다                                                                                                                                        |
| 설명     | 마지막 블록이 화면에 절반 이상 1초 넘게 보이면 뷰어가 호출. 이미 완독이면 무시(멱등). 책의 마지막 편이면 책 완독 시각을 기록. 서버가 `episode_complete`·`book_complete` 이벤트를 직접 남긴다 |
| 관련 F-ID | F-014 (REQ-016)                                                                                                                                                                                 |

**Request (Body)**

| 파라미터     | 타입   | 필수 | 설명                                                    |
| ------------ | ------ | ---- | ------------------------------------------------------- |
| `lastBlockId` | string | Y   | 뷰어가 도달한 마지막 블록 ID. 서버의 마지막 블록과 다르면 400 |

**Response (200 OK)**

```json
{
  "data": {
    "episodeId": "ep-07",
    "episodeCompleted": true,
    "firstCompletedAt": "2026-12-11T20:30:00+09:00",
    "alreadyCompleted": false,
    "bookCompleted": true,
    "bookCompletedAt": "2026-12-11T20:30:00+09:00",
    "completedEpisodeCount": 5,
    "totalEpisodeCount": 7,
    "nextEpisodeId": null
  }
}
```

- 책 완독 기준은 기능명세서 기본안(마지막 편 완독)을 따른다. 목차로 건너뛴 경우를 구분하도록 `book_complete` 이벤트에 `completedEpisodeCount`를 함께 기록한다(기능명세서 11장 #3).

**에러 Response**

| 상태 코드 | 에러 코드           | 조건                                         |
| --------- | ------------------- | -------------------------------------------- |
| 400       | `VALIDATION_ERROR`  | `lastBlockId`가 편의 마지막 블록이 아님      |
| 401       | `UNAUTHORIZED`      | 비로그인                                     |
| 403       | `PURCHASE_REQUIRED` | 이용권 없음                                  |
| 404       | `NOT_FOUND`         | 없는 책·편                                   |

### API-024. 읽기 설정 조회

| 항목     | 내용                                                                 |
| -------- | -------------------------------------------------------------------- |
| Method   | GET                                                                  |
| URL      | `/api/me/settings`                                                   |
| 권한     | 회원 (비회원은 브라우저 저장소 사용, 호출하지 않음)                  |
| 설명     | 계정에 저장된 읽기 설정. 저장된 적 없으면 기본값을 반환              |
| 관련 F-ID | F-013 (REQ-014, REQ-015)                                            |

**Response (200 OK)**

```json
{
  "data": { "fontSize": "large", "theme": "light", "updatedAt": null }
}
```

**에러 Response**

| 상태 코드 | 에러 코드      | 조건     |
| --------- | -------------- | -------- |
| 401       | `UNAUTHORIZED` | 비로그인 |

### API-025. 읽기 설정 저장

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | PUT                                                                                        |
| URL      | `/api/me/settings`                                                                         |
| 권한     | 회원                                                                                       |
| 설명     | 보낸 항목만 바꾼다. 화면은 저장 응답을 기다리지 않고 즉시 적용하고, 실패 시 브라우저 저장소에 두고 재시도 |
| 관련 F-ID | F-013                                                                                     |

**Request (Body)**

| 파라미터   | 타입   | 필수 | 설명                                     |
| ---------- | ------ | ---- | ---------------------------------------- |
| `fontSize` | string | N    | `normal` / `large` / `xlarge`            |
| `theme`    | string | N    | `light` / `dark`                         |

**Response (200 OK)**

```json
{ "data": { "fontSize": "xlarge", "theme": "dark", "updatedAt": "2026-12-11T21:00:00+09:00" } }
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                         |
| --------- | ------------------ | ---------------------------- |
| 400       | `VALIDATION_ERROR` | 허용값이 아님, 항목 0개      |
| 401       | `UNAUTHORIZED`     | 비로그인                     |

### API-026. 옛말 단건 조회 (예비용)

| 항목     | 내용                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | GET                                                                                                                                        |
| URL      | `/api/terms/{termId}`                                                                                                                      |
| 권한     | 공개 (조건부)                                                                                                                              |
| 설명     | API-019 응답에 팝업 데이터가 빠졌을 때만 쓰는 예비 경로. 판매중 책에 확정 연결된, 4단이 완성된 옛말만 반환한다(옛말 풀이는 본문이 아니므로 열람 권한 판정을 적용하지 않음) |
| 관련 F-ID | F-016                                                                                                                                     |

**Response (200 OK)**: API-019 `terms` 맵의 값 1건과 같은 구조

**에러 Response**

| 상태 코드 | 에러 코드   | 조건                                                 |
| --------- | ----------- | ---------------------------------------------------- |
| 404       | `NOT_FOUND` | 없는 옛말, 확정 연결이 없거나 4단 미완성인 옛말      |

### API-027. 이용 이벤트 일괄 기록

| 항목     | 내용                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                  |
| URL      | `/api/events`                                                                                                                         |
| 권한     | 공개 (로그인 시 회원 ID, 비로그인 시 `anonymousId`)                                                                                  |
| 설명     | 뷰어가 10초마다 또는 화면 숨김 시(`navigator.sendBeacon` 또는 `keepalive`) 모아 보낸다. 실패해도 읽기를 막지 않는다. `eventId`로 중복 저장을 막는다 |
| 관련 F-ID | F-028 (REQ-016, REQ-042)                                                                                                             |

**이벤트 종류**

| `type`              | 보내는 쪽 | 필수 필드                         | KPI 용도                  |
| ------------------- | --------- | --------------------------------- | ------------------------- |
| `episode_open`      | 뷰어      | `bookId`, `episodeId`             | 이용 흐름                 |
| `preview_open`      | 뷰어      | `bookId`, `episodeId`             | 미리보기 → 구매 전환      |
| `term_popup_open`   | 뷰어      | `bookId`, `episodeId`, `targetId`(옛말 ID) | 책 1권당 팝업 사용        |
| `diagram_zoom_open` | 뷰어      | `bookId`, `episodeId`, `targetId`(도식 ID) | 도식 확대 사용 독자 비율  |
| `episode_complete`  | 서버(API-023) | -                             | 완독률                    |
| `book_complete`     | 서버(API-023) | -                             | 완독률                    |
| `payment_complete`  | 서버(API-008) | -                             | 전환                      |

> 서버 기록 이벤트 3종을 클라이언트가 보내면 무시한다(조작 방지).

**Request (Body)**

| 파라미터              | 타입   | 필수   | 설명                                                    |
| --------------------- | ------ | ------ | ------------------------------------------------------- |
| `anonymousId`         | string | 조건부 | 비로그인 시 필수. 브라우저가 만든 UUID                  |
| `events`              | array  | Y      | 1 ~ 100건                                               |
| `events[].eventId`    | string | Y      | 클라이언트가 만든 UUID(재전송 중복 방지)                |
| `events[].type`       | string | Y      | 위 표의 뷰어 이벤트 4종                                 |
| `events[].bookId`     | string | Y      | 책 ID                                                   |
| `events[].episodeId`  | string | Y      | 편 ID                                                   |
| `events[].targetId`   | string | 조건부 | 옛말·도식 이벤트에 필수                                 |
| `events[].occurredAt` | string | Y      | 발생 시각(ISO 8601)                                     |

```json
{
  "anonymousId": null,
  "events": [
    { "eventId": "e1b2c3d4-0000-4000-8000-000000000001", "type": "term_popup_open", "bookId": "bk-01", "episodeId": "ep-01", "targetId": "tm-001", "occurredAt": "2026-12-11T20:01:12+09:00" },
    { "eventId": "e1b2c3d4-0000-4000-8000-000000000002", "type": "diagram_zoom_open", "bookId": "bk-01", "episodeId": "ep-01", "targetId": "dg-01", "occurredAt": "2026-12-11T20:02:40+09:00" }
  ]
}
```

**Response (202 Accepted)**

```json
{ "data": { "accepted": 2, "duplicated": 0, "rejected": [] } }
```

- 일부 이벤트가 형식 오류면 나머지는 저장하고 `rejected`에 `{ eventId, reason }`을 담는다(전체 400으로 돌려보내지 않음).

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                     |
| --------- | ------------------ | -------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | `events` 없음·101건 이상, 비로그인인데 `anonymousId` 없음 |

---

## 7. API 상세: 관리자

> 모든 API는 2.6 관리자 API 공통 규칙(비로그인 401 `UNAUTHORIZED`, 일반 회원 403 `ADMIN_ONLY`)을 따른다.

### 7.1 책 관리 (F-020)

#### API-028. 책 목록

| 항목     | 내용                                 |
| -------- | ------------------------------------ |
| Method   | GET                                  |
| URL      | `/api/admin/books`                   |
| 설명     | 모든 판매 상태의 책. 수정일 최신순   |
| 관련 F-ID | F-020                               |

**Request (Query)**

| 파라미터 | 타입    | 필수 | 설명                                  |
| -------- | ------- | ---- | ------------------------------------- |
| `status` | string  | N    | `draft` / `on_sale` / `suspended`     |
| `q`      | string  | N    | 제목 부분 일치                        |
| `page`, `size` | integer | N | 1.6 참조                          |

**Response (200 OK)**

```json
{
  "data": [
    { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "episodeCount": 7, "status": "on_sale", "price": 5900, "needsAttention": false, "updatedAt": "2026-12-10T18:00:00+09:00" }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 3, "totalPages": 1 }
}
```

- `needsAttention`: 판매중인데 차단 항목이 새로 생긴 책(F-025 예외). 관리자 홈 "확인 필요" 표시에 쓴다.

#### API-029. 책 등록

| 항목     | 내용                                             |
| -------- | ------------------------------------------------ |
| Method   | POST                                             |
| URL      | `/api/admin/books`                               |
| 설명     | 신규 책은 항상 `draft`(준비중)로 만든다          |
| 관련 F-ID | F-020                                           |

**Request (Body)**

| 파라미터          | 타입     | 필수 | 설명                                                    |
| ----------------- | -------- | ---- | ------------------------------------------------------- |
| `title`           | string   | Y    | 제목 (1 ~ 100자)                                        |
| `description`     | string   | N    | 소개 (판매 시작 시 필수)                                |
| `themes`          | string[] | N    | 주제 코드 (판매 시작 시 1개 이상 필수)                  |
| `grade`           | string   | N    | 학년 수준 (판매 시작 시 필수)                           |
| `price`           | integer  | Y    | 가격(원). 1 이상 정수                                   |
| `coverUploadPath` | string   | N    | API-033으로 올린 표지의 저장 경로                       |

**Response (201 Created)**: API-030 응답과 같은 구조 (`status: "draft"`)

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                  |
| --------- | ------------------ | --------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 제목 누락, 가격 0 이하·정수 아님, 없는 주제·학년 코드, 표지 파일 없음·형식(JPG/PNG/WebP)·용량(5MB) 위반 |

#### API-030. 책 상세 (관리자)

| 항목     | 내용                                             |
| -------- | ------------------------------------------------ |
| Method   | GET                                              |
| URL      | `/api/admin/books/{bookId}`                      |
| 설명     | 책 편집 화면. 편 탭의 편 목록 요약 포함          |
| 관련 F-ID | F-020, F-021                                    |

**Response (200 OK)**

```json
{
  "data": {
    "bookId": "bk-01",
    "title": "흥부와 놀부 이야기 모음",
    "description": "착한 마음과 욕심에 대한 이야기 일곱 편을 모았어요.",
    "themes": ["gratitude", "wisdom"],
    "grade": "grade1",
    "price": 5900,
    "coverUrl": "https://.../covers/bk-01.webp",
    "status": "on_sale",
    "previewEpisodeId": "ep-01",
    "buyerCount": 128,
    "episodes": [
      {
        "episodeId": "ep-01", "order": 1, "title": "흥부와 놀부", "isTextbook": true,
        "hasManuscript": true, "termLinkCount": 6, "termLinkNeedsRecheck": 0,
        "diagramCount": 3, "diagramKinds": { "character_map": 1, "story_flow": 1, "lesson": 1 },
        "reviewer": "김검수", "reviewedAt": "2026-12-09"
      }
    ],
    "publishConfirmedBy": "admin@example.com",
    "publishConfirmedAt": "2026-12-10T18:00:00+09:00",
    "updatedAt": "2026-12-10T18:00:00+09:00"
  }
}
```

**에러 Response**: 404 `NOT_FOUND` (없는 책)

#### API-031. 책 수정·판매 상태 변경

| 항목     | 내용                                                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | PATCH                                                                                                                                                                                     |
| URL      | `/api/admin/books/{bookId}`                                                                                                                                                               |
| 설명     | 보낸 항목만 바꾼다. `status`를 `on_sale`로 바꿀 때 API-055와 같은 판매 시작 검사를 실행한다. 판매중 책의 가격 변경은 이후 주문부터 적용(기존 pending 주문 금액 유지). 변경 이력 기록 |
| 관련 F-ID | F-020, F-025 (REQ-023, REQ-026, REQ-029 ~ REQ-032)                                                                                                                                       |

**Request (Body)**

| 파라미터              | 타입     | 필수 | 설명                                                                     |
| --------------------- | -------- | ---- | ------------------------------------------------------------------------ |
| `title`, `description`, `themes`, `grade`, `price`, `coverUploadPath` | - | N | API-029와 같음                                |
| `previewEpisodeId`    | string   | N    | 미리보기 편. 이 책 소속 편이어야 함                                      |
| `status`              | string   | N    | `draft` / `on_sale` / `suspended`                                        |
| `confirmWarnings`     | boolean  | N    | `status = on_sale`일 때 경고 항목을 확인했음을 표시. 확인 관리자·시각 기록 |

**판매 시작 처리**

| 검사 결과        | `confirmWarnings` | 결과                                                                       |
| ---------------- | ----------------- | -------------------------------------------------------------------------- |
| 차단 항목 있음   | 무관              | 409 `PUBLISH_BLOCKED`, 상태 유지                                           |
| 경고 항목만 있음 | 없음·`false`      | 409 `PUBLISH_NEEDS_CONFIRM`, 상태 유지. 화면이 경고 목록을 보여주고 재요청 |
| 경고 항목만 있음 | `true`            | 200, `on_sale`. 확인 관리자·시각 기록                                     |
| 모두 통과        | 무관              | 200, `on_sale`                                                             |

**Response (200 OK)**: API-030 응답과 같은 구조

**에러 Response**

| 상태 코드 | 에러 코드               | 조건                                                                       |
| --------- | ----------------------- | -------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR`      | 가격 0 이하, 다른 책의 편을 미리보기로 지정, 허용되지 않은 상태값          |
| 404       | `NOT_FOUND`             | 없는 책                                                                    |
| 409       | `PUBLISH_BLOCKED`       | 차단 항목 존재. `details.checks`에 API-055 결과                            |
| 409       | `PUBLISH_NEEDS_CONFIRM` | 경고 항목 미확인. `details.checks`에 API-055 결과                          |

#### API-032. 책 삭제 (추가)

| 항목     | 내용                                                                                 |
| -------- | ------------------------------------------------------------------------------------ |
| Method   | DELETE                                                                               |
| URL      | `/api/admin/books/{bookId}`                                                          |
| 설명     | 구매자(환불 포함 이용권 이력)가 없는 책만 삭제. 구매자가 있으면 판매중지만 허용(F-020 예외) |
| 관련 F-ID | F-020                                                                               |

**Response (200 OK)**: `{ "data": { "bookId": "bk-09", "deleted": true } }`

**에러 Response**

| 상태 코드 | 에러 코드   | 조건                                                                 |
| --------- | ----------- | -------------------------------------------------------------------- |
| 404       | `NOT_FOUND` | 없는 책                                                              |
| 409       | `IN_USE`    | 구매자가 있음. message "구매한 회원이 있어 삭제할 수 없어요. 판매중지로 바꿔 주세요" |

#### API-033. 파일 업로드용 서명 URL 발급 (추가)

| 항목     | 내용                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                                                                                           |
| URL      | `/api/admin/uploads`                                                                                                                                                           |
| 설명     | Vercel 함수 요청 본문 한도(4.5MB)를 넘는 표지(5MB)·도식(10MB)을 브라우저가 Supabase Storage에 직접 올리도록 서명 업로드 URL을 발급한다. 업로드 후 반환된 `uploadPath`를 각 등록 API에 넘긴다 |
| 관련 F-ID | F-020, F-021, F-024                                                                                                                                                           |

**Request (Body)**

| 파라미터      | 타입    | 필수 | 설명                                                                                     |
| ------------- | ------- | ---- | ---------------------------------------------------------------------------------------- |
| `purpose`     | string  | Y    | `cover` / `illustration` / `diagram` / `diagram_dark`                                    |
| `fileName`    | string  | Y    | 원래 파일 이름                                                                           |
| `contentType` | string  | Y    | MIME 타입                                                                                |
| `size`        | integer | Y    | 바이트                                                                                   |

**용도별 제한**

| `purpose`                   | 허용 형식            | 최대 용량 | 저장 버킷(비공개)  |
| --------------------------- | -------------------- | --------- | ------------------ |
| `cover`                     | JPG, PNG, WebP       | 5MB       | `uploads-temp`     |
| `illustration`              | JPG, PNG, WebP       | 10MB      | `uploads-temp`     |
| `diagram`, `diagram_dark`   | PNG, SVG, WebP       | 10MB      | `uploads-temp`     |

**Response (201 Created)**

```json
{
  "data": {
    "uploadPath": "uploads-temp/2026/12/11/0f1e2d3c.png",
    "signedUploadUrl": "https://{supabase}/storage/v1/object/upload/sign/uploads-temp/2026/12/11/0f1e2d3c.png?token=...",
    "expiresAt": "2026-12-11T14:10:00+09:00"
  }
}
```

> 등록 API는 `uploadPath`의 실제 파일 형식·용량을 다시 확인한 뒤 정식 버킷으로 옮긴다. 24시간 지난 `uploads-temp` 파일은 정리한다.

**에러 Response**: 400 `VALIDATION_ERROR` (허용되지 않은 형식·용량)

### 7.2 편·원고 관리 (F-021)

#### API-034. 편 추가

| 항목     | 내용                                                 |
| -------- | ---------------------------------------------------- |
| Method   | POST                                                 |
| URL      | `/api/admin/books/{bookId}/episodes`                 |
| 설명     | 책 끝 순서에 편을 추가한다. 원고는 API-039로 올린다  |
| 관련 F-ID | F-021                                               |

**Request (Body)**

| 파라미터     | 타입    | 필수 | 설명              |
| ------------ | ------- | ---- | ----------------- |
| `title`      | string  | Y    | 편 제목           |
| `isTextbook` | boolean | N    | 교과서 수록 여부  |

**Response (201 Created)**

```json
{ "data": { "episodeId": "ep-08", "bookId": "bk-01", "order": 8, "title": "콩쥐 팥쥐", "isTextbook": true, "hasManuscript": false } }
```

**에러 Response**: 400 `VALIDATION_ERROR`, 404 `NOT_FOUND`(없는 책)

#### API-035. 편 상세·원고 미리보기 (추가)

| 항목     | 내용                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | GET                                                                                                                                                    |
| URL      | `/api/admin/episodes/{episodeId}`                                                                                                                      |
| 설명     | 편 편집 화면용. 뷰어와 같은 블록 구조(API-019 `blocks`·`termLinks`·`terms`)에 관리자용 정보(연결 상태, 검수 정보, 삽화 경고)를 더한다. 열람 권한 판정 대상이 아니다 |
| 관련 F-ID | F-021, F-023, F-024                                                                                                                                   |

**Response (200 OK)**

```json
{
  "data": {
    "episodeId": "ep-01",
    "bookId": "bk-01",
    "order": 1,
    "title": "흥부와 놀부",
    "isTextbook": true,
    "isPreview": true,
    "manuscript": { "fileName": "01_흥부와놀부.md", "uploadedAt": "2026-12-08T10:00:00+09:00", "blockCount": 24 },
    "reviewer": "김검수",
    "reviewedAt": "2026-12-09",
    "blocks": [ { "blockId": "b-0001", "type": "paragraph", "text": "..." } ],
    "termLinks": [ { "linkId": "tl-01", "blockId": "b-0001", "start": 26, "length": 3, "termId": "tm-001", "status": "confirmed" } ],
    "terms": { "tm-001": { "termId": "tm-001", "word": "심술보", "meaning": "..." } },
    "diagramLinks": [ { "linkId": "dl-01", "diagramId": "dg-01", "kind": "character_map", "afterBlockId": "b-0003", "status": "ok" } ],
    "illustrationWarnings": [ { "marker": "[삽화:흥부집.png]", "reason": "missing_file" } ]
  }
}
```

**에러 Response**: 404 `NOT_FOUND`

#### API-036. 편 정보·검수 정보 수정

| 항목     | 내용                                                                         |
| -------- | ---------------------------------------------------------------------------- |
| Method   | PATCH                                                                        |
| URL      | `/api/admin/episodes/{episodeId}`                                            |
| 설명     | 보낸 항목만 바꾼다. 검수자·검수일은 편마다 기록(REQ-032)                     |
| 관련 F-ID | F-021                                                                       |

**Request (Body)**

| 파라미터     | 타입    | 필수 | 설명                                    |
| ------------ | ------- | ---- | --------------------------------------- |
| `title`      | string  | N    | 편 제목                                 |
| `isTextbook` | boolean | N    | 교과서 수록 여부                        |
| `reviewer`   | string  | N    | 검수자 이름. `null`로 비울 수 있음      |
| `reviewedAt` | string  | N    | 검수일 `YYYY-MM-DD`                     |

**Response (200 OK)**: 바뀐 편 요약 (API-034 응답 + `reviewer`, `reviewedAt`)

**에러 Response**: 400 `VALIDATION_ERROR` (검수자만 있고 검수일 없음 등), 404 `NOT_FOUND`

#### API-037. 편 삭제 (추가)

| 항목     | 내용                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Method   | DELETE                                                                                                                       |
| URL      | `/api/admin/episodes/{episodeId}`                                                                                            |
| 설명     | 편과 그 편의 옛말·도식 연결을 지운다(옛말·도식 사전 항목은 남음). 판매중 책이면 `confirm=true`가 있어야 진행(화면 확인 창) |
| 관련 F-ID | F-021                                                                                                                       |

**Request (Query)**

| 파라미터  | 타입    | 필수   | 설명                                               |
| --------- | ------- | ------ | -------------------------------------------------- |
| `confirm` | boolean | 조건부 | 판매중 책의 편 삭제 시 `true` 필수                 |

**Response (200 OK)**: `{ "data": { "episodeId": "ep-08", "deleted": true } }`

**에러 Response**

| 상태 코드 | 에러 코드               | 조건                                                                                     |
| --------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| 404       | `NOT_FOUND`             | 없는 편                                                                                  |
| 409       | `IN_USE`                | 미리보기 편으로 지정됨. message "미리보기 편을 먼저 바꿔 주세요"                         |
| 409       | `PUBLISH_NEEDS_CONFIRM` | 판매중 책인데 `confirm` 없음. message "구매자의 진행률이 바뀔 수 있어요"                 |

#### API-038. 편 순서 변경

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | PUT                                                                                        |
| URL      | `/api/admin/books/{bookId}/episodes/order`                                                 |
| 설명     | 책의 전체 편 ID를 새 순서대로 보낸다. 판매중 책이면 `confirm: true` 필요                    |
| 관련 F-ID | F-021                                                                                     |

**Request (Body)**

| 파라미터     | 타입     | 필수   | 설명                                       |
| ------------ | -------- | ------ | ------------------------------------------ |
| `episodeIds` | string[] | Y      | 이 책의 모든 편 ID(누락·중복 없이)         |
| `confirm`    | boolean  | 조건부 | 판매중 책이면 `true` 필수                  |

**Response (200 OK)**

```json
{ "data": { "bookId": "bk-01", "episodes": [ { "episodeId": "ep-02", "order": 1 }, { "episodeId": "ep-01", "order": 2 } ] } }
```

**에러 Response**

| 상태 코드 | 에러 코드               | 조건                                            |
| --------- | ----------------------- | ----------------------------------------------- |
| 400       | `VALIDATION_ERROR`      | 편 누락·중복, 다른 책의 편 포함                 |
| 404       | `NOT_FOUND`             | 없는 책                                         |
| 409       | `PUBLISH_NEEDS_CONFIRM` | 판매중 책인데 `confirm` 없음                    |

#### API-039. 원고 업로드

| 항목     | 내용                                                                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                                                                                                       |
| URL      | `/api/admin/episodes/{episodeId}/manuscript`                                                                                                                                               |
| Content-Type | `multipart/form-data` (필드 `file`, .md, UTF-8, 1MB 이하)                                                                                                                              |
| 설명     | 빈 줄 기준으로 문단 블록을 나누고 블록 ID를 붙인다. `[삽화:파일명]`을 등록 삽화와 연결한다. 재업로드 시 같은 문단은 블록 ID 유지, 바뀐 문단의 옛말·도식 연결은 `needs_recheck`. 업로드 직후 옛말 자동 연결 후보(F-023)를 만든다. 원고가 바뀌면 검수 정보를 비운다 |
| 관련 F-ID | F-021, F-023 (REQ-023, REQ-025, REQ-032)                                                                                                                                                  |

**Response (200 OK)**

```json
{
  "data": {
    "episodeId": "ep-01",
    "blockCount": 24,
    "keptBlockCount": 21,
    "newBlockCount": 3,
    "illustrationWarnings": [ { "marker": "[삽화:흥부집.png]", "reason": "missing_file" } ],
    "termCandidates": { "created": 5, "needsRecheck": 1, "skippedExcluded": 2 },
    "diagramLinksNeedsRecheck": 0,
    "reviewCleared": true
  }
}
```

- 후보 0건이면 `termCandidates.created: 0` (화면 안내 "사전에 있는 옛말을 찾지 못했어요").

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                    |
| --------- | ------------------ | ------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | .md가 아님, UTF-8 아님, 1MB 초과, 빈 파일               |
| 404       | `NOT_FOUND`        | 없는 편                                                 |

#### API-040. 삽화 등록 (추가)

| 항목     | 내용                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                         |
| URL      | `/api/admin/episodes/{episodeId}/illustrations`                                                              |
| 설명     | API-033으로 올린 삽화를 편에 등록하고 크기별 WebP(480/960/1440)를 만든다. 원고의 `[삽화:파일명]`과 파일 이름으로 연결한다. 삽화가 바뀌면 검수 정보를 비운다 |
| 관련 F-ID | F-021                                                                                                       |

**Request (Body)**

| 파라미터     | 타입   | 필수 | 설명                                                 |
| ------------ | ------ | ---- | ---------------------------------------------------- |
| `uploadPath` | string | Y    | API-033 반환 경로                                    |
| `fileName`   | string | Y    | 원고 표시와 맞출 이름(예: `흥부집.png`)              |
| `alt`        | string | Y    | 삽화 대체 텍스트                                     |

**Response (201 Created)**

```json
{ "data": { "illustrationId": "il-01", "fileName": "흥부집.png", "linkedBlockId": "b-0002", "remainingWarnings": [] } }
```

**에러 Response**: 400 `VALIDATION_ERROR` (파일 없음·형식·용량, 대체 텍스트 누락), 404 `NOT_FOUND`

### 7.3 옛말 사전 관리 (F-022)

#### API-041. 옛말 목록

| 항목     | 내용                                     |
| -------- | ---------------------------------------- |
| Method   | GET                                      |
| URL      | `/api/admin/terms`                       |
| 관련 F-ID | F-022                                   |

**Request (Query)**

| 파라미터       | 타입    | 필수 | 설명                                   |
| -------------- | ------- | ---- | -------------------------------------- |
| `q`            | string  | N    | 옛말·다른 표기 부분 일치               |
| `reviewStatus` | string  | N    | `drafting` / `reviewed`                |
| `linkable`     | boolean | N    | 4단 완성 여부                          |
| `bookId`       | string  | N    | 해당 책에 연결된 옛말만                |
| `page`, `size` | integer | N    | 1.6 참조                               |

**Response (200 OK)**

```json
{
  "data": [
    { "termId": "tm-001", "word": "심술보", "meaning": "심술이 가득 들어 있다고 여기는 마음 주머니", "reviewStatus": "reviewed", "linkable": true, "linkedBookCount": 2, "linkedEpisodeCount": 3 }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 212, "totalPages": 11 },
  "summary": { "reviewedCount": 205 }
}
```

#### API-042. 옛말 등록

| 항목     | 내용                                                                         |
| -------- | ---------------------------------------------------------------------------- |
| Method   | POST                                                                         |
| URL      | `/api/admin/terms`                                                           |
| 설명     | 4단 미입력도 저장은 허용하되 `linkable: false`(연결 불가)로 표시한다(REQ-019) |
| 관련 F-ID | F-022 (REQ-024)                                                             |

**Request (Body)**

| 파라미터          | 타입     | 필수 | 설명                                                              |
| ----------------- | -------- | ---- | ----------------------------------------------------------------- |
| `word`            | string   | Y    | 옛말                                                              |
| `variants`        | string[] | N    | 다른 표기(활용형·띄어쓰기 변형)                                   |
| `meaning`         | string   | N    | ① 뜻(한 줄, 60자 이내 권장)                                       |
| `easyExplanation` | string   | N    | ② 쉬운 말(비유 포함)                                              |
| `example`         | string   | N    | ③ 이야기 속 예문                                                  |
| `related`         | array    | N    | ④ 관련 말. `[{ "termId": "tm-014" }, { "word": "욕심쟁이" }]`     |
| `reviewStatus`    | string   | N    | `drafting`(기본) / `reviewed`                                     |
| `reviewer`        | string   | 조건부 | `reviewStatus = reviewed`이면 필수                              |

**Response (201 Created)**: API-043 응답과 같은 구조

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                            |
| --------- | ------------------ | --------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | `word` 누락, 검수완료인데 검수자 없음, 관련 말의 `termId`가 없음 |
| 409       | `DUPLICATED`       | 같은 옛말 존재. `details.termId`에 기존 옛말 ID(바로가기용)      |

#### API-043. 옛말 상세

| 항목     | 내용                                          |
| -------- | --------------------------------------------- |
| Method   | GET                                           |
| URL      | `/api/admin/terms/{termId}`                   |
| 설명     | 옛말 편집 화면. 연결된 책·편 목록 포함        |
| 관련 F-ID | F-022                                        |

**Response (200 OK)**

```json
{
  "data": {
    "termId": "tm-001",
    "word": "심술보",
    "variants": ["심술 보"],
    "meaning": "심술이 가득 들어 있다고 여기는 마음 주머니",
    "easyExplanation": "남이 잘되는 걸 못 보고 괜히 심술을 부리는 마음이 주머니처럼 불룩하게 차 있다는 뜻이에요.",
    "example": "놀부는 심술보가 덕지덕지 붙은 욕심쟁이였어요.",
    "related": [ { "termId": "tm-014", "word": "심술" }, { "termId": null, "word": "욕심쟁이" } ],
    "linkable": true,
    "reviewStatus": "reviewed",
    "reviewer": "김검수",
    "links": [ { "bookId": "bk-01", "bookTitle": "흥부와 놀부 이야기 모음", "episodeId": "ep-01", "episodeTitle": "흥부와 놀부", "status": "confirmed" } ],
    "updatedAt": "2026-12-09T11:00:00+09:00"
  }
}
```

**에러 Response**: 404 `NOT_FOUND`

#### API-044. 옛말 수정

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | PATCH                                                                                      |
| URL      | `/api/admin/terms/{termId}`                                                                |
| 설명     | 보낸 항목만 바꾼다. 수정은 연결된 모든 책에 즉시 반영된다(API-019가 매 요청 사전을 읽음)   |
| 관련 F-ID | F-022                                                                                     |

**Request (Body)**: API-042와 같은 항목, 모두 선택

**Response (200 OK)**: API-043 응답과 같은 구조

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                                         |
| --------- | ------------------ | -------------------------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 확정 연결이 있는 옛말의 4단 항목을 비움. message "본문에 연결된 옛말은 4단을 모두 채워야 해요" |
| 404       | `NOT_FOUND`        | 없는 옛말                                                                                    |
| 409       | `DUPLICATED`       | 바꾼 이름이 다른 옛말과 같음                                                                 |

#### API-045. 옛말 삭제

| 항목     | 내용                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | DELETE                                                                                                                               |
| URL      | `/api/admin/terms/{termId}`                                                                                                          |
| 설명     | 연결이 있으면 먼저 409로 연결 목록을 돌려주고, 화면이 경고를 보여준 뒤 `force=true`로 다시 호출하면 삭제하고 연결을 함께 해제한다 |
| 관련 F-ID | F-022 (REQ-024)                                                                                                                     |

**Request (Query)**

| 파라미터 | 타입    | 필수 | 설명                              |
| -------- | ------- | ---- | --------------------------------- |
| `force`  | boolean | N    | 연결이 있어도 삭제하려면 `true`   |

**Response (200 OK)**

```json
{ "data": { "termId": "tm-001", "deleted": true, "unlinkedCount": 3 } }
```

**에러 Response**

| 상태 코드 | 에러 코드   | 조건                                                                         |
| --------- | ----------- | ---------------------------------------------------------------------------- |
| 404       | `NOT_FOUND` | 없는 옛말                                                                    |
| 409       | `IN_USE`    | 연결 있음 + `force` 없음. `details.links`에 연결된 책·편 목록                |

> 판매중 책의 확정 연결이 해제되어도 판매는 유지되며, 해당 편 밑줄만 사라진다.

### 7.4 옛말 자동 연결 (F-023)

#### API-046. 옛말 연결 후보 목록

| 항목     | 내용                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                                                       |
| URL      | `/api/admin/episodes/{episodeId}/term-candidates`                                                                                         |
| 설명     | 원고 업로드 시 만든 후보(긴 낱말 우선 매칭, 편마다 옛말별 첫 등장). 미처리 / 확정 / 제외 / 재확인 필요 탭별 조회                         |
| 관련 F-ID | F-023 (REQ-025)                                                                                                                          |

**Request (Query)**

| 파라미터 | 타입   | 필수 | 설명                                                          |
| -------- | ------ | ---- | ------------------------------------------------------------- |
| `status` | string | N    | `pending` / `confirmed` / `excluded` / `needs_recheck`. 없으면 전체 |

**Response (200 OK)**

```json
{
  "data": {
    "items": [
      {
        "linkId": "tl-05",
        "termId": "tm-033",
        "word": "동아줄",
        "matchedText": "동아줄",
        "status": "pending",
        "linkable": true,
        "blockId": "b-0007",
        "blockNumber": 7,
        "start": 12,
        "length": 3,
        "context": "하늘에서 튼튼한 동아줄이 스르르 내려왔어요",
        "occurrences": [
          { "blockId": "b-0007", "blockNumber": 7, "start": 12, "context": "하늘에서 튼튼한 동아줄이 스르르 내려왔어요" },
          { "blockId": "b-0011", "blockNumber": 11, "start": 3, "context": "호랑이는 썩은 동아줄을 잡았어요" }
        ]
      }
    ],
    "counts": { "pending": 5, "confirmed": 6, "excluded": 2, "needs_recheck": 1 }
  }
}
```

- `context`: 앞뒤 20자. `linkable: false` 후보는 화면에서 확정 버튼 비활성 + "사전에서 4단을 채워 주세요" 링크.

**에러 Response**: 404 `NOT_FOUND`

#### API-047. 연결 후보 확정·제외·위치 변경

| 항목     | 내용                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Method   | PATCH                                                                                                        |
| URL      | `/api/admin/term-links/{linkId}`                                                                             |
| 설명     | 후보 1건을 확정·제외하거나, 같은 편의 다른 등장 위치로 옮긴다. 확정한 것만 본문 밑줄로 나간다              |
| 관련 F-ID | F-023                                                                                                       |

**Request (Body)**

| 파라미터          | 타입    | 필수   | 설명                                                                 |
| ----------------- | ------- | ------ | -------------------------------------------------------------------- |
| `action`          | string  | Y      | `confirm` / `exclude` / `reset`(미처리로 되돌림) / `move`             |
| `occurrenceIndex` | integer | 조건부 | `action = move`일 때 `occurrences` 배열의 순번(0부터)                |

**Response (200 OK)**

```json
{ "data": { "linkId": "tl-05", "status": "confirmed", "blockId": "b-0007", "start": 12, "length": 3 } }
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                              |
| --------- | ------------------ | --------------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 4단 미완성 옛말 확정 시도(`details.termId`), `occurrenceIndex` 범위 밖           |
| 404       | `NOT_FOUND`        | 없는 연결                                                                         |
| 409       | `DUPLICATED`       | 같은 편에 같은 옛말의 확정 연결이 이미 있음(편마다 첫 등장 1곳 원칙)              |

#### API-048. 연결 후보 일괄 처리

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                       |
| URL      | `/api/admin/episodes/{episodeId}/term-links/bulk`                                          |
| 설명     | 여러 후보를 한 번에 확정·제외. 처리할 수 없는 건(4단 미완성 등)은 건너뛰고 결과에 담는다   |
| 관련 F-ID | F-023                                                                                     |

**Request (Body)**

| 파라미터  | 타입     | 필수 | 설명                                                        |
| --------- | -------- | ---- | ----------------------------------------------------------- |
| `action`  | string   | Y    | `confirm` / `exclude`                                       |
| `linkIds` | string[] | N    | 대상 후보. 없으면 `scope` 사용                              |
| `scope`   | string   | N    | `all_pending`: 이 편의 미처리 후보 전체                     |

**Response (200 OK)**

```json
{ "data": { "processed": 4, "skipped": [ { "linkId": "tl-09", "reason": "term_not_linkable" } ] } }
```

**에러 Response**: 400 `VALIDATION_ERROR` (`linkIds`·`scope` 모두 없음, 다른 편의 후보 포함), 404 `NOT_FOUND`

### 7.5 도식 관리 (F-024)

#### API-049. 도식 목록

| 항목     | 내용                         |
| -------- | ---------------------------- |
| Method   | GET                          |
| URL      | `/api/admin/diagrams`        |
| 관련 F-ID | F-024                       |

**Request (Query)**: `kind`, `bookId`, `unlinked`(boolean, 연결 없는 도식만), `q`(제목), `page`, `size`

**Response (200 OK)**

```json
{
  "data": [
    {
      "diagramId": "dg-01", "title": "흥부와 놀부 인물 관계도", "kind": "character_map",
      "thumbnailUrl": "https://.../dg-01_light_480.webp?token=...", "hasDark": false,
      "alt": "흥부와 놀부는 형제예요. ...",
      "links": [ { "linkId": "dl-01", "bookId": "bk-01", "episodeId": "ep-01", "episodeTitle": "흥부와 놀부" } ]
    }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 63, "totalPages": 4 }
}
```

#### API-050. 도식 등록

| 항목     | 내용                                                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                                                                      |
| URL      | `/api/admin/diagrams`                                                                                                                                                                     |
| 설명     | API-033으로 올린 원본을 비공개 원본 버킷(`diagram-originals`)으로 옮기고, 서비스 이름 워터마크를 합성한 WebP(480/960/1440/확대용)를 `content-images` 버킷에 만든다. 대체 텍스트 없으면 저장하지 않는다 |
| 관련 F-ID | F-024 (REQ-026, NFR-006, NFR-009)                                                                                                                                                        |

**Request (Body)**

| 파라미터         | 타입   | 필수 | 설명                                              |
| ---------------- | ------ | ---- | ------------------------------------------------- |
| `title`          | string | Y    | 관리용 제목                                       |
| `kind`           | string | Y    | `character_map` / `story_flow` / `lesson`         |
| `alt`            | string | Y    | 대체 텍스트(공백만 있는 값 불가)                  |
| `uploadPath`     | string | Y    | 라이트(기본) 이미지 업로드 경로                   |
| `darkUploadPath` | string | N    | 다크용 이미지 업로드 경로                         |

**Response (201 Created)**

```json
{ "data": { "diagramId": "dg-64", "title": "해와 달 이야기 흐름도", "kind": "story_flow", "hasDark": false, "renditions": [480, 960, 1440, 2400] } }
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                                                    |
| --------- | ------------------ | ----------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 대체 텍스트 누락, 종류 오류, 업로드 파일 없음·형식(PNG/SVG/WebP)·용량(10MB) 위반 |
| 500       | `INTERNAL_ERROR`   | 워터마크 합성 실패: 등록하지 않음, message "도식을 등록하지 못했어요. 다시 시도해 주세요" |

#### API-051. 도식 수정

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | PATCH                                                                                      |
| URL      | `/api/admin/diagrams/{diagramId}`                                                          |
| 설명     | 제목·종류·대체 텍스트 수정, 이미지 교체(새 `uploadPath` → 워터마크본 재생성)               |
| 관련 F-ID | F-024                                                                                     |

**Request (Body)**: API-050과 같은 항목, 모두 선택. `darkUploadPath: null`이면 다크용 이미지 삭제

**Response (200 OK)**: API-049 목록 항목과 같은 구조

**에러 Response**: 400 `VALIDATION_ERROR` (대체 텍스트를 비움 등), 404 `NOT_FOUND`, 500 `INTERNAL_ERROR`(워터마크 실패, 기존 이미지 유지)

#### API-052. 도식 삭제

| 항목     | 내용                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| Method   | DELETE                                                                                     |
| URL      | `/api/admin/diagrams/{diagramId}`                                                          |
| 설명     | 연결이 있으면 409. 연결을 먼저 해제(API-054)한 뒤 삭제한다. 원본·워터마크본 파일도 지운다  |
| 관련 F-ID | F-024                                                                                     |

**Response (200 OK)**: `{ "data": { "diagramId": "dg-64", "deleted": true } }`

**에러 Response**: 404 `NOT_FOUND`, 409 `IN_USE` (`details.links`에 연결된 편 목록)

#### API-053. 도식 연결

| 항목     | 내용                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                                                  |
| URL      | `/api/admin/episodes/{episodeId}/diagram-links`                                                                                       |
| 설명     | 도식을 편의 특정 문단 뒤에 연결한다. 교훈 정리 도식을 마지막이 아닌 위치에 두면 저장은 하되 경고를 돌려준다                          |
| 관련 F-ID | F-024 (REQ-026)                                                                                                                      |

**Request (Body)**

| 파라미터       | 타입   | 필수 | 설명                                                    |
| -------------- | ------ | ---- | ------------------------------------------------------- |
| `diagramId`    | string | Y    | 도식 ID                                                 |
| `afterBlockId` | string | Y    | 이 블록 뒤에 둔다. 편 맨 끝이면 마지막 문단 블록 ID     |

**Response (201 Created)**

```json
{
  "data": {
    "linkId": "dl-21", "diagramId": "dg-03", "afterBlockId": "b-0020",
    "warnings": [ { "code": "LESSON_NOT_LAST", "message": "완독 판정은 편의 마지막 블록 기준이에요" } ],
    "episodeDiagramSummary": { "count": 3, "character_map": 1, "story_flow": 1, "lesson": 1 }
  }
}
```

**에러 Response**

| 상태 코드 | 에러 코드          | 조건                                         |
| --------- | ------------------ | -------------------------------------------- |
| 400       | `VALIDATION_ERROR` | 블록이 이 편 소속이 아님                     |
| 404       | `NOT_FOUND`        | 없는 편·도식                                 |
| 409       | `DUPLICATED`       | 같은 도식이 같은 편에 이미 연결됨            |

#### API-054. 도식 연결 해제

| 항목     | 내용                                                                 |
| -------- | -------------------------------------------------------------------- |
| Method   | DELETE                                                               |
| URL      | `/api/admin/episodes/{episodeId}/diagram-links/{linkId}`             |
| 설명     | 연결만 해제하고 도식은 사전에 남긴다                                 |
| 관련 F-ID | F-024                                                               |

**Response (200 OK)**: `{ "data": { "linkId": "dl-21", "deleted": true, "episodeDiagramSummary": { "count": 2, "character_map": 1, "story_flow": 1, "lesson": 0 } } }`

**에러 Response**: 404 `NOT_FOUND`

### 7.6 판매 시작 검증·출시 체크리스트 (F-025)

#### API-055. 판매 시작 검사

| 항목     | 내용                                                                                                |
| -------- | --------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                 |
| URL      | `/api/admin/books/{bookId}/publish-check`                                                           |
| 설명     | 기능명세서 F-025 "판매 시작 검사 항목" 9개를 실행해 통과·차단·경고로 나눈다. 상태는 바꾸지 않는다 |
| 관련 F-ID | F-025 (REQ-019, REQ-023, REQ-025, REQ-026, REQ-029 ~ REQ-032, NFR-006)                             |

**검사 항목 코드**

| `checkId`              | 검사 항목        | 미충족 시 |
| ---------------------- | ---------------- | --------- |
| `required_info`        | 필수 정보        | 차단      |
| `preview_episode`      | 미리보기 편      | 차단      |
| `episode_count`        | 편 수 6~8편      | 경고      |
| `manuscript`           | 원고             | 차단      |
| `diagram_alt`          | 도식 대체 텍스트 | 차단      |
| `diagrams_per_episode` | 편당 도식        | 경고      |
| `term_links`           | 옛말 연결        | 차단      |
| `term_review`          | 옛말 검수        | 경고      |
| `episode_review`       | 편 검수 기록     | 경고      |

**Response (200 OK)**

```json
{
  "data": {
    "bookId": "bk-02",
    "result": "warning",
    "checks": [
      { "checkId": "required_info", "level": "block", "passed": true, "items": [] },
      { "checkId": "diagrams_per_episode", "level": "warn", "passed": false, "items": [ { "episodeId": "ep-13", "episodeTitle": "토끼의 간", "detail": "도식 2개, 교훈 정리 없음" } ] },
      { "checkId": "term_review", "level": "warn", "passed": false, "items": [ { "termId": "tm-120", "word": "용궁", "detail": "작성중" } ] }
    ],
    "checkedAt": "2026-12-11T15:00:00+09:00"
  }
}
```

- `result`: `pass` / `warning` / `blocked`

**에러 Response**: 404 `NOT_FOUND`

#### API-056. 출시 체크리스트

| 항목     | 내용                                                         |
| -------- | ------------------------------------------------------------ |
| Method   | GET                                                          |
| URL      | `/api/admin/launch-checklist`                                |
| 설명     | 관리자 홈의 출시 기준 충족 현황과 "확인 필요" 책 목록         |
| 관련 F-ID | F-025 (REQ-029 ~ REQ-032)                                   |

**Response (200 OK)**

```json
{
  "data": {
    "items": [
      { "key": "on_sale_books", "label": "판매중 책 수", "value": 3, "target": 3, "comparison": "gte", "met": true, "reqId": "REQ-029" },
      { "key": "reviewed_terms", "label": "검수완료 옛말 수", "value": 205, "target": 200, "comparison": "gte", "met": true, "reqId": "REQ-030" },
      { "key": "episodes_under_3_diagrams", "label": "도식 3개 미만 편 수", "value": 1, "target": 0, "comparison": "lte", "met": false, "reqId": "REQ-031" },
      { "key": "episodes_without_review", "label": "검수 정보 없는 편 수", "value": 0, "target": 0, "comparison": "lte", "met": true, "reqId": "REQ-032" }
    ],
    "needsAttention": [ { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "blockedChecks": ["preview_episode"] } ]
  }
}
```

- 편 기준 지표(REQ-031, REQ-032)는 판매중 책의 편만 센다.

### 7.7 주문 조회·환불 (F-026)

#### API-057. 주문 목록

| 항목     | 내용                                          |
| -------- | --------------------------------------------- |
| Method   | GET                                           |
| URL      | `/api/admin/orders`                           |
| 설명     | 조건에 맞는 주문 최신순                       |
| 관련 F-ID | F-026 (REQ-027)                              |

**Request (Query)**

| 파라미터 | 타입    | 필수 | 설명                                                       |
| -------- | ------- | ---- | ---------------------------------------------------------- |
| `from`   | string  | N    | 주문일 시작 `YYYY-MM-DD`                                   |
| `to`     | string  | N    | 주문일 끝 `YYYY-MM-DD`                                     |
| `status` | string  | N    | 주문 상태. 쉼표로 여러 개                                  |
| `q`      | string  | N    | 주문번호(정확히 일치) 또는 회원 이메일(부분 일치)          |
| `page`, `size` | integer | N | 1.6 참조                                               |

**Response (200 OK)**

```json
{
  "data": [
    { "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c", "orderedAt": "2026-12-11T14:30:00+09:00", "memberEmail": "parent@example.com", "orderName": "흥부와 놀부 이야기 모음 외 1권", "amount": 11800, "refundedAmount": 0, "status": "paid", "needsManualCheck": false }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 1, "totalPages": 1 }
}
```

#### API-058. 주문 상세

| 항목     | 내용                                                                                    |
| -------- | --------------------------------------------------------------------------------------- |
| Method   | GET                                                                                     |
| URL      | `/api/admin/orders/{orderId}`                                                           |
| 설명     | 품목, 결제 수단 종류, 금액, 상태 이력, 품목별 구매자 읽기 진행률(환불 판단 참고), 환불 이력 |
| 관련 F-ID | F-026                                                                                  |

**Response (200 OK)**

```json
{
  "data": {
    "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c",
    "member": { "memberId": "mb-01", "email": "parent@example.com" },
    "orderName": "흥부와 놀부 이야기 모음 외 1권",
    "amount": 11800,
    "refundedAmount": 0,
    "status": "paid",
    "method": "간편결제",
    "easyPayProvider": "카카오페이",
    "approvedAt": "2026-12-11T14:32:10+09:00",
    "items": [
      { "orderItemId": "oi-01", "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "price": 5900, "refunded": false, "progress": { "completedEpisodeCount": 2, "totalEpisodeCount": 7, "lastReadAt": "2026-12-11T20:10:00+09:00" } },
      { "orderItemId": "oi-02", "bookId": "bk-02", "title": "토끼와 자라 이야기 모음", "price": 5900, "refunded": false, "progress": { "completedEpisodeCount": 0, "totalEpisodeCount": 6, "lastReadAt": null } }
    ],
    "statusHistory": [
      { "status": "pending", "at": "2026-12-11T14:30:00+09:00", "by": "system" },
      { "status": "paid", "at": "2026-12-11T14:32:10+09:00", "by": "system" }
    ],
    "refunds": []
  }
}
```

> `paymentKey`는 관리자 화면에 표시하지 않는다(서버 내부에서만 사용).

**에러 Response**: 404 `NOT_FOUND`

#### API-059. 환불

| 항목     | 내용                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| Method   | POST                                                                                                       |
| URL      | `/api/admin/orders/{orderId}/refund`                                                                       |
| 설명     | 선택한 책의 주문 당시 금액 합을 서버가 계산해 토스페이먼츠 취소 API를 호출하고, 성공 시 이용권 환불·주문 상태 변경 |
| 관련 F-ID | F-026 (REQ-027)                                                                                           |

**Request (Body)**

| 파라미터       | 타입     | 필수   | 설명                                                    |
| -------------- | -------- | ------ | ------------------------------------------------------- |
| `orderItemIds` | string[] | 조건부 | 환불할 품목. `all`이 `true`가 아니면 필수               |
| `all`          | boolean  | N      | 남은 품목 전체 환불                                     |
| `reason`       | string   | Y      | 환불 사유(토스 `cancelReason`으로도 전달, 200자 이내)   |

**처리 순서**

| 단계 | 처리                                                                                                                                                                                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | 주문 행을 잠그고(동시 환불 방지) 상태가 `paid` / `partially_refunded`인지 확인                                                                                                                  |
| 2    | 선택 품목이 이 주문 소속이고 미환불인지 확인. 환불 금액 = 선택 품목 주문 당시 금액 합(원 단위 정수)                                                                                            |
| 3    | 환불 기록(`refundId` UUID, 상태 `requested`, 금액, 사유, 처리 관리자) 생성                                                                                                                      |
| 4    | 토스 `POST /v1/payments/{paymentKey}/cancel` 호출. 본문 `{ cancelReason, cancelAmount }`, 헤더 `Idempotency-Key: {refundId}`. 전체 환불이어도 `cancelAmount`를 명시한다                         |
| 5    | 성공: 하나의 트랜잭션에서 품목·이용권 환불 처리(내 서재에서 빠짐), 남은 품목 0이면 `refunded`, 아니면 `partially_refunded`, 환불 기록 `completed`, 처리 관리자·사유·시각 기록               |
| 6    | 토스 실패: 이용권·주문 상태를 바꾸지 않고 환불 기록 `failed`, PG 사유를 응답                                                                                                                    |
| 7    | 토스 성공 + DB 갱신 실패: 환불 기록 `pg_canceled_db_pending`, 오류 로그, 주문에 `needsManualCheck` 표시. API-060으로 재처리                                                                     |

**Response (200 OK)**

```json
{
  "data": {
    "refundId": "rf-01",
    "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c",
    "refundAmount": 5900,
    "orderStatus": "partially_refunded",
    "refundedItems": [ { "orderItemId": "oi-02", "bookId": "bk-02" } ],
    "canceledAt": "2026-12-12T10:05:00+09:00"
  }
}
```

**에러 Response**

| 상태 코드 | 에러 코드              | 조건                                                                                        |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------- |
| 400       | `VALIDATION_ERROR`     | 품목·`all` 모두 없음, 사유 누락, 다른 주문의 품목                                           |
| 400       | `PAYMENT_REJECTED`     | 토스 취소 실패(취소 가능 금액 부족 등). `details.pgCode`. 상태 변경 없음                    |
| 404       | `NOT_FOUND`            | 없는 주문                                                                                   |
| 409       | `INVALID_ORDER_STATUS` | `paid`·`partially_refunded` 외 상태                                                         |
| 409       | `ALREADY_REFUNDED`     | 이미 환불된 품목 포함                                                                       |
| 500       | `INTERNAL_ERROR`       | PG 취소 성공·DB 갱신 실패. `details.refundId`, `details.needsManualCheck: true`             |
| 502       | `PG_ERROR`             | 토스 통신 실패·시간 초과. 환불 기록 `unknown`. 재시도 시 같은 `Idempotency-Key`로 재호출    |

#### API-060. 환불 DB 재처리 (추가)

| 항목     | 내용                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Method   | POST                                                                                                                                                   |
| URL      | `/api/admin/orders/{orderId}/refunds/{refundId}/resync`                                                                                                |
| 설명     | 환불 기록이 `pg_canceled_db_pending` 또는 `unknown`일 때 토스 결제 조회(`GET /v1/payments/{paymentKey}`)의 `cancels` 목록으로 실제 취소 여부를 확인하고 DB만 다시 갱신한다. 토스 취소 API는 다시 호출하지 않는다 |
| 관련 F-ID | F-026                                                                                                                                                 |

**Response (200 OK)**: API-059 응답과 같은 구조. 토스에 취소 내역이 없으면 환불 기록을 `failed`로 바꾸고 `{ "data": { "refundId": "rf-01", "status": "failed" } }`

**에러 Response**: 404 `NOT_FOUND`, 409 `INVALID_ORDER_STATUS`(재처리 대상 상태가 아님), 502 `PG_ERROR`

### 7.8 회원 조회 (F-027)

#### API-061. 회원 목록

| 항목     | 내용                         |
| -------- | ---------------------------- |
| Method   | GET                          |
| URL      | `/api/admin/members`         |
| 설명     | 가입일 최신순                |
| 관련 F-ID | F-027 (REQ-028)             |

**Request (Query)**

| 파라미터   | 타입    | 필수 | 설명                                      |
| ---------- | ------- | ---- | ----------------------------------------- |
| `email`    | string  | N    | 부분 일치                                 |
| `from`, `to` | string | N   | 가입일 기간 `YYYY-MM-DD`                  |
| `provider` | string  | N    | `email` / `kakao` / `google`              |
| `page`, `size` | integer | N | 1.6 참조                              |

**Response (200 OK)**

```json
{
  "data": [
    { "memberId": "mb-01", "email": "parent@example.com", "joinedAt": "2026-12-11T14:00:00+09:00", "signupProvider": "email", "providers": ["email", "kakao"], "paidOrderCount": 1 }
  ],
  "page": { "page": 1, "size": 20, "totalCount": 1, "totalPages": 1 }
}
```

#### API-062. 회원 상세

| 항목     | 내용                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                   |
| URL      | `/api/admin/members/{memberId}`                                                                       |
| 설명     | 가입 정보, 연결된 로그인 방법, 만 14세 확인·동의 일시, 주문 목록, 보유 책과 진행률. 인증 정보 미포함 |
| 관련 F-ID | F-027                                                                                                |

**Response (200 OK)**

```json
{
  "data": {
    "memberId": "mb-01",
    "email": "parent@example.com",
    "role": "member",
    "joinedAt": "2026-12-11T14:00:00+09:00",
    "signupProvider": "email",
    "providers": [ { "provider": "email", "linkedAt": "2026-12-11T14:00:00+09:00" }, { "provider": "kakao", "linkedAt": "2026-12-12T09:00:00+09:00" } ],
    "consents": { "ageConfirmedAt": "2026-12-11T14:00:00+09:00", "termsAgreedAt": "2026-12-11T14:00:00+09:00", "privacyAgreedAt": "2026-12-11T14:00:00+09:00" },
    "orders": [ { "orderId": "3f8a6c1e-5b2d-4e7a-9c10-2d4e6f8a0b1c", "orderedAt": "2026-12-11T14:30:00+09:00", "amount": 11800, "status": "paid" } ],
    "library": [ { "bookId": "bk-01", "title": "흥부와 놀부 이야기 모음", "completedEpisodeCount": 2, "totalEpisodeCount": 7, "bookCompleted": false } ]
  }
}
```

**에러 Response**: 404 `NOT_FOUND` (없는 회원)

---

## 8. API 상세: 시스템

### API-063. pending 주문 만료 (추가)

| 항목     | 내용                                                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Method   | GET                                                                                                                                                                 |
| URL      | `/api/cron/expire-orders`                                                                                                                                           |
| 권한     | 시스템 (`Authorization: Bearer {CRON_SECRET}`, Vercel Cron이 자동으로 붙임)                                                                                         |
| 설명     | `status = pending AND expires_at < now()`인 주문을 `expired`로 바꾼다(조건부 갱신). 조회 시점 만료(API-009, API-057, API-058)와 함께 쓴다. `vercel.json`의 `crons`에 등록 |
| 관련 F-ID | F-005                                                                                                                                                              |

**Response (200 OK)**: `{ "data": { "expiredCount": 4, "ranAt": "2026-12-11T15:00:00+09:00" } }`

**에러 Response**: 401 `UNAUTHORIZED` (`CRON_SECRET` 불일치)

---

## 9. P1 예정 엔드포인트 (F-029 ~ F-038)

출시 직후 1차 업데이트 대상이다. 기능 상세화 시 이 표를 기준으로 상세 스펙을 추가한다. ID는 착수 시 API-101부터 부여한다.

| F-ID  | 기능명              | 예정 엔드포인트                                                                                                                   | 비고                                                                |
| ----- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| F-029 | 3권 묶음 상품       | `GET /api/bundles`, `GET /api/bundles/{bundleId}`, API-006 본문에 `bundleId` 추가, `GET/POST/PATCH /api/admin/bundles`            | 부분 환불 금액 배분 규칙을 API-059에 반영                           |
| F-030 | 리뷰·평점          | `GET/POST /api/books/{bookId}/reviews`, `PATCH/DELETE /api/reviews/{reviewId}`, `PATCH /api/admin/reviews/{reviewId}`(숨김)       | 이용권 보유자만 작성. API-002에 평균 평점 추가                      |
| F-031 | 수준 진단·추천     | `GET /api/level-test`, `POST /api/level-test/result`                                                                              | 결과는 API-024·API-025 설정값으로만 저장(아동 정보 아님)            |
| F-032 | 형광펜·메모        | `GET/POST /api/reading/{bookId}/highlights`, `PATCH/DELETE /api/highlights/{highlightId}`                                         | 원고 재업로드 시 위치 보정 규칙 필요                                |
| F-033 | 책 안 검색          | `GET /api/books/{bookId}/search?q=`                                                                                               | 열람 권한 판정 적용. 미구매 편 본문이 결과로 새지 않게              |
| F-034 | 미니 도식           | API-019 `terms[].miniImage` 필드 추가, API-042·API-044에 `miniImageUploadPath` 추가                                               | 텍스트 먼저 표시(NFR-001 유지)                                      |
| F-035 | 낱말 주머니         | `GET /api/me/word-pouch`, `POST /api/me/word-pouch`, `DELETE /api/me/word-pouch/{termId}`                                         | 사전에서 삭제된 옛말 처리                                           |
| F-036 | 옛말 밑줄 끄기      | API-024·API-025에 `underlineEnabled`, `hiddenTermIds` 필드 추가                                                                   | 끈 낱말 목록 조회 포함                                              |
| F-037 | 도식 모아보기·저장 | `GET /api/books/{bookId}/diagrams`, `POST /api/books/{bookId}/diagrams/{diagramId}/download`                                       | 구매자 표시 워터마크 생성 시간이 60초를 넘으면 M5 분리 검토         |
| F-038 | 관리자 통계         | `GET /api/admin/stats/completion`, `GET /api/admin/stats/terms-top`, `GET /api/admin/stats/diagrams-top` (`from`, `to`, `bookId`) | API-027·API-023 이벤트 데이터 집계                                  |

---

## 10. 외부 연동

### 10.1 토스페이먼츠

| 용도      | 호출                                                    | 호출 위치          | 주요 처리                                                                                     |
| --------- | ------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| 결제창    | 브라우저 SDK `@tosspayments/tosspayments-sdk`, `payment({ method, amount: { currency: "KRW", value }, orderId, orderName, successUrl, failUrl, customerKey })` | 장바구니 화면      | `NEXT_PUBLIC_TOSS_CLIENT_KEY` 사용. 금액은 원 단위 그대로                                     |
| 승인      | `POST https://api.tosspayments.com/v1/payments/confirm` 본문 `{ paymentKey, orderId, amount }` | API-008            | `Authorization: Basic base64(TOSS_SECRET_KEY + ":")`, `Idempotency-Key: {orderId}`, 제한 시간 10초 |
| 조회      | `GET https://api.tosspayments.com/v1/payments/orders/{orderId}` 또는 `GET /v1/payments/{paymentKey}` | API-008(시간 초과 재확인), API-060 | `status = DONE`이면 승인 완료, `cancels[]`로 취소 내역 확인                                   |
| 취소(환불) | `POST https://api.tosspayments.com/v1/payments/{paymentKey}/cancel` 본문 `{ cancelReason, cancelAmount }` | API-059            | `Idempotency-Key: {refundId}`. 부분 환불은 `cancelAmount` 필수, 전체도 명시                   |

| 규칙            | 내용                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| 금액            | KRW zero-decimal. 11,800원 = `11800`. 100을 곱하지 않는다                                                    |
| 멱등성          | (1) 주문 `paid`면 승인 API 재호출 안 함 (2) `pending`인 경우만 `paid`로 조건부 갱신 (3) 토스 `Idempotency-Key` (4) `paymentKey` 유니크 제약 |
| 금액 검증       | 승인 전 successUrl `amount`와 DB 주문 금액 비교. 불일치 시 승인 API를 호출하지 않는다                       |
| 저장 정보       | `paymentKey`, 결제 수단 종류, 간편결제 제공자, 금액, 승인·취소 시각. 카드 정보 미저장(NFR-011)              |
| 테스트          | 개발·스테이징은 테스트 키(`test_ck_`, `test_sk_`), 운영은 라이브 키. 키는 Vercel 환경변수로만 관리           |
| 비밀 키 노출    | `TOSS_SECRET_KEY`는 Route Handler에서만 읽는다. `NEXT_PUBLIC_` 접두어 금지                                   |

### 10.2 카카오·구글 OAuth

| 항목            | 카카오                                                                 | 구글                                                                  |
| --------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 인가 주소       | `https://kauth.kakao.com/oauth/authorize`                              | `https://accounts.google.com/o/oauth2/v2/auth`                        |
| 토큰 교환       | `POST https://kauth.kakao.com/oauth/token`                             | `POST https://oauth2.googleapis.com/token`                            |
| 사용자 정보     | `GET https://kapi.kakao.com/v2/user/me` (`id`, `kakao_account.email`, `is_email_verified`) | ID 토큰 또는 `GET https://openidconnect.googleapis.com/v1/userinfo` (`sub`, `email`, `email_verified`) |
| 요청 범위       | `account_email` (선택 동의, 미동의 시 이메일 직접 입력)                | `openid email`                                                        |
| Redirect URI    | `{NEXT_PUBLIC_SITE_URL}/api/auth/oauth/kakao/callback`                 | `{NEXT_PUBLIC_SITE_URL}/api/auth/oauth/google/callback`               |
| 저장 정보       | 제공자 사용자 ID, 이메일, 연결 시각. 프로필 사진·닉네임·제공자 토큰은 저장하지 않음(NFR-012 취지) | 같음                                                                  |

### 10.3 Supabase (PostgreSQL·Storage)

| 항목            | 내용                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| DB 접근         | Route Handler에서 Supabase REST(RPC 함수) 또는 서버리스 호환 드라이버로 접근. 결제 승인·환불처럼 트랜잭션이 필요한 처리는 RPC 함수(PL/pgSQL) 1회 호출로 묶는다 |
| 서명 URL(읽기)  | `storage.from('content-images').createSignedUrl(path, SIGNED_URL_TTL_SECONDS)`. 여러 장은 `createSignedUrls`로 한 번에 발급                     |
| 서명 URL(쓰기)  | `storage.from('uploads-temp').createSignedUploadUrl(path)` (API-033)                                                          |
| 공개 URL        | 표지만 공개 버킷 `covers`(구매 전 목록·상세에 필요)                                                                           |

| 버킷                | 공개 여부 | 내용                                       | 사용자 노출                 |
| ------------------- | --------- | ------------------------------------------ | --------------------------- |
| `covers`            | 공개      | 표지 WebP                                  | 공개 URL                    |
| `content-images`    | 비공개    | 삽화 크기별 WebP, 도식 워터마크 합성본     | 서명 URL(1시간, 권한 판정 후) |
| `diagram-originals` | 비공개    | 도식 원본(라이트·다크)                     | 노출 안 함                  |
| `manuscripts`       | 비공개    | 원고 .md 원본                              | 노출 안 함                  |
| `uploads-temp`      | 비공개    | 관리자 업로드 임시 파일(24시간 후 정리)    | 관리자 서명 업로드 URL      |

### 10.4 환경변수

| 이름                          | 노출 범위       | 용도                                                   |
| ----------------------------- | --------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`        | 브라우저·서버   | 서비스 주소, successUrl·failUrl·OAuth Redirect URI 기준 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 브라우저        | 토스페이먼츠 결제창 클라이언트 키                      |
| `TOSS_SECRET_KEY`             | 서버            | 토스페이먼츠 승인·조회·취소                            |
| `SUPABASE_URL`                | 서버            | Supabase 프로젝트 주소                                 |
| `SUPABASE_KEY`                | 서버            | Supabase service role 키(서명 URL 발급, RPC 호출)      |
| `DATABASE_URL`                | 서버            | PostgreSQL 직접 연결(마이그레이션·드라이버 사용 시)    |
| `JWT_SECRET`                  | 서버            | 세션 쿠키 서명, OAuth 임시 쿠키 서명                   |
| `KAKAO_CLIENT_ID`             | 서버            | 카카오 REST API 키                                     |
| `KAKAO_CLIENT_SECRET`         | 서버            | 카카오 Client Secret                                   |
| `GOOGLE_CLIENT_ID`            | 서버            | 구글 OAuth 클라이언트 ID                               |
| `GOOGLE_CLIENT_SECRET`        | 서버            | 구글 OAuth 클라이언트 보안 비밀                        |
| `CRON_SECRET`                 | 서버            | API-063 호출 검증(Vercel Cron)                         |

> 모든 값은 Vercel 대시보드(Production / Preview / Development)에 등록하고, 로컬은 `.env.local`(Git 제외)을 쓴다. 키 원본 위치는 `.AP-key.md`에 기록한다.

---

## 11. 추적표

### 11.1 F-ID → API-ID

| F-ID  | 기능명                            | API-ID                                                |
| ----- | --------------------------------- | ----------------------------------------------------- |
| F-001 | 책 목록·필터                     | API-001                                               |
| F-002 | 책 상세                           | API-002                                               |
| F-003 | 1편 무료 미리보기                 | API-002, API-019, API-020                             |
| F-004 | 장바구니                          | API-003, API-004, API-005, API-013                    |
| F-005 | 주문 생성·결제 요청              | API-006, API-007, API-009, API-063                    |
| F-006 | 결제 승인·내 서재 지급           | API-008, API-009                                      |
| F-007 | 이메일 회원가입·로그인           | API-010, API-011, API-012, API-013                    |
| F-008 | 소셜 로그인(카카오·구글)         | API-013, API-014, API-015, API-016, API-017           |
| F-009 | 내 서재                           | API-018                                               |
| F-010 | 본문 열람·열람 권한 판정         | API-019, API-020                                      |
| F-011 | 읽기 위치 저장·이어 읽기         | API-021, API-022 (API-018 `resume`)                   |
| F-012 | 목차 이동                         | API-019 (`toc`)                                       |
| F-013 | 읽기 설정                         | API-024, API-025                                      |
| F-014 | 완독 기록                         | API-023                                               |
| F-015 | 옛말 밑줄 표시                    | API-019 (`termLinks`)                                 |
| F-016 | 옛말 풀이 팝업                    | API-019 (`terms`), API-026                            |
| F-017 | 본문 도식 표시                    | API-019 (도식 블록), API-020                          |
| F-018 | 도식 전체 화면 확대·축소         | API-019 (`image.*.zoom`), API-020                     |
| F-019 | 관리자 접근 제어                  | API-028 ~ API-062 공통(2.6)                           |
| F-020 | 책 관리                           | API-028, API-029, API-030, API-031, API-032, API-033  |
| F-021 | 편·원고 관리                     | API-030, API-033, API-034 ~ API-040                   |
| F-022 | 옛말 사전 관리                    | API-041 ~ API-045                                     |
| F-023 | 옛말 자동 연결                    | API-035, API-039, API-046, API-047, API-048           |
| F-024 | 도식 관리                         | API-033, API-035, API-049 ~ API-054                   |
| F-025 | 판매 시작 검증·출시 체크리스트   | API-031, API-055, API-056                             |
| F-026 | 주문 조회·환불                   | API-057, API-058, API-059, API-060                    |
| F-027 | 회원 조회                         | API-061, API-062                                      |
| F-028 | 이용 이벤트 기록                  | API-027 (서버 기록: API-008, API-023)                 |
| F-029 ~ F-038 | P1                        | 9장 예정 엔드포인트                                   |

### 11.2 비기능 요구사항 → API

| NFR ID  | 반영 API                          | 반영 방식                                                        |
| ------- | --------------------------------- | ---------------------------------------------------------------- |
| NFR-001 | API-019                           | 편 응답에 옛말 4단 데이터 포함, 팝업 시 네트워크 요청 없음       |
| NFR-002 | API-019, API-020, API-050         | 크기별 WebP `srcset`, 확대용 별도 이미지                         |
| NFR-006 | API-040, API-050, API-051, API-055 | 대체 텍스트 필수, 판매 시작 검사 차단                            |
| NFR-007 | API-019, API-020, API-021 ~ API-023 | 열람 권한 판정 후에만 본문·이미지 URL 반환, 비공개 버킷 서명 URL |
| NFR-009 | API-019, API-050                  | 워터마크 합성본만 서명 URL로 제공, 원본 경로 비노출             |
| NFR-010 | API-028 ~ API-062                 | 미들웨어 + `withAdmin()` 이중 검사, 403 `ADMIN_ONLY`             |
| NFR-011 | API-006, API-008                  | 토스 결제창, `paymentKey`·수단 종류·금액만 저장                  |
| NFR-012 | API-010, API-015, API-016         | 보호자만 가입, 아동 정보 필드 없음, 제공자 프로필 미저장         |

---

## 12. 확인 필요 사항

기능명세서 11장 미결 사항에 더해, API 확정 과정에서 나온 항목이다. 기본안으로 스펙을 작성했으며 결정에 따라 수정한다.

| #  | 항목                                                     | 관련 API / 기능                 | 이 문서의 기본안                                                                                                                                    | 결정 주체          |
| -- | -------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1  | 공통 오류 상태 코드 추가(429, 502)                       | 1.5, API-008, API-011, API-059  | 기능명세서 2.4의 6종에 로그인 제한 429, PG 통신 장애 502 추가. 토스 승인·취소 거절은 400 `PAYMENT_REJECTED`로 처리                                  | PM, 개발           |
| 2  | 기능명세서에 없던 API 12개 추가                          | API-007, 009, 013, 016, 020, 032, 033, 035, 037, 040, 060, 063 | 기능명세서 처리·예외 흐름을 구현하는 데 필요한 경로. 기능명세서 "관련 API" 행 갱신 필요                                                            | PM, 기획자         |
| 3  | 결제창 실패 중 사용자 취소 외 코드의 주문 상태           | API-007                         | `PAY_PROCESS_CANCELED`만 canceled, 그 외 failUrl 코드는 failed. 기능명세서는 "결제창 로드 실패 = pending 유지 후 만료"만 정의(호출 전 실패는 API-007을 부르지 않으므로 충돌 없음) | PM, 기획자         |
| 4  | 대용량 업로드 경로                                       | API-033, API-029, API-040, API-050 | Vercel 함수 요청 본문 한도(4.5MB) 때문에 표지 5MB·도식 10MB는 Supabase Storage 직접 업로드(서명 업로드 URL)로 처리. 인프라아키텍처·시스템정의서에 반영 필요 | 개발, PM           |
| 5  | 워터마크·리사이즈 처리 환경                              | API-040, API-050, API-051       | Route Handler에서 `sharp`로 처리(Vercel 지원). 10MB SVG·PNG 4종 생성이 60초 한도를 넘으면 M5 분리 트리거로 본다. "네이티브 모듈 금지" 원칙의 예외 여부 확인 | 개발               |
| 6  | 서명 URL 유효 시간                                       | API-019, API-020                | 1시간(시스템정의서와 통일, `SIGNED_URL_TTL_SECONDS`로 조정). 짧을수록 유출 위험이 줄지만 브라우저·CDN 캐시 효율(NFR-002)이 떨어진다. 만료 시 API-020으로 재발급                                           | 개발, PM           |
| 7  | 세션 방식                                                | 1.2                             | 확정: DB 세션 테이블 방식(시스템정의서 9.1절). 로그아웃·강제 만료가 즉시 반영된다. 서비스기획서·착수보고서의 Supabase Auth 표현은 개정 필요(시스템정의서 14장) | 개발               |
| 8  | 주문 생성 시 금액 변동 확인                              | API-006                         | 선택 필드 `expectedAmount`가 다르면 409 `CART_CHANGED`. 기능명세서에 없는 예외                                                                     | 기획자             |
| 9  | pending 주문 만료 실행 주기                              | API-063                         | Vercel Cron(Pro는 분 단위 가능, Hobby는 하루 1회) + 조회 시점 만료 병행. 토스 승인 유효 시간(결제창 인증 후 10분)보다 30분 만료가 길어 충돌 없음 | 개발               |
| 10 | 소셜 가입 시 직접 입력 이메일 검증                       | API-016                         | 제공자가 이메일을 주지 않아 직접 입력한 이메일은 소유 확인 없이 저장. 기존 계정 연결은 비밀번호 확인이 필요하므로 탈취 위험은 낮음. 인증 메일 도입 여부 결정 필요 | PM, 기획자         |
| 11 | 이벤트 서버 기록 범위                                    | API-027, API-008, API-023       | 편 완독·책 완독·결제 완료 이벤트는 서버가 직접 기록하고, 클라이언트가 보내면 무시. 기능명세서 F-028은 기록 주체를 구분하지 않음                    | PM                 |
| 12 | 미리보기 편 열람 시 관리자의 판정                        | API-019, API-035                | 관리자도 일반 판정을 따르며, 관리자 미리보기는 API-035를 사용                                                                                      | 기획자             |
| 13 | 토스페이먼츠 웹훅 수신                                   | API-008                         | MVP는 승인·조회 API만 사용. 승인 응답 유실 대비로 웹훅(`PAYMENT_STATUS_CHANGED`) 수신 엔드포인트 추가를 M2 이후 검토                               | 개발               |
| 14 | 옛말 단건 조회 공개 범위                                 | API-026                         | 판매중 책에 확정 연결된 옛말만 공개. 옛말 풀이를 보호 대상 콘텐츠로 볼지 결정 필요(보호 대상이면 API-019 재요청으로 대체하고 API-026 삭제)       | 사업 책임자, PM    |
| 15 | 기능명세서 F-020 관련 API 행 오타                        | F-020                           | 기능명세서 F-020 "관련 API" 행 끝의 "ㅂㅂ" 글자 삭제 필요(이 문서에는 영향 없음)                                                                   | 기획자             |
