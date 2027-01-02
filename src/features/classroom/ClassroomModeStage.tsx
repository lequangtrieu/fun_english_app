'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  Languages,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  Minimize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Square,
  Timer,
  Trophy,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { UnitData, VocabItem } from '@/types/schema';
import { FEATURE_FLAGS } from '@/config/featureFlags';
import { getGradeProfile } from '@/config/gradeProfiles';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { PhonicsLetterBar } from '@/features/vocab/PhonicsLetterBar';
import { Emphasis } from '@/features/patterns/StructureFormulaView';
import { ClassroomTimerBar } from './ClassroomTimerBar';
import { ClassroomTheoryStage } from './ClassroomTheoryStage';
import { ClassroomQuizStage } from './ClassroomQuizStage';
import { RandomNamePicker } from '@/features/teacher/RandomNamePicker';
import { useTeacherSession } from '@/features/teacher/useTeacherSession';
import { lockPageScroll } from '@/lib/ui/scrollLock';
import { cn } from '@/lib/cn';

export type StageMode = 'vocab' | 'theory' | 'patterns' | 'roleplay' | 'quiz';

interface ClassroomModeStageProps {
  unit: UnitData;
  initialMode?: StageMode;
  initialLesson?: 1 | 2;
  onClose: () => void;
}

