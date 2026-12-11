<style>
@media print {
    body, p, li { font-size: 13pt !important; line-height: 1.6 !important; }
    h1 { font-size: 22pt !important; margin-top: 22pt !important; margin-bottom: 14pt !important; }
    h2 { font-size: 18pt !important; margin-top: 18pt !important; margin-bottom: 12pt !important; }
    h3 { font-size: 16pt !important; margin-top: 16pt !important; margin-bottom: 10pt !important; }
    ul, ol { margin-top: 5pt !important; margin-bottom: 5pt !important; padding-left: 22pt !important; }
}
</style>

# 디자인 스타일 가이드 (Design Style Guide)

**프로젝트명**: 어린이 전래동화 전자책 서비스 (가칭 "옛이야기 책방")
**작성일**: 2026-12-11
**버전**: v1.0
**근거 문서**: [화면설계서.md](../02.기획문서/화면설계서.md) v1.0, [서비스기획서.md](../02.기획문서/서비스기획서.md) v1.0 (5장 브랜드 전략), [UX/UI 레퍼런스 분석 리포트](UXUI_레퍼런스_분석리포트.md)

> **작성 기준**
>
> - 화면설계서의 사용자 10페이지(U-01 ~ U-10)와 관리자 5페이지(A-01 ~ A-05)에 나오는 컴포넌트를 모두 정의한다. 각 컴포넌트에 쓰이는 페이지를 함께 적었다.
> - 색상은 서비스기획서 5.2절 초안(쪽빛 남색, 한지 아이보리, 단청 주황)을 기준으로 단계별 색을 만들고, **모든 글자·밑줄 색의 명도 대비를 계산해 WCAG 2.1 AA를 확인했다**(5.7절).
> - UX/UI 리포트 6.2절의 디자인 반영 항목 7개와 5장의 보정 원칙을 적용했다. 리포트의 "아이 모드"는 MVP 범위 밖이므로, **쇼핑몰 톤**과 **읽기 톤(뷰어)** 두 가지 화면 톤으로 바꿔 적용했다(2장, 14장).
> - 구현 스택은 Next.js + Tailwind CSS다. 토큰은 CSS 변수와 Tailwind 설정으로 함께 제공한다(13장).
> - 이 문서의 값이 화면설계서 2.2절 초안 값을 대체한다.

---

## 1. 디자인 원칙

| No | 원칙 | 설명 | 적용 예 |
|---|---|---|---|
| 1 | 끝까지 읽게 돕는다 | 읽기를 멈추게 하는 요소를 줄인다. 뷰어에서는 본문 외 요소를 숨기고, 도움(옛말 풀이·도식)은 그 자리에서 연다 | 뷰어 상단 바 자동 숨김, 옛말 팝업은 본문 스크롤을 바꾸지 않음 |
| 2 | 크게, 또렷하게 | 독자는 초등 1~2학년이다. 글자는 크게, 누르는 곳은 넓게, 대비는 높게 | 뷰어 본문 기본 22px, 터치 영역 48px 이상, 보조 문구도 4.5:1 이상 |
| 3 | 한 번에 하나의 행동 | 카드 하나에 주 버튼은 하나. 상태가 바뀌면 버튼 문구가 바뀐다 | 책 상세 "장바구니 담기 → 장바구니 보기 → 바로 읽기" |
| 4 | 따뜻한 옛이야기 | 한지 아이보리 바탕과 쪽빛·단청 색으로 전통 그림책 느낌을 낸다. 장식은 줄인다 | 뷰어 배경 한지색, 옛말 밑줄 단청 주황 |
| 5 | 돈과 숫자는 정직하게 | 가격은 계산 순서대로 보여 주고, 최종 금액이 가장 크다. 오해할 수 있는 점은 미리 알린다 | 장바구니 주문 요약, 책 상세 이용 범위 안내 |

---

## 2. 화면 톤 (UX 리포트 5장 반영)

UX 리포트는 "보호자 모드 / 아이 모드"를 나누자고 제안했다. MVP에는 아이 모드가 없으므로, **누가 주로 보는 화면인지**에 따라 두 가지 톤으로 나눈다.

| 구분 | 쇼핑몰 톤 | 읽기 톤 |
|---|---|---|
| 적용 페이지 | U-01 ~ U-08, U-10, A-01 ~ A-05 | U-09 뷰어 (패널·팝업·도식 확대 포함), A-03·A-04의 미리보기 |
| 주 사용자 | 보호자, 운영자 | 아이 (보호자와 함께) |
| 배경 | 흰색 #FFFFFF, 영역 구분에 한지 아이보리 | 한지 아이보리 #FAF6EC (다크: #1E1F24) |
| 본문 글자 | 16px | 18 / 22 / 26px (기본 22px) |
| 최소 글자 | 14px (보조 문구, 배지) | 18px (팝업 소제목 포함) |
| 터치 영역 | 48px 이상 | 48px 이상, 주요 버튼 56px |
| 정보 밀도 | 가격·학년·주제·교과서 수록 | 본문, 제목, 진행 표시만 |
| 진행 표현 | 막대 + "3 / 7편" | 막대 + "2 / 7편", 편 끝 완독 카드 |
| 돈 관련 요소 | 표시 | 구매 안내 카드·모달에서만 표시 (미리보기 모드) |

---

## 3. 글로벌 레이아웃

### 3.1 브레이크포인트

| 이름 | 범위 | Tailwind | 레이아웃 |
|---|---|---|---|
| mobile | 360 ~ 767px | 기본 | 1열, 좌우 여백 16px, 주요 버튼 하단 고정 |
| tablet | 768 ~ 1279px | `md:` | 책 카드 3열, 좌우 여백 24px |
| desktop | 1280px 이상 | `lg:` | 콘텐츠 최대 너비 1200px 가운데 정렬, 책 카드 4열 |
| admin | 1280px 이상 (기준 1920px) | `lg:` | 사이드바 240px + 본문. 1280px 미만은 안내 화면 |

### 3.2 사용자 레이아웃

```
+---------------------------------------------------------------+
| GNB  높이 64px (모바일 56px), 흰 배경, 아래 1px 경계선            |
+---------------------------------------------------------------+
|        +-------------------------------------------+          |
|        |  콘텐츠  최대 1200px, 좌우 여백 16/24/32px   |          |
|        +-------------------------------------------+          |
+---------------------------------------------------------------+
| 푸터  한지 아이보리 배경, 위 1px 경계선                           |
+---------------------------------------------------------------+
| (모바일) 하단 고정 바  높이 72px + 안전 영역(safe-area)            |
+---------------------------------------------------------------+
```

### 3.3 뷰어 레이아웃 (U-09)

| 영역 | 크기 | 비고 |
|---|---|---|
| 상단 바 | 높이 56px | 스크롤 내리면 숨김(translateY), 누르거나 위로 스크롤하면 표시 |
| 본문 | 최대 너비 680px, 좌우 여백 20px(모바일) | 한 줄 약 28 ~ 32자 (22px 기준) |
| 하단 진행 표시 | 높이 48px | 항상 표시 |
| 목차·설정 패널 | PC 오른쪽 360px / 모바일 하단 시트(목차 70%, 설정 auto) | |
| 옛말 팝업 | PC 말풍선 너비 360px / 모바일 하단 시트 최대 높이 60% | |

### 3.4 관리자 레이아웃 (A-01 ~ A-05)

```
+---------------------------------------------------------------------------+
| 헤더 56px (흰 배경)                                                         |
+----------+----------------------------+-----------------------------------+
| 사이드바  | 목록 640px                   | 상세 패널 (나머지, 최소 560px)       |
| 240px    | 흰 배경, 1px 경계선            | 흰 배경, 패딩 32px                   |
| 먹색 배경 |                            |                                   |
+----------+----------------------------+-----------------------------------+
  페이지 배경: ink-50 #F7F5F0
```

