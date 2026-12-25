'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { TopNav } from './TopNav';

function StudentShellInner({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const focusMode =
    FEATURE_FLAGS.student.focusModeSupport && searchParams.get('focus') === '1';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#1E293B]">
      {!focusMode && <TopNav />}
      <main className="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-5 py-4 sm:py-6">
        {children}
      </main>
      {!focusMode && (
        <footer className="border-t-2 border-[#E6ECF5] bg-white/70 py-3.5 text-center text-xs sm:text-sm font-semibold text-[#64748B]">
          FunEnglish • Tiếng Anh Tiểu học Global Success
        </footer>
      )}
    </div>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#1E293B]">
          <TopNav />
          <main className="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-5 py-4 sm:py-6">
            {children}
          </main>
        </div>
      }
    >
      <StudentShellInner>{children}</StudentShellInner>
    </Suspense>
  );
}
