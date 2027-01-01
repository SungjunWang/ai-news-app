import { ClerkProvider } from '@clerk/nextjs';
import { koKR } from '@clerk/localizations';
import { Geist } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata = {
  title: 'AI 뉴스 수집기',
  description: '해외 AI 뉴스를 자동 수집하고 한국어로 번역/요약하는 웹 앱',
};

// 첫 페인트 전에 테마 클래스를 적용해 깜빡임을 막는다
// (저장된 선택이 없으면 시스템 설정을 따름)
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      localization={koKR}
      afterSignOutUrl="/sign-in"
      appearance={{
        variables: { colorPrimary: '#2563EB', borderRadius: '0.5rem' },
      }}
    >
      <html
        lang="ko"
        className={`${geistSans.variable} h-full antialiased`}
        suppressHydrationWarning
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
        <body className="min-h-full flex flex-col bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
