# AI 뉴스 수집기 — UI 가이드

앱 이름은 **AI 뉴스 수집기**이며, 뉴스를 카드 형태로 보여주는 대시보드(`/dashboard`)가 메인 화면이다. 루트(`/`)는 로그인 여부에 따라 대시보드 또는 로그인 페이지로 이동한다.

Tailwind CSS v4 (`@import "tailwindcss"`, `@tailwindcss/postcss`) 기반. 이 문서는 **현재 구현된 코드를 기준**으로 한다. 새 UI를 만들 때는 아래 규칙과 기존 컴포넌트(`components/`)의 클래스를 그대로 따른다.

## 디자인 원칙

- **깔끔함**: 장식 없이 콘텐츠(뉴스 카드) 중심
- **가독성**: 충분한 여백, 제목 → 요약 → 메타 순의 명확한 위계
- **일관성**: 색상·간격·타이포그래피·`dark:` 변형을 모든 컴포넌트에 동일하게 적용

## 스타일링 규칙

- 기본은 Tailwind 유틸리티 클래스. `tailwind.config.js`는 없으며 토큰은 `app/globals.css`의 `@theme inline`에서 관리
- 동적 값(카테고리 색상 등)만 인라인 `style` 사용
- `<style jsx>`·커스텀 CSS는 쓰지 않는다. 호버·포커스 효과도 `hover:`, `group-hover:`, `focus-visible:` 유틸리티로 처리
- 다크 모드: `app/globals.css`의 `@custom-variant dark (&:where(.dark, .dark *))`로 `<html>`의 `dark` 클래스 기준으로 동작한다. 헤더의 테마 토글(`ThemeToggle`)로 전환하며 선택은 localStorage `theme`(`dark`/`light`)에 저장되고, 저장값이 없으면 시스템 설정(`prefers-color-scheme`)을 따른다. `app/layout.js`의 인라인 스크립트가 첫 페인트 전에 클래스를 적용해 깜빡임을 막는다. 모든 색상 클래스에는 `dark:` 짝을 함께 작성한다
- 아이콘: 외부 라이브러리 없이 인라인 SVG (`stroke="currentColor"`, `strokeLinecap="round"`, `strokeLinejoin="round"`)
- 문구는 한국어

---

## 색상

| 역할 | 라이트 | 다크 |
|------|--------|------|
| 페이지 배경 | `bg-gray-50` | `dark:bg-gray-950` |
| 카드·헤더·푸터·모달 배경 | `bg-white` | `dark:bg-gray-900` |
| 제목 텍스트 | `text-gray-900` | `dark:text-gray-100` |
| 본문 텍스트 | `text-gray-600` | `dark:text-gray-300` |
| 보조 텍스트 | `text-gray-400` | `dark:text-gray-500` |
| 경계선 | `border-gray-200` | `dark:border-gray-800` (입력·보조 버튼은 `dark:border-gray-700`) |
| 카드 내부 구분선 | `border-gray-100` | `dark:border-gray-800` |
| 주 색상 (버튼·활성) | `bg-blue-600` / hover `bg-blue-700` | `dark:bg-blue-500` / hover `dark:bg-blue-600` |
| 링크·강조 텍스트 | `text-blue-600` | `dark:text-blue-400` |
| 배지 (총 개수) | `bg-blue-50 text-blue-600` | `dark:bg-blue-950/50 dark:text-blue-300` |
| 성공 (저장됨) | `text-emerald-600` | `dark:text-emerald-400` |
| 오류 | `text-red-500` | `dark:text-red-400` |
| 포커스 링 | `focus:ring-2 focus:ring-blue-500` | 동일 |

- Clerk 테마 주 색상: `#2563EB` (`app/layout.js`의 `appearance.variables.colorPrimary`)
- **카테고리 색상**: DB `categories.color`의 HEX(`#RRGGBB`)를 인라인 스타일로 적용. 색상이 없으면 `#94A3B8` 폴백
  - 필터 탭: `backgroundColor: {color}20`, `color: {color}` (투명도 약 12%)
  - 카드 배지: `backgroundColor: {color}20`, `color: {color}` (필터 탭과 동일)

## 타이포그래피

폰트: Geist Sans (`next/font/google` → `--font-geist-sans`), 한글은 시스템 폴백. 본문은 `antialiased`.

