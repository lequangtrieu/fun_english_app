import type { StudentProgress } from '@/types/schema';

/**
 * Abstract repository interface for student learning progress.
 * Phase 1–3: Implemented by LocalProgressRepository (localStorage).
 * Phase 4+: Swap/extend with SupabaseProgressRepository without touching UI components.
 */
export interface ProgressRepository {
  load(): Promise<StudentProgress>;
  save(progress: StudentProgress): Promise<void>;
  reset(): Promise<StudentProgress>;
}
