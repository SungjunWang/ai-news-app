# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md
@ui.md

해외 AI 뉴스를 RSS로 수집 → Claude API로 한국어 번역/3~4문장 요약/카테고리 분류 → 카드로 표시, 중요 기사는 Notion에 저장하는 웹앱. 제품 요구사항은 `PRD.md`, UI 규칙은 `ui.md` 참조.

**PRD와 코드가 다른 부분은 코드가 우선이다.** (PRD는 Next.js 15 / Verge Tech 피드 / '기타' 폴백으로 적혀 있으나 실제 구현은 아래와 같음)

## 개발 명령어

```bash
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run lint     # ESLint
```

테스트 러너는 설정돼 있지 않음. Drizzle 마이그레이션:

```bash
npx drizzle-kit generate   # lib/db/schema.js 변경 → drizzle/ 에 SQL 생성
npx drizzle-kit migrate    # DATABASE_URL 대상 DB에 적용
npx drizzle-kit studio     # DB 브라우저
```

기본 카테고리 seed 스크립트는 없음 (카테고리는 Claude가 기사 처리 중 자동 생성하거나 UI에서 추가).

## 코딩 컨벤션

- JavaScript만 사용 (TypeScript 아님). 카멜 케이스, 2칸 들여쓰기, 주석은 한글, 라이트 모드만 지원
- import 경로 별칭 `@/` = 프로젝트 루트 (`jsconfig.json`)
- `.claude/settings.json`의 PostToolUse 훅이 `.js` 파일 Edit/Write 후 Prettier를 자동 실행 (`.prettierrc`: 작은따옴표, 세미콜론, trailing comma es5)
- 이 Next.js(16)는 학습 데이터와 다를 수 있으므로 코드 작성 전 `node_modules/next/dist/docs/`의 관련 가이드를 확인 (`AGENTS.md`)

## 아키텍처

**Next.js 16 App Router + Clerk + Neon(Drizzle) + Claude API + Notion MCP.**

- `app/(auth)/` — Clerk 로그인/회원가입 (`[[...rest]]` catch-all)
- `app/(main)/` — 대시보드 (`middleware.js`가 `/dashboard(.*)`만 `auth.protect()`). API 라우트는 미들웨어가 막지 않으므로 각 핸들러가 직접 인증해야 함
- `app/api/` — REST 엔드포인트
- `components/` — `news/`, `category/`, `layout/` (UI 클라이언트 컴포넌트)

### 뉴스 수집 파이프라인

1. `POST /api/news/fetch`: `lib/rss/parser.js`의 `fetchAllFeeds()`(TechCrunch AI, The Verge AI 피드 병렬) → DB의 기존 guid와 비교해 신규만 추림 → `lib/claude/processor.js`의 `processArticles()` → `articles`에 `onConflictDoNothing` 삽입
2. `POST /api/news/process`: 위와 별도로, DB에 이미 있지만 `translated_title`이 비어 있는 기사만 다시 Claude로 처리
3. `GET /api/news`(필터·페이지네이션), `GET /api/news/count`, `DELETE /api/news/[id]`
4. `POST /api/notion` → `lib/notion/mcp.js`가 Notion MCP 서버로 저장하고 `articles.notion_page_id` 기록

### Claude 처리 (`lib/claude/processor.js`)

- 기사당 1회 호출, JSON(`translatedTitle`, `translatedSummary`, `category`)으로 응답받아 본문에서 `{...}`를 정규식으로 추출
- 5개씩 배치 `Promise.all`. 개별 기사 실패는 `null`로 걸러 DB에 저장하지 않음 → guid가 남지 않아 다음 수집 때 자동 재시도
- **카테고리는 PRD의 '기타' 폴백이 아니라 자동 생성 방식**: 프롬프트에 현재 카테고리 목록을 주고, 맞는 게 없을 때만 Claude가 새 이름을 지으면 `findOrCreateCategory`가 `categories`에 새 행(슬러그·팔레트 색상 자동)을 만든다. 배치 간 `cache.list`를 공유하고 slug unique 충돌은 재조회로 흡수. 이름 매칭은 공백·따옴표·구분자를 정규화한 뒤 완전 일치 → 부분 포함 순서
- 카테고리 삭제 시 해당 기사의 `category_id`는 미분류 상태로 남음

### 중복 방지

`articles.guid`에 unique 제약 + fetch 라우트의 사전 필터. 이미 처리된 기사는 Claude를 다시 호출하지 않아 API 비용을 아낌.

### 권한 모델

읽기 API(`GET /api/news`, `/api/news/count`, `/api/categories`)는 로그인만 요구.
쓰기 API(`POST /api/news/fetch`·`/process`, `DELETE /api/news/[id]`, `POST`·`PUT`·`DELETE /api/categories`, `POST /api/notion`)는 `lib/auth.js`의 `requireAdmin()`을 호출하고, 반환된 `{ response }`가 있으면 그대로 반환해야 한다. 허용 대상은 `ADMIN_USER_IDS`(쉼표 구분 Clerk userId)에 포함된 사용자뿐이며 미설정 시 모든 쓰기 요청이 403. 새 쓰기 API를 추가하면 반드시 `requireAdmin()`을 붙일 것.

## 환경변수 (.env.local)

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
DATABASE_URL=
ANTHROPIC_API_KEY=
NOTION_MCP_SERVER_URL=
NOTION_DATABASE_ID=
ADMIN_USER_IDS=       # 쓰기 API 허용 Clerk userId (쉼표로 여러 개)
```

## 개발 도구 (.claude/)

- `.mcp.json`: Neon MCP 서버 (`https://mcp.neon.tech/mcp`) 등록
- `.claude/agents/code-reviewer.md`, `.claude/skills/code-review/`: 코드 리뷰용 에이전트·스킬 (규칙은 `conventions.md`)
- `.github/workflows/claude.yml`: GitHub에서 Claude 연동

### `/news-workflow [브랜치명]`

새 기능 개발 시 브랜치 생성부터 main 병합까지 안내하는 커스텀 명령어 (정의: `.claude/commands/news-workflow.md`). 브랜치명을 생략하면 기능 설명을 받아 이름을 제안한다. 흐름: 현재 브랜치 확인(main이 아니면 경고) → 브랜치 생성 → 컨벤션 리마인드 → "완료"/"done" 입력 시 변경 파일 확인·커밋 메시지 제안·커밋·main 병합 → 요약.
