'use client';

import React, { useEffect } from 'react';
import { useProgressStore } from '@/lib/storage/useProgressStore';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const hydrate = useProgressStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Register lightweight PWA Service Worker in production (E5)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      process.env.NODE_ENV === 'production'
    ) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration error on restricted browsers
      });
    }
  }, []);

  return <>{children}</>;
}
