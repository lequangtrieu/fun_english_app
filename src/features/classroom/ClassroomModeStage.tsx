'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  Minimize2,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { UnitData } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getGradeProfile } from '@/config/gradeProfiles';
import { audioManager } from '@/lib/audio/AudioManager';
import { ClassroomTimerBar } from './ClassroomTimerBar';
import { ClassroomVocabStage } from './ClassroomVocabStage';
import { ClassroomTheoryStage } from './ClassroomTheoryStage';
import { ClassroomPatternsStage } from './ClassroomPatternsStage';
import { ClassroomRoleplayStage } from './ClassroomRoleplayStage';
import { ClassroomQuizStage } from './ClassroomQuizStage';
import { RandomNamePicker } from '@/features/teacher/RandomNamePicker';
import { TeamScoreboardBar } from '@/features/teacher/shared/TeamScoreboardBar';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

export type StageMode = 'vocab' | 'theory' | 'patterns' | 'roleplay' | 'quiz';

interface ClassroomModeStageProps {
  unit: UnitData;
  initialMode?: StageMode;
  initialLesson?: 1 | 2;
  onClose: () => void;
}

const STAGE_TABS = [
  { id: 'vocab', label: 'Từ vựng', icon: BookOpen, activeBg: 'bg-[#1CB0F6]' },
  { id: 'theory', label: 'Lý thuyết', icon: FileText, activeBg: 'bg-[#7C3AED]' },
  { id: 'patterns', label: 'Mẫu câu', icon: MessageSquareText, activeBg: 'bg-[#FF8A3D]' },
  { id: 'roleplay', label: 'Hội thoại', icon: MessageCircle, activeBg: 'bg-[#58CC02]' },
  { id: 'quiz', label: 'Chữa bài', icon: ClipboardCheck, activeBg: 'bg-[#0EA5E9]' },
] as const;

