'use client';

import { create } from 'zustand';
import { createDefaultProgress, type StudentProgress } from '@/types/schema';
import { progressRepository } from './LocalProgressRepository';
import { audioManager } from '@/lib/audio/AudioManager';

interface ProgressState {
  progress: StudentProgress;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  updateProfile: (displayName: string, className: string) => void;
  toggleSfx: () => void;
  markVocabStatus: (vocabId: string, status: 'learning' | 'mastered') => void;
  recordUnitStation: (unitId: string, station: 'vocabDone' | 'patternsDone' | 'phonicsDone') => void;
  recordPracticeResult: (unitId: string, tier: 'standard' | 'advance', scorePercent: number) => 1 | 2 | 3;
  recordMistake: (questionId: string, unitId: string) => void;
  resolveMistake: (questionId: string) => void;
  recordExamAttempt: (attempt: {
    examId: string;
    score: number;
    durationSeconds: number;
    scoreBySkill: { listening: number; reading: number; writing: number };
    weakUnits: string[];
  }) => void;
  resetAll: () => Promise<void>;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function withUpdatedStreak(progress: StudentProgress): StudentProgress['gamification'] {
  const today = getTodayIso();
  const prev = progress.gamification.lastActiveDate;
  if (prev === today) {
    return progress.gamification;
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = prev === yesterday ? progress.gamification.streakDays + 1 : 1;
  return {
    ...progress.gamification,
    streakDays: nextStreak,
    lastActiveDate: today,
  };
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: createDefaultProgress(),
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    const loaded = await progressRepository.load();
    audioManager.setSfxEnabled(loaded.preferences.sfxEnabled);
    set({ progress: loaded, hydrated: true });
  },

  updateProfile: (displayName, className) => {
    const next: StudentProgress = {
      ...get().progress,
      profile: {
        ...get().progress.profile,
        displayName: displayName.trim(),
        className: className.trim(),
      },
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  toggleSfx: () => {
    const enabled = !get().progress.preferences.sfxEnabled;
    audioManager.setSfxEnabled(enabled);
    const next: StudentProgress = {
      ...get().progress,
      preferences: { ...get().progress.preferences, sfxEnabled: enabled },
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  markVocabStatus: (vocabId, status) => {
    const current = get().progress;
    const prev = current.vocabMastery[vocabId];
    const now = new Date().toISOString();
    const isNewlyMastered = status === 'mastered' && prev?.status !== 'mastered';

    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        xp: current.gamification.xp + (isNewlyMastered ? 10 : 2),
      },
      vocabMastery: {
        ...current.vocabMastery,
        [vocabId]: {
          status,
          correctCount: (prev?.correctCount ?? 0) + (status === 'mastered' ? 1 : 0),
          wrongCount: (prev?.wrongCount ?? 0) + (status === 'learning' ? 1 : 0),
          lastReviewedAt: now,
        },
      },
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  recordUnitStation: (unitId, station) => {
    const current = get().progress;
    const prevUnit = current.unitProgress[unitId] ?? {
      vocabDone: false,
      patternsDone: false,
      phonicsDone: false,
      practiceBestScore: 0,
      starsEarned: 0 as const,
    };
    const updatedUnit = { ...prevUnit, [station]: true };
    const nextStars =
      updatedUnit.practiceBestScore >= 90
        ? (3 as const)
        : updatedUnit.practiceBestScore >= 70
          ? (2 as const)
          : updatedUnit.vocabDone && updatedUnit.patternsDone
            ? (1 as const)
            : updatedUnit.starsEarned;
    const starDiff = Math.max(0, nextStars - prevUnit.starsEarned);

    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        totalStars: current.gamification.totalStars + starDiff,
        xp: current.gamification.xp + 20,
      },
      unitProgress: {
        ...current.unitProgress,
        [unitId]: {
          ...updatedUnit,
          starsEarned: nextStars,
        },
      },
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  recordPracticeResult: (unitId, tier, scorePercent) => {
    const current = get().progress;
    const prevUnit = current.unitProgress[unitId] ?? {
      vocabDone: false,
      patternsDone: false,
      phonicsDone: false,
      practiceBestScore: 0,
      starsEarned: 0 as const,
    };
    const rounded = Math.max(0, Math.min(100, Math.round(scorePercent)));
    const bestScore = Math.max(prevUnit.practiceBestScore, rounded);
    const sessionStars: 1 | 2 | 3 =
      rounded >= 90 || (tier === 'advance' && rounded >= 80)
        ? 3
        : rounded >= 70
          ? 2
          : 1;
    const nextStars = Math.max(prevUnit.starsEarned, sessionStars) as 0 | 1 | 2 | 3;
    const starDiff = Math.max(0, nextStars - prevUnit.starsEarned);
    const xpGain = Math.round(25 + (rounded / 100) * 35);

    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        totalStars: current.gamification.totalStars + starDiff,
        xp: current.gamification.xp + xpGain,
      },
      unitProgress: {
        ...current.unitProgress,
        [unitId]: {
          ...prevUnit,
          practiceBestScore: bestScore,
          starsEarned: nextStars,
          completedAt: new Date().toISOString(),
        },
      },
    };
    set({ progress: next });
    void progressRepository.save(next);
    return sessionStars;
  },

  recordMistake: (questionId, unitId) => {
    const current = get().progress;
    const now = new Date().toISOString();
    const existing = current.mistakesBank.find((m) => m.questionId === questionId);
    const nextBank = existing
      ? current.mistakesBank.map((m) =>
          m.questionId === questionId
            ? { ...m, wrongCount: m.wrongCount + 1, lastWrongAt: now, resolved: false }
            : m
        )
      : [
          ...current.mistakesBank,
          { questionId, unitId, wrongCount: 1, lastWrongAt: now, resolved: false },
        ];
    const next: StudentProgress = { ...current, mistakesBank: nextBank };
    set({ progress: next });
    void progressRepository.save(next);
  },

  resolveMistake: (questionId) => {
    const current = get().progress;
    if (!current.mistakesBank.some((m) => m.questionId === questionId && !m.resolved)) {
      return;
    }
    const next: StudentProgress = {
      ...current,
      mistakesBank: current.mistakesBank.map((m) =>
        m.questionId === questionId ? { ...m, resolved: true } : m
      ),
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  recordExamAttempt: (attempt) => {
    const current = get().progress;
    const bonusStars = attempt.score >= 9 ? 3 : attempt.score >= 7 ? 2 : 1;
    const prevBest = current.examHistory
      .filter((h) => h.examId === attempt.examId)
      .reduce((max, h) => Math.max(max, h.score), -1);
    const prevStars = prevBest >= 9 ? 3 : prevBest >= 7 ? 2 : prevBest >= 0 ? 1 : 0;
    const starDiff = Math.max(0, bonusStars - prevStars);

    const newEntry = {
      attemptId: `att-${Date.now()}`,
      examId: attempt.examId,
      takenAt: new Date().toISOString(),
      score: Math.round(attempt.score * 100) / 100,
      maxScore: 10,
      durationSeconds: attempt.durationSeconds,
      scoreBySkill: {
        listening: Math.round(attempt.scoreBySkill.listening * 100) / 100,
        reading: Math.round(attempt.scoreBySkill.reading * 100) / 100,
        writing: Math.round(attempt.scoreBySkill.writing * 100) / 100,
      },
      weakUnits: attempt.weakUnits,
    };

    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        totalStars: current.gamification.totalStars + starDiff,
        xp: current.gamification.xp + Math.round(40 + attempt.score * 6),
      },
      examHistory: [newEntry, ...current.examHistory].slice(0, 30),
    };
    set({ progress: next });
    void progressRepository.save(next);
  },

  resetAll: async () => {
    const fresh = await progressRepository.reset();
    set({ progress: fresh });
  },
}));
