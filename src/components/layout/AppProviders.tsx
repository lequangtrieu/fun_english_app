'use client';

import React, { useEffect } from 'react';
import { useProgressStore } from '@/lib/storage/useProgressStore';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const hydrate = useProgressStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return <>{children}</>;
}