| 용도 | 클래스 |
|------|--------|
| 페이지 제목 (대시보드) | `text-2xl font-bold text-gray-900` |
| 헤더 앱 이름 | `text-lg font-semibold text-gray-900` |
| 모달 제목 | `text-base font-semibold text-gray-900` |
| 카드 제목 | `text-lg font-semibold leading-snug tracking-tight line-clamp-2` |
| 카드 요약 | `text-sm text-gray-600 leading-relaxed line-clamp-3` (다크 `dark:text-gray-300`) |
| 카테고리 배지 (카드) | `text-xs font-medium` |
| 출처·날짜·액션 (카드) | `text-xs` (출처는 `font-medium text-gray-700`, 날짜는 `tabular-nums`, 액션은 `font-medium`) |
| 버튼·입력·탭 | `text-sm font-medium` (입력은 `font-medium` 없음) |
| 폼 레이블·푸터·빈 상태 보조 | `text-xs` |

---

## 레이아웃

사이드바 없이 **상단 헤더 + 메인 + 하단 푸터**의 단일 컬럼 구조 (`app/(main)/layout.js`).

```
┌──────────────────────────────────────────┐
│ Header   앱 이름        [테마 토글] [UserButton] │  border-b
├──────────────────────────────────────────┤
│ main  container mx-auto max-w-7xl px-4 py-6 │
│   제목 + 총 개수 배지            [뉴스 가져오기] │
│   카테고리 필터               [키워드 검색]   │
│   뉴스 카드 그리드                            │
│   페이지네이션                               │
├──────────────────────────────────────────┤
│ Footer                                    │  border-t
└──────────────────────────────────────────┘
```

- `body`: `min-h-full flex flex-col bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100`
- `main`: `flex-1 container mx-auto px-4 py-6 max-w-7xl` (푸터를 하단에 고정)
- 섹션 간 여백은 `mb-6`
- 인증 페이지(`/sign-in`, `/sign-up`): `flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-50 px-4` 중앙에 제목 + Clerk 컴포넌트

---

## 컴포넌트

### 헤더 (`components/layout/Header.js`)

```
bg-white border-b border-gray-200 px-4 py-3 dark:bg-gray-900 dark:border-gray-800
```

내부는 `container mx-auto max-w-7xl flex items-center justify-between`. 좌측 앱 이름, 우측 `flex items-center gap-3` 안에 테마 토글 → Clerk `<UserButton />`.

### 테마 토글 (`components/layout/ThemeToggle.js`)

```
flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600
hover:bg-gray-50 hover:text-gray-900 transition-colors
focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100
```

라이트 모드에서는 달 아이콘, 다크 모드에서는 해 아이콘(18px). 클릭할 때마다 전환하며 `aria-label`/`title`은 `다크 모드로 전환`/`라이트 모드로 전환`.

### 푸터 (`components/layout/Footer.js`)

`border-t border-gray-200 bg-white mt-auto`, 내부 `px-4 py-4`, 텍스트 `text-center text-xs text-gray-400`.

### 페이지 제목 영역 (`dashboard/page.js`)

`flex items-center justify-between mb-6` — 좌측: 제목 + 총 개수 배지, 우측: 뉴스 가져오기 버튼.

총 개수 배지: `px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300` (`총 N개의 뉴스`, 로딩 전에는 숨김)

### 뉴스 가져오기 버튼 (`FetchNewsButton`)

```
flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
bg-blue-600 text-white hover:bg-blue-700 transition-colors
disabled:opacity-50 disabled:cursor-not-allowed
dark:bg-blue-500 dark:hover:bg-blue-600
```

로딩 중: 문구 `가져오는 중...` + `disabled`.

### 카테고리 필터 (`CategoryFilter`)

**뉴스 카드 목록 바로 위**에 표시한다. 순서는 `전체` 탭 → 카테고리 탭들 → **카테고리 추가 버튼(항상 맨 끝)**이다.

컨테이너: `flex items-center gap-2 flex-wrap`

| 탭 | 클래스 |
|----|--------|
| 공통 | `px-4 py-1.5 rounded-full text-sm font-medium transition-colors` |
| 전체 (선택) | `bg-blue-600 text-white dark:bg-blue-500` |
| 전체 (비선택) | `bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700` |
| 카테고리 | 인라인 `backgroundColor: {color}20; color: {color}` |
| 카테고리 (선택) | 위에 `ring-2 ring-offset-1` 추가 (ring 색은 `currentColor` = 카테고리 색) |

