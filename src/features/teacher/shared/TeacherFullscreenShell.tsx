'use client';

import React, { useEffect } from 'react';
import { lockPageScroll } from '@/lib/ui/scrollLock';

interface TeacherFullscreenShellProps {
  isFullscreen: boolean;
  ariaLabel: string;
  lockScroll?: boolean;
  onEscape?: () => void;
  children: React.ReactNode;
}

export function TeacherFullscreenShell({
  isFullscreen,
  ariaLabel,
  lockScroll,
  onEscape,
  children,
}: TeacherFullscreenShellProps) {
  const shouldLock = lockScroll ?? isFullscreen;

  useEffect(() => {
    if (!shouldLock) return;
    const unlock = lockPageScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shouldLock, onEscape]);

  if (isFullscreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className="fixed inset-0 z-50 bg-[#FFFDF7] overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col"
      >
        {children}
      </div>
    );
  }

  return <>{children}</>;
}
