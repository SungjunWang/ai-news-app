'use client';

import { useState } from 'react';

// 개별 뉴스 카드 컴포넌트
export default function NewsCard({ article, category, onDelete }) {
  const [saved, setSaved] = useState(!!article.notionPageId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/news/${article.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDelete?.(article.id);
      } else {
        const data = await res.json().catch(() => ({}));
        setDeleteError(data.error ?? '삭제에 실패했습니다.');
      }
    } catch {
      setDeleteError('삭제 요청 중 오류가 발생했습니다.');
    } finally {
      setDeleting(false);
    }
  }

  const dateLabel = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const accentColor = category?.color ?? '#94A3B8';

  async function handleSaveToNotion() {
    if (saved || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/notion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article.id }),
      });
      if (res.ok) {
        // 저장 완료(또는 이미 저장됨) → '저장됨' 상태로 전환
        setSaved(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setSaveError(data.error ?? '저장에 실패했습니다.');
      }
    } catch {
      setSaveError('저장 요청 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700 dark:hover:shadow-black/40">
      {/* 카테고리 색 액센트 바: 평소 세로 절반 높이, hover 시 카드 전체 높이로 확장 */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 origin-center scale-y-50 transition-transform duration-300 ease-out group-hover:scale-y-100"
        style={{ backgroundColor: accentColor }}
      />

      {/* 삭제 버튼: 카드 hover/포커스 시에만 표시 */}
      <button
        onClick={handleDelete}
        disabled={deleting}
        className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-400 opacity-0 shadow-sm transition-opacity [@media(hover:none)]:opacity-100 hover:bg-red-50 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-gray-800/90 dark:text-gray-500 dark:hover:bg-red-950 dark:hover:text-red-400"
        title="삭제"
        aria-label="기사 삭제"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* 썸네일 */}
      {/* 로드 실패 시 영역 자체를 제거 (alt 텍스트가 제목으로 중복 노출되는 것을 방지) */}
      {article.imageUrl && !imageFailed && (
        <img
          src={article.imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="aspect-video w-full bg-gray-100 object-cover dark:bg-gray-800"
        />
      )}

      {/* 본문 */}
      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* 카테고리 배지 */}
        {category && (
          <div>
            <span
              className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                color: accentColor,
                backgroundColor: `${accentColor}20`,
              }}
            >
              {category.name}
            </span>
          </div>
        )}

        {/* 제목 + 요약: 카드의 주 콘텐츠 (남는 높이를 채워 하단 메타를 아래로 밀어냄) */}
        <div className="flex flex-1 flex-col gap-2">
          <h2 className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-gray-900 transition-colors group-hover:text-blue-600 dark:text-gray-100 dark:group-hover:text-blue-400">
            {article.translatedTitle ?? article.originalTitle}
          </h2>

          {(article.translatedSummary ?? article.originalSummary) && (
            <p className="line-clamp-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {article.translatedSummary ?? article.originalSummary}
            </p>
          )}
        </div>

        {/* 삭제 실패 안내 */}
        {deleteError && (
          <p role="alert" className="text-xs text-red-500 dark:text-red-400">
            {deleteError}
          </p>
        )}

        {/* 하단: 출처 · 날짜 + 액션 */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            {article.sourceName && (
              <span className="truncate font-medium text-gray-700 dark:text-gray-300">
                {article.sourceName}
              </span>
            )}
            {article.sourceName && dateLabel && (
              <span
                aria-hidden="true"
                className="text-gray-300 dark:text-gray-600"
              >
                ·
              </span>
            )}
            {dateLabel && (
              <time className="shrink-0 tabular-nums">{dateLabel}</time>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {article.sourceUrl && (
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                원문 보기
              </a>
            )}
            <button
              onClick={handleSaveToNotion}
              disabled={saved || saving}
              className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                saved
                  ? 'cursor-default text-emerald-600 dark:text-emerald-400'
                  : saving
                    ? 'cursor-not-allowed text-gray-300 dark:text-gray-600'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }`}
              title={
                saved
                  ? 'Notion에 저장됨'
                  : (saveError ?? 'Notion DB에 뉴스 저장')
              }
            >
              {saved ? (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  저장됨
                </>
              ) : saving ? (
                '저장 중…'
              ) : saveError ? (
                <span className="text-red-500 dark:text-red-400">
                  다시 저장
                </span>
              ) : (
                '뉴스저장'
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