**카테고리 추가 버튼** (목록 맨 끝):

```
flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium
text-gray-400 border border-dashed border-gray-300
hover:text-blue-600 hover:border-blue-400 transition-colors
dark:text-gray-500 dark:border-gray-700 dark:hover:text-blue-400 dark:hover:border-blue-500
```

`+` 아이콘(14px) + `카테고리 추가`.

### 키워드 검색 (`KeywordSearch`)

카테고리 바와 같은 행 우측에 배치 (`flex items-center justify-between gap-4 mb-6`).

- 입력: `w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100 dark:placeholder-gray-500`
- 래퍼: `relative flex-1 max-w-md`, 좌측 돋보기 아이콘(`w-4 h-4 text-gray-400`, `pointer-events-none`), 값이 있을 때만 우측 X 버튼(`aria-label="검색어 초기화"`)
- 검색 버튼: 주 색상 버튼 (`px-4 py-2 text-sm font-medium rounded-lg`). Enter 키로도 검색

### 뉴스 그리드·카드 (`NewsGrid`, `NewsCard`)

```
grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5
```

카드 구조:

```
┌──────────────────────────────┐
│ [썸네일 - 있을 때만]      [✕]  │  aspect-video object-cover / 삭제 버튼 (hover 시)
│ [카테고리]                     │  메타 (상단, 있을 때만)
│ 제목 (최대 2줄)                │  ┐ flex-1 묶음
│ 요약 (최대 3줄)                │  ┘
│ ───────────────────────────  │  border-t pt-3 mt-auto
│ 출처 · 날짜   원문 보기     뉴스저장 │
└──────────────────────────────┘
```

- 카드: `group relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700 dark:hover:shadow-black/40`
- 카테고리 액센트 바: 카드 왼쪽 가장자리 `absolute inset-y-0 left-0 w-1`, 카테고리 색(없으면 `#94A3B8`) 인라인, 평소 `scale-y-50` → hover `group-hover:scale-y-100`로 전체 높이까지 확장 (`transition-transform duration-300`)
- hover 효과: 그림자 강화 + 경계선 미세 강조 + 제목 색을 `text-blue-600`(다크 `text-blue-400`)으로 전환 + 액센트 바 확장 (`group-hover:`). 카드 자체의 이동·확대는 쓰지 않는다
- 본문 간격: 카테고리 · 제목/요약 묶음 · 하단 메타 사이 `gap-4`, 제목·요약 사이 `gap-2`
- 본문: `flex flex-1 flex-col gap-4 p-5` — 상단 배지 · 제목/요약 묶음 · 하단 메타 사이 간격은 `gap-4`
- 카테고리 배지: `rounded-full px-2.5 py-0.5 text-xs font-medium` + 카테고리 색 인라인 (카테고리가 없으면 배지 자체를 렌더링하지 않는다)
- 출처: `text-xs font-medium text-gray-700 dark:text-gray-300` (날짜와 `·` 구분자로 한 줄에 묶음, 출처 줄은 `truncate`)
- 제목: `translatedTitle ?? originalTitle`. 요약은 `translatedSummary ?? originalSummary`가 있을 때만 표시 (원문 요약은 번역 전 임시 폴백)
- 날짜: `toLocaleDateString('ko-KR', { year, month: 'long', day })`, `tabular-nums`
- **삭제 버튼**: 우상단 `absolute top-3 right-3 h-7 w-7 rounded-full`, 평소 `opacity-0` → `group-hover:opacity-100` / `focus-visible:opacity-100`, 터치 기기는 항상 표시, 버튼 hover 시 붉은 톤. `aria-label="기사 삭제"`
- **원문 보기**: `target="_blank" rel="noopener noreferrer"`, `text-xs font-medium text-blue-600 hover:underline`
- **뉴스저장 버튼** 상태:

  | 상태 | 표시 | 스타일 |
  |------|------|--------|
  | 기본 | `뉴스저장` | `text-gray-500 hover:text-gray-900` |
  | 실패 | `다시 저장` (title에 오류 메시지) | `text-red-500` |
  | 저장 중 | `저장 중…` | `text-gray-300 cursor-not-allowed` |
  | 저장됨 | 체크 아이콘 + `저장됨` | `text-emerald-600 cursor-default` |

