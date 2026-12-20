import { NextResponse } from 'next/server';
import { inArray, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import { articles } from '@/lib/db/schema';
import { fetchAllFeeds } from '@/lib/rss/parser';
import { requireAdmin } from '@/lib/auth';

// POST /api/news/fetch - 지난 24시간 RSS 수집 → DB 저장 (번역·카테고리는 별도 처리)
export async function POST() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    // RSS 피드 수집 (최근 24시간)
    const feedArticles = await fetchAllFeeds(24);

    if (feedArticles.length === 0) {
      return NextResponse.json({ saved: 0, skipped: 0 });
    }

    // 후보 guid·URL로 조회하여 중복 제거 (둘 중 하나라도 있으면 제외)
    const existing = await db
      .select({ guid: articles.guid, sourceUrl: articles.sourceUrl })
      .from(articles)
      .where(
        or(
          inArray(
            articles.guid,
            feedArticles.map((a) => a.guid)
          ),
          inArray(
            articles.sourceUrl,
            feedArticles.map((a) => a.sourceUrl)
          )
        )
      );
    const existingGuids = new Set(existing.map((r) => r.guid));
    const existingUrls = new Set(existing.map((r) => r.sourceUrl));
    const newArticles = feedArticles.filter(
      (a) => !existingGuids.has(a.guid) && !existingUrls.has(a.sourceUrl)
    );

    if (newArticles.length === 0) {
      return NextResponse.json({ saved: 0, skipped: feedArticles.length });
    }

    // DB 저장 (guid 충돌 시 무시)
    const inserted = await db
      .insert(articles)
      .values(newArticles)
      .onConflictDoNothing()
      .returning({ id: articles.id });

    return NextResponse.json({
      saved: inserted.length,
      skipped: feedArticles.length - inserted.length,
    });
  } catch (error) {
    console.error('뉴스 수집 실패:', error);
    return NextResponse.json(
      { error: '뉴스를 가져오지 못했습니다.' },
      { status: 500 }
    );
  }
}
