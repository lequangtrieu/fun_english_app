'use client';

import { create } from 'zustand';
import { createDefaultProgress, StudentProgressSchema, type StudentProgress } from '@/types/schema';
import { progressRepository } from './LocalProgressRepository';
import { audioManager } from '@/lib/audio/AudioManager';
import {
  AVATAR_CATALOG,
  FRAME_CATALOG,
  evaluateUnlockedBadges,
} from '@/lib/gamification/catalog';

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
  recordMiniGameWin: (game: 'memory' | 'wordpop', coinsEarned?: number) => void;
  recordSpeakingPractice: () => void;
  recordSongPlayed: () => void;
  buyOrEquipAvatar: (avatarId: string) => boolean;
  buyOrEquipFrame: (frameId: string) => boolean;
  importProgress: (rawInput: string) => { ok: boolean; message: string };
  resetAll: () => Promise<void>;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Updates daily streak with Weekend Shield protection:
 * If the student studied on Friday (or Saturday) and comes back on Monday,
 * the Weekend Shield protects the streak so kids aren't punished for weekend family trips!
 */
function withUpdatedStreak(progress: StudentProgress): StudentProgress['gamification'] {
  const todayStr = getTodayIso();
  const prevStr = progress.gamification.lastActiveDate;
  if (prevStr === todayStr) {
    return progress.gamification;
  }

  let nextStreak = 1;
  if (prevStr) {
    const prevDate = new Date(`${prevStr}T00:00:00Z`);
    const todayDate = new Date(`${todayStr}T00:00:00Z`);
    const diffDays = Math.round((todayDate.getTime() - prevDate.getTime()) / 86400000);
    const todayDow = todayDate.getUTCDay(); // 0=Sun, 1=Mon, 6=Sat

    if (diffDays === 1) {
      nextStreak = progress.gamification.streakDays + 1;
    } else if (
      progress.gamification.weekendShieldActive &&
      ((diffDays === 2 && (todayDow === 0 || todayDow === 1)) || (diffDays === 3 && todayDow === 1))
    ) {
      // Weekend Shield saved the streak across Saturday/Sunday!
      nextStreak = progress.gamification.streakDays + 1;
    }
  }

  return {
    ...progress.gamification,
    streakDays: nextStreak,
    lastActiveDate: todayStr,
  };
}

