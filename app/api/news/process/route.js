import { NextResponse } from 'next/server';
import { and, isNull, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { articles, categories } from '@/lib/db/schema';
import { processArticles } from '@/lib/claude/processor';
import { requireAdmin } from '@/lib/auth';

// POST /api/news/process - DB의 미처리 기사 Claude로 번역/요약/카테고리 분류
export async function POST() {
  const { response } = await requireAdmin();
  if (response) return response;

  // 미처리 기사 조회 (translated_title 이 없는 기사)
  const unprocessed = await db
    .select()
    .from(articles)
    .where(and(isNull(articles.translatedTitle), isNull(articles.deletedAt)));

  if (unprocessed.length === 0) {
    return NextResponse.json({ processed: 0, failed: 0, skipped: 0 });
  }

  // 카테고리 목록 조회
  const categoryList = await db
    .select()
    .from(categories)
    .orderBy(categories.id);

  let successCount = 0;

  // 배치가 끝날 때마다 저장 (도중에 시간 초과돼도 앞선 결과는 남음)
  async function saveBatch(batch) {
    for (const article of batch) {
      // translatedTitle이 원본과 같으면 처리 실패로 간주
      const isFailed =
        article.translatedTitle === article.originalTitle &&
        !article.translatedSummary;
      if (isFailed) continue;

      try {
        await db
          .update(articles)
          .set({
            translatedTitle: article.translatedTitle,
            translatedSummary: article.translatedSummary,
            categoryId: article.categoryId,
          })
          .where(eq(articles.id, article.id));
        successCount++;
      } catch (error) {
        // 한 건의 저장 실패가 나머지 배치를 막지 않도록 함
        console.error(`기사 저장 실패 (id ${article.id}):`, error.message);
      }
    }
  }

  // Claude로 번역/요약/카테고리 분류
  await processArticles(unprocessed, categoryList, saveBatch);

  return NextResponse.json({
    processed: successCount,
    failed: unprocessed.length - successCount,
    skipped: 0,
  });
}