export function ClassroomModeStage({
  unit,
  initialMode = 'vocab',
  initialLesson,
  onClose,
}: ClassroomModeStageProps) {
  const profile = getGradeProfile(unit.grade);
  const allowedModes = profile.teacher.presentModes;
  const resolvedInitialMode: StageMode = allowedModes.includes(initialMode)
    ? initialMode
    : allowedModes[0] ?? 'vocab';

  const [stageMode, setStageMode] = useState<StageMode>(resolvedInitialMode);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  // Đồng bộ Lesson đang chọn giữa Từ vựng / Lý thuyết / Mẫu câu / Hội thoại
  // Khi mở thẳng tab Lý thuyết mà chưa truyền initialLesson, mặc định gọn Lesson 1 để đỡ cuộn dài
  const [lessonFilter, setLessonFilter] = useState<'all' | 1 | 2>(
    initialLesson ?? (initialMode === 'theory' ? 1 : 'all')
  );

  // Optional Classroom Tools
  const [showTimer, setShowTimer] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [showNamePicker, setShowNamePicker] = useState(false);

  const hasAuxStrip = showTimer || showScoreboard;

  const handleSyncLessonFilter = useCallback((next: 'all' | 1 | 2) => {
    audioManager.stop();
    setLessonFilter(next);
  }, []);

  // Lock background html + body scroll while Classroom Mode is open (zero double scrollbar)
  useEffect(() => {
    const unlock = lockPageScroll();
    return () => {
      unlock();
      audioManager.stop();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Global Presenter Remote shortcuts (Esc, R, T, F)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (e.key === 'Escape') {
        if (showNamePicker) {
          setShowNamePicker(false);
          return;
        }
        if (!document.fullscreenElement) {
          onClose();
        }
        return;
      }

      if (isTyping || showNamePicker) return;

      const lower = e.key.toLowerCase();
      if (lower === 'r' && FEATURE_FLAGS.teacher.randomNamePicker) {
        e.preventDefault();
        setShowNamePicker((v) => !v);
      } else if (lower === 't') {
        e.preventDefault();
        setShowTimer((v) => !v);
      } else if (lower === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, showNamePicker, toggleFullscreen]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chế độ Chiếu bảng lớp Pro FunEnglish"
      className="fixed inset-0 z-50 bg-[#FFFDF7] flex flex-col overflow-hidden select-none"
    >
      {/* Top Projector Toolbar — Gọn 1 dòng trên laptop/Tivi */}
      <header className="shrink-0 bg-white border-b-2 border-[#E6ECF5] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border-b-2"
            style={{
              backgroundColor: `${unit.themeColor}22`,
              borderColor: `${unit.themeColor}66`,
            }}
          >
            {unit.icon}
          </span>
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] font-display font-extrabold text-[11px] shrink-0">
              PRO
            </span>
            <span className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] truncate max-w-[160px] xl:max-w-[240px]">
              U{unit.number}: {unit.titleEn}
            </span>
          </div>
        </div>

        {/* Center: Projector Mode Tabs filtered by GradeProfile */}
        <div className="inline-flex bg-[#F1F5F9] p-1 rounded-2xl border border-[#E2E8F0] overflow-x-auto max-w-full">
          {STAGE_TABS.filter((m) => allowedModes.includes(m.id)).map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  audioManager.stop();
                  audioManager.playSfx('pop');
                  if (m.id === 'theory' && lessonFilter === 'all') {
                    handleSyncLessonFilter(1);
                  }
                  setStageMode(m.id);
                }}
                className={cn(
                  'min-h-[36px] px-2.5 sm:px-3.5 rounded-xl font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0',
                  stageMode === m.id
                    ? `${m.activeBg} text-white shadow-xs`
                    : 'text-[#475569] hover:text-[#1E293B]'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Name Picker, Timer, Team Scoreboard, Fullscreen, Exit */}
        <div className="flex items-center gap-1.5">
          {FEATURE_FLAGS.teacher.randomNamePicker && (
            <button
              type="button"
              onClick={() => setShowNamePicker((v) => !v)}
              title="Quay gọi tên học sinh ngay trên màn hình chiếu (Phím tắt: R)"
              className={cn(
                'min-h-[36px] px-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer',
                showNamePicker
                  ? 'bg-[#EDE9FE] border-[#7C3AED] text-[#5B21B6]'
                  : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#7C3AED]'
              )}
            >
              <Users className="w-4 h-4" />
              <span className="hidden lg:inline">Gọi tên (R)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTimer((v) => !v)}
            title="Bật/tắt đồng hồ bấm giờ thảo luận nhóm (Phím tắt: T)"
            className={cn(
              'min-h-[36px] px-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer',
              showTimer
                ? 'bg-[#EFF6FF] border-[#1CB0F6] text-[#0369A1]'
                : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#1CB0F6]'
            )}
          >
            <Timer className="w-4 h-4" />
            <span className="hidden lg:inline">Bấm giờ</span>
          </button>

          <button
            type="button"
            onClick={() => setShowScoreboard((v) => !v)}
            title="Bật/tắt bảng điểm 2–4 tổ (đồng bộ cùng trò chơi lớp học)"
            className={cn(
              'min-h-[36px] px-2.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer',
              showScoreboard
                ? 'bg-[#FEFCE8] border-[#FDE047] text-[#B45309]'
                : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#FDE047]'
            )}
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden lg:inline">Điểm tổ</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isBrowserFullscreen ? 'Thu nhỏ (F)' : 'Toàn màn hình Tivi/Máy chiếu (F)'}
            className="hidden sm:inline-flex min-h-[36px] px-2.5 rounded-xl border-2 border-[#E6ECF5] bg-white hover:border-[#1CB0F6] text-[#475569] items-center cursor-pointer"
          >
            {isBrowserFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-xl bg-[#FFF1F2] border-2 border-[#FECDD3] hover:bg-[#FFE4E6] text-[#BE123C] font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" /> Thoát
          </button>
        </div>
      </header>

      {/* Optional Classroom Timer Strip */}
      {showTimer && <ClassroomTimerBar />}

      {/* Optional 2-Team or 4-Team Shared Scoreboard Strip */}
      {showScoreboard && <TeamScoreboardBar variant="strip" step={1} />}

      {/* MAIN PROJECTOR STAGE — giữ mount từng chế độ bằng hidden để bảo toàn vị trí thẻ/mẫu câu khi GV chuyển tab qua lại */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col">
        {allowedModes.includes('vocab') && (
          <div className={cn(stageMode === 'vocab' ? 'w-full my-auto' : 'hidden')}>
            <ClassroomVocabStage
              unit={unit}
              lessonFilter={lessonFilter}
              onChangeLessonFilter={handleSyncLessonFilter}
              hasAuxStrip={hasAuxStrip}
              isActive={stageMode === 'vocab'}
              keyboardDisabled={showNamePicker || stageMode !== 'vocab'}
            />
          </div>
        )}

        {allowedModes.includes('theory') && (
          <div className={cn(stageMode === 'theory' ? 'w-full' : 'hidden')}>
            <ClassroomTheoryStage
              unit={unit}
              lessonFilter={lessonFilter}
              onChangeLessonFilter={handleSyncLessonFilter}
            />
          </div>
        )}

        {allowedModes.includes('patterns') && (
          <div className={cn(stageMode === 'patterns' ? 'w-full my-auto' : 'hidden')}>
            <ClassroomPatternsStage
              unit={unit}
              lessonFilter={lessonFilter}
              onChangeLessonFilter={handleSyncLessonFilter}
              hasAuxStrip={hasAuxStrip}
              keyboardDisabled={showNamePicker || stageMode !== 'patterns'}
            />
          </div>
        )}

        {allowedModes.includes('roleplay') && (
          <div className={cn(stageMode === 'roleplay' ? 'w-full my-auto' : 'hidden')}>
            <ClassroomRoleplayStage
              unit={unit}
              lessonFilter={lessonFilter}
              onChangeLessonFilter={handleSyncLessonFilter}
              isActive={stageMode === 'roleplay'}
              keyboardDisabled={showNamePicker || stageMode !== 'roleplay'}
            />
          </div>
        )}

        {allowedModes.includes('quiz') && (
          <div className={cn(stageMode === 'quiz' ? 'w-full my-auto' : 'hidden')}>
            <ClassroomQuizStage
              unit={unit}
              keyboardDisabled={showNamePicker || stageMode !== 'quiz'}
            />
          </div>
        )}
      </main>

      {/* In-Stage Random Name Picker Overlay (lưu danh sách đã gọi xuyên suốt tiết học!) */}
      {showNamePicker && FEATURE_FLAGS.teacher.randomNamePicker && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Quay gọi tên học sinh ngay khi chiếu bảng"
        >
          <div className="w-full max-w-3xl bg-[#FFFDF7] rounded-3xl border-2 border-[#CBD5E1] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 bg-[#1E1B4B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#93C5FD]" />
                <span className="font-display font-extrabold text-lg">
                  Quay gọi tên Học sinh (Nhấn Esc để quay lại bài chiếu)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowNamePicker(false)}
                aria-label="Đóng gọi tên"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <RandomNamePicker grade={unit.grade} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
