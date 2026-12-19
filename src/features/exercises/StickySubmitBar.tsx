'use client';

import React from 'react';
import { cn } from '@/lib/cn';

/**
 * Mobile-first sticky action bar: pinned cleanly at the bottom thumb zone on phones
 * (with iOS home-indicator safe-area padding) and sits inline on desktop.
 */
export function StickySubmitBar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 bg-[#FFFDF7]/95 backdrop-blur border-t-2 border-[#E6ECF5] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_14px_rgba(15,23,42,0.06)]',
        'sm:static sm:bg-transparent sm:backdrop-blur-none sm:border-0 sm:p-0 sm:shadow-none sm:pt-2',
        'flex items-center justify-center gap-3',
        className
      )}
    >
      {children}
    </div>
  );
}
