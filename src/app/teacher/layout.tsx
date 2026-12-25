import type { Metadata } from 'next';
import React from 'react';
import { TeacherTopBar } from '@/components/layout/TeacherTopBar';

export const metadata: Metadata = {
  title: {
    default: 'Không gian Giáo viên | FunEnglish Teacher',
    template: '%s | FunEnglish Teacher',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function TeacherLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <TeacherTopBar />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 sm:py-7">
        {children}
      </main>
    </div>
  );
}