### 3.5 그리드

| 항목 | 모바일 | 태블릿 | PC |
|---|---|---|---|
| 컬럼 | 4 | 8 | 12 |
| 컬럼 간격 | 12px | 16px | 24px |
| 책 카드 열 수 | 2 | 3 | 4 |
| 섹션 간격 | 32px | 40px | 48px |

---

## 4. 스페이싱 (4px 기본 단위)

| 토큰 | 값 | 용도 |
|---|---|---|
| space-1 | 4px | 아이콘-글자 간격, 배지 안쪽 세로 |
| space-2 | 8px | 인접 요소 간격, 칩 사이 |
| space-3 | 12px | 카드 안 요소 간격, 모바일 그리드 간격 |
| space-4 | 16px | 컴포넌트 안쪽 여백, 모바일 좌우 여백 |
| space-5 | 20px | 뷰어 문단 간격, 뷰어 모바일 좌우 여백 |
| space-6 | 24px | 카드 안쪽 여백(PC), 섹션 안 묶음 간격 |
| space-8 | 32px | 섹션 간격(모바일), 관리자 상세 패널 여백 |
| space-12 | 48px | 섹션 간격(PC) |
| space-16 | 64px | 페이지 위아래 여백(PC) |

---

## 5. 컬러 시스템

### 5.1 주 색상 - 쪽빛 (Primary)

| 토큰 | Hex | 용도 |
|---|---|---|
| primary-50 | #F2F5FA | 선택된 칩·행 배경, 정보 띠 배경 |
| primary-100 | #E6ECF5 | 호버 배경, 진행 중 표시 배경 |
| primary-500 | #2F4A7A | **주 버튼, 링크, 제목 강조, 포커스 링, 진행률 막대** |
| primary-600 | #243A61 | 주 버튼 호버 |
| primary-700 | #1B2C4A | 주 버튼 누름, 진한 제목 |

### 5.2 강조 색상 - 단청 주황 (Accent)

| 토큰 | Hex | 용도 | 주의 |
|---|---|---|---|
| accent-100 | #FBE6D9 | 숫자 배지 배경, 팝업 제목 띠, 기획전 배경 후보 | |
| accent-500 | #E2733B | **장식 전용**: 일러스트, 아이콘 채움, 도장 테두리 | 글자·밑줄에 쓰지 않음 (흰 배경 대비 3.11:1) |
| accent-600 | #C85A26 | **옛말 밑줄**, 포커스된 옛말 테두리 | 비텍스트 기준 3:1 충족 (3.93:1) |
| accent-700 | #A84A1C | 주황 글자(팝업 소제목, "미리보기" 배지 글자) | |

### 5.3 바탕 색상 - 한지 (Paper)

| 토큰 | Hex | 용도 |
|---|---|---|
| paper-50 | #FAF6EC | 뷰어 본문 배경, 푸터, 기획전 배너 기본 배경 |
| paper-100 | #F3ECDA | 학년·교과서 배지 배경, 책 카드 표지 자리(로딩) |
| paper-200 | #E6DCC3 | 진행률 막대 바탕, 한지 영역 경계선 |

### 5.4 글자·경계 색상 - 먹 (Ink, Neutral)

| 토큰 | Hex | 용도 | 흰 배경 대비 |
|---|---|---|---|
| ink-900 | #1F1E1B | 본문, 제목, 관리자 사이드바 배경 | 16.8:1 |
| ink-700 | #3D3A34 | 부제목, 표 본문 | 11.4:1 |
| ink-600 | #55514A | 보조 문구(메타 정보, 안내 문구) | 7.89:1 |
| ink-500 | #6E685D | 작은 보조 문구(날짜, 글자 수) | 5.52:1 |
| ink-400 | #8A8478 | 입력 안내(placeholder), 비활성 글자 **전용** | 3.72:1 (정보 전달 글자 금지) |
| ink-300 | #BDB6A8 | 입력칸 경계선, 비활성 경계 | |
| ink-200 | #DDD7CB | 카드·표 경계선, 구분선 | |
| ink-100 | #EEEAE2 | 표 머리 배경, 스켈레톤 | |
| ink-50 | #F7F5F0 | 관리자 페이지 배경, 표 행 호버 | |
| white | #FFFFFF | 쇼핑몰 기본 배경, 카드 | |

> UX 리포트 R4의 지적(연회색 보조 문구)에 따라 **정보를 담은 글자는 ink-500보다 연하게 쓰지 않는다.**

### 5.5 의미 색상 (Semantic)

| 상태 | 글자·아이콘 | 배경 | 용도 |
|---|---|---|---|
| success | #276B43 | #E3F2E8 | 결제 완료, 판매중, 검사 통과, 체크리스트 달성, "다 읽었어요" |
| warning | #8A5A00 | #FFF3D6 | 경고 항목, 준비중, 4단 미완성, 체크리스트 미달 |
| danger | #B3261E | #FCE8E6 | 오류, 차단 항목, 환불·삭제 버튼, 결제 실패 |
| info | #2F4A7A (primary-500) | #F2F5FA (primary-50) | 안내 띠, 이용 범위 안내, 이어 읽기 안내 |

> 상태는 **색 + 아이콘 + 글자**를 함께 쓴다. 색만으로 상태를 나타내지 않는다.

### 5.6 다크 모드 (읽기 톤 전용, F-013)

다크 모드는 뷰어(U-09)와 그 안의 패널·팝업·도식 확대 화면에만 적용한다. 쇼핑몰·관리자 화면은 라이트만 지원한다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| reader-bg | #FAF6EC | #1E1F24 | 본문 배경 |
| reader-surface | #FFFFFF | #2A2C33 | 팝업, 패널, 도식 카드 |
| reader-text | #1F1E1B | #ECE7DC | 본문 |
| reader-text-sub | #55514A | #B9B3A6 | 편 제목, 진행 글자 |
| reader-term | #C85A26 | #F09A6B | 옛말 밑줄 |
| reader-link | #2F4A7A | #9DB4E0 | 버튼 글자, 링크 |
| reader-overlay | rgba(31,30,27,0.4) | rgba(0,0,0,0.6) | 시트·모달 뒤 배경 |
| zoom-bg | #111214 | #111214 | 도식 확대 화면 (두 모드 공통) |