const TEAM_CONFIGS = [
  { id: 0, name: 'Tổ 1', emoji: '🔵', border: 'border-[#BAE6FD]', text: 'text-[#0284C7]', btn: 'bg-[#1CB0F6]' },
  { id: 1, name: 'Tổ 2', emoji: '🟠', border: 'border-[#FED7AA]', text: 'text-[#EA580C]', btn: 'bg-[#FF8A3D]' },
  { id: 2, name: 'Tổ 3', emoji: '🟢', border: 'border-[#BBF7D0]', text: 'text-[#15803D]', btn: 'bg-[#58CC02]' },
  { id: 3, name: 'Tổ 4', emoji: '🟣', border: 'border-[#DDD6FE]', text: 'text-[#6D28D9]', btn: 'bg-[#8B5CF6]' },
];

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

  // Phiên điểm tổ dùng chung toàn khu vực Giáo viên
  const { session, setTeamCount, adjustTeamScore, resetTeamScores } = useTeacherSession();

  const getFilteredVocab = useCallback(
    (filter: 'all' | 1 | 2): VocabItem[] => {
      if (filter === 'all') return [...unit.vocab];
      const subset = unit.vocab.filter((v) => v.lesson === filter);
      return subset.length > 0 ? subset : [...unit.vocab];
    },
    [unit.vocab]
  );

  const findPatternIndex = useCallback(
    (lessonNum?: 1 | 2) => {
      if (!lessonNum) return 0;
      const idx = unit.patterns.findIndex((p) => p.lesson === lessonNum);
      return idx >= 0 ? idx : 0;
    },
    [unit.patterns]
  );

  // Đồng bộ Lesson đang chọn giữa Từ vựng / Lý thuyết / Mẫu câu / Hội thoại
  // Khi mở thẳng tab Lý thuyết mà chưa truyền initialLesson, mặc định gọn Lesson 1 để đỡ cuộn dài
  const [lessonFilter, setLessonFilter] = useState<'all' | 1 | 2>(
    initialLesson ?? (initialMode === 'theory' ? 1 : 'all')
  );

  // Flashcard classroom state
  const [deck, setDeck] = useState<VocabItem[]>(() =>
    getFilteredVocab(initialLesson ?? (initialMode === 'theory' ? 1 : 'all'))
  );
  const [cardIdx, setCardIdx] = useState(0);
  const [showWord, setShowWord] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [showExample, setShowExample] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);

  // Sentence Builder classroom state
  const [patternIdx, setPatternIdx] = useState(() => findPatternIndex(initialLesson));
  const [slotIdx, setSlotIdx] = useState(0);
  const [hideAnswer, setHideAnswer] = useState(false);
  const [patternShowVi, setPatternShowVi] = useState(true);

  // Role-play dialogue state
  const [rpLessonIdx, setRpLessonIdx] = useState(() => findPatternIndex(initialLesson));
  const [rpVisibleCount, setRpVisibleCount] = useState(1);
  const [rpMutedSide, setRpMutedSide] = useState<'none' | 'A' | 'B'>('none');
  const [rpShowVi, setRpShowVi] = useState(true);
  const [rpPlayingIdx, setRpPlayingIdx] = useState<number | null>(null);
  const rpPlayTokenRef = useRef(0);

  const stopDialogueAutoPlay = useCallback(() => {
    rpPlayTokenRef.current += 1;
    audioManager.stop();
    setRpPlayingIdx(null);
  }, []);

  // Optional Classroom Tools
  const [showTimer, setShowTimer] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [showNamePicker, setShowNamePicker] = useState(false);

  const currentCard = deck[cardIdx] ?? deck[0];
  const currentPattern = unit.patterns[patternIdx] ?? unit.patterns[0];
  const currentGuidedLesson = currentPattern ? unit.guided?.lessons[currentPattern.id] : undefined;
  const primarySlot = currentPattern?.slots[0];
  const currentOption = primarySlot?.options[slotIdx] ?? primarySlot?.options[0];
  const currentGuidedChoice = currentOption
    ? currentGuidedLesson?.choices[currentOption.id]
    : undefined;

  const rpPattern = unit.patterns[rpLessonIdx] ?? unit.patterns[0];
  const rpDialogues = rpPattern?.dialogues ?? [];

  const hasAuxStrip = showTimer || showScoreboard;

  const handleSyncLessonFilter = useCallback(
    (next: 'all' | 1 | 2) => {
      audioManager.stop();
      setLessonFilter(next);
      setDeck(getFilteredVocab(next));
      setCardIdx(0);
      setIsShuffled(false);
      if (next === 1 || next === 2) {
        const pIdx = findPatternIndex(next);
        setPatternIdx(pIdx);
        setSlotIdx(0);
        setRpLessonIdx(pIdx);
        setRpVisibleCount(1);
      }
    },
    [getFilteredVocab, findPatternIndex]
  );

  // Lock background html + body scroll while Classroom Mode is open (zero double scrollbar)
  useEffect(() => {
    const unlock = lockPageScroll();
    return () => {
      rpPlayTokenRef.current += 1;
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

  useEffect(() => {
    if (!currentCard) return;
    audioManager.preload(currentCard.audioUrl);
    audioManager.preload(currentCard.exampleAudioUrl);
    const next = deck[(cardIdx + 1) % deck.length];
    if (next) audioManager.preload(next.audioUrl);
  }, [currentCard, cardIdx, deck]);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const handlePrevCard = useCallback(() => {
    audioManager.playSfx('pop');
    setCardIdx((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const handleNextCard = useCallback(() => {
    audioManager.playSfx('pop');
    setCardIdx((i) => (i + 1) % deck.length);
  }, [deck.length]);

  const handleToggleShuffle = () => {
    audioManager.playSfx('pop');
    const base = getFilteredVocab(lessonFilter);
    if (isShuffled) {
      setDeck(base);
      setCardIdx(0);
      setIsShuffled(false);
    } else {
      const copy = [...base];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setDeck(copy);
      setCardIdx(0);
      setIsShuffled(true);
    }
  };

  // Keyboard / Presenter Remote shortcuts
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
        return;
      }
      if (lower === 't') {
        e.preventDefault();
        setShowTimer((v) => !v);
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (stageMode === 'vocab') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleNextCard();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevCard();
        } else if (e.code === 'Space') {
          e.preventDefault();
          setShowWord((v) => !v);
        } else if (lower === 'a' && currentCard) {
          e.preventDefault();
          void audioManager.playClip(currentCard.audioUrl, { fallbackText: currentCard.word });
        }
      } else if (stageMode === 'patterns') {
        const optCount = primarySlot?.options.length ?? 0;
        if (e.key === 'ArrowRight' && optCount > 0) {
          e.preventDefault();
          setSlotIdx((i) => (i + 1) % optCount);
        } else if (e.key === 'ArrowLeft' && optCount > 0) {
          e.preventDefault();
          setSlotIdx((i) => (i - 1 + optCount) % optCount);
        } else if (e.code === 'Space') {
          e.preventDefault();
          setHideAnswer((v) => !v);
        } else if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < optCount) {
            setSlotIdx(idx);
            const opt = primarySlot?.options[idx];
            if (opt) {
              void audioManager.playClip(opt.audioUrl ?? opt.questionAudioUrl ?? '', {
                fallbackText: opt.answerEn ?? opt.questionEn ?? opt.en,
              });
            }
          }
        } else if (lower === 'a' && currentOption) {
          e.preventDefault();
          void audioManager.playClip(currentOption.audioUrl ?? currentOption.questionAudioUrl ?? '', {
            fallbackText: currentOption.answerEn ?? currentOption.questionEn ?? currentOption.en,
          });
        }
      } else if (stageMode === 'roleplay') {
        if (e.key === 'ArrowRight' || e.code === 'Space') {
          e.preventDefault();
          setRpVisibleCount((c) => Math.min(rpDialogues.length, c + 1));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setRpVisibleCount((c) => Math.max(1, c - 1));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stageMode,
    handleNextCard,
    handlePrevCard,
    currentCard,
    primarySlot,
    currentOption,
    rpDialogues.length,
    onClose,
    showNamePicker,
  ]);

  const handleAdjustTeamPoint = (idx: number, delta: number) => {
    audioManager.playSfx(delta > 0 ? 'correct' : 'pop');
    adjustTeamScore(idx, delta);
  };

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
          {(
            [
              { id: 'vocab', label: 'Từ vựng', icon: BookOpen, activeBg: 'bg-[#1CB0F6]' },
              { id: 'theory', label: 'Lý thuyết', icon: FileText, activeBg: 'bg-[#7C3AED]' },
              { id: 'patterns', label: 'Mẫu câu', icon: MessageSquareText, activeBg: 'bg-[#FF8A3D]' },
              { id: 'roleplay', label: 'Hội thoại', icon: MessageCircle, activeBg: 'bg-[#58CC02]' },
              { id: 'quiz', label: 'Chữa bài', icon: ClipboardCheck, activeBg: 'bg-[#0EA5E9]' },
            ] as const
          )
            .filter((m) => allowedModes.includes(m.id))
            .map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  stopDialogueAutoPlay();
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
            title="Bật/tắt bảng điểm 2–4 tổ (đồng bộ cùng 12 Ô số)"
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
      {showScoreboard && (
        <div className="shrink-0 bg-[#FEFCE8] border-b-2 border-[#FEF08A] px-3 py-1.5 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <div className="inline-flex bg-white p-0.5 rounded-xl border border-[#FDE68A]">
            {([2, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setTeamCount(cnt)}
                className={cn(
                  'px-2.5 py-0.5 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                  session.teamCount === cnt ? 'bg-[#EAB308] text-white' : 'text-[#854D0E]'
                )}
              >
                {cnt} Tổ
              </button>
            ))}
          </div>

          {TEAM_CONFIGS.slice(0, session.teamCount).map((t) => (
            <div
              key={t.id}
              className={cn('flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-2xl border-2', t.border)}
            >
              <span className={cn('font-display font-extrabold text-xs sm:text-sm', t.text)}>
                {t.emoji} {t.name}
              </span>
              <button
                type="button"
                onClick={() => handleAdjustTeamPoint(t.id, -1)}
                className="w-6 h-6 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] flex items-center justify-center cursor-pointer"
                aria-label={`Trừ 1 điểm của ${t.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B] min-w-[26px] text-center tabular-nums">
                {session.teamScores[t.id]}
              </span>
              <button
                type="button"
                onClick={() => handleAdjustTeamPoint(t.id, 1)}
                className={cn(
                  'w-7 h-7 rounded-lg text-white flex items-center justify-center cursor-pointer active:scale-95',
                  t.btn
                )}
                aria-label={`Cộng 1 điểm cho ${t.name}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={resetTeamScores}
            className="text-xs font-extrabold text-[#64748B] hover:text-[#1E293B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> 0 điểm
          </button>
        </div>
      )}

      {/* MAIN PROJECTOR STAGE — dùng my-auto thay vì justify-center để không bao giờ cắt đỉnh khi cuộn */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col">
        {/* ================= MODE 1: GIANT FLASHCARD STAGE ================= */}
        {stageMode === 'vocab' && currentCard && (
          <div className="max-w-6xl w-full mx-auto my-auto space-y-3">
            <PhonicsLetterBar phonics={unit.phonics} compact />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {unit.vocab.some((v) => v.lesson === 1) && unit.vocab.some((v) => v.lesson === 2) && (
                  <div className="inline-flex rounded-xl bg-white p-0.5 border-2 border-[#E6ECF5]">
                    {(
                      [
                        { id: 'all' as const, label: 'Cả Unit' },
                        { id: 1 as const, label: 'L1' },
                        { id: 2 as const, label: 'L2' },
                      ]
                    ).map((opt) => (
                      <button
                        key={String(opt.id)}
                        type="button"
                        onClick={() => {
                          audioManager.playSfx('pop');
                          handleSyncLessonFilter(opt.id);
                        }}
                        className={cn(
                          'min-h-[32px] px-2.5 rounded-lg font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors',
                          lessonFilter === opt.id
                            ? 'bg-[#7C3AED] text-white'
                            : 'text-[#64748B] hover:text-[#1E293B]'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowWord((v) => !v)}
                  className={cn(
                    'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showWord
                      ? 'bg-white border-[#1CB0F6] text-[#0369A1]'
                      : 'bg-[#1CB0F6] border-[#1492CE] text-white'
                  )}
                >
                  {showWord ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {showWord ? 'Hiện chữ Anh' : 'Đang ẩn chữ (Đố lớp)'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowVi((v) => !v)}
                  className={cn(
                    'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showVi
                      ? 'bg-white border-[#58CC02] text-[#15803D]'
                      : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
                  )}
                >
                  <Languages className="w-4 h-4" /> {showVi ? 'Hiện nghĩa' : 'Ẩn nghĩa'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowExample((v) => !v)}
                  className={cn(
                    'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showExample
                      ? 'bg-[#FFF7ED] border-[#FF8A3D] text-[#C2410C]'
                      : 'bg-white border-[#E6ECF5] text-[#475569]'
                  )}
                >
                  💬 {showExample ? 'Hiện ví dụ' : 'Ẩn ví dụ'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleShuffle}
                  className={cn(
                    'min-h-[36px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    isShuffled
                      ? 'bg-[#F5F3FF] border-[#8B5CF6] text-[#6D28D9]'
                      : 'bg-white border-[#E6ECF5] text-[#475569]'
                  )}
                >
                  <Shuffle className="w-4 h-4" /> {isShuffled ? 'Đã trộn' : 'Trộn thẻ'}
                </button>
              </div>

              <span className="font-display font-extrabold text-sm sm:text-base text-[#64748B]">
                Thẻ {cardIdx + 1} / {deck.length} • Lesson {currentCard.lesson}
              </span>
            </div>

            <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
              <div
                onClick={() =>
                  void audioManager.playClip(currentCard.audioUrl, { fallbackText: currentCard.word })
                }
                title="Chạm vào tranh để phát âm chuẩn SGK"
                className={cn(
                  'lg:col-span-6 w-full rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-center cursor-pointer hover:border-[#1CB0F6] transition-all',
                  hasAuxStrip ? 'h-[36vh] sm:h-[40vh]' : 'h-[40vh] sm:h-[48vh]'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMediaUrl(currentCard.imageUrl)}
                  alt={currentCard.word}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-3">
                {showWord ? (
                  <>
                    <h2 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#1E293B] leading-tight break-words" lang="en-GB">
                      {currentCard.word}
                    </h2>
                    {currentCard.ipa && (
                      <p className="font-body font-bold text-xl sm:text-2xl text-[#1CB0F6]">
                        {currentCard.ipa}
                      </p>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWord(true)}
                    className="w-full py-6 px-5 rounded-3xl border-4 border-dashed border-[#BAE6FD] bg-[#F0F9FF] hover:bg-[#E0F2FE] text-center cursor-pointer transition-all"
                  >
                    <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#0284C7]">
                      ❓ Đố cả lớp: Đây là từ gì?
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#64748B] mt-1">
                      Bấm vào đây hoặc nhấn Space để hiện chữ!
                    </p>
                  </button>
                )}

                {showVi && (
                  <div className="px-4 py-1.5 rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC]">
                    <p className="font-display font-extrabold text-xl sm:text-2xl text-[#166534]">
                      {currentCard.meaningVi}
                    </p>
                  </div>
                )}

                {showExample && (
                  <div className="w-full rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]" lang="en-GB">
                        &ldquo;{currentCard.exampleEn}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          void audioManager.playClip(currentCard.exampleAudioUrl ?? '', {
                            fallbackText: currentCard.exampleEn,
                          })
                        }
                        className="w-10 h-10 rounded-xl bg-[#FF8A3D] text-white flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label="Nghe câu ví dụ"
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                    </div>
                    {showVi && (
                      <p className="text-sm sm:text-base font-bold text-[#64748B]">
                        {currentCard.exampleVi}
                      </p>
                    )}
                  </div>
                )}

                <AudioPlayButton
                  audioUrl={currentCard.audioUrl}
                  fallbackText={currentCard.word}
                  size="md"
                  showSlow={true}
                  label="Nghe giọng SGK"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevCard}
                className="min-h-[48px] px-5 rounded-2xl bg-white border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-base sm:text-lg text-[#1E293B] inline-flex items-center gap-2 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" /> Thẻ trước
              </button>
              <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
                Phím tắt: ← / → chuyển thẻ • Space ẩn/hiện chữ • A nghe audio • R gọi tên • T bấm giờ
              </p>
              <button
                type="button"
                onClick={handleNextCard}
                className="min-h-[48px] px-5 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] hover:bg-[#29B9FF] font-display font-extrabold text-base sm:text-lg text-white inline-flex items-center gap-2 cursor-pointer"
              >
                Thẻ tiếp <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= MODE 2: THEORY & NOTEBOOK BOARD ================= */}
        {stageMode === 'theory' && (
          <ClassroomTheoryStage
            unit={unit}
            lessonFilter={lessonFilter}
            onChangeLessonFilter={handleSyncLessonFilter}
          />
        )}

        {/* ================= MODE 3: GIANT SENTENCE BUILDER STAGE ================= */}
        {stageMode === 'patterns' && currentPattern && currentOption && (
          <div className="max-w-6xl w-full mx-auto my-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex bg-[#FFF7ED] p-1 rounded-2xl border-2 border-[#FED7AA]">
                {unit.patterns.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('pop');
                      setPatternIdx(idx);
                      setSlotIdx(0);
                      setLessonFilter(p.lesson === 1 || p.lesson === 2 ? p.lesson : 'all');
                    }}
                    className={cn(
                      'min-h-[36px] px-4 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer transition-all',
                      idx === patternIdx ? 'bg-[#FF8A3D] text-white shadow-xs' : 'text-[#9A3412]'
                    )}
                  >
                    Lesson {p.lesson}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPatternShowVi((v) => !v)}
                  className={cn(
                    'min-h-[36px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    patternShowVi
                      ? 'bg-white border-[#58CC02] text-[#15803D]'
                      : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
                  )}
                >
                  <Languages className="w-4 h-4" /> {patternShowVi ? 'Hiện dịch Việt' : 'Ẩn dịch Việt'}
                </button>

                <button
                  type="button"
                  onClick={() => setHideAnswer((v) => !v)}
                  className={cn(
                    'min-h-[36px] px-3.5 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    hideAnswer
                      ? 'bg-[#58CC02] border-[#46A302] text-white'
                      : 'bg-white border-[#58CC02] text-[#15803D]'
                  )}
                >
                  {hideAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {hideAnswer ? 'Đang che đáp án (Space)' : 'Che câu trả lời'}
                </button>
              </div>
            </div>

            {primarySlot && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {primarySlot.options.map((opt, idx) => {
                  const active = idx === slotIdx;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSlotIdx(idx);
                        audioManager.playSfx('pop');
                        void audioManager.playClip(opt.audioUrl ?? opt.questionAudioUrl ?? '', {
                          fallbackText: opt.answerEn ?? opt.questionEn ?? opt.en,
                        });
                      }}
                      className={cn(
                        'rounded-2xl border-2 border-b-4 p-1.5 sm:p-2 bg-white transition-all cursor-pointer flex flex-col items-center gap-1',
                        active
                          ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-2 ring-[#1CB0F6]/30'
                          : 'border-[#E6ECF5] hover:border-[#94A3B8]'
                      )}
                    >
                      {opt.imageUrl && (
                        <div
                          className={cn(
                            'relative w-full rounded-xl overflow-hidden bg-[#F8FAFC]',
                            hasAuxStrip ? 'h-20 sm:h-24' : 'aspect-[4/3] max-h-28 sm:max-h-32'
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getMediaUrl(opt.imageUrl)}
                            alt={opt.en}
                            className="w-full h-full object-contain p-1"
                          />
                          <span
                            className={cn(
                              'absolute top-1 left-1 w-6 h-6 rounded-full font-display font-extrabold text-xs flex items-center justify-center',
                              active
                                ? 'bg-[#1CB0F6] text-white'
                                : 'bg-white/95 text-[#475569] border border-[#E6ECF5]'
                            )}
                          >
                            {idx + 1}
                          </span>
                        </div>
                      )}
                      <span className="font-display font-extrabold text-xs sm:text-sm text-[#1E293B] line-clamp-1">
                        {opt.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {(() => {
              const qText = currentOption.questionEn ?? currentPattern.questionTemplate;
              const aText = currentOption.answerEn ?? currentPattern.answerTemplate;
              const isSingleStatement = !aText || qText.trim() === aText.trim();
              return (
                <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-6 space-y-3">
                  {!isSingleStatement && (
                    <div className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-xs font-extrabold uppercase text-[#0284C7]">
                          ❓ CÂU HỎI (QUESTION)
                        </span>
                        <p
                          className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#0369A1] leading-tight"
                          lang="en-GB"
                        >
                          <Emphasis
                            text={qText}
                            phrase={currentGuidedChoice?.questionHighlight}
                          />
                        </p>
                        {patternShowVi && currentGuidedChoice?.questionVi && (
                          <p className="text-base sm:text-lg font-bold text-[#64748B]">
                            {currentGuidedChoice.questionVi}
                          </p>
                        )}
                      </div>
                      <AudioPlayButton
                        audioUrl={currentOption.questionAudioUrl ?? ''}
                        fallbackText={qText}
                        size="md"
                        showSlow={false}
                        label="Nghe câu hỏi"
                      />
                    </div>
                  )}

                  <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#BBF7D0] p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <span className="text-xs font-extrabold uppercase text-[#15803D]">
                        {isSingleStatement ? '💬 MẪU CÂU (SENTENCE)' : '💬 CÂU TRẢ LỜI (ANSWER)'}
                      </span>
                      {hideAnswer ? (
                        <button
                          type="button"
                          onClick={() => setHideAnswer(false)}
                          className="block text-left font-display font-extrabold text-xl sm:text-2xl text-[#15803D]/70 hover:text-[#15803D] cursor-pointer py-1"
                        >
                          👀 Bấm vào đây hoặc Space để mở {isSingleStatement ? 'mẫu câu' : 'câu trả lời'}...
                        </button>
                      ) : (
                        <>
                          <p
                            className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#166534] leading-tight"
                            lang="en-GB"
                          >
                            <Emphasis
                              text={aText || qText}
                              phrase={currentGuidedChoice?.answerHighlight ?? currentGuidedChoice?.questionHighlight}
                            />
                          </p>
                          {patternShowVi && (currentGuidedChoice?.answerVi || currentOption.vi) && (
                            <p className="text-base sm:text-lg font-bold text-[#64748B]">
                              {currentGuidedChoice?.answerVi ?? currentOption.vi}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    <AudioPlayButton
                      audioUrl={currentOption.audioUrl ?? (isSingleStatement ? currentOption.questionAudioUrl ?? '' : '')}
                      fallbackText={aText || qText}
                      size="md"
                      showSlow={true}
                      label={isSingleStatement ? 'Nghe mẫu câu' : 'Nghe đáp án'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FEFCE8] border-2 border-[#FEF08A] px-4 py-2.5 text-sm sm:text-base font-bold text-[#854D0E]">
                    <span>
                      💡 <strong>Ghi nhớ:</strong> {currentGuidedLesson?.tip ?? currentPattern.grammarTipVi}
                    </span>
                    <span className="hidden lg:inline text-xs font-bold text-[#A16207]">
                      Phím tắt: 1–4 hoặc ←/→ đổi tranh • Space che/mở đáp án • A nghe
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================= MODE 4: DIALOGUE ROLE-PLAY PROJECTOR ================= */}
        {stageMode === 'roleplay' && rpPattern && (
          <div className="max-w-5xl w-full mx-auto my-auto space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex bg-[#ECFDDF] p-1 rounded-2xl border-2 border-[#86EFAC]">
                {unit.patterns.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      stopDialogueAutoPlay();
                      audioManager.playSfx('pop');
                      setRpLessonIdx(idx);
                      setRpVisibleCount(1);
                      setLessonFilter(p.lesson === 1 || p.lesson === 2 ? p.lesson : 'all');
                    }}
                    className={cn(
                      'min-h-[38px] px-4 rounded-xl font-display font-extrabold text-sm sm:text-base cursor-pointer',
                      idx === rpLessonIdx ? 'bg-[#58CC02] text-white shadow-xs' : 'text-[#166534]'
                    )}
                  >
                    Hội thoại Lesson {p.lesson}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-white p-1 rounded-xl border-2 border-[#E6ECF5] text-xs sm:text-sm font-extrabold">
                  {(
                    [
                      { id: 'none', label: 'Đủ 2 vai' },
                      { id: 'A', label: '🎤 Tắt chữ Vai Trái' },
                      { id: 'B', label: '🎤 Tắt chữ Vai Phải' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRpMutedSide(opt.id)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg cursor-pointer',
                        rpMutedSide === opt.id ? 'bg-[#7C3AED] text-white' : 'text-[#475569]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (rpPlayingIdx !== null) {
                      stopDialogueAutoPlay();
                      return;
                    }
                    if (rpDialogues.length === 0) return;
                    const token = rpPlayTokenRef.current + 1;
                    rpPlayTokenRef.current = token;
                    setRpVisibleCount(rpDialogues.length);
                    const playLineAt = (idx: number) => {
                      if (rpPlayTokenRef.current !== token) return;
                      if (idx >= rpDialogues.length) {
                        setRpPlayingIdx(null);
                        return;
                      }
                      const targetLine = rpDialogues[idx];
                      setRpPlayingIdx(idx);
                      void audioManager.playClip(targetLine.audioUrl, {
                        fallbackText: targetLine.en,
                        onEnd: () => playLineAt(idx + 1),
                        onError: () => playLineAt(idx + 1),
                      });
                    };
                    playLineAt(0);
                  }}
                  className={cn(
                    'min-h-[36px] px-3 rounded-xl border-2 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors',
                    rpPlayingIdx !== null
                      ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                      : 'bg-[#EFF6FF] border-[#BAE6FD] text-[#0369A1] hover:bg-[#DBEAFE]'
                  )}
                >
                  {rpPlayingIdx !== null ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" /> Dừng đọc
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" /> Nghe cả đoạn
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setRpShowVi((v) => !v)}
                  className="min-h-[36px] px-3 rounded-xl bg-white border-2 border-[#E6ECF5] font-display font-bold text-xs sm:text-sm text-[#475569] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Languages className="w-4 h-4" /> {rpShowVi ? 'Ẩn dịch' : 'Hiện dịch'}
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-4 sm:p-7 space-y-3.5">
              {rpDialogues.slice(0, rpVisibleCount).map((line, i) => {
                const isRight = i % 2 === 1;
                const side: 'A' | 'B' = isRight ? 'B' : 'A';
                const isMuted = rpMutedSide === side;
                return (
                  <div
                    key={i}
                    className={cn('flex items-start gap-3', isRight ? 'justify-end' : 'justify-start')}
                  >
                    <div
                      onClick={() => {
                        stopDialogueAutoPlay();
                        void audioManager.playClip(line.audioUrl, { fallbackText: line.en });
                      }}
                      className={cn(
                        'max-w-[88%] rounded-3xl border-2 p-3.5 sm:p-5 cursor-pointer transition-all hover:scale-[1.01]',
                        isRight
                          ? 'bg-[#F7FEE7] border-[#86EFAC] rounded-tr-sm'
                          : 'bg-[#F0F9FF] border-[#BAE6FD] rounded-tl-sm',
                        rpPlayingIdx === i && 'ring-4 ring-[#1CB0F6] scale-[1.01]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1">
                        <span
                          className={cn(
                            'font-display font-extrabold text-xs sm:text-sm uppercase',
                            isRight ? 'text-[#15803D]' : 'text-[#0284C7]'
                          )}
                        >
                          {line.speaker} ({side === 'A' ? 'Vai Trái' : 'Vai Phải'})
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#64748B]">
                          <Volume2 className="w-4 h-4 text-[#1CB0F6]" /> Chạm để nghe
                        </span>
                      </div>

                      {isMuted ? (
                        <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#7C3AED] italic">
                          🎤 [Cả lớp / Học sinh đọc to vai này!]
                        </p>
                      ) : (
                        <p className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl text-[#1E293B] leading-snug" lang="en-GB">
                          {line.en}
                        </p>
                      )}

                      {rpShowVi && (
                        <p className="text-base sm:text-lg font-bold text-[#64748B] mt-1">
                          {line.vi}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setRpVisibleCount(1)}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] font-display font-bold text-sm text-[#475569] cursor-pointer"
                >
                  ↺ Từ câu đầu
                </button>
                <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
                  Phím tắt: Space / → hiện câu tiếp • ← lùi câu
                </p>
                <div className="flex items-center gap-2">
                  {rpVisibleCount < rpDialogues.length ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setRpVisibleCount(rpDialogues.length)}
                        className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#1CB0F6] font-display font-extrabold text-sm sm:text-base text-[#0284C7] cursor-pointer"
                      >
                        Hiện tất cả ({rpDialogues.length} câu)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = rpVisibleCount;
                          setRpVisibleCount(nextIdx + 1);
                          const nextLine = rpDialogues[nextIdx];
                          if (nextLine) {
                            void audioManager.playClip(nextLine.audioUrl, { fallbackText: nextLine.en });
                          }
                        }}
                        className="min-h-[44px] px-5 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] font-display font-extrabold text-base text-white cursor-pointer"
                      >
                        Hiện câu tiếp →
                      </button>
                    </>
                  ) : (
                    <span className="px-4 py-2 rounded-2xl bg-[#ECFDDF] border border-[#86EFAC] font-display font-extrabold text-sm text-[#15803D]">
                      ✓ Đã hiện đủ {rpDialogues.length} câu thoại
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODE 5: CLASSROOM QUIZ / QUICK CLASS CHECK ================= */}
        {stageMode === 'quiz' && (
          <div className="w-full my-auto">
            <ClassroomQuizStage unit={unit} keyboardDisabled={showNamePicker} />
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
