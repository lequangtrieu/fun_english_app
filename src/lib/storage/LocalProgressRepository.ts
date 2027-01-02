'use client';

import {
  createDefaultProgress,
  StudentProgressSchema,
  type StudentProgress,
} from '@/types/schema';
import type { ProgressRepository } from './ProgressRepository';
import { migrateLegacyProgress } from './progressKeys';

const STORAGE_KEY = 'funenglish_progress_v1';

export class LocalProgressRepository implements ProgressRepository {
  async load(): Promise<StudentProgress> {
    if (typeof window === 'undefined') {
      return createDefaultProgress();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw);
      const validated = StudentProgressSchema.safeParse(parsed);
      if (!validated.success) return createDefaultProgress();

      const { progress, migrated } = migrateLegacyProgress(validated.data);
      if (migrated) {
        await this.save(progress);
      }
      return progress;
    } catch {
      return createDefaultProgress();
    }
  }

  async save(progress: StudentProgress): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Handle storage quota silently
    }
  }

  async reset(): Promise<StudentProgress> {
    const fresh = createDefaultProgress();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    return fresh;
  }
}

export const progressRepository: ProgressRepository = new LocalProgressRepository();