> 다크용 도식 이미지가 없으면 도식은 reader-surface(다크에서 #2A2C33) 위가 아니라 **흰 카드(#FFFFFF, 모서리 12px) 위에 원본을 표시**한다(기능명세서 F-013, 11장 #5).

### 5.7 명도 대비 검증 (WCAG 2.1 AA)

글자는 4.5:1 이상, 밑줄·경계·아이콘 같은 비텍스트 요소는 3:1 이상을 기준으로 계산했다.

| 조합 | 대비 | 기준 | 결과 |
|---|---|---|---|
| ink-900 글자 / paper-50 | 15.45:1 | 4.5 | 통과 |
| ink-600 글자 / paper-50 | 7.31:1 | 4.5 | 통과 |
| ink-500 글자 / white | 5.52:1 | 4.5 | 통과 |
| primary-500 글자 / white | 8.82:1 | 4.5 | 통과 |
| white 글자 / primary-500 (주 버튼) | 8.82:1 | 4.5 | 통과 |
| accent-700 글자 / paper-50 | 5.31:1 | 4.5 | 통과 |
| accent-700 글자 / accent-100 | 4.76:1 | 4.5 | 통과 |
| accent-600 밑줄 / paper-50 | 3.93:1 | 3.0 | 통과 |
| accent-500 밑줄 / paper-50 | 2.88:1 | 3.0 | **불가** → 밑줄은 accent-600 사용 |
| success 글자 / success 배경 | 5.54:1 | 4.5 | 통과 (초안 #2E7D4F는 4.36:1로 불가 → 조정) |
| warning 글자 / warning 배경 | 5.37:1 | 4.5 | 통과 |
| danger 글자 / danger 배경 | 5.55:1 | 4.5 | 통과 |
| primary-500 진행 막대 / paper-200 바탕 | 6.46:1 | 3.0 | 통과 |
| 다크 본문 #ECE7DC / #1E1F24 | 13.34:1 | 4.5 | 통과 |
| 다크 보조 #B9B3A6 / #1E1F24 | 7.88:1 | 4.5 | 통과 |
| 다크 밑줄 #F09A6B / #1E1F24 | 7.47:1 | 3.0 | 통과 |
| 다크 팝업 소제목 #F09A6B / #2A2C33 | 6.33:1 | 4.5 | 통과 |
| ink-400 / white | 3.72:1 | 4.5 | placeholder·비활성 전용 (WCAG 예외 대상) |

### 5.8 기획전 배경색 (UX 리포트 R2, 6.2 #5)

컬렉션(책 묶음)마다 단색 배경 1색을 정해 홈 배너와 책 상세 머리에 쓴다. 배경 위 글자는 모두 ink-900 / primary-500을 쓴다.

| 컬렉션 | 배경 | 위 글자 대비(ink-900) | 비고 |
|---|---|---|---|
| 기본 / 교과서에 나오는 옛이야기 | paper-50 #FAF6EC | 15.45:1 | U-01 기획전 배너 기본값 |
| 지혜로운 옛이야기 | #E6ECF5 (primary-100) | 14.04:1 | |
| 은혜 갚은 옛이야기 | #FBE6D9 (accent-100) | 13.83:1 | |

> 컬렉션이 늘어나면 이 표에 1행씩 추가한다. 배경은 100단계 이하 밝은 색만 쓴다.

---

## 6. 타이포그래피

### 6.1 글꼴

| 용도 | 글꼴 | 대체 | 비고 |
|---|---|---|---|
| UI·본문 (전체) | Pretendard (가변, 400/500/600/700) | -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif | 서비스기획서 5.2 |
| 제목 강조 (선택) | 손글씨 느낌 서체 검토 (예: 고운돋움 등 OFL 라이선스) | Pretendard | 홈 배너 제목과 편 끝 카드 제목에만. 확정 전까지 Pretendard Bold (15장 #1) |
| 숫자 (가격, 표) | Pretendard + `font-variant-numeric: tabular-nums` | | 금액 자릿수 정렬 |

### 6.2 타입 스케일 - 쇼핑몰 톤

| 토큰 | 크기 / 행간 | 굵기 | 용도 |
|---|---|---|---|
| display | 32px / 42px (모바일 26 / 34) | Bold | 홈 기획전 배너 제목 |
| heading-1 | 24px / 32px (모바일 22 / 30) | Bold | 페이지 제목, 책 상세 책 제목 |
| heading-2 | 20px / 28px | SemiBold | 섹션 제목("학년에 맞는 이야기"), 모달 제목 |
| heading-3 | 18px / 26px | SemiBold | 카드 제목, 결제 완료 문구 |
| price-lg | 24px / 32px | Bold | 최종 결제 금액, 가격 카드 가격 |
| body-lg | 16px / 26px | Regular | 쇼핑몰 본문, 책 소개, 입력 글자 |
| body-md | 15px / 24px | Medium | 책 카드 제목, 버튼 글자 |
| body-sm | 14px / 22px | Regular | 보조 문구, 메타 정보, 안내 문구, 배지 (**최소 크기**) |

### 6.3 타입 스케일 - 읽기 톤 (U-09)

| 토큰 | 보통 | 크게 (기본) | 아주 크게 | 행간 | 용도 |
|---|---|---|---|---|---|
| reader-body | 18px | 22px | 26px | 1.8 | 문단 블록 |
| reader-term-title | 22px | 24px | 28px | 1.4 | 옛말 팝업 제목 (Bold) |
| reader-popup-body | 18px | 20px | 22px | 1.6 | 옛말 팝업 4단 본문 |
| reader-popup-label | 16px | 16px | 18px | 1.4 | 팝업 소제목 "① 뜻" (SemiBold, accent-700) |
| reader-meta | 16px | 16px | 16px | 1.4 | 상단 바 책·편 제목, 진행 표시 |

> 글자 크기 설정(F-013)은 본문·팝업에 함께 적용하고, 상단 바·진행 표시는 고정한다. 문단 간격은 글자 크기의 1배(예: 22px)로 둔다.

### 6.4 타입 스케일 - 관리자

| 토큰 | 크기 / 행간 | 굵기 | 용도 |
|---|---|---|---|
| admin-title | 22px / 30px | Bold | 페이지·패널 제목 |
| admin-stat | 32px / 40px | Bold | 체크리스트 카드 숫자 |
| admin-body | 14px / 22px | Regular | 표 본문, 폼 입력 |
| admin-label | 14px / 20px | SemiBold | 폼 라벨, 표 머리 (ink-600, 대문자 변환 없음) |

> 관리자 화면도 14px 미만 글자를 쓰지 않는다.

---

## 7. 아이콘

| 항목 | 값 |
|---|---|
| 라이브러리 | Lucide (오픈소스, React 컴포넌트) |
| 스타일 | 선형, 획 2px, 둥근 끝 |
| 크기 | 16px(표 안), 20px(버튼 안, 사이드바), 24px(GNB, 뷰어 상단 바), 48px(빈 상태, 결제 결과) |
| 색 | 옆 글자와 같은 색. 단독 아이콘 버튼은 반드시 `aria-label` |

| 기능 | 아이콘 (Lucide) | 쓰는 곳 |
|---|---|---|
| 장바구니 | shopping-basket | GNB |
| 메뉴 | menu | 모바일 GNB |
| 나가기 | chevron-left | 뷰어 상단 바 |
| 목차 | list | 뷰어 상단 바 |
| 읽기 설정 | type (글자 모양) | 뷰어 상단 바 |
| 크게 보기 | maximize-2 | 도식 카드 |
| 확대 / 축소 | zoom-in / zoom-out | 도식 확대 화면 |
| 잠김 | lock | 수록 편 목록, 목차 패널 |
| 안내 | info | 이용 범위 안내, 결제 전 고지 |
| 완료 | circle-check | 결제 완료, 검사 통과 |
| 경고 / 차단 | triangle-alert / circle-x | 검사 결과, 오류 |
| 닫기 | x | 모달, 시트, 팝업 |
| 끌어 옮기기 | grip-vertical | 관리자 편 순서 |
| 업로드 | upload | 관리자 드롭존 |

---

## 8. 모양 (모서리·그림자·표면)

| 토큰 | 값 | 용도 |
|---|---|---|
| radius-sm | 6px | 배지, 칩 안 작은 요소, 표 안 버튼 |
| radius-md | 10px | 버튼, 입력칸 |
| radius-lg | 16px | 카드, 가격 카드, 모달, 팝업 말풍선 |
| radius-xl | 24px | 하단 시트 위쪽 모서리, 기획전 배너 |
| radius-full | 9999px | 칩, 숫자 배지(원형), 진행률 막대 |
| shadow-sm | 0 1px 2px rgba(31,30,27,0.06) | 카드 기본 |
| shadow-md | 0 4px 16px rgba(31,30,27,0.10) | 카드 호버, 하단 고정 바(위쪽), 드롭다운 |
| shadow-lg | 0 12px 32px rgba(31,30,27,0.16) | 모달, 옛말 팝업 말풍선, 하단 시트 |

| 표면 단계 | 배경 | 경계·그림자 | 용도 |
|---|---|---|---|
| 0 | white / paper-50(뷰어) / ink-50(관리자) | 없음 | 페이지 배경 |
| 1 | white | 1px ink-200 + shadow-sm | 카드, 표, 패널 |
| 2 | white | shadow-md | 하단 고정 바, 드롭다운, 상단 바 |
| 3 | white | shadow-lg + 뒤 배경 overlay | 모달, 시트, 팝업 |

---

## 9. 핵심 UI 컴포넌트 - 공통

### 9.1 버튼

| 종류 | 배경 | 글자 | 경계 | 용도 | 쓰는 페이지 |
|---|---|---|---|---|---|
| primary | primary-500 | white | 없음 | 화면의 주 행동 1개 | 전 페이지 |
| secondary | white | primary-500 | 1px primary-500 | 보조 행동 | U-03 "무료로 1편 읽기"(PC 아닌 모바일 하단 바), U-05 |
| text | 없음 | primary-500, 밑줄 없음(호버 시 밑줄) | 없음 | 보조 링크 "책 둘러보기 >" | U-01, U-03, U-10 |
| danger | danger 글자색 #B3261E | white | 없음 | 환불하기, 삭제 확인 | A-02, A-04, A-05 |
| danger-outline | white | #B3261E | 1px #B3261E | 목록·패널 안 삭제 | A-02, A-04 |
| social-kakao | #FEE500 | #191919 (13.75:1) | 없음 | 카카오 로그인 (카카오 가이드 준수) | U-06, U-07 |
| social-google | white | ink-900 | 1px ink-300 | 구글 로그인 (구글 가이드 준수) | U-06, U-07 |

| 크기 | 높이 | 좌우 여백 | 글자 | 용도 |
|---|---|---|---|---|
| lg | 56px | 24px | 17px SemiBold | 하단 고정 바, 뷰어 편 끝 카드, 결제 결과 |
| md | 48px | 20px | 16px SemiBold | 기본 (사용자 화면 최소 크기) |
| sm | 36px | 12px | 14px SemiBold | **관리자 표 안 전용** |

| 상태 | 표현 |
|---|---|
| 호버 | primary-600 (primary), primary-50 배경 (secondary) |
| 누름 | primary-700, scale(0.98) |
| 포커스 | 2px primary-500 외곽선 + 2px 간격 (paper·white 배경 모두 8:1 이상) |
| 비활성 | ink-100 배경 + ink-400 글자, 커서 not-allowed. 비활성 이유를 버튼 위·아래 글로 함께 표시 |
| 처리 중 | 글자 자리에 스피너 + "처리하고 있어요", 다시 누르기 막음 |

> **규칙**: 한 카드·한 화면 영역에 primary 버튼은 1개 (UX 리포트 UP-01). 금액이 들어가는 버튼은 금액을 버튼 글자에 넣는다(예: "11,800원 결제하기").

### 9.2 입력칸·체크박스

| 속성 | 값 |
|---|---|
| 높이 | 48px (관리자 40px) |
| 모서리 | radius-md 10px |
| 경계 | 기본 1px ink-300 / 포커스 2px primary-500 / 오류 2px danger |
| 라벨 | 입력칸 위, body-sm SemiBold ink-700. 필수는 라벨 뒤 "(필수)" 글자 (관리자는 "*") |
| 안내 문구 | 입력칸 위(규칙 안내) 또는 아래(오류), body-sm. 오류는 아이콘 + 빨간 글자 + 빨간 경계 3가지로 표시 |
| 비밀번호 보기 | 입력칸 안 오른쪽 "보기" 글자 버튼 (48px 터치 영역) |
| 체크박스 | 24px 상자 + 글자 전체가 누름 영역(최소 높이 48px). 체크 시 primary-500 채움 + 흰 체크 |
| 전체 동의 | 굵은 글자 + 아래 구분선. 하위 항목은 16px 들여쓰기 |

### 9.3 칩·탭

| 컴포넌트 | 스타일 | 쓰는 페이지 |
|---|---|---|
| 필터 칩 (선택 전) | 높이 40px, radius-full, 1px ink-300, white, ink-700 글자 | U-01 주제 칩, U-02 학년·주제 |
| 필터 칩 (선택) | primary-50 배경, 1.5px primary-500, primary-500 글자 SemiBold + 체크 아이콘 | U-02 |
| 적용 조건 칩 | 높이 32px, paper-100 배경, ink-700 글자 + x 버튼(터치 영역 40px) | U-02 |
| 탭 (사용자) | 글자 16px, 선택 시 primary-500 글자 + 아래 3px primary-500 선 | U-01 학년 선반 |
| 탭 (관리자) | 글자 15px, 선택 시 위와 같음. 탭 이름 뒤 건수 배지 | A-02, A-03, A-04, A-05 |
| 세그먼트 (설정) | 2~3칸 버튼 묶음, 선택 칸 primary-500 배경 + white 글자 | U-09 설정 패널 |

### 9.4 배지 (UX 리포트 6.2 #1)

모든 배지는 **글자 길이에 맞춰 너비가 늘어나고 글자가 잘리지 않는다**(min-width 대신 좌우 padding 고정). 줄바꿈하지 않는다(`white-space: nowrap`).

| 종류 | 모양 | 배경 / 글자 | 크기 | 예 | 쓰는 페이지 |
|---|---|---|---|---|---|
| 숫자 배지 | 알약형 radius-full | accent-100 / accent-700 Bold | 높이 32px, 좌우 14px, 15px | "모음집 3권", "옛말 풀이 200개", "이야기 7편" | U-01, U-03 |
| 교과서 수록 | 사각 radius-sm | white + 1px primary-500 / primary-500 | 높이 26px, 좌우 8px, 14px | "교과서 수록" | U-01, U-02, U-03, U-09 목차 |
| 학년 | 사각 radius-sm | paper-100 / ink-700 | 높이 26px, 14px | "초등 1학년" | U-01, U-02, U-03 |
| 주제 태그 | 글자만 | 없음 / ink-600 | 14px | "#효 #은혜" | U-02, U-03 |
| 보유 표시 | 글자 + 아이콘 | 없음 / success 글자 | 14px | "내 서재에 있어요" | U-02 |
| 미리보기 | 사각 radius-sm | accent-100 / accent-700 | 높이 26px, 14px | "미리보기" | U-09 상단 바 |
| 개수 배지 | 원형 | danger 배경 / white | 지름 20px, 12px Bold (예외: 숫자 1~2자리 전용) | 장바구니 "2" | GNB |
| 상태 배지 (관리자) | 사각 radius-sm + 점 | 의미 색상 배경 / 글자 | 높이 24px, 14px | 9.13 표 참조 | A-01 ~ A-05 |

> 개수 배지 12px는 숫자만 담는 장식 요소이며, 같은 정보를 `aria-label="장바구니 2권"`으로 제공한다.

### 9.5 가격 표기 (UX 리포트 6.2 #2, UP-06)

| 요소 | 스타일 | 예 |
|---|---|---|
| 일반 가격 | body-lg SemiBold ink-900, 숫자 tabular | 5,900원 |
| 정가 (할인 있을 때, P1) | body-sm ink-500 + 취소선 | ~~17,700원~~ |
| 할인 행 (P1) | body-sm, 금액 앞 "-" , danger 글자 | 묶음 할인 -2,800원 |
| 최종 금액 | price-lg Bold primary-500, 항목 중 가장 큼 | 결제할 금액 11,800원 |
| 절약액 띠 (P1) | accent-100 배경, accent-700 글자 SemiBold, 카드 아래 꽉 찬 띠 | 2,800원 아꼈어요 |

> 금액은 원 단위 정수로 받아 `toLocaleString('ko-KR')` + "원"으로 표시한다. 계산은 서버 값만 쓴다(기능명세서 2.4).

### 9.6 카드

| 속성 | 값 |
|---|---|
| 배경 | white (뷰어 안은 reader-surface) |
| 모서리 | radius-lg 16px |
| 경계 | 1px ink-200 + shadow-sm |
| 안쪽 여백 | 16px (모바일) / 24px (PC) |
| 호버 (누를 수 있는 카드만) | shadow-md + translateY(-2px), 200ms |

---

## 10. 핵심 UI 컴포넌트 - 페이지별

### 10.1 GNB·푸터 (U-01 ~ U-08, U-10)

| 요소 | 스타일 |
|---|---|
| GNB | 높이 64px(모바일 56px), white, 아래 1px ink-200, 스크롤 시 shadow-sm |
| 로고 | 글자 로고 "옛이야기 책방" heading-3 Bold primary-500 + 상징 아이콘(디자이너 제작) |
| 메뉴 글자 | body-md Medium ink-700, 현재 페이지 primary-500 + 아래 2px 선 |
| 모바일 메뉴 패널 | 오른쪽에서 들어오는 패널 너비 280px, 항목 높이 56px, 뒤 overlay |
| 푸터 | paper-50 배경, 위 1px paper-200, body-sm ink-600, 사업자 정보 4줄 |

### 10.2 책 카드 (BookCard, U-01·U-02)

```
+------------------+
| +--------------+ |   표지: 3:4 비율, radius-md, 1px ink-200 (흰 표지 경계용)
| |   [표지]      | |   교과서 수록 배지: 표지 왼쪽 위 8px 안쪽에 겹침
| |(교과서 수록)   | |
| +--------------+ |
| 교과서에 나오는    |   제목: body-md SemiBold ink-900, 2줄 말줄임
| 옛이야기          |
| (초등 1학년)       |   학년 배지
| #효 #은혜         |   주제 태그
| 5,900원          |   가격: body-lg SemiBold
| 내 서재에 있어요   |   보유 표시 (회원·보유 시)
+------------------+
```

| 규칙 | 내용 |
|---|---|
| 누름 영역 | 카드 전체가 하나의 링크(U-03). 카드 안에 다른 버튼을 두지 않음 (화면설계서 3.3) |
| 표지 alt | 책 제목 |
| 표지 로딩 | paper-100 바탕 + 책 아이콘, 페이드 인 200ms |

### 10.3 기획전 배너 (U-01, UX 리포트 R2)

| 요소 | 스타일 |
|---|---|
| 배경 | 컬렉션 배경색(5.8절), radius-xl, 안쪽 여백 24px(모바일) / 48px(PC) |
| 제목 | display (선택 시 손글씨 서체), ink-900 |
| 부제 | body-lg ink-700 |
| 숫자 배지 | 9.4 숫자 배지 2개 나란히 |
| 표지 | 최대 3장, 각 -8° / 0° / 8° 회전 겹침, shadow-md. 모바일은 겹침 폭을 줄임 |
| 버튼 | primary lg |

### 10.4 가격 카드·이용 범위 안내 (U-03, UX 리포트 R5)

```
+-----------------------------------+
| 한 권 소장                5,900원   |   제목 왼쪽(heading-3), 가격 오른쪽(price-lg)
| 7편 모두 · 평생 소장 · 이어 읽기     |   body-sm ink-600
+-----------------------------------+
 (i) 웹 브라우저에서 읽는 전자책이에요.    info 아이콘 20px primary-500 + body-sm ink-700
     파일로 내려받을 수는 없어요.
```

| 규칙 | 내용 |
|---|---|
| 카드 | white, 1.5px primary-500 경계(선택된 상품 표시), radius-lg |
| 묶음 카드 (P1) | 같은 카드 1장을 아래에 추가. 할인율 배지는 숫자 배지 스타일, "1권당 OOO원" body-sm |
| 안내 문구 | 아이콘 + 글자, 최대 3줄. 배경 없음(카드와 구분) |
| PC | 가격 카드와 버튼을 오른쪽 열(너비 360px)에 두고 스크롤 시 위에 고정(sticky top 88px) |

### 10.5 하단 고정 바 (U-03, U-04 모바일)

| 속성 | 값 |
|---|---|
| 높이 | 72px + `env(safe-area-inset-bottom)` |
| 배경 | white, shadow-md(위쪽 방향) |
| 버튼 | 주 버튼 lg 1개(가로 남은 폭 전체) + 보조 text 버튼 1개(왼쪽) |
| 본문 여백 | 바에 가리지 않도록 페이지 아래 여백 96px |

### 10.6 주문 요약·영수증 카드 (U-04, U-05, UX 리포트 R6)

```
+-----------------------------------+
| 책 2권                  11,800원   |   body-lg ink-700
| (묶음 할인          -2,800원) P1    |
| - - - - - - - - - - - - - - - - - |   점선 구분선 1px ink-300 (단계 구분)
| 결제할 금액              11,800원   |   라벨 heading-3 / 금액 price-lg primary-500
+-----------------------------------+
| (P1) 2,800원 아꼈어요               |   절약액 띠
+-----------------------------------+
```

| 규칙 | 내용 |
|---|---|
| 순서 | 항목 → 합계 → (할인) → 최종 금액 → (절약액). 위에서 아래로 계산 과정이 읽히게 |
| 영수증 카드 | 같은 카드 위에 주문번호·결제일시 행 추가(body-sm ink-600), 책별 "바로 읽기"는 text 버튼 |
| 결제 전 고지 | 카드 아래, 체크박스 + body-sm ink-700 + "자세히" text 버튼 |

### 10.7 진행률·완독 도장 (U-08, U-09, UX 리포트 6.2 #3)

| 요소 | 쇼핑몰 톤 (U-08) | 읽기 톤 (U-09) |
|---|---|---|
| 막대 | 높이 8px, radius-full, 바탕 paper-200, 채움 primary-500 | 높이 6px, 하단 진행 표시 안 |
| 글자 | "3 / 7편" body-sm SemiBold ink-700, 막대 오른쪽 | "2 / 7편" reader-meta |
| 다 읽은 책 | 채움 success #276B43 + "다 읽었어요" 도장 | 편 끝 완독 카드 |
| 접근성 | `role="progressbar"` + `aria-valuenow`, 글자와 함께 표시(색만 쓰지 않음) | 같음 |

**"다 읽었어요" 도장**

| 속성 | 값 |
|---|---|
| 모양 | 지름 64px(내 서재 카드) 원형, 2px accent-500 이중 테두리, accent-100 배경 반투명(90%) |
| 글자 | "다 읽었어요" 14px Bold accent-700, 2줄 |
| 위치 | 표지 오른쪽 아래, -12° 회전 |
| 모션 | MVP는 정적. 도장 찍는 애니메이션은 P1 검토 (UX 리포트 R4, 화면설계서 3.3) |

### 10.8 이어 읽기 카드 (U-08, UX 리포트 UP-02)

| 요소 | 스타일 |
|---|---|
| 배경 | primary-50, radius-lg, 1px primary-100 |
| 제목 | "이어 읽을까요?" heading-2 ink-900 |
| 책 정보 | 표지 72px 너비 + 책 제목 body-md SemiBold + 편 제목 body-sm ink-600 |
| 버튼 | primary lg, 카드 너비 전체 (모바일) |

### 10.9 뷰어 컴포넌트 (U-09)

| 컴포넌트 | 스타일 |
|---|---|
| 상단 바 | 높이 56px, reader-surface, 아래 1px ink-200(다크 #3A3C44). 아이콘 버튼 48px. 숨김 전환 transform 200ms |
| 문단 블록 | reader-body, reader-text, 문단 간격 1em, 들여쓰기 없음, 양쪽 정렬 안 함(왼쪽 정렬) |
| 삽화 블록 | 본문 너비 100%, radius-md, 위아래 여백 24px |
| 하단 진행 표시 | 높이 48px, reader-surface, 위 1px 경계 |

**옛말 밑줄 (F-015)**

| 상태 | 스타일 |
|---|---|
| 기본 | `text-decoration: underline wavy`, 색 reader-term(라이트 #C85A26), 두께 2px, 밑줄 간격 4px. 글자색은 본문과 같음 |
| 호버 (PC) | accent-100 배경(다크: rgba(240,154,107,0.16)) |
| 누름 | accent-100 배경 + 100ms |
| 키보드 포커스 | 2px reader-term 외곽선 + radius-sm |
| 터치 영역 | 위아래 padding 6px로 높이 확보, 글자 배치는 바꾸지 않음(`padding` + 같은 크기 음수 `margin`) |
| 요소 | `<button type="button">`, `aria-haspopup="dialog"` |

**옛말 팝업 (SCR-013-M1)**

```
+-------------------------------+
| 동아줄                    [x]  |  제목 띠: accent-100 배경, reader-term-title Bold
|-------------------------------|
| ① 뜻                          |  소제목: reader-popup-label, accent-700
|   굵고 튼튼하게 꼰 줄           |  본문: reader-popup-body, reader-text
| ② 쉬운 말                      |  항목 간격 16px
| ③ 이야기 속 예문               |  예문: 왼쪽 3px accent-500 세로선 + 따옴표
| ④ 관련 말                      |
|   (밧줄) (새끼줄)               |  관련 말: 적용 조건 칩 스타일(누르기 없음, P1)
+-------------------------------+
```

| 속성 | PC 말풍선 | 모바일 하단 시트 |
|---|---|---|
| 너비 / 높이 | 너비 360px, 높이 auto(최대 480px, 안쪽 스크롤) | 너비 100%, 최대 높이 60% |
| 모서리 | radius-lg, 낱말 쪽 꼬리 12px | 위쪽 radius-xl, 손잡이 막대 40x4px ink-300 |
| 그림자 | shadow-lg | shadow-lg + reader-overlay |
| 등장 | fade + scale(0.96 → 1) 150ms | 아래에서 위로 slide 200ms |
| 닫기 버튼 | 48px 아이콘 버튼 | 48px 아이콘 버튼 |

> 팝업은 0.3초 안에 떠야 하므로(NFR-001) 등장 모션은 200ms를 넘기지 않는다.

**도식 카드·확대 화면 (F-017, F-018)**

| 요소 | 스타일 |
|---|---|
| 도식 카드 | reader-surface, radius-lg, 1px ink-200, 안쪽 여백 12px. 이미지 아래 종류 이름(reader-meta SemiBold) + "크게 보기" text 버튼(48px) |
| 이미지 실패 | 대체 텍스트를 body-lg로 카드 안에 표시 + "다시 불러오기" secondary 버튼 |
| 확대 화면 | zoom-bg #111214 전체 화면, 위 도구 바(제목 #ECE7DC + 닫기), 아래 도구 바(축소·배율·확대·원래 크기·그림 설명 보기). 버튼 48px, 흰 글자 15.2:1 |

**편 끝 카드 (EndCard)**

| 종류 | 스타일 |
|---|---|
| 완독 카드 | paper-100 배경(다크 #2A2C33), radius-lg, 위 그림(디자이너 제작) + 제목(손글씨 서체 선택) + primary lg 버튼 |
| 구매 안내 카드 | white, 1.5px primary-500, 가격(price-lg) + primary 버튼 "장바구니 담기" + text 버튼 "책 소개 보기" |

**목차·설정 패널**

| 요소 | 스타일 |
|---|---|
| 목차 항목 | 높이 56px, 번호(ink-500) + 편 제목 body-lg. 현재 편: primary-50 배경 + 왼쪽 4px primary-500 선. 다 읽은 편: 오른쪽 "다 읽었어요" success 글자. 잠긴 편: lock 아이콘 + ink-500 글자 |
| 글자 크기 선택 | 세그먼트 3칸, 각 칸에 해당 크기로 쓴 "가" 표시 |
| 화면 모드 선택 | 세그먼트 2칸 "밝게 / 어둡게" |

### 10.10 모달·시트·토스트 (공통)

| 컴포넌트 | 스타일 |
|---|---|
| 모달 | 너비 480px(S) / 640px(M, 관리자 검사 결과) / 800px(L), radius-lg, shadow-lg, 뒤 overlay rgba(31,30,27,0.4). 구조: 제목(heading-2) + 닫기 / 본문(스크롤) / 버튼(오른쪽 정렬, 주 버튼 오른쪽) |
| 모바일 모달 | 하단 시트로 표시(위쪽 radius-xl) |
| 토스트 | ink-900 배경, white 글자 body-sm, radius-md, 높이 48px 이상, 아이콘(성공 초록 #7FD3A0 / 오류 #FF9C94), 3초. 모바일 하단 중앙(하단 고정 바 위 16px), PC 오른쪽 위. 안에 링크 1개 가능("장바구니 보기") |
| 안내 띠 | info 배경 + info 글자 + 아이콘, radius-md, body-sm. 예: "지난번 읽던 곳이에요" |

### 10.11 빈 상태·로딩·오류 (공통)

| 컴포넌트 | 스타일 |
|---|---|
| 빈 상태 | 그림 120px(옛이야기 소품 그림: 빈 책장 등, 디자이너 제작) + heading-3 ink-900 한 줄 + primary 버튼 1개 |
| 스켈레톤 | ink-100 배경, radius는 실제 요소와 같게, 밝기 깜빡임 1.2초 (reduced-motion이면 정지) |
| 오류 (부분) | 해당 영역 안에 info 아이콘 + "~를 불러오지 못했어요" + secondary "다시 시도" |
| 오류 페이지 (U-10) | 빈 상태와 같은 틀, 그림 160px |
| 결제 결과 (U-05) | 상태 아이콘 48px(성공 success / 실패 warning 색. 사용자 취소는 실패가 아니므로 danger 색 쓰지 않음) |

### 10.12 관리자 컴포넌트 (A-01 ~ A-05)

| 컴포넌트 | 스타일 |
|---|---|
| 사이드바 | ink-900 배경, 메뉴 높이 44px, 글자 15px ink-100(#EEEAE2, 13.9:1). 선택 메뉴: 왼쪽 4px accent-500 선 + rgba(255,255,255,0.08) 배경 + white 글자. 구분선 rgba(255,255,255,0.12) |
| 위치 표시 | body-sm ink-600, 구분자 ">", 마지막 항목 ink-900 SemiBold |
| 데이터 표 | 머리: ink-100 배경, admin-label. 행 높이 48px, 1px ink-200 구분선, 호버 ink-50, 선택 행 primary-50 + 왼쪽 3px primary-500. 숫자·금액 오른쪽 정렬 |
| 상세 패널 | white, 왼쪽 1px ink-200, 위 제목 줄(admin-title + 버튼 묶음) 고정 |
| 체크리스트 카드 (A-01) | 카드 + admin-stat 숫자 "2 / 3권" + 진행 막대 8px + 상태 배지(달성 success / 미달 warning). 카드 전체 링크 |
| 드롭존 (A-03 원고, A-04 이미지) | 높이 160px, 2px 점선 ink-300, paper-50 배경, 끌어 놓는 중 primary-50 + 점선 primary-500 |
| 검사 결과 목록 (A-02 M1) | 행마다 상태 배지(차단 danger / 경고 warning / 통과 success) + 항목명 + 내용 + "해당 편으로" text 버튼. 차단 → 경고 → 통과 순 정렬 |
| 문맥 표시 (A-03 T2) | 앞뒤 20자 ink-600, 옛말은 ink-900 Bold + accent-100 배경 |
| 팝업 미리보기 (A-04) | 10.9 옛말 팝업 컴포넌트를 그대로 사용 (같은 React 컴포넌트) |

**관리자 상태 배지 매핑**

| 값 | 표시 글자 | 색 |
|---|---|---|
| 판매중 / paid / 검수완료 / 통과 / 달성 | 판매중, 결제 완료, 검수완료, 통과, 달성 | success |
| 준비중 / pending / 작성중 / 경고 / 미달 / 재확인 필요 | 준비중, 결제 대기, 작성중, 경고, 미달, 재확인 필요 | warning |
| 판매중지 / failed / 차단 / 수동 확인 필요 | 판매중지, 결제 실패, 차단, 수동 확인 필요 | danger |
| canceled / expired / 제외 | 결제 취소, 만료, 제외 | ink-100 배경 + ink-700 글자 |
| refunded / partially_refunded | 환불, 부분 환불 | info |

---

## 11. 인터랙션·모션

| 항목 | 값 |
|---|---|
| 기본 곡선 | ease-out (`cubic-bezier(0.2, 0, 0, 1)`) |
| 시간 | micro 100ms / fast 150ms / normal 200ms / slow 300ms |
| 원칙 | 읽기를 방해하는 모션은 쓰지 않는다. 뷰어 안 모션은 200ms 이하 |

| 요소 | 동작 | 효과 | 시간 |
|---|---|---|---|
| 버튼 | 누름 | scale(0.98) + 색 변화 | 100ms |
| 누를 수 있는 카드 | 호버 (PC) | translateY(-2px) + shadow-md | 200ms |
| 뷰어 상단 바 | 스크롤 | translateY(-100%) / 0 | 200ms |
| 옛말 팝업 | 열기 | PC fade+scale / 모바일 slide-up | 150 / 200ms |
| 하단 시트·패널 | 열기·닫기 | slide | 200ms |
| 모달 | 열기 | fade + scale(0.96 → 1) | 200ms |
| 토스트 | 나타남 | 모바일 아래에서 slide-up / PC 오른쪽에서 slide-in | 200ms |
| 글자 크기 변경 | 설정 | 애니메이션 없음 (보던 블록 위치 유지가 우선) | - |
| 진행률 막대 | 값 변경 | width 전환 | 300ms |

> `prefers-reduced-motion: reduce`이면 이동·확대 효과를 끄고 투명도 변화(100ms)만 남긴다.

---

## 12. 접근성

| 항목 | 기준 | 적용 |
|---|---|---|
| 글자 대비 | 4.5:1 이상 (5.7절 검증) | 보조 문구 포함. ink-400은 placeholder·비활성 전용 |
| 비텍스트 대비 | 3:1 이상 | 옛말 밑줄 accent-600, 입력칸 경계는 포커스 시 primary 2px |
| 터치 영역 | 48 x 48px 이상 | 사용자 화면 전체. 관리자 표 안 버튼(36px)은 마우스 사용 전제 예외 |
| 최소 글자 | 14px (뷰어 18px) | 개수 배지만 예외(aria-label 제공) |
| 포커스 | 2px primary-500 외곽선 + 2px 간격, 키보드 포커스에서만 표시(`:focus-visible`) | 전 페이지 |
| 포커스 가두기 | 모달·팝업·시트 안에서 Tab 순환, ESC 닫기, 닫으면 연 요소로 복귀 | U-09 M1·M2·M3, 모든 모달 |
| 상태 표시 | 색 + 아이콘 + 글자 | 배지, 진행률, 검사 결과 |
| 오류 표시 | 아이콘 + 글자 + 경계 | 입력칸 |
| 대체 텍스트 | 표지 = 책 제목, 삽화·도식 = 등록된 대체 텍스트, 장식 그림 = `alt=""` | U-01 ~ U-09 |
| 글자 크기 확대 | 브라우저 200% 확대에서 가로 스크롤 없이 읽기 가능 | 쇼핑몰 톤 |
| 모션 | `prefers-reduced-motion` 지원 | 11장 |

---

## 13. 디자인 토큰

### 13.1 네이밍 규칙

```
{분류}-{이름}-{단계}

color-primary-500      color-reader-term       color-success-fg / -bg
font-size-body-lg      font-size-reader-body
space-4                radius-lg               shadow-md
```

### 13.2 CSS 변수 (`src/frontend/app/globals.css`)

```css
:root {
  /* 색상 */
  --color-primary-50: #F2F5FA;  --color-primary-100: #E6ECF5;
  --color-primary-500: #2F4A7A; --color-primary-600: #243A61; --color-primary-700: #1B2C4A;
  --color-accent-100: #FBE6D9;  --color-accent-500: #E2733B;
  --color-accent-600: #C85A26;  --color-accent-700: #A84A1C;
  --color-paper-50: #FAF6EC;    --color-paper-100: #F3ECDA;  --color-paper-200: #E6DCC3;
  --color-ink-900: #1F1E1B; --color-ink-700: #3D3A34; --color-ink-600: #55514A;
  --color-ink-500: #6E685D; --color-ink-400: #8A8478; --color-ink-300: #BDB6A8;
  --color-ink-200: #DDD7CB; --color-ink-100: #EEEAE2; --color-ink-50: #F7F5F0;
  --color-success-fg: #276B43; --color-success-bg: #E3F2E8;
  --color-warning-fg: #8A5A00; --color-warning-bg: #FFF3D6;
  --color-danger-fg: #B3261E;  --color-danger-bg: #FCE8E6;

  /* 읽기 톤 (라이트) */
  --color-reader-bg: #FAF6EC;   --color-reader-surface: #FFFFFF;
  --color-reader-text: #1F1E1B; --color-reader-text-sub: #55514A;
  --color-reader-term: #C85A26; --color-reader-link: #2F4A7A;
  --font-size-reader-body: 22px; /* 설정: 18px / 22px / 26px */

  /* 모양 */
  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 16px; --radius-xl: 24px;
  --shadow-sm: 0 1px 2px rgba(31,30,27,0.06);
  --shadow-md: 0 4px 16px rgba(31,30,27,0.10);
  --shadow-lg: 0 12px 32px rgba(31,30,27,0.16);
}

/* 뷰어 다크 모드: 뷰어 최상위 요소에 data-theme="dark" */
[data-theme="dark"] {
  --color-reader-bg: #1E1F24;   --color-reader-surface: #2A2C33;
  --color-reader-text: #ECE7DC; --color-reader-text-sub: #B9B3A6;
  --color-reader-term: #F09A6B; --color-reader-link: #9DB4E0;
}

/* 글자 크기 설정: 뷰어 최상위 요소에 data-font-size */
[data-font-size="md"] { --font-size-reader-body: 18px; }
[data-font-size="lg"] { --font-size-reader-body: 22px; }
[data-font-size="xl"] { --font-size-reader-body: 26px; }
```

### 13.3 Tailwind 설정 (`src/frontend/tailwind.config.ts`)

```ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    screens: { md: '768px', lg: '1280px' },
    extend: {
      colors: {
        primary: { 50: '#F2F5FA', 100: '#E6ECF5', 500: '#2F4A7A', 600: '#243A61', 700: '#1B2C4A' },
        accent:  { 100: '#FBE6D9', 500: '#E2733B', 600: '#C85A26', 700: '#A84A1C' },
        paper:   { 50: '#FAF6EC', 100: '#F3ECDA', 200: '#E6DCC3' },
        ink: { 50: '#F7F5F0', 100: '#EEEAE2', 200: '#DDD7CB', 300: '#BDB6A8', 400: '#8A8478',
               500: '#6E685D', 600: '#55514A', 700: '#3D3A34', 900: '#1F1E1B' },
        success: { fg: '#276B43', bg: '#E3F2E8' },
        warning: { fg: '#8A5A00', bg: '#FFF3D6' },
        danger:  { fg: '#B3261E', bg: '#FCE8E6' },
        reader: {
          bg: 'var(--color-reader-bg)', surface: 'var(--color-reader-surface)',
          text: 'var(--color-reader-text)', sub: 'var(--color-reader-text-sub)',
          term: 'var(--color-reader-term)', link: 'var(--color-reader-link)',
        },
      },
      fontFamily: {
        sans: ['Pretendard Variable', 'Pretendard', '-apple-system', 'Apple SD Gothic Neo', 'Noto Sans KR', 'sans-serif'],
      },
      fontSize: {
        display: ['32px', { lineHeight: '42px', fontWeight: '700' }],
        h1: ['24px', { lineHeight: '32px', fontWeight: '700' }],
        h2: ['20px', { lineHeight: '28px', fontWeight: '600' }],
        h3: ['18px', { lineHeight: '26px', fontWeight: '600' }],
        price: ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'body-lg': ['16px', { lineHeight: '26px' }],
        'body-md': ['15px', { lineHeight: '24px' }],
        'body-sm': ['14px', { lineHeight: '22px' }],
        reader: ['var(--font-size-reader-body)', { lineHeight: '1.8' }],
      },
      borderRadius: { sm: '6px', md: '10px', lg: '16px', xl: '24px' },
      boxShadow: {
        sm: '0 1px 2px rgba(31,30,27,0.06)',
        md: '0 4px 16px rgba(31,30,27,0.10)',
        lg: '0 12px 32px rgba(31,30,27,0.16)',
      },
      minHeight: { touch: '48px' },
      minWidth: { touch: '48px' },
      maxWidth: { content: '1200px', reader: '680px' },
    },
  },
} satisfies Config;
```

### 13.4 공통 컴포넌트 목록 (`src/frontend/components/`)

| 컴포넌트 | 파일 (안) | 쓰는 페이지 |
|---|---|---|
| Button | `ui/Button.tsx` (variant: primary / secondary / text / danger / danger-outline / social-kakao / social-google, size: lg / md / sm) | 전체 |
| Badge | `ui/Badge.tsx` (kind: count-pill / textbook / grade / preview / status / cart-count) | 전체 |
| Chip | `ui/Chip.tsx` (filter / applied / related-term) | U-01, U-02, U-09 |
| Price, PriceSummary | `commerce/Price.tsx`, `commerce/PriceSummary.tsx` | U-03, U-04, U-05, U-09 |
| BookCard | `commerce/BookCard.tsx` | U-01, U-02 |
| ProgressBar, DoneStamp | `library/ProgressBar.tsx`, `library/DoneStamp.tsx` | U-08, U-09 |
| StickyActionBar | `layout/StickyActionBar.tsx` | U-03, U-04 |
| TermButton, TermPopup | `viewer/TermButton.tsx`, `viewer/TermPopup.tsx` | U-09, A-03 M1, A-04 |
| DiagramCard, DiagramZoom | `viewer/DiagramCard.tsx`, `viewer/DiagramZoom.tsx` | U-09, A-03 M1 |
| Modal, Sheet, Toast | `ui/Modal.tsx`, `ui/Sheet.tsx`, `ui/Toast.tsx` | 전체 |
| EmptyState, Skeleton | `ui/EmptyState.tsx`, `ui/Skeleton.tsx` | 전체 |
| AdminShell, DataTable, DetailPanel, StatCard, Dropzone | `admin/*` | A-01 ~ A-05 |

> 옛말 팝업과 도식 카드는 사용자 뷰어와 관리자 미리보기가 **같은 컴포넌트**를 쓴다. 관리자에서 보는 모습이 실제 화면과 달라지지 않게 하기 위해서다(화면설계서 A-03, A-04).

---

## 14. UX/UI 리포트 반영 내역

### 14.1 리포트 6.2절 디자인 반영 항목

| No | 리포트 항목 | 반영 | 이 문서 위치 |
|---|---|---|---|
| 1 | 배지: 숫자(원형)·할인·교과서·연령, 내용 기준 너비, 잘림 금지 | 반영. 연령 배지 → 학년 배지, 할인 배지 → 숫자 배지 스타일로 통합 | 9.4 |
| 2 | 가격 표기: 정가 취소선, 최종가 가장 크게, 절약액 띠 | 반영. 정가·할인·절약액은 P1 묶음 도입 시 사용 | 9.5, 10.6 |
| 3 | 진행률: 막대(아이 모드 두껍게) + "N / M편" + 완독 도장 | 반영. 아이 모드 → 읽기 톤, 도장은 정적 | 10.7 |
| 4 | 카드: 책 카드(버튼 1개), 요금 카드(제목 왼쪽, 가격 오른쪽) | 반영. 책 카드는 카드 전체 링크(화면설계서 결정) | 10.2, 10.4 |
| 5 | 기획전 배경색: 컬렉션별 단색 1색 | 반영. 한지·쪽빛·단청 100단계 | 5.8, 10.3 |
| 6 | 두 모드 토큰 분리 (보호자 / 아이) | 변형 반영. 쇼핑몰 톤 / 읽기 톤 | 2장, 6.2 ~ 6.3 |
| 7 | 대비 기준 WCAG AA 4.5:1 | 반영. 전 색상 조합 계산, 미달 2건 조정 | 5.7 |

### 14.2 리포트 5장 보정 원칙

| 원칙 | 적용 |
|---|---|
| 1. 구조는 가져오고 크기·대비는 다시 정한다 | 버튼 최소 48px, 최소 글자 14px, 보조 문구 ink-500 이상 |
| 2. 아이가 누를 수 있는 버튼은 화면당 3개 이하 | 뷰어 상단 바 3개(나가기·목차·설정), 편 끝 카드 1 ~ 2개 |
| 3. 돈 관련 요소는 보호자 화면에만 | 뷰어 안 가격은 미리보기 모드의 구매 안내에만 표시 |
| 4. 숫자는 그림 표현으로 | 진행률 막대, 완독 도장, 체크리스트 막대 |
| 5. 아이콘 + 소리 안내 | 아이콘 + 글자는 적용. 소리 안내는 낭독 범위 외라 미적용 |

---

## 15. 확인 필요 사항

| # | 항목 | 내용 | 이 문서의 기본안 | 결정 주체 |
|---|---|---|---|---|
| 1 | 제목용 손글씨 서체 | 서비스기획서 5.2 "손글씨 느낌 서체 검토" | 확정 전까지 Pretendard Bold. 후보는 상업 이용 가능한 OFL 서체로 한정 | 디자이너 |
| 2 | 로고·상징 그림, 빈 상태 그림, 완독 카드 그림 | 이 문서는 자리와 크기만 정했다 | M2에 디자이너가 삽화 스타일과 함께 제작 | 디자이너, 콘텐츠 에디터 |
| 3 | 브랜드 주황의 쓰임 | 초안 #E2733B는 글자·밑줄 대비가 부족하다 | #E2733B는 장식 전용, 밑줄 #C85A26, 글자 #A84A1C | 디자이너 |
| 4 | 다크 모드 도식 | 다크용 도식을 만들지 않으면 흰 카드 위에 원본 표시 | 기본안 유지 (기능명세서 11장 #5와 연동) | PM, 디자이너 |
| 5 | 뷰어 글자 크기 단계 | 18 / 22 / 26px, 기본 22px (기능명세서 11장 #8) | 베타(M4)에서 초등 1~2학년 대상으로 확인 | 디자이너 |
| 6 | 옛말 밑줄 모양 | 물결 밑줄이 한글 받침과 겹쳐 보일 수 있다 | 밑줄 간격 4px. 프로토타입에서 확인 후 점선·실선과 비교 | 디자이너, 개발 |
| 7 | 키즈 레퍼런스 부족 | UX 리포트 7장. 뷰어·팝업 근거가 기능명세서뿐이다 | M2 디자인 시안 때 보강, 베타에서 사용성 확인 | 디자이너, 기획자 |
| 8 | 관리자 표 안 버튼 36px | 터치 48px 기준의 예외 | 관리자는 PC 마우스 사용 전제로 허용 | PM |

---

**작성 완료 여부**: [x] 디자인 스타일 가이드 작성 완료

**승인**:
- [ ] 디자인 스타일 가이드 승인 (User Sign-off)