### 로딩 스켈레톤

`NewsCardSkeleton` — 카드와 같은 외형(`rounded-xl border shadow-sm`)에 `animate-pulse`, 블록은 `bg-gray-200`(강조)/`bg-gray-100`(약함), 다크 `dark:bg-gray-700`/`dark:bg-gray-800`. 개수는 이전 기사 수(최대 6, 기본 6). 그리드에 `aria-busy`, `aria-live="polite"`, 각 스켈레톤에 `role="status"` 부여.

### 빈 상태

```html
<div class="flex flex-col items-center justify-center py-20 text-center">
  <div class="text-gray-300 dark:text-gray-700 text-5xl mb-4">📭</div>
  <p class="text-gray-500 dark:text-gray-400 text-sm">아직 수집된 뉴스가 없습니다.</p>
  <p class="text-gray-400 dark:text-gray-500 text-xs mt-1">위의 버튼을 눌러 뉴스를 가져오세요.</p>
</div>
```

로딩 중이 아니고 기사가 0건일 때만 표시.

### 페이지네이션

그리드 아래 `flex items-center justify-center gap-2 mt-8`, `totalPages > 1`일 때만 표시. `처음 · 이전 · 번호(현재±2, 양끝 포함, 생략은 …) · 다음 · 끝`.

- 보조 버튼: `px-3 py-1.5 rounded-lg text-sm border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800`
- 현재 페이지: `bg-blue-600 text-white dark:bg-blue-500` + `aria-current="page"`
- 로딩 중에는 전부 `disabled` (표시는 유지)

### 카테고리 추가 모달 (`CategoryManager`)

- 딤 배경: `fixed inset-0 bg-black/40 z-40 flex items-center justify-center dark:bg-black/70` (클릭 시 닫힘)
- 패널: `bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm z-50 dark:bg-gray-900 dark:border dark:border-gray-800` (클릭 전파 차단)
- 폼: `flex flex-col gap-3`, 레이블 `text-xs text-gray-500 mb-1 block`
- 입력 공통: `w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 dark:placeholder-gray-500`
- 필드: 이름(입력 시 슬러그 자동 생성), 슬러그, 색상(`<input type="color">` `w-9 h-9` + HEX 값 표시)
- 오류 메시지: `text-xs text-red-500`
- 버튼 행: `flex justify-end gap-2 mt-2`
  - 취소: `px-4 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50`
  - 저장: `px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed` (로딩 중 `저장 중...`)

---

## 공통 패턴

| 항목 | 규칙 |
|------|------|
| 버튼 모서리 | 일반 버튼·입력 `rounded-lg`, 탭·배지 `rounded-full`, 카드 `rounded-xl`(12px), 모달 `rounded-2xl` |
| 전환 | 색상 변화 `transition-colors`, 카드 그림자 `transition-shadow` |
| 비활성 | `disabled:opacity-50 disabled:cursor-not-allowed` (보조 버튼은 `opacity-40`) |
| 섹션 간격 | `mb-6` |
| 카드 그리드 간격 | `gap-5` |
| 카드 내부 패딩·간격 | `p-5`, `gap-4` (제목·요약 묶음은 `gap-2`) |
| 인라인 요소 간격 | `gap-2` (카드 하단 액션은 `gap-3`) |
| 접근성 | 아이콘 전용 버튼에 `aria-label`/`title`, 로딩 영역 `aria-busy`, 현재 페이지 `aria-current` |

## 반응형 중단점

| 중단점 | 동작 |
|--------|------|
| 기본 (모바일) | 카드 1열(세로로 한 장씩). 제목 행은 세로 배치, 페이지네이션은 `flex-wrap` + `처음`/`끝` 숨김 |
| `sm:` (640px+) | 카드 2열. 제목 행 가로 배치, 페이지네이션 `처음`/`끝` 표시 |
| `md:` (768px+) | 카테고리 필터와 키워드 검색이 한 줄에 나란히 (모바일은 세로) |
| `lg:` (1024px+) | 카드 3열 |

- 콘텐츠 최대 너비는 `max-w-7xl`로 고정하고 좌우 패딩은 `px-4`
- 터치 기기(hover 없음)에서는 카드 삭제 버튼을 항상 표시한다: `[@media(hover:none)]:opacity-100`
