'use client';

import { useCallback, useEffect, useState } from 'react';

const SESSION_KEY = 'funenglish_teacher_session_v1';
const SYNC_EVENT = 'funenglish-teacher-session-sync';

export interface TeacherSessionState {
  semester: 'hk1' | 'hk2' | null;
  unitIdByGrade: Record<string, string>;
  teamCount: 2 | 4;
  teamScores: [number, number, number, number];
  calledNamesByRoster: Record<string, string[]>;
  activeRosterId: string | null;
}

const DEFAULT_SESSION: TeacherSessionState = {
  semester: null,
  unitIdByGrade: {},
  teamCount: 2,
  teamScores: [0, 0, 0, 0],
  calledNamesByRoster: {},
  activeRosterId: null,
};

export function getCalendarDefaultSemester(): 'hk1' | 'hk2' {
  const month = new Date().getMonth() + 1; // 1..12
  return month >= 1 && month <= 5 ? 'hk2' : 'hk1';
}

function readSession(): TeacherSessionState {
  if (typeof window === 'undefined') return DEFAULT_SESSION;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_SESSION;
    const parsed = JSON.parse(raw) as Partial<TeacherSessionState>;
    const scores = Array.isArray(parsed.teamScores) && parsed.teamScores.length === 4
      ? (parsed.teamScores.map((n) => (typeof n === 'number' && Number.isFinite(n) ? n : 0)) as [
          number,
          number,
          number,
          number,
        ])
      : DEFAULT_SESSION.teamScores;
    return {
      semester: parsed.semester === 'hk1' || parsed.semester === 'hk2' ? parsed.semester : null,
      unitIdByGrade:
        parsed.unitIdByGrade && typeof parsed.unitIdByGrade === 'object'
          ? parsed.unitIdByGrade
          : {},
      teamCount: parsed.teamCount === 4 ? 4 : 2,
      teamScores: scores,
      calledNamesByRoster:
        parsed.calledNamesByRoster && typeof parsed.calledNamesByRoster === 'object'
          ? parsed.calledNamesByRoster
          : {},
      activeRosterId:
        typeof parsed.activeRosterId === 'string' && parsed.activeRosterId.length > 0
          ? parsed.activeRosterId
          : null,
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

function writeSession(next: TeacherSessionState) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Phiên lớp học dùng chung toàn khu vực Giáo viên (/teacher/*).
 * Giữ nguyên Điểm Tổ (2 hoặc 4 tổ), Danh sách HS đã gọi (không mất khi đóng mở modal R),
 * và Học kỳ / Unit đang dạy xuyên suốt tiết học trên cùng tab trình duyệt.
 */
export function useTeacherSession() {
  const [session, setSession] = useState<TeacherSessionState>(DEFAULT_SESSION);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSession(readSession());
    setHydrated(true);

    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<TeacherSessionState>).detail;
      if (detail) {
        setSession(detail);
      } else {
        setSession(readSession());
      }
    };
    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, []);

  const update = useCallback(
    (updater: (prev: TeacherSessionState) => TeacherSessionState) => {
      const latest = readSession();
      const next = updater(latest);
      setSession(next);
      writeSession(next);
    },
    []
  );

  const setTeachingContext = useCallback(
    (gradeId: string, semester: 'hk1' | 'hk2', unitId: string) => {
      update((prev) => ({
        ...prev,
        semester,
        unitIdByGrade: { ...prev.unitIdByGrade, [gradeId]: unitId },
      }));
    },
    [update]
  );

  const setTeamCount = useCallback(
    (teamCount: 2 | 4) => {
      update((prev) => ({ ...prev, teamCount }));
    },
    [update]
  );

  const adjustTeamScore = useCallback(
    (teamIdx: number, delta: number) => {
      update((prev) => {
        const nextScores = [...prev.teamScores] as [number, number, number, number];
        nextScores[teamIdx] = Math.max(0, nextScores[teamIdx] + delta);
        return { ...prev, teamScores: nextScores };
      });
    },
    [update]
  );

  const resetTeamScores = useCallback(() => {
    update((prev) => ({ ...prev, teamScores: [0, 0, 0, 0] }));
  }, [update]);

  const recordCalledName = useCallback(
    (rosterId: string, name: string) => {
      update((prev) => {
        const current = prev.calledNamesByRoster[rosterId] ?? [];
        if (current.includes(name)) return prev;
        return {
          ...prev,
          calledNamesByRoster: {
            ...prev.calledNamesByRoster,
            [rosterId]: [...current, name],
          },
        };
      });
    },
    [update]
  );

  const clearCalledNames = useCallback(
    (rosterId: string) => {
      update((prev) => ({
        ...prev,
        calledNamesByRoster: {
          ...prev.calledNamesByRoster,
          [rosterId]: [],
        },
      }));
    },
    [update]
  );

  const setActiveRosterId = useCallback(
    (activeRosterId: string) => {
      update((prev) => ({ ...prev, activeRosterId }));
    },
    [update]
  );

  return {
    session,
    hydrated,
    setTeachingContext,
    setTeamCount,
    adjustTeamScore,
    resetTeamScores,
    recordCalledName,
    clearCalledNames,
    setActiveRosterId,
  };
}
