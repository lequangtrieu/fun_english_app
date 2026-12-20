import type { Metadata, Viewport } from 'next';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/nunito/500.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import { AppProviders } from '@/components/layout/AppProviders';
import { TopNav } from '@/components/layout/TopNav';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#FFFDF7',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://fun-english-app.vercel.app'),
  title: {
    default: 'FunEnglish — Tiếng Anh Tiểu học Global Success',
    template: '%s | FunEnglish',
  },
  description:
    'Webapp tự học từ vựng, mẫu câu, ôn tập học kỳ và luyện thi Tiếng Anh Tiểu học bám sát SGK Global Success & chuẩn Thông tư 27.',
  icons: {
    icon: '/icon-192.png',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'FunEnglish',
    title: 'FunEnglish — Tiếng Anh Tiểu học Global Success',
    description:
      'Học từ vựng, ghép mẫu câu, luyện trọng âm và làm đề thi thử 10 điểm chuẩn SGK Global Success — miễn phí, vào học ngay không cần tài khoản.',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'FunEnglish — Tiếng Anh Tiểu học Global Success',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'FunEnglish — Tiếng Anh Tiểu học Global Success',
    description:
      'Tự học từ vựng, mẫu câu và luyện thi thử Tiếng Anh Tiểu học bám sát SGK Global Success.',
    images: ['/icon-512.png'],
  },
  appleWebApp: {
    capable: true,
    title: 'FunEnglish',
    statusBarStyle: 'default',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#1E293B]">
        <AppProviders>
          <TopNav />
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t-2 border-[#E6ECF5] bg-white/70 py-4 text-center text-sm font-semibold text-[#64748B]">
            FunEnglish • Bám sát SGK Tiếng Anh Global Success & Thông tư 27
          </footer>
        </AppProviders>
      </body>
    </html>
  );
}
