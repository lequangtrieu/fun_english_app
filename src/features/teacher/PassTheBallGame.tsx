'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Music,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Square,
  Timer,
  VolumeX,
} from 'lucide-react';
import type { MockExamData, UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ClassroomTimerBar } from '@/features/classroom/ClassroomTimerBar';
import {
  ClassroomExerciseCard,
  getExerciseAudioUrl,
} from '@/features/classroom/ClassroomQuizStage';
import { TeacherFullscreenShell } from './shared/TeacherFullscreenShell';
import { TeacherScopeSelector } from './shared/TeacherScopeSelector';
import {
  buildMultiUnitQuestionPool,
  createDefaultGameScope,
  resolveScopeExams,
  resolveScopeUnits,
  type ClassroomQuestionItem,
  type GameScopeConfig,
  type QuestionSource,
} from './shared/unitQuestionPool';
import { cn } from '@/lib/cn';

type Phase = 'idle' | 'passing' | 'question';
type DurationPreset = '10-30' | '8-15';
type SourceFilter = 'all' | 'vocab' | 'pattern' | 'exercise';

const PASS_MUSIC_URL = '/audio/pass-the-ball.mp3';

const DURATION_RANGES: Record<DurationPreset, { minMs: number; maxMs: number; label: string }> = {
  '10-30': { minMs: 10000, maxMs: 30000, label: '10–30s' },
  '8-15': { minMs: 8000, maxMs: 15000, label: '8–15s' },
};

const FALLBACK_NOTES = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99];

