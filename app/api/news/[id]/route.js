import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { articles } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '@/lib/auth';

// DELETE /api/news/:id - 뉴스 삭제
export async function DELETE(request, { params }) {
  const { response } = await requireAdmin();
  if (response) return response;

  const { id: rawId } = await params;
  const id = parseInt(rawId);
  if (isNaN(id)) {
    return NextResponse.json({ error: '잘못된 ID입니다.' }, { status: 400 });
  }

  try {
    // 행을 지우지 않고 삭제 표시만 함 (guid·URL이 남아 재수집 차단)
    await db
      .update(articles)
      .set({ deletedAt: new Date() })
      .where(eq(articles.id, id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: '뉴스 삭제 실패' }, { status: 500 });
  }
}
