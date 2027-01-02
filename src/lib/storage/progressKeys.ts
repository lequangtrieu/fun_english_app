import type { GradeId, StudentProgress } from '@/types/schema';

type UnitProgressEntry = StudentProgress['unitProgress'][string];

const GRADE_PREFIX_RE = /^(e[1-5])[-:]/i;

export function makeUnitProgressKey(grade: GradeId, unitSlug: string): string {
  if (unitSlug.includes(':')) return unitSlug;
  return `${grade}:${unitSlug}`;
}

export function inferGradeFromId(id: string, fallback: GradeId = 'e5'): GradeId {
  const m = id.match(GRADE_PREFIX_RE);
  if (m) return m[1].toLowerCase() as GradeId;
  return fallback;
}

export function getUnitProgress(
  progress: StudentProgress,
  grade: GradeId,
  unitSlug: string
): UnitProgressEntry | undefined {
  const key = makeUnitProgressKey(grade, unitSlug);
  if (progress.unitProgress[key]) {
    return progress.unitProgress[key];
  }
  // Safe fallback for unmigrated E5 legacy keys (unit-01..unit-20)
  if (grade === 'e5' && progress.unitProgress[unitSlug]) {
    return progress.unitProgress[unitSlug];
  }
  return undefined;
}

function mergeUnitProgress(a: UnitProgressEntry, b: UnitProgressEntry): UnitProgressEntry {
  const stars = Math.max(a.starsEarned, b.starsEarned) as 0 | 1 | 2 | 3;
  const completedAt =
    a.completedAt && b.completedAt
      ? a.completedAt > b.completedAt
        ? a.completedAt
        : b.completedAt
      : a.completedAt ?? b.completedAt;
  return {
    vocabDone: a.vocabDone || b.vocabDone,
    patternsDone: a.patternsDone || b.patternsDone,
    phonicsDone: a.phonicsDone || b.phonicsDone,
    practiceBestScore: Math.max(a.practiceBestScore, b.practiceBestScore),
    starsEarned: stars,
    completedAt,
  };
}

/**
 * Zero data-loss migration for existing E5 students:
 * - Moves bare `unit-XX` keys in `unitProgress` to `e5:unit-XX`.
 * - Backfills `grade` on `mistakesBank` and `examHistory` entries.
 */
export function migrateLegacyProgress(progress: StudentProgress): {
  progress: StudentProgress;
  migrated: boolean;
} {
  let migrated = false;
  const nextUnits: Record<string, UnitProgressEntry> = {};

  for (const [rawKey, entry] of Object.entries(progress.unitProgress)) {
    const normalizedKey = rawKey.includes(':') ? rawKey : `e5:${rawKey}`;
    if (normalizedKey !== rawKey) {
      migrated = true;
    }
    if (nextUnits[normalizedKey]) {
      nextUnits[normalizedKey] = mergeUnitProgress(nextUnits[normalizedKey], entry);
    } else {
      nextUnits[normalizedKey] = entry;
    }
  }

  const nextMistakes = progress.mistakesBank.map((m) => {
    if (m.grade) return m;
    migrated = true;
    return { ...m, grade: inferGradeFromId(m.questionId, 'e5') };
  });

  const nextExamHistory = progress.examHistory.map((h) => {
    if (h.grade) return h;
    migrated = true;
    return { ...h, grade: inferGradeFromId(h.examId, 'e5') };
  });

  if (!migrated) {
    return { progress, migrated: false };
  }

  return {
    migrated: true,
    progress: {
      ...progress,
      unitProgress: nextUnits,
      mistakesBank: nextMistakes,
      examHistory: nextExamHistory,
    },
  };
}
