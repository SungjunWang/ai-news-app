'use client';

import { useState, useEffect, useRef } from 'react';

// POST 요청 후 JSON 반환, 실패하면 서버 메시지(없으면 기본 문구)로 예외 발생
async function postJson(url, fallbackMessage) {
  const res = await fetch(url, { method: 'POST' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || fallbackMessage);
  return data;
}

// 뉴스 가져오기 버튼 컴포넌트 (수집 → 번역·요약·분류)
export default function FetchNewsButton({ onFetched }) {
  const [step, setStep] = useState(null); // null | 'fetch' | 'process'
  const [error, setError] = useState('');
  const loading = step !== null;

  // 번역 중 필터·검색어가 바뀌어도 최신 조건으로 다시 조회하도록 ref에 보관
  const onFetchedRef = useRef(onFetched);
  useEffect(() => {
    onFetchedRef.current = onFetched;
  }, [onFetched]);

  async function handleClick() {
    setError('');
    try {
      setStep('fetch');
      await postJson('/api/news/fetch', '뉴스를 가져오지 못했습니다.');
      // 영어 원문을 먼저 보여줌
      onFetchedRef.current?.();

      setStep('process');
      try {
        const { failed } = await postJson(
          '/api/news/process',
          '뉴스를 번역하지 못했습니다.'
        );
        if (failed > 0) setError(`${failed}건 번역 실패`);
      } finally {
        // 도중에 실패해도 저장된 결과는 화면에 반영
        onFetchedRef.current?.();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setStep(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        onClick={handleClick}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-500 dark:hover:bg-blue-600"
      >
        {step === 'fetch'
          ? '가져오는 중...'
          : step === 'process'
            ? '번역하는 중...'
            : '뉴스 가져오기'}
      </button>
      {error && (
        <p className="text-xs text-red-500 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
