> 💬 **궁금한 점이 있으신가요?**
> 이 저장소는 [Discussions](https://github.com/funnycom/doit-claude-code/discussions)에서 독자님들과 소통하고 있어요.
> - 📢 [알립니다](https://github.com/funnycom/doit-claude-code/discussions/categories/announcements) — 책 관련 공지사항 및 정정 안내
> - 💬 [질문/답변](https://github.com/funnycom/doit-claude-code/discussions/categories/q-a) — 책 내용이나 코드가 막힐 때
> - 🎉 [자랑해요](https://github.com/funnycom/doit-claude-code/discussions/categories/show-and-tell) — 클로드 코드로 만든 나만의 앱 소개
>
> 📚 책에서 사용한 프롬프트는 [Wiki](https://github.com/funnycom/doit-claude-code/wiki)에서 장별로 확인하실 수 있어요.
>
> 📝 오탈자나 책 내용 오류는 [Issues](https://github.com/funnycom/doit-claude-code/issues)로 제보해 주세요!

---

# AI 뉴스 수집기

해외 AI 뉴스를 RSS로 수집하고, Claude API로 한국어 번역·요약·카테고리 분류를 거쳐 카드로 보여주는 웹 애플리케이션입니다. 중요한 기사는 Notion 데이터베이스에 저장할 수 있습니다.

## 주요 기능

- **뉴스 수집**: TechCrunch AI, The Verge AI, MIT Technology Review AI의 RSS 피드에서 최근 24시간 기사를 병렬 수집
- **번역·요약**: 영문 제목을 번역하고 본문을 3~4문장의 한국어로 요약
- **카테고리 자동 분류**: 기존 카테고리에 맞는 것이 없으면 Claude가 새 카테고리를 생성
- **탐색**: 카테고리 필터, 키워드 검색, 페이지네이션 (한 페이지에 6건)
- **Notion 저장**: 뉴스 카드의 `뉴스저장` 버튼으로 아카이빙
- **중복 방지**: RSS guid와 정규화한 원문 URL 기준
- **반응형·다크 모드**: 다크 모드는 시스템 설정을 따름

## 기술 스택

| 구분 | 기술 |
|------|------|
| 프레임워크 | Next.js 16 (App Router), React 19 |
| 언어 | JavaScript |
| 스타일링 | Tailwind CSS v4 |
| 인증 | Clerk |
| 데이터베이스 | Neon (PostgreSQL) + Drizzle ORM |
| AI 처리 | Claude API (`@anthropic-ai/sdk`, 모델 `claude-sonnet-5-6`) |
| RSS 파싱 | rss-parser |
| 외부 저장 | Notion API |

## 시작하기

### 준비물

- Node.js 20.9 이상
- [Clerk](https://clerk.com) 애플리케이션
- [Neon](https://neon.tech) PostgreSQL 데이터베이스
- [Anthropic API 키](https://console.anthropic.com)
- (선택) Notion 통합(Integration) 토큰과 데이터베이스

### 1. 패키지 설치

```bash
npm install
```

### 2. 환경변수 설정

프로젝트 루트에 `.env.local` 파일을 만들고 값을 채워주세요.

```env
# Clerk 인증
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# Neon PostgreSQL
DATABASE_URL=

# Claude API
ANTHROPIC_API_KEY=

# Notion (선택)
NOTION_API_TOKEN=
NOTION_DATABASE_ID=

# 관리자 Clerk userId (쉼표로 여러 개)
ADMIN_USER_IDS=
```

> **`ADMIN_USER_IDS`를 꼭 설정하세요.** 뉴스 가져오기, 삭제, 카테고리 변경, Notion 저장은 여기에 등록된 사용자만 할 수 있습니다. 비어 있으면 모든 쓰기 요청이 403으로 거절됩니다. userId(`user_...`)는 앱에 가입한 뒤 Clerk 대시보드의 Users에서 확인할 수 있습니다.

### 3. DB 마이그레이션

마이그레이션 파일은 `drizzle/`에 포함되어 있으므로 적용만 하면 됩니다.

```bash
npx drizzle-kit migrate
```

기본 카테고리 seed는 없습니다. 카테고리는 기사 처리 중에 자동으로 생성되거나 화면에서 직접 추가합니다.

### 4. 개발 서버 실행

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000)에 접속해 로그인한 뒤 `뉴스 가져오기`를 누르면, 영어 원문이 먼저 표시되고 번역이 끝나면 한국어로 바뀝니다.

같은 Wi-Fi의 다른 기기에서 접속하려면 `next.config.mjs`의 `allowedDevOrigins`를 개발 PC의 IP로 바꿔주세요.

### Notion 데이터베이스 설정 (선택)

아래 속성을 가진 데이터베이스를 만들고, 해당 데이터베이스에 통합(Integration)을 연결하세요. 속성 이름은 정확히 일치해야 합니다.

| 속성 이름 | 유형 |
|-----------|------|
| 제목 | 제목(Title) |
| 출처 | 텍스트 |
| 요약 | 텍스트 |
| 날짜 | 날짜 |
| 카테고리 | 텍스트 |

## 동작 방식

```
RSS 피드 ──▶ POST /api/news/fetch ──▶ DB에 원문 저장
                                          │
             POST /api/news/process ◀─────┘
                 Claude API로 번역·요약·분류 (5건씩 병렬)
                                          │
                                          ▼
                              대시보드 카드 ──▶ Notion 저장
```

- 처리에 실패한 기사는 원문 상태로 남고, 다음 처리 때 다시 시도합니다.
- 이미 번역된 기사는 Claude를 다시 호출하지 않습니다.
- 삭제한 기사가 아직 24시간 이내이고 피드에 남아 있으면 다음 수집 때 다시 들어올 수 있습니다.

## API

| 메서드 | 경로 | 설명 | 권한 |
|--------|------|------|------|
| GET | `/api/news` | 뉴스 목록 (`categoryId`, `keyword`, `page`) | 로그인 |
| GET | `/api/news/count` | 전체 뉴스 개수 | 로그인 |
| POST | `/api/news/fetch` | RSS 수집 후 원문 저장 | 관리자 |
| POST | `/api/news/process` | 미처리 기사 번역·요약·분류 | 관리자 |
| DELETE | `/api/news/[id]` | 기사 삭제 | 관리자 |
| GET | `/api/categories` | 카테고리 목록 | 없음 |
| POST | `/api/categories` | 카테고리 추가 | 관리자 |
| PUT | `/api/categories/[id]` | 카테고리 수정 | 관리자 |
| DELETE | `/api/categories/[id]` | 카테고리 삭제 | 관리자 |
| POST | `/api/notion` | 기사를 Notion에 저장 (`articleId`) | 관리자 |

## 프로젝트 구조

```
ai-news-collector/
├── app/
│   ├── (auth)/          # 로그인·회원가입 페이지
│   ├── (main)/          # 대시보드
│   └── api/             # API 라우트
├── components/
│   ├── news/            # 뉴스 카드, 그리드, 수집 버튼, 검색
│   ├── category/        # 카테고리 필터, 추가 모달
│   └── layout/          # 헤더, 푸터
├── lib/
│   ├── db/              # DB 연결, 스키마
│   ├── rss/             # RSS 파싱
│   ├── claude/          # 번역·요약·분류
│   ├── notion/          # MCP 연동용 (미구현, 현재 사용하지 않음)
│   └── auth.js          # 관리자 인증
├── drizzle/             # 마이그레이션 SQL
└── middleware.js        # /dashboard 접근 보호
```

## 개발 명령어

```bash
npm run dev               # 개발 서버
npm run build             # 프로덕션 빌드
npm run start             # 프로덕션 서버
npm run lint              # ESLint
npx drizzle-kit generate  # 스키마 변경 후 마이그레이션 생성
npx drizzle-kit studio    # DB 브라우저
```

## 문서

- [PRD.md](PRD.md): 제품 요구사항 (실제 구현과 다른 부분은 코드 기준)
- [ui.md](ui.md): UI 가이드
- [CLAUDE.md](CLAUDE.md): Claude Code 작업 지침

## 사용한 플러그인

- Frontend Design: UI 디자인 품질 향상
- commit-commands: 깃 워크플로우 자동화