function finalizeAndSave(next: StudentProgress, set: (partial: Partial<ProgressState>) => void) {
  const badges = evaluateUnlockedBadges(next);
  const finalized: StudentProgress = {
    ...next,
    gamification: {
      ...next.gamification,
      unlockedBadges: badges,
    },
  };
  set({ progress: finalized });
  void progressRepository.save(finalized);
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: createDefaultProgress(),
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    const loaded = await progressRepository.load();
    audioManager.setSfxEnabled(loaded.preferences.sfxEnabled);
    // Re-evaluate badges cleanly on load for existing Phase 1-2 students
    const badges = evaluateUnlockedBadges(loaded);
    const hydratedProgress: StudentProgress = {
      ...loaded,
      gamification: {
        ...loaded.gamification,
        unlockedBadges: badges,
      },
    };
    set({ progress: hydratedProgress, hydrated: true });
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
    finalizeAndSave(next, set);
  },

  toggleSfx: () => {
    const enabled = !get().progress.preferences.sfxEnabled;
    audioManager.setSfxEnabled(enabled);
    const next: StudentProgress = {
      ...get().progress,
      preferences: { ...get().progress.preferences, sfxEnabled: enabled },
    };
    finalizeAndSave(next, set);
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
        rewardCoins: current.gamification.rewardCoins + (isNewlyMastered ? 3 : 0),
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
    finalizeAndSave(next, set);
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
    const isNewStation = !prevUnit[station];
    const updatedUnit = { ...prevUnit, [station]: true };
    // An advance score of 80–89% already earned three stars.
    const nextStars =
      prevUnit.starsEarned === 3 || updatedUnit.practiceBestScore >= 90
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
        xp: current.gamification.xp + (isNewStation ? 20 : 5),
        rewardCoins: current.gamification.rewardCoins + (isNewStation ? 8 : 1),
      },
      unitProgress: {
        ...current.unitProgress,
        [unitId]: {
          ...updatedUnit,
          starsEarned: nextStars,
        },
      },
    };
    finalizeAndSave(next, set);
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
    const coinGain = Math.round(10 + sessionStars * 5);

    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        totalStars: current.gamification.totalStars + starDiff,
        xp: current.gamification.xp + xpGain,
        rewardCoins: current.gamification.rewardCoins + coinGain,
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
    finalizeAndSave(next, set);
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
    finalizeAndSave({ ...current, mistakesBank: nextBank }, set);
  },

  resolveMistake: (questionId) => {
    const current = get().progress;
    if (!current.mistakesBank.some((m) => m.questionId === questionId && !m.resolved)) {
      return;
    }
    const next: StudentProgress = {
      ...current,
      gamification: {
        ...current.gamification,
        rewardCoins: current.gamification.rewardCoins + 2,
      },
      mistakesBank: current.mistakesBank.map((m) =>
        m.questionId === questionId ? { ...m, resolved: true } : m
      ),
    };
    finalizeAndSave(next, set);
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
        rewardCoins: current.gamification.rewardCoins + Math.round(15 + attempt.score * 2),
      },
      examHistory: [newEntry, ...current.examHistory].slice(0, 30),
    };
    finalizeAndSave(next, set);
  },

  recordMiniGameWin: (game, coinsEarned = 15) => {
    const current = get().progress;
    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        xp: current.gamification.xp + 25,
        rewardCoins: current.gamification.rewardCoins + coinsEarned,
        gamesPlayed: current.gamification.gamesPlayed + 1,
        memoryWins: current.gamification.memoryWins + (game === 'memory' ? 1 : 0),
        wordPopWins: current.gamification.wordPopWins + (game === 'wordpop' ? 1 : 0),
      },
    };
    finalizeAndSave(next, set);
  },

  recordSpeakingPractice: () => {
    const current = get().progress;
    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        xp: current.gamification.xp + 12,
        rewardCoins: current.gamification.rewardCoins + 5,
        speakingPracticed: current.gamification.speakingPracticed + 1,
      },
    };
    finalizeAndSave(next, set);
  },

  recordSongPlayed: () => {
    const current = get().progress;
    const next: StudentProgress = {
      ...current,
      gamification: {
        ...withUpdatedStreak(current),
        xp: current.gamification.xp + 8,
        rewardCoins: current.gamification.rewardCoins + 3,
        songsListened: current.gamification.songsListened + 1,
      },
    };
    finalizeAndSave(next, set);
  },

  buyOrEquipAvatar: (avatarId) => {
    const item = AVATAR_CATALOG.find((a) => a.id === avatarId);
    if (!item) return false;
    const current = get().progress;
    const owned = current.gamification.unlockedAvatars.includes(avatarId);

    if (owned) {
      audioManager.playSfx('pop');
      finalizeAndSave(
        {
          ...current,
          profile: { ...current.profile, avatarId },
        },
        set
      );
      return true;
    }

    if (current.gamification.rewardCoins < item.cost) {
      audioManager.playSfx('wrong');
      return false;
    }

    audioManager.playSfx('celebrate');
    finalizeAndSave(
      {
        ...current,
        profile: { ...current.profile, avatarId },
        gamification: {
          ...current.gamification,
          rewardCoins: current.gamification.rewardCoins - item.cost,
          unlockedAvatars: [...current.gamification.unlockedAvatars, avatarId],
        },
      },
      set
    );
    return true;
  },

  buyOrEquipFrame: (frameId) => {
    const item = FRAME_CATALOG.find((f) => f.id === frameId);
    if (!item) return false;
    const current = get().progress;
    const owned = current.gamification.unlockedFrames.includes(frameId);

    if (owned) {
      audioManager.playSfx('pop');
      finalizeAndSave(
        {
          ...current,
          gamification: { ...current.gamification, equippedFrame: frameId },
        },
        set
      );
      return true;
    }

    if (current.gamification.rewardCoins < item.cost) {
      audioManager.playSfx('wrong');
      return false;
    }

    audioManager.playSfx('celebrate');
    finalizeAndSave(
      {
        ...current,
        gamification: {
          ...current.gamification,
          rewardCoins: current.gamification.rewardCoins - item.cost,
          unlockedFrames: [...current.gamification.unlockedFrames, frameId],
          equippedFrame: frameId,
        },
      },
      set
    );
    return true;
  },

  importProgress: (rawInput) => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { ok: false, message: 'Vui lòng dán mã sao lưu hoặc chọn file .json trước nhé!' };
    }
    try {
      let jsonStr = trimmed;
      if (trimmed.startsWith('FE1:')) {
        const b64 = trimmed.slice(4).trim();
        const binStr = atob(b64);
        const bytes = Uint8Array.from(binStr, (ch) => ch.charCodeAt(0));
        jsonStr = new TextDecoder().decode(bytes);
      }
      const parsedRaw = JSON.parse(jsonStr);
      const parsed = StudentProgressSchema.safeParse(parsedRaw);
      if (!parsed.success) {
        return {
          ok: false,
          message: 'Mã sao lưu hoặc file không đúng định dạng FunEnglish. Bé kiểm tra lại nhé!',
        };
      }
      audioManager.playSfx('celebrate');
      finalizeAndSave(parsed.data, set);
      return {
        ok: true,
        message: `🎉 Đã khôi phục thành công (${parsed.data.gamification.totalStars} ⭐, ${parsed.data.gamification.streakDays} ngày Streak)!`,
      };
    } catch {
      return {
        ok: false,
        message: 'Không thể giải mã dữ liệu sao lưu. Hãy chắc chắn đã copy đủ toàn bộ mã nhé!',
      };
    }
  },

  resetAll: async () => {
    const fresh = await progressRepository.reset();
    set({ progress: fresh });
  },
}));