function playTone(ctx: AudioContext, freq: number, startOffset: number, duration: number, volume: number) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function PassTheBallGame({
  unit,
  allUnits,
  examPapers = [],
  keyboardDisabled = false,
}: {
  unit: UnitData;
  allUnits: readonly UnitData[];
  examPapers?: readonly MockExamData[];
  keyboardDisabled?: boolean;
}) {
  const [scope, setScope] = useState<GameScopeConfig>(() => createDefaultGameScope(unit));
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('10-30');
  const [phase, setPhase] = useState<Phase>('idle');
  const [seed, setSeed] = useState(1);
  const [cursor, setCursor] = useState(0);
  const [roundCount, setRoundCount] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<ClassroomQuestionItem | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);

  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fallbackBeatRef = useRef<number | null>(null);
  const fallbackStepRef = useRef(0);
  const stopTimerRef = useRef<number | null>(null);
  const isPassingRef = useRef(false);

  const examsEligible = sourceFilter === 'all' || sourceFilter === 'exercise';
  const resolvedUnits = useMemo(
    () => resolveScopeUnits(allUnits, unit, scope),
    [allUnits, unit, scope]
  );
  const resolvedExams = useMemo(
    () => (examsEligible ? resolveScopeExams(examPapers, resolvedUnits, scope) : []),
    [examsEligible, examPapers, resolvedUnits, scope]
  );

  const effectiveLessonScope =
    scope.mode === 'current_unit' && sourceFilter !== 'exercise' ? scope.lessonScope : 'all';

  const pool = useMemo(() => {
    const sources: QuestionSource[] =
      sourceFilter === 'all'
        ? ['vocab', 'pattern', 'exercise', 'exam']
        : sourceFilter === 'exercise'
          ? ['exercise', 'exam']
          : [sourceFilter];

    return buildMultiUnitQuestionPool(resolvedUnits, {
      lessonScope: effectiveLessonScope,
      seed,
      sources,
      examPapers: resolvedExams,
      includeAllFastExerciseKinds: true,
    });
  }, [resolvedUnits, resolvedExams, effectiveLessonScope, seed, sourceFilter]);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const stopFallbackBeat = useCallback(() => {
    if (fallbackBeatRef.current !== null) {
      window.clearInterval(fallbackBeatRef.current);
      fallbackBeatRef.current = null;
    }
  }, []);

  const startFallbackBeat = useCallback(() => {
    stopFallbackBeat();
    const ctx = ensureAudioContext();
    if (!ctx) return;
    playTone(ctx, FALLBACK_NOTES[fallbackStepRef.current], 0, 0.16, 0.16);
    fallbackBeatRef.current = window.setInterval(() => {
      fallbackStepRef.current = (fallbackStepRef.current + 1) % FALLBACK_NOTES.length;
      const activeCtx = audioCtxRef.current;
      if (activeCtx && activeCtx.state === 'running') {
        playTone(activeCtx, FALLBACK_NOTES[fallbackStepRef.current], 0, 0.16, 0.16);
      }
    }, 240);
  }, [ensureAudioContext, stopFallbackBeat]);

  const playStopBell = useCallback(() => {
    const ctx = ensureAudioContext();
    if (ctx) {
      try {
        playTone(ctx, 880, 0, 0.28, 0.28);
        playTone(ctx, 659.25, 0.12, 0.36, 0.28);
        return;
      } catch {
        // Fallback below
      }
    }
    audioManager.playSfx('pop');
  }, [ensureAudioContext]);

  const stopMusicAndTimer = useCallback(
    (resetPosition = false) => {
      isPassingRef.current = false;
      if (stopTimerRef.current !== null) {
        window.clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
      stopFallbackBeat();
      if (resetPosition) {
        fallbackStepRef.current = 0;
      }
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        if (resetPosition) {
          try {
            musicAudioRef.current.currentTime = 0;
          } catch {
            // Ignore seek errors
          }
        }
      }
    },
    [stopFallbackBeat]
  );

  useEffect(() => {
    return () => {
      stopMusicAndTimer(true);
      audioManager.stop();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopMusicAndTimer]);

  const drawNextQuestion = useCallback(() => {
    if (pool.length === 0) return null;
    const idx = cursor % pool.length;
    const item = pool[idx];
    const nextCursor = cursor + 1;
    if (nextCursor >= pool.length) {
      setCursor(0);
      setSeed((s) => s + 1);
    } else {
      setCursor(nextCursor);
    }
    return item;
  }, [pool, cursor]);

  const triggerStopAndShowQuestion = useCallback(() => {
    stopMusicAndTimer();
    playStopBell();
    const nextQ = drawNextQuestion();
    setCurrentQuestion(nextQ);
    setRevealed(false);
    setRoundCount((r) => r + 1);
    setPhase('question');
  }, [stopMusicAndTimer, playStopBell, drawNextQuestion]);

  const resumeOrStartMusic = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (!musicAudioRef.current) {
      const audio = new Audio(PASS_MUSIC_URL);
      audio.loop = true;
      audio.preload = 'auto';
      musicAudioRef.current = audio;
    }
    const audio = musicAudioRef.current;
    audio.loop = true;
    audio.muted = false;
    if (audio.ended) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }
    void audio.play().catch((err: unknown) => {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort || !isPassingRef.current) return;
      // Nếu MP3 lỗi tải hoặc bị chặn, tự chuyển sang giai điệu Web Audio dự phòng
      startFallbackBeat();
    });
  }, [startFallbackBeat]);

  const startPassing = useCallback(() => {
    if (pool.length === 0) return;
    audioManager.stop();
    stopMusicAndTimer(false);
    isPassingRef.current = true;
    // Mở khóa AudioContext ngay trong thao tác click/Space (chuẩn Safari/iPad)
    ensureAudioContext();
    setCurrentQuestion(null);
    setRevealed(false);
    setPhase('passing');

    if (!musicMuted) {
      resumeOrStartMusic();
    }

    const { minMs, maxMs } = DURATION_RANGES[durationPreset];
    const randomMs = Math.floor(minMs + Math.random() * (maxMs - minMs));
    stopTimerRef.current = window.setTimeout(() => {
      triggerStopAndShowQuestion();
    }, randomMs);
  }, [
    pool.length,
    stopMusicAndTimer,
    ensureAudioContext,
    musicMuted,
    resumeOrStartMusic,
    durationPreset,
    triggerStopAndShowQuestion,
  ]);

  const handleToggleReveal = useCallback(() => {
    const next = !revealed;
    setRevealed(next);
    if (next) {
      audioManager.playSfx('correct');
    }
  }, [revealed]);

  const handleReturnToSetup = useCallback(() => {
    stopMusicAndTimer();
    audioManager.stop();
    setPhase('idle');
    setCurrentQuestion(null);
    setRevealed(false);
  }, [stopMusicAndTimer]);

  const handleToggleMute = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    if (musicAudioRef.current) {
      musicAudioRef.current.muted = next;
    }
    if (next) {
      stopFallbackBeat();
    } else if (phase === 'passing') {
      resumeOrStartMusic();
    }
  };

  const handleSkipQuestion = () => {
    audioManager.stop();
    audioManager.playSfx('pop');
    const nextQ = drawNextQuestion();
    setCurrentQuestion(nextQ);
    setRevealed(false);
  };

  const handleChangeScope = (nextScope: GameScopeConfig) => {
    stopMusicAndTimer();
    audioManager.stop();
    // Nếu đang lọc chỉ Bài tập mà GV chọn L1/L2, tự chuyển sourceFilter về 'all' để không bao giờ ra 0 câu
    if (
      nextScope.mode === 'current_unit' &&
      nextScope.lessonScope !== 'all' &&
      sourceFilter === 'exercise'
    ) {
      setSourceFilter('all');
    }
    setScope(nextScope);
    setPhase('idle');
    setCurrentQuestion(null);
    setRevealed(false);
    setCursor(0);
    setSeed((s) => s + 1);
  };

  const handleSelectSourceFilter = (nextFilter: SourceFilter) => {
    audioManager.playSfx('pop');
    setSourceFilter(nextFilter);
    setCursor(0);
    if (nextFilter === 'exercise' && scope.mode === 'current_unit' && scope.lessonScope !== 'all') {
      setScope((prev) => ({ ...prev, lessonScope: 'all' }));
    }
  };

  const handleResetGame = () => {
    stopMusicAndTimer(true);
    audioManager.stop();
    setPhase('idle');
    setCurrentQuestion(null);
    setRevealed(false);
    setCursor(0);
    setRoundCount(0);
    setSeed((s) => s + 1);
  };

  // Phím tắt Space (Bắt đầu -> Dừng -> Hiện đáp án -> Chuyền tiếp) & A (Nghe audio câu hỏi)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (keyboardDisabled || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'idle') {
          startPassing();
        } else if (phase === 'passing') {
          triggerStopAndShowQuestion();
        } else if (phase === 'question' && !revealed) {
          handleToggleReveal();
        } else if (phase === 'question' && revealed) {
          startPassing();
        }
        return;
      }

      if (e.key.toLowerCase() === 'a' && phase === 'question' && currentQuestion) {
        if (currentQuestion.exerciseItem) {
          const audioUrl = getExerciseAudioUrl(currentQuestion.exerciseItem);
          if (audioUrl) {
            e.preventDefault();
            void audioManager.playClip(audioUrl);
          }
          return;
        }
        const isHiddenVocabAnswerAudio =
          currentQuestion.source === 'vocab' && !currentQuestion.questionText && !revealed;
        if (currentQuestion.audioUrl && !isHiddenVocabAnswerAudio) {
          e.preventDefault();
          void audioManager.playClip(currentQuestion.audioUrl, {
            fallbackText: currentQuestion.questionText ?? currentQuestion.answerText,
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    keyboardDisabled,
    phase,
    revealed,
    currentQuestion,
    startPassing,
    triggerStopAndShowQuestion,
    handleToggleReveal,
  ]);

  const handleEscape = useCallback(() => {
    if (isFullscreen) {
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  const isCompactPlayingHeader = phase !== 'idle';
  const shownInCycle = pool.length > 0 ? (cursor === 0 ? pool.length : cursor) : 0;

  return (
    <TeacherFullscreenShell
      isFullscreen={isFullscreen}
      ariaLabel="Chuyền Bóng Âm Nhạc toàn màn hình"
      onEscape={handleEscape}
    >
      <div className={cn('space-y-3', isFullscreen && 'max-w-6xl w-full mx-auto my-auto')}>
        {/* Header, Scope & Controls (tự thu gọn khi đang chuyền bóng / hiện câu hỏi để tối đa diện tích Tivi) */}
        <SurfaceCard className={cn('space-y-2.5', isCompactPlayingHeader ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B]">
                ⚽ Chuyền Bóng Âm Nhạc
              </span>

              {!isCompactPlayingHeader && (
                <>
                  {/* Preset thời gian random */}
                  <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
                    {(['10-30', '8-15'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          audioManager.playSfx('pop');
                          setDurationPreset(preset);
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                          durationPreset === preset ? 'bg-[#0EA5E9] text-white' : 'text-[#64748B]'
                        )}
                        title={`Nhạc tắt ngẫu nhiên sau ${DURATION_RANGES[preset].label}`}
                      >
                        🎲 {DURATION_RANGES[preset].label}
                      </button>
                    ))}
                  </div>

                  {/* Lọc dạng câu hỏi */}
                  <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-xl border border-[#E2E8F0]">
                    {(
                      [
                        { id: 'all' as const, label: 'Tất cả' },
                        { id: 'vocab' as const, label: 'Từ vựng' },
                        { id: 'pattern' as const, label: 'Mẫu câu' },
                        { id: 'exercise' as const, label: 'Bài tập' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectSourceFilter(opt.id)}
                        className={cn(
                          'px-2 py-1 rounded-lg font-display font-extrabold text-xs cursor-pointer',
                          sourceFilter === opt.id ? 'bg-[#58CC02] text-white' : 'text-[#64748B]'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                className={cn(
                  'min-h-[34px] px-2.5 rounded-xl border font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer',
                  musicMuted
                    ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#1CB0F6]'
                )}
                title={musicMuted ? 'Bật lại nhạc chuyền bóng' : 'Tắt tiếng nhạc nền'}
              >
                {musicMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
                {musicMuted ? 'Đang tắt nhạc' : 'Nhạc xổ số'}
              </button>

              <button
                type="button"
                onClick={() => setShowTimer((v) => !v)}
                className={cn(
                  'min-h-[34px] px-2.5 rounded-xl border font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer',
                  showTimer
                    ? 'bg-[#1CB0F6] border-[#1492CE] text-white'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#1CB0F6]'
                )}
              >
                <Timer className="w-3.5 h-3.5" /> Bấm giờ
              </button>

              {isCompactPlayingHeader ? (
                <button
                  type="button"
                  onClick={handleReturnToSetup}
                  className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#94A3B8] text-xs font-extrabold text-[#475569] inline-flex items-center gap-1 cursor-pointer"
                  title="Quay về chọn phạm vi Unit / thời gian / dạng câu hỏi"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Cài đặt
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetGame}
                  className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#94A3B8] text-xs font-extrabold text-[#475569] inline-flex items-center gap-1 cursor-pointer"
                  title="Trộn lại toàn bộ bộ câu hỏi"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Trộn lại
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className={cn(
                  'min-h-[34px] px-3 rounded-xl border-2 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer',
                  isFullscreen
                    ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                    : 'bg-[#7C3AED] border-[#5B21B6] text-white hover:bg-[#6D28D9]'
                )}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" /> Thu nhỏ
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" /> Chiếu toàn màn hình
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bộ chọn phạm vi chỉ mở khi ở trạng thái chuẩn bị để màn hình chiếu lúc chơi thật rộng */}
          {!isCompactPlayingHeader && (
            <TeacherScopeSelector
              currentUnit={unit}
              allUnits={allUnits}
              examPapers={examsEligible ? examPapers : []}
              scope={scope}
              totalQuestions={pool.length}
              onChange={handleChangeScope}
            />
          )}

          {showTimer && (
            <div className="rounded-xl overflow-hidden border border-[#BFDBFE]">
              <ClassroomTimerBar />
            </div>
          )}
        </SurfaceCard>

        {/* ================= PHASE 1: SẴN SÀNG CHUYỀN BÓNG ================= */}
        {phase === 'idle' && (
          <SurfaceCard className="p-6 sm:p-10 text-center space-y-5 bg-gradient-to-b from-[#FFFDF7] via-white to-[#EFF6FF] border-[#BAE6FD]">
            <div className="text-7xl sm:text-8xl select-none">⚽</div>
            <div className="space-y-1.5">
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#1E293B]">
                {roundCount === 0
                  ? 'Sẵn sàng Chuyền Bóng Âm Nhạc!'
                  : `Chuẩn bị Lượt ${roundCount + 1}!`}
              </h2>
              <p className="text-sm sm:text-base font-bold text-[#64748B]">
                Phát nhạc ngẫu nhiên <strong>{DURATION_RANGES[durationPreset].label}</strong> • Kho{' '}
                <strong>{pool.length} câu hỏi</strong> ({resolvedUnits.map((u) => `U${u.number}`).join(', ')})
                {resolvedExams.length > 0 && ` + ${resolvedExams.length} Đề thi thử`}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <KidButton
                variant="success"
                size="lg"
                disabled={pool.length === 0}
                onClick={startPassing}
                className="px-8 text-lg sm:text-xl"
              >
                <Play className="w-6 h-6 fill-current" /> Bắt đầu chuyền bóng (Space)
              </KidButton>
            </div>
          </SurfaceCard>
        )}

        {/* ================= PHASE 2: ĐANG CHUYỀN BÓNG (ẨN ĐỒNG HỒ) ================= */}
        {phase === 'passing' && (
          <SurfaceCard className="p-8 sm:p-12 text-center space-y-6 bg-gradient-to-br from-[#FEFCE8] via-[#FFF7ED] to-[#EFF6FF] border-4 border-[#FDE047] shadow-lg">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF8A3D] text-white font-display font-extrabold text-sm sm:text-base animate-pulse">
              <Music className="w-4 h-4" /> NHẠC ĐANG CHẠY — ĐỪNG GIỮ BÓNG LÂU!
            </div>

            <div className="py-4 flex flex-col items-center justify-center gap-5">
              <div className="text-8xl sm:text-9xl animate-bounce select-none drop-shadow-md">
                ⚽
              </div>

              {/* Sóng nhạc trực quan (không lộ thời gian còn lại) */}
              <div className="flex items-end justify-center gap-2 h-10" aria-hidden="true">
                {[
                  'bg-[#1CB0F6] h-6 animate-pulse',
                  'bg-[#58CC02] h-10 animate-bounce',
                  'bg-[#FF8A3D] h-8 animate-pulse',
                  'bg-[#8B5CF6] h-10 animate-bounce',
                  'bg-[#FFC800] h-7 animate-pulse',
                  'bg-[#1CB0F6] h-9 animate-bounce',
                  'bg-[#58CC02] h-6 animate-pulse',
                ].map((barClass, i) => (
                  <span key={i} className={cn('w-3 rounded-full', barClass)} />
                ))}
              </div>
            </div>

            <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-[#1E293B]">
              CHUYỀN BÓNG NHANH NÀO!
            </h2>

            <div className="pt-2">
              <button
                type="button"
                onClick={triggerStopAndShowQuestion}
                className="min-h-[48px] px-6 rounded-2xl bg-[#FFF1F2] border-2 border-[#FECDD3] hover:bg-[#FFE4E6] text-[#BE123C] font-display font-extrabold text-base inline-flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" /> Dừng nhạc ngay (Space)
              </button>
            </div>
          </SurfaceCard>
        )}

        {/* ================= PHASE 3: DỪNG NHẠC — HIỆN CÂU HỎI ================= */}
        {phase === 'question' && currentQuestion && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-[#FF5C6C] text-white font-display font-extrabold text-sm">
                  🛑 DỪNG BÓNG! • Lượt {roundCount}
                </span>
                {currentQuestion.unitLabel && (
                  <span className="px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-display font-extrabold text-sm">
                    {currentQuestion.unitLabel}
                  </span>
                )}
                <span className="px-3 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569] font-display font-extrabold text-sm">
                  {shownInCycle}/{pool.length} câu
                </span>
              </div>

              <button
                type="button"
                onClick={handleSkipQuestion}
                className="min-h-[40px] px-3.5 rounded-xl bg-white border-2 border-[#E2E8F0] hover:border-[#94A3B8] text-[#475569] font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                title="Đổi sang câu hỏi khác"
              >
                <SkipForward className="w-4 h-4" /> Đổi câu
              </button>
            </div>

            {/* Hiển thị câu hỏi cỡ lớn: tái sử dụng ClassroomExerciseCard nếu là ExerciseItem */}
            {currentQuestion.exerciseItem ? (
              <ClassroomExerciseCard
                item={currentQuestion.exerciseItem}
                revealed={revealed}
                audioLabel="Nghe giọng SGK (A)"
              />
            ) : (
              <SurfaceCard className="p-5 sm:p-7 border-4 border-[#E6ECF5] space-y-4">
                <p className="font-display font-extrabold text-lg sm:text-xl text-[#0284C7]">
                  {currentQuestion.titleVi}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  {currentQuestion.imageUrl && (
                    <div className="sm:col-span-5 aspect-[4/3] rounded-2xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMediaUrl(currentQuestion.imageUrl)}
                        alt="Question visual"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div
                    className={cn(
                      currentQuestion.imageUrl ? 'sm:col-span-7' : 'sm:col-span-12',
                      'space-y-3'
                    )}
                  >
                    {currentQuestion.questionText && (
                      <p
                        className="font-display font-extrabold text-2xl sm:text-4xl text-[#1E293B] leading-snug"
                        lang="en-GB"
                      >
                        ❓ {currentQuestion.questionText}
                      </p>
                    )}

                    {currentQuestion.audioUrl &&
                      (currentQuestion.source !== 'vocab' ||
                        Boolean(currentQuestion.questionText) ||
                        revealed) && (
                        <AudioPlayButton
                          audioUrl={currentQuestion.audioUrl}
                          fallbackText={currentQuestion.questionText ?? currentQuestion.answerText}
                          size="md"
                          showSlow={true}
                          label={
                            currentQuestion.source === 'vocab' && !currentQuestion.questionText
                              ? 'Nghe phát âm (A)'
                              : 'Nghe giọng SGK (A)'
                          }
                        />
                      )}

                    {revealed && (
                      <div className="rounded-2xl bg-[#ECFDDF] border-2 border-[#58CC02] p-4 space-y-1">
                        <p
                          className="font-display font-extrabold text-2xl sm:text-4xl text-[#166534]"
                          lang="en-GB"
                        >
                          ✅ {currentQuestion.answerText}
                        </p>
                        {currentQuestion.extraVi && (
                          <p className="text-base sm:text-lg font-bold text-[#15803D]">
                            {currentQuestion.extraVi}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </SurfaceCard>
            )}

            {/* Thanh thao tác tối giản 1 bước ngay dưới câu hỏi: Hiện đáp án & Chuyền tiếp */}
            <SurfaceCard className="p-3.5 sm:p-4 bg-[#F8FAFC] border-[#E2E8F0]">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleToggleReveal}
                  className={cn(
                    'min-h-[54px] px-6 rounded-2xl border-2 border-b-4 font-display font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]',
                    revealed
                      ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] hover:bg-[#DCFCE7]'
                      : 'bg-[#7C3AED] border-[#5B21B6] text-white hover:bg-[#6D28D9]'
                  )}
                >
                  {revealed ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  {revealed ? 'Ẩn đáp án' : 'Hiện đáp án (Space)'}
                </button>

                <KidButton
                  variant={revealed ? 'success' : 'primary'}
                  size="lg"
                  onClick={startPassing}
                  className="min-h-[54px] px-7 text-base sm:text-lg"
                >
                  <Play className="w-5 h-5 fill-current" />
                  {revealed ? 'Chuyền tiếp (Space)' : 'Chuyền tiếp'}
                </KidButton>
              </div>
            </SurfaceCard>
          </div>
        )}
      </div>
    </TeacherFullscreenShell>
  );
}
