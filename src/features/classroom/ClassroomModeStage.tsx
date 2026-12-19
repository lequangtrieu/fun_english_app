'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Plus,
  RotateCcw,
  Shuffle,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import type { UnitData, VocabItem } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { audioManager } from '@/lib/audio/AudioManager';
import { AudioPlayButton } from '@/components/audio/AudioPlayButton';
import { cn } from '@/lib/cn';

interface ClassroomModeStageProps {
  unit: UnitData;
  initialMode?: 'vocab' | 'patterns';
  onClose: () => void;
}

export function ClassroomModeStage({
  unit,
  initialMode = 'vocab',
  onClose,
}: ClassroomModeStageProps) {
  const [stageMode, setStageMode] = useState<'vocab' | 'patterns'>(initialMode);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  // Flashcard classroom state
  const [deck, setDeck] = useState<VocabItem[]>(() => [...unit.vocab]);
  const [cardIdx, setCardIdx] = useState(0);
  const [showWord, setShowWord] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [showExample, setShowExample] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);

  // Sentence Builder classroom state
  const [patternIdx, setPatternIdx] = useState(0);
  const [slotIdx, setSlotIdx] = useState(0);
  const [hideAnswer, setHideAnswer] = useState(false);

  // Optional 2-Team Quick Scoreboard for class warm-up games
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [teamAScore, setTeamAScore] = useState(0);
  const [teamBScore, setTeamBScore] = useState(0);

  const currentCard = deck[cardIdx] ?? deck[0];
  const currentPattern = unit.patterns[patternIdx] ?? unit.patterns[0];
  const primarySlot = currentPattern?.slots[0];
  const currentOption = primarySlot?.options[slotIdx] ?? primarySlot?.options[0];

  // Lock background body scroll while Classroom Mode is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      audioManager.stop();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Preload current & next vocab card audio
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
    if (isShuffled) {
      setDeck([...unit.vocab]);
      setCardIdx(0);
      setIsShuffled(false);
    } else {
      const copy = [...unit.vocab];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setDeck(copy);
      setCardIdx(0);
      setIsShuffled(true);
    }
  };

  // Keyboard / Presenter Remote shortcuts:
  // ArrowLeft / ArrowRight: prev/next card or pattern option
  // Space: toggle reveal word / reveal answer
  // KeyA: play current SGK audio
  // Digit 1..4 (in patterns mode): jump to option 1..4
  // Escape: close Classroom Mode (if not exiting native fullscreen first)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!document.fullscreenElement) {
          onClose();
        }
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
        } else if (e.key.toLowerCase() === 'a' && currentCard) {
          e.preventDefault();
          void audioManager.playClip(currentCard.audioUrl, { fallbackText: currentCard.word });
        }
      } else {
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
            if (opt?.audioUrl) {
              void audioManager.playClip(opt.audioUrl, { fallbackText: opt.answerEn ?? opt.en });
            }
          }
        } else if (e.key.toLowerCase() === 'a' && currentOption?.audioUrl) {
          e.preventDefault();
          void audioManager.playClip(currentOption.audioUrl, {
            fallbackText: currentOption.answerEn ?? currentOption.en,
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageMode, handleNextCard, handlePrevCard, currentCard, primarySlot, currentOption, onClose]);

  const addTeamPoint = (team: 'A' | 'B') => {
    audioManager.playSfx('correct');
    if (team === 'A') setTeamAScore((s) => s + 1);
    else setTeamBScore((s) => s + 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chế độ Chiếu bảng lớp FunEnglish"
      className="fixed inset-0 z-50 bg-[#FFFDF7] flex flex-col overflow-hidden select-none"
    >
      {/* Top Projector Toolbar — Clean, Zero Student Personal Info */}
      <header className="shrink-0 bg-white border-b-2 border-[#E6ECF5] px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Unit Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 border-b-2"
            style={{
              backgroundColor: `${unit.themeColor}22`,
              borderColor: `${unit.themeColor}66`,
            }}
          >
            {unit.icon}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] font-display font-extrabold text-xs">
                📺 CHIẾU LỚP
              </span>
              <span className="font-display font-extrabold text-base sm:text-xl text-[#1E293B] truncate">
                Unit {unit.number}: {unit.titleEn}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="inline-flex bg-[#F1F5F9] p-1 rounded-2xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setStageMode('vocab');
            }}
            className={cn(
              'min-h-[40px] px-3.5 sm:px-5 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-1.5 cursor-pointer transition-all',
              stageMode === 'vocab'
                ? 'bg-[#1CB0F6] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#1E293B]'
            )}
          >
            <BookOpen className="w-4 h-4" />
            <span>Từ vựng ({deck.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setStageMode('patterns');
            }}
            className={cn(
              'min-h-[40px] px-3.5 sm:px-5 rounded-xl font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-1.5 cursor-pointer transition-all',
              stageMode === 'patterns'
                ? 'bg-[#FF8A3D] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#1E293B]'
            )}
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Mẫu câu</span>
          </button>
        </div>

        {/* Right: Team Scoreboard Toggle, Native Fullscreen, Exit */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScoreboard((v) => !v)}
            title="Bật/tắt bảng điểm 2 đội chơi trên lớp"
            className={cn(
              'min-h-[40px] px-3 rounded-xl border-2 font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-all',
              showScoreboard
                ? 'bg-[#FEFCE8] border-[#FDE047] text-[#B45309]'
                : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#FDE047]'
            )}
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden sm:inline">2 Đội</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isBrowserFullscreen ? 'Thu nhỏ màn hình' : 'Phóng toàn màn hình Tivi/Máy chiếu'}
            className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl border-2 border-[#E6ECF5] bg-white hover:border-[#1CB0F6] text-[#475569] font-display font-bold text-sm items-center gap-1.5 cursor-pointer"
          >
            {isBrowserFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" /> Thu nhỏ
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" /> Toàn màn hình
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFF1F2] border-2 border-[#FECDD3] hover:bg-[#FFE4E6] text-[#BE123C] font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" /> Thoát
          </button>
        </div>
      </header>

      {/* Optional Compact 2-Team Classroom Scoreboard Strip */}
      {showScoreboard && (
        <div className="shrink-0 bg-[#FEFCE8] border-b-2 border-[#FEF08A] px-4 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <div className="flex items-center gap-2.5 bg-white px-3.5 py-1.5 rounded-2xl border-2 border-[#BAE6FD]">
            <span className="font-display font-extrabold text-base text-[#0284C7]">🔵 Team A</span>
            <span className="font-display font-extrabold text-2xl text-[#1E293B] min-w-[28px] text-center">
              {teamAScore}
            </span>
            <button
              type="button"
              onClick={() => addTeamPoint('A')}
              className="w-8 h-8 rounded-xl bg-[#1CB0F6] text-white flex items-center justify-center cursor-pointer active:scale-95"
              aria-label="Cộng 1 điểm cho Team A"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 bg-white px-3.5 py-1.5 rounded-2xl border-2 border-[#FED7AA]">
            <span className="font-display font-extrabold text-base text-[#EA580C]">🟠 Team B</span>
            <span className="font-display font-extrabold text-2xl text-[#1E293B] min-w-[28px] text-center">
              {teamBScore}
            </span>
            <button
              type="button"
              onClick={() => addTeamPoint('B')}
              className="w-8 h-8 rounded-xl bg-[#FF8A3D] text-white flex items-center justify-center cursor-pointer active:scale-95"
              aria-label="Cộng 1 điểm cho Team B"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setTeamAScore(0);
              setTeamBScore(0);
            }}
            className="text-xs font-extrabold text-[#64748B] hover:text-[#1E293B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đặt lại điểm
          </button>
        </div>
      )}

      {/* MAIN PROJECTOR STAGE */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-8 py-4 sm:py-6 flex flex-col justify-center">
        {/* ================= MODE 1: GIANT FLASHCARD STAGE ================= */}
        {stageMode === 'vocab' && currentCard && (
          <div className="max-w-6xl w-full mx-auto space-y-4 sm:space-y-5">
            {/* Teacher Quick Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWord((v) => !v)}
                  className={cn(
                    'min-h-[42px] px-3.5 rounded-xl border-2 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showWord
                      ? 'bg-white border-[#1CB0F6] text-[#0369A1]'
                      : 'bg-[#1CB0F6] border-[#1492CE] text-white'
                  )}
                >
                  {showWord ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {showWord ? 'Đang hiện chữ Anh' : 'Đang ẩn chữ (Đố lớp)'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowVi((v) => !v)}
                  className={cn(
                    'min-h-[42px] px-3.5 rounded-xl border-2 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showVi
                      ? 'bg-white border-[#58CC02] text-[#15803D]'
                      : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]'
                  )}
                >
                  🇻🇳 {showVi ? 'Hiện nghĩa Việt' : 'Ẩn nghĩa Việt'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowExample((v) => !v)}
                  className={cn(
                    'min-h-[42px] px-3.5 rounded-xl border-2 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    showExample
                      ? 'bg-[#FFF7ED] border-[#FF8A3D] text-[#C2410C]'
                      : 'bg-white border-[#E6ECF5] text-[#475569]'
                  )}
                >
                  💬 {showExample ? 'Đang hiện ví dụ' : 'Hiện câu ví dụ'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleShuffle}
                  className={cn(
                    'min-h-[42px] px-3.5 rounded-xl border-2 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer',
                    isShuffled
                      ? 'bg-[#F5F3FF] border-[#8B5CF6] text-[#6D28D9]'
                      : 'bg-white border-[#E6ECF5] text-[#475569]'
                  )}
                >
                  <Shuffle className="w-4 h-4" /> {isShuffled ? 'Đã trộn ngẫu nhiên' : 'Trộn thẻ'}
                </button>
              </div>

              <span className="font-display font-extrabold text-base sm:text-lg text-[#64748B]">
                Thẻ {cardIdx + 1} / {deck.length} • Lesson {currentCard.lesson}
              </span>
            </div>

            {/* Giant High-Contrast Classroom Card */}
            <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              {/* Left: Crisp Giant Illustration */}
              <div
                onClick={() =>
                  void audioManager.playClip(currentCard.audioUrl, {
                    fallbackText: currentCard.word,
                  })
                }
                title="Chạm vào tranh để phát âm chuẩn SGK"
                className="lg:col-span-6 aspect-[4/3] w-full rounded-3xl bg-[#F8FAFC] border-2 border-[#E6ECF5] p-3 flex items-center justify-center cursor-pointer hover:border-[#1CB0F6] transition-all"
              >
                <img
                  src={getMediaUrl(currentCard.imageUrl)}
                  alt={currentCard.word}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Right: Giant Typography for Back-of-Classroom Readability */}
              <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4 sm:space-y-5">
                {showWord ? (
                  <>
                    <h2 className="font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl text-[#1E293B] leading-tight break-words">
                      {currentCard.word}
                    </h2>
                    {currentCard.ipa && (
                      <p className="font-body font-bold text-2xl sm:text-3xl text-[#1CB0F6]">
                        {currentCard.ipa}
                      </p>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWord(true)}
                    className="w-full py-8 px-6 rounded-3xl border-4 border-dashed border-[#BAE6FD] bg-[#F0F9FF] hover:bg-[#E0F2FE] text-center cursor-pointer transition-all"
                  >
                    <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#0284C7]">
                      ❓ Đố cả lớp: Đây là từ gì?
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#64748B] mt-1">
                      Bấm vào đây hoặc nhấn phím Space để hiện chữ!
                    </p>
                  </button>
                )}

                {showVi && (
                  <div className="px-5 py-2.5 rounded-2xl bg-[#ECFDDF] border-2 border-[#86EFAC]">
                    <p className="font-display font-extrabold text-2xl sm:text-3xl text-[#166534]">
                      {currentCard.meaningVi}
                    </p>
                  </div>
                )}

                {showExample && (
                  <div className="w-full rounded-2xl bg-[#FFF7ED] border-2 border-[#FED7AA] p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-extrabold text-xl sm:text-2xl text-[#1E293B]">
                        &ldquo;{currentCard.exampleEn}&rdquo;
                      </p>
                      {currentCard.exampleAudioUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            void audioManager.playClip(currentCard.exampleAudioUrl!, {
                              fallbackText: currentCard.exampleEn,
                            })
                          }
                          className="w-11 h-11 rounded-xl bg-[#FF8A3D] text-white flex items-center justify-center shrink-0 cursor-pointer"
                          aria-label="Nghe câu ví dụ"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                    {showVi && (
                      <p className="text-base sm:text-lg font-bold text-[#64748B]">
                        {currentCard.exampleVi}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  <AudioPlayButton
                    audioUrl={currentCard.audioUrl}
                    fallbackText={currentCard.word}
                    size="md"
                    showSlow={true}
                    label="Nghe giọng SGK"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Navigation Controls + Presenter Hint */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevCard}
                className="min-h-[56px] px-5 sm:px-7 rounded-2xl bg-white border-2 border-b-4 border-[#CBD5E1] hover:border-[#1CB0F6] font-display font-extrabold text-lg text-[#1E293B] inline-flex items-center gap-2 cursor-pointer active:translate-y-[2px]"
              >
                <ChevronLeft className="w-6 h-6" /> Thẻ trước
              </button>

              <p className="hidden md:block text-xs font-bold text-[#94A3B8]">
                Phím tắt trình chiếu: ← / → chuyển thẻ • Space ẩn/hiện chữ • A nghe phát âm • ESC thoát
              </p>

              <button
                type="button"
                onClick={handleNextCard}
                className="min-h-[56px] px-5 sm:px-7 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1492CE] hover:bg-[#29B9FF] font-display font-extrabold text-lg text-white inline-flex items-center gap-2 cursor-pointer active:translate-y-[2px]"
              >
                Thẻ tiếp <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          </div>
        )}

        {/* ================= MODE 2: GIANT SENTENCE BUILDER STAGE ================= */}
        {stageMode === 'patterns' && currentPattern && currentOption && (
          <div className="max-w-6xl w-full mx-auto space-y-4 sm:space-y-5">
            {/* Lesson Switcher + Hide Answer Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex bg-[#FFF7ED] p-1 rounded-2xl border-2 border-[#FED7AA]">
                {unit.patterns.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('pop');
                      setPatternIdx(idx);
                      setSlotIdx(0);
                    }}
                    className={cn(
                      'min-h-[42px] px-5 rounded-xl font-display font-extrabold text-base sm:text-lg cursor-pointer transition-all',
                      idx === patternIdx
                        ? 'bg-[#FF8A3D] text-white shadow-xs'
                        : 'text-[#9A3412] hover:bg-white/60'
                    )}
                  >
                    Lesson {p.lesson}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setHideAnswer((v) => !v)}
                className={cn(
                  'min-h-[42px] px-4 rounded-xl border-2 font-display font-bold text-sm sm:text-base inline-flex items-center gap-1.5 cursor-pointer',
                  hideAnswer
                    ? 'bg-[#58CC02] border-[#46A302] text-white'
                    : 'bg-white border-[#58CC02] text-[#15803D]'
                )}
              >
                {hideAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {hideAnswer ? 'Đang che đáp án (Hỏi cả lớp)' : 'Che câu trả lời'}
              </button>
            </div>

            {/* 4 Picture Prompt Cards */}
            {primarySlot && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {primarySlot.options.map((opt, idx) => {
                  const active = idx === slotIdx;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSlotIdx(idx);
                        audioManager.playSfx('pop');
                        if (opt.audioUrl) {
                          void audioManager.playClip(opt.audioUrl, {
                            fallbackText: opt.answerEn ?? opt.en,
                          });
                        }
                      }}
                      className={cn(
                        'rounded-2xl border-3 border-b-4 p-2.5 bg-white transition-all cursor-pointer flex flex-col items-center gap-2',
                        active
                          ? 'border-[#1CB0F6] bg-[#EFF6FF] ring-2 ring-[#1CB0F6]/30 -translate-y-0.5'
                          : 'border-[#E6ECF5] hover:border-[#94A3B8]'
                      )}
                    >
                      {opt.imageUrl && (
                        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#F8FAFC]">
                          <img
                            src={getMediaUrl(opt.imageUrl)}
                            alt={opt.en}
                            className="w-full h-full object-contain p-1"
                          />
                          <span
                            className={cn(
                              'absolute top-1.5 left-1.5 w-7 h-7 rounded-full font-display font-extrabold text-sm flex items-center justify-center',
                              active ? 'bg-[#1CB0F6] text-white' : 'bg-white/95 text-[#475569] border border-[#E6ECF5]'
                            )}
                          >
                            {idx + 1}
                          </span>
                        </div>
                      )}
                      <span className="font-display font-extrabold text-sm sm:text-base text-[#1E293B] line-clamp-1">
                        {opt.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Giant Q&A Projector Box */}
            <div className="rounded-3xl bg-white border-4 border-[#E6ECF5] shadow-md p-5 sm:p-8 space-y-5">
              {/* Question Line */}
              <div className="rounded-2xl bg-[#F0F9FF] border-2 border-[#BAE6FD] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0284C7]">
                    ❓ CÂU HỎI (QUESTION)
                  </span>
                  <p className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-[#0369A1] leading-tight">
                    {currentOption.questionEn ?? currentPattern.questionTemplate}
                  </p>
                </div>
                {currentOption.questionAudioUrl && (
                  <div className="shrink-0">
                    <AudioPlayButton
                      audioUrl={currentOption.questionAudioUrl}
                      fallbackText={currentOption.questionEn ?? currentPattern.questionTemplate}
                      size="md"
                      showSlow={false}
                      label="Nghe câu hỏi"
                    />
                  </div>
                )}
              </div>

              {/* Answer Line */}
              <div className="rounded-2xl bg-[#F7FEE7] border-2 border-[#BBF7D0] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#15803D]">
                    💬 CÂU TRẢ LỜI (ANSWER)
                  </span>
                  {hideAnswer ? (
                    <button
                      type="button"
                      onClick={() => setHideAnswer(false)}
                      className="block text-left font-display font-extrabold text-2xl sm:text-3xl text-[#15803D]/70 hover:text-[#15803D] cursor-pointer py-1"
                    >
                      👀 Bấm vào đây hoặc Space để mở câu trả lời...
                    </button>
                  ) : (
                    <p className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-[#166534] leading-tight">
                      {currentOption.answerEn ?? currentPattern.answerTemplate}
                    </p>
                  )}
                </div>
                {currentOption.audioUrl && (
                  <div className="shrink-0">
                    <AudioPlayButton
                      audioUrl={currentOption.audioUrl}
                      fallbackText={currentOption.answerEn ?? currentPattern.answerTemplate}
                      size="md"
                      showSlow={true}
                      label="Nghe đáp án"
                    />
                  </div>
                )}
              </div>

              {/* Grammar Tip Footer */}
              <div className="rounded-2xl bg-[#FEFCE8] border-2 border-[#FEF08A] px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-sm sm:text-base font-bold text-[#854D0E]">
                  💡 <strong>Ghi nhớ:</strong> {currentPattern.grammarTipVi}
                </p>
                <span className="hidden lg:block text-xs font-bold text-[#A16207] shrink-0">
                  Phím 1–4 đổi tranh • Space ẩn/hiện đáp án
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
