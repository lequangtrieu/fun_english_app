'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Layers,
  MessageSquareText,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Check,
  Volume2,
} from 'lucide-react';
import type { ExerciseItem, GradeGrammar, GradeId, SemesterId, UnitData } from '@/types/schema';
import { inferGradeFromId } from '@/lib/storage/progressKeys';
import { VerbList, type VerbListEntry } from '@/features/patterns/VerbList';
import { audioManager } from '@/lib/audio/AudioManager';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { useProgressStore } from '@/lib/storage/useProgressStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ExerciseRunner } from '@/features/exercises/ExerciseRunner';
import { GrammarCheatSheetCard } from './GrammarCheatSheetCard';
import { cn } from '@/lib/cn';

interface SemesterReviewHubProps {
  grade: GradeId;
  semester: SemesterId;
  units: UnitData[];
  verbs: VerbListEntry[];
  grammar?: GradeGrammar | null;
  hasExams?: boolean;
}

type HubTab = 'practice' | 'custom' | 'reference' | 'grammar';

function shuffleCopy<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickBalancedExercises(units: UnitData[], count: number): ExerciseItem[] {
  const buckets = shuffleCopy(units).map((u) => shuffleCopy(u.exercises));
  const picked: ExerciseItem[] = [];
  let round = 0;
  while (picked.length < count && round < 20) {
    let added = false;
    for (const bucket of buckets) {
      if (round < bucket.length && picked.length < count) {
        picked.push(bucket[round]);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  return shuffleCopy(picked);
}

export function SemesterReviewHub({
  grade,
  semester,
  units,
  verbs,
  grammar = null,
  hasExams = false,
}: SemesterReviewHubProps) {
  const { progress } = useProgressStore();
  const [activeTab, setActiveTab] = useState<HubTab>('practice');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    units.slice(0, 3).map((u) => u.id)
  );
  const [customCount, setCustomCount] = useState<10 | 15 | 20>(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [refFilterUnit, setRefFilterUnit] = useState<string>('all');
  const [refMode, setRefMode] = useState<'vocab' | 'patterns' | 'verbs'>('vocab');
  const [activeSession, setActiveSession] = useState<{
    label: string;
    exercises: ExerciseItem[];
  } | null>(null);

  const isHk1 = semester === 'hk1';
  const splitIdx = Math.ceil(units.length / 2);
  const firstHalfUnits = useMemo(() => units.slice(0, splitIdx), [units, splitIdx]);
  const secondHalfUnits = useMemo(() => units.slice(splitIdx), [units, splitIdx]);
  const rangeStr = (list: UnitData[]) =>
    list.length > 0 ? `U${list[0].number}–U${list[list.length - 1].number}` : '';
  const firstRange = rangeStr(firstHalfUnits);
  const secondRange = rangeStr(secondHalfUnits);
  const fullRange = rangeStr(units);

  // Gom các câu học sinh từng làm sai (chưa sửa đúng) thuộc đúng khối & học kỳ này
  const mistakeExercises = useMemo(() => {
    const unresolvedIds = new Set(
      progress.mistakesBank
        .filter((m) => !m.resolved && (m.grade ?? inferGradeFromId(m.questionId, 'e5')) === grade)
        .map((m) => m.questionId)
    );
    if (unresolvedIds.size === 0) return [];
    const matched: ExerciseItem[] = [];
    for (const u of units) {
      for (const ex of u.exercises) {
        if (unresolvedIds.has(ex.id)) {
          matched.push(ex);
        }
      }
    }
    return matched;
  }, [grade, progress.mistakesBank, units]);

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units
      .filter((u) => refFilterUnit === 'all' || u.id === refFilterUnit)
      .flatMap((u) =>
        u.vocab.map((v) => ({
          ...v,
          unitNumber: u.number,
          unitIcon: u.icon,
        }))
      )
      .filter(
        (v) =>
          !q ||
          v.word.toLowerCase().includes(q) ||
          v.meaningVi.toLowerCase().includes(q) ||
          v.exampleEn.toLowerCase().includes(q)
      );
  }, [units, refFilterUnit, searchQuery]);

  const filteredPatterns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units
      .filter((u) => refFilterUnit === 'all' || u.id === refFilterUnit)
      .flatMap((u) =>
        u.patterns.map((p) => ({
          ...p,
          unitNumber: u.number,
          unitTitleEn: u.titleEn,
          unitIcon: u.icon,
        }))
      )
      .filter(
        (p) =>
          !q ||
          p.titleVi.toLowerCase().includes(q) ||
          p.questionTemplate.toLowerCase().includes(q) ||
          p.answerTemplate.toLowerCase().includes(q) ||
          p.grammarTipVi.toLowerCase().includes(q)
      );
  }, [units, refFilterUnit, searchQuery]);

  if (activeSession) {
    return (
      <ExerciseRunner
        grade={grade}
        unitId={`${semester}-review`}
        unitNumber={0}
        unitTitleEn={activeSession.label}
        tier="standard"
        exercises={activeSession.exercises}
        sessionLabel={activeSession.label}
        exitLabel={`Quay về Ôn tập ${isHk1 ? 'Học kỳ 1' : 'Học kỳ 2'}`}
        skipUnitRecord={true}
        onExit={() => setActiveSession(null)}
      />
    );
  }

  const toggleUnitSelection = (slug: string) => {
    audioManager.playSfx('pop');
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const startPack = (label: string, targetUnits: UnitData[], count: number) => {
    audioManager.playSfx('pop');
    const list = pickBalancedExercises(targetUnits, count);
    if (list.length > 0) {
      setActiveSession({ label, exercises: list });
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Semester Switcher & Quick Links */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex bg-white p-1 rounded-2xl border-2 border-[#E6ECF5]">
          <Link
            href={`/${grade}/semester/hk1`}
            className={cn(
              'px-3.5 py-2 rounded-xl font-display font-extrabold text-sm transition-all',
              isHk1 ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            📘 Học kỳ 1
          </Link>
          <Link
            href={`/${grade}/semester/hk2`}
            className={cn(
              'px-3.5 py-2 rounded-xl font-display font-extrabold text-sm transition-all',
              !isHk1 ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            📙 Học kỳ 2
          </Link>
        </div>

        {hasExams && (
          <div className="flex items-center gap-2">
            <Link href={`/${grade}/exams`}>
              <KidButton variant="gold" size="sm" className="min-h-[42px] px-3 text-sm">
                <ClipboardCheck className="w-4 h-4" /> Phòng Thi 10đ
              </KidButton>
            </Link>
          </div>
        )}
      </div>

      {/* Mode Tabs */}
      <div
        className={cn(
          'grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E6ECF5]',
          grammar ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
          verbs.length > 0 && '[&>button]:min-h-12'
        )}
      >
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('pop');
            setActiveTab('practice');
          }}
          className={cn(
            'min-h-[46px] px-2.5 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all',
            activeTab === 'practice'
              ? 'bg-[#1CB0F6] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>Chặng SGK</span>
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('pop');
            setActiveTab('custom');
          }}
          className={cn(
            'min-h-[46px] px-2.5 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all',
            activeTab === 'custom'
              ? 'bg-[#58CC02] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          <Shuffle className="w-4 h-4 shrink-0" />
          <span>Tự chọn Unit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('pop');
            setActiveTab('reference');
          }}
          className={cn(
            'min-h-[46px] px-2.5 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all',
            activeTab === 'reference'
              ? 'bg-[#A855F7] text-white shadow-sm'
              : 'text-[#64748B] hover:text-[#1E293B]'
          )}
        >
          <Search className="w-4 h-4 shrink-0" />
          <span>Tra cứu</span>
        </button>
        {grammar && (
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('pop');
              setActiveTab('grammar');
            }}
            className={cn(
              'min-h-[46px] px-2.5 py-2 rounded-xl font-display font-extrabold text-xs sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all',
              activeTab === 'grammar'
                ? 'bg-[#FF8A3D] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <BookMarked className="w-4 h-4 shrink-0" />
            <span>{grammar.irregularVerbs.length > 0 ? 'Ôn tủ V1→V2' : 'Ôn Ngữ pháp'}</span>
          </button>
        )}
      </div>

      {/* TAB 1: REVIEW PACKS (Review 1/2 or Review 3/4 + Full Semester) */}
      {activeTab === 'practice' && (
        <div className="space-y-4">
          {/* Thẻ gọn ôn lại câu hay sai (chỉ hiện khi bé có >= 1 câu sai chưa sửa thuộc học kỳ này) */}
          {mistakeExercises.length > 0 && (
            <SurfaceCard className="border-[#FCA5A5] bg-gradient-to-r from-[#FFF1F2] via-white to-[#FFF7ED] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFE4E6] text-[#BE123C] font-display font-extrabold text-xs">
                  <RotateCcw className="w-3.5 h-3.5" /> Ôn chắc lỗi sai
                </span>
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#1E293B]">
                  Ôn lại {mistakeExercises.length} câu con từng làm sai
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#64748B]">
                  Làm đúng câu nào, hệ thống sẽ tự động xóa khỏi danh sách câu cần ôn!
                </p>
              </div>
              <KidButton
                variant="coral"
                size="md"
                className="w-full sm:w-auto shrink-0"
                onClick={() => {
                  audioManager.playSfx('pop');
                  setActiveSession({
                    label: `Ôn câu từng làm sai (${isHk1 ? 'HK1' : 'HK2'})`,
                    exercises: shuffleCopy(mistakeExercises).slice(0, 15),
                  });
                }}
              >
                <RotateCcw className="w-4 h-4" /> Ôn ngay ({Math.min(15, mistakeExercises.length)} câu)
              </KidButton>
            </SurfaceCard>
          )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SurfaceCard className="border-[#1CB0F6]/50 bg-gradient-to-b from-white to-[#EFF6FF] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] font-display font-bold text-xs">
                {isHk1 ? 'Review 1 • Nửa đầu HK1' : 'Review 3 • Nửa đầu HK2'}
              </span>
              <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                {isHk1 ? `📘 Review 1 (${firstRange})` : `📙 Review 3 (${firstRange})`}
              </h3>
              <p className="text-sm font-semibold text-[#475569]">
                Trộn đều 15 câu nghe – đọc – ghép từ – ngữ pháp xuyên suốt {firstHalfUnits.length} Unit đầu học kỳ.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {firstHalfUnits.map((u) => (
                  <span
                    key={u.id}
                    className="px-2 py-0.5 rounded-lg bg-white border border-[#BFDBFE] text-xs font-bold text-[#1E293B]"
                  >
                    {u.icon} U{u.number}
                  </span>
                ))}
              </div>
            </div>
            <KidButton
              variant="primary"
              size="md"
              className="w-full"
              onClick={() =>
                startPack(
                  isHk1 ? `Review 1 (${firstRange})` : `Review 3 (${firstRange})`,
                  firstHalfUnits,
                  15
                )
              }
            >
              Ôn ngay (15 câu)
            </KidButton>
          </SurfaceCard>

          <SurfaceCard className="border-[#58CC02]/50 bg-gradient-to-b from-white to-[#F7FEE7] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] font-display font-bold text-xs">
                {isHk1 ? 'Review 2 • Trọng tâm thi CK1' : 'Review 4 • Trọng tâm thi CK2'}
              </span>
              <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                {isHk1 ? `📗 Review 2 (${secondRange})` : `📗 Review 4 (${secondRange})`}
              </h3>
              <p className="text-sm font-semibold text-[#475569]">
                Chiếm 60–70% nội dung đề thi cuối kỳ! Ôn thật chắc {secondHalfUnits.length} Unit nửa sau học kỳ.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {secondHalfUnits.map((u) => (
                  <span
                    key={u.id}
                    className="px-2 py-0.5 rounded-lg bg-white border border-[#BBF7D0] text-xs font-bold text-[#1E293B]"
                  >
                    {u.icon} U{u.number}
                  </span>
                ))}
              </div>
            </div>
            <KidButton
              variant="success"
              size="md"
              className="w-full"
              onClick={() =>
                startPack(
                  isHk1 ? `Review 2 (${secondRange})` : `Review 4 (${secondRange})`,
                  secondHalfUnits,
                  15
                )
              }
            >
              Ôn trọng tâm (15 câu)
            </KidButton>
          </SurfaceCard>

          <SurfaceCard className="border-[#FF8A3D]/60 bg-gradient-to-b from-white to-[#FFF7ED] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFEDD5] text-[#C2410C] font-display font-bold text-xs">
                <Sparkles className="w-3.5 h-3.5" /> Tổng ôn {units.length} Unit
              </span>
              <h3 className="font-display font-extrabold text-2xl text-[#1E293B]">
                {isHk1 ? `🏆 Tổng ôn HK1 (${fullRange})` : `🏆 Tổng ôn HK2 (${fullRange})`}
              </h3>
              <p className="text-sm font-semibold text-[#475569]">
                20 câu tổng hợp toàn bộ {units.length} Unit — bước chạy đà hoàn hảo trước kỳ kiểm tra!
              </p>
              <p className="text-xs font-extrabold text-[#EA580C]">
                ⏱️ ~8 phút • 2 câu/Unit • Đầy đủ các dạng bài
              </p>
            </div>
            <KidButton
              variant="coral"
              size="md"
              className="w-full"
              onClick={() =>
                startPack(
                  isHk1 ? `Tổng ôn Học kỳ 1 (${fullRange})` : `Tổng ôn Học kỳ 2 (${fullRange})`,
                  units,
                  20
                )
              }
            >
              Chinh phục 20 câu
            </KidButton>
          </SurfaceCard>
        </div>
        </div>
      )}

      {/* TAB 2: CUSTOM MULTI-UNIT MIX */}
      {activeTab === 'custom' && (
        <SurfaceCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-extrabold text-xl text-[#1E293B]">
                🎛️ Chọn các Unit con muốn ôn ghép
              </h3>
              <p className="text-sm font-semibold text-[#64748B]">
                Chạm để bật/tắt Unit. Hệ thống sẽ trộn đều câu hỏi từ các Unit con chọn!
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedSlugs(units.map((u) => u.id))}
                className="text-xs font-extrabold text-[#1CB0F6] hover:underline cursor-pointer"
              >
                Chọn tất cả
              </button>
              <span className="text-[#CBD5E1]">|</span>
              <button
                type="button"
                onClick={() => setSelectedSlugs([])}
                className="text-xs font-extrabold text-[#64748B] hover:underline cursor-pointer"
              >
                Bỏ chọn
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {units.map((u) => {
              const selected = selectedSlugs.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggleUnitSelection(u.id)}
                  className={cn(
                    'min-h-[60px] p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2',
                    selected
                      ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534] shadow-xs'
                      : 'bg-white border-[#E6ECF5] text-[#475569] hover:border-[#94A3B8]'
                  )}
                >
                  <span className="text-xl shrink-0">{u.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-extrabold text-sm leading-tight">
                      Unit {u.number}
                    </p>
                    <p className="text-[11px] font-semibold truncate">{u.titleEn}</p>
                  </div>
                  {selected && <Check className="w-4 h-4 shrink-0 text-[#58CC02]" />}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t-2 border-[#F1F5F9]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[#475569]">Số câu hỏi:</span>
              {([10, 15, 20] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setCustomCount(cnt)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl font-display font-bold text-sm border-2 cursor-pointer',
                    customCount === cnt
                      ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                      : 'bg-white text-[#475569] border-[#E6ECF5]'
                  )}
                >
                  {cnt} câu
                </button>
              ))}
            </div>

            <KidButton
              variant="success"
              size="md"
              disabled={selectedSlugs.length === 0}
              onClick={() => {
                const chosen = units.filter((u) => selectedSlugs.includes(u.id));
                const nums = chosen.map((u) => `U${u.number}`).join(', ');
                startPack(`Ôn tự chọn (${nums})`, chosen, customCount);
              }}
            >
              <Shuffle className="w-5 h-5" /> Bắt đầu ôn {selectedSlugs.length} Unit
            </KidButton>
          </div>
        </SurfaceCard>
      )}

      {/* TAB 3: SEARCHABLE SEMESTER VOCAB & PATTERN REFERENCE */}
      {activeTab === 'reference' && (
        <div className="space-y-4">
          <SurfaceCard className="space-y-3 p-4">
            <div className="flex flex-col lg:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Tìm từ hoặc mẫu câu"
                  placeholder={refMode === 'verbs' ? 'Tìm swim, swam hoặc bơi…' : 'Tìm từ tiếng Anh hoặc nghĩa tiếng Việt (vd: dentist, mùa thu, should...)'}
                  className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl border-2 border-[#E6ECF5] focus:border-[#1CB0F6] focus:outline-none text-base font-semibold bg-[#F8FAFC]"
                />
              </div>

              <div className={cn('grid gap-1 bg-[#F8FAFC] p-1 rounded-2xl border-2 border-[#E6ECF5] shrink-0 [&>button]:min-h-12', verbs.length ? 'grid-cols-3' : 'grid-cols-2')}>
                <button
                  type="button"
                  onClick={() => setRefMode('vocab')}
                  className={cn(
                    'px-3 py-2 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer',
                    refMode === 'vocab' ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
                  )}
                >
                  <BookOpen className="w-4 h-4" /> Từ vựng ({filteredVocab.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRefMode('patterns')}
                  className={cn(
                    'px-3 py-2 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer',
                    refMode === 'patterns' ? 'bg-[#A855F7] text-white' : 'text-[#64748B]'
                  )}
                >
                  <MessageSquareText className="w-4 h-4" /> Mẫu câu ({filteredPatterns.length})
                </button>
                {verbs.length > 0 && (
                  <button type="button" aria-pressed={refMode === 'verbs'} onClick={() => setRefMode('verbs')}
                    className="cursor-pointer px-2 rounded-xl font-display font-bold text-teal-800 aria-pressed:bg-teal-700 aria-pressed:text-white">
                    Động từ
                  </button>
                )}
              </div>
            </div>

            {/* Unit Filter Pills */}
            <div className={cn('flex gap-1.5 overflow-x-auto pb-1', refMode === 'verbs' && 'hidden')}>
              <button
                type="button"
                onClick={() => setRefFilterUnit('all')}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-extrabold border shrink-0 cursor-pointer',
                  refFilterUnit === 'all'
                    ? 'bg-[#1E293B] text-white border-[#1E293B]'
                    : 'bg-white text-[#475569] border-[#E6ECF5]'
                )}
              >
                Tất cả {units.length} Unit
              </button>
              {units.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setRefFilterUnit(u.id)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-extrabold border shrink-0 cursor-pointer',
                    refFilterUnit === u.id
                      ? 'bg-[#1CB0F6] text-white border-[#1CB0F6]'
                      : 'bg-white text-[#475569] border-[#E6ECF5]'
                  )}
                >
                  {u.icon} U{u.number}
                </button>
              ))}
            </div>
          </SurfaceCard>

          {refMode === 'verbs' ? (
            <SurfaceCard className="p-5">
              <h2 className="font-display text-xl font-bold text-teal-800">
                Sổ tay động từ quá khứ ({verbs.length})
              </h2>
              <p className="text-lg text-slate-600">Động từ gốc → Dạng quá khứ</p>
              <VerbList entries={verbs} query={searchQuery} />
            </SurfaceCard>
          ) : refMode === 'vocab' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredVocab.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => void audioManager.playClip(v.audioUrl, { fallbackText: v.word })}
                  className="text-left rounded-2xl bg-white border-2 border-[#E6ECF5] hover:border-[#1CB0F6] p-3 flex items-center gap-3 transition-all cursor-pointer active:scale-[0.99]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMediaUrl(v.imageUrl)}
                    alt={v.word}
                    loading="lazy"
                    className="w-16 h-16 rounded-xl object-cover bg-[#F8FAFC] border border-[#E6ECF5] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8]">
                        U{v.unitNumber}
                      </span>
                      <span className="font-display font-extrabold text-base sm:text-lg text-[#1E293B] truncate">
                        {v.word}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#64748B]">{v.ipa}</p>
                    <p className="text-sm font-bold text-[#475569] truncate">{v.meaningVi}</p>
                  </div>
                  <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1CB0F6] flex items-center justify-center shrink-0">
                    <Volume2 className="w-5 h-5" />
                  </span>
                </button>
              ))}
              {filteredVocab.length === 0 && (
                <p className="col-span-full text-center py-8 font-bold text-[#64748B]">
                  Không tìm thấy từ nào khớp với &ldquo;{searchQuery}&rdquo;. Con thử gõ từ khóa ngắn hơn nhé!
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPatterns.map((p) => (
                <SurfaceCard key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#6D28D9]">
                      {p.unitIcon} Unit {p.unitNumber} • Lesson {p.lesson}
                    </span>
                    <span className="text-xs font-bold text-[#64748B] truncate">{p.titleVi}</span>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E6ECF5] p-3 space-y-1">
                    <p className="font-display font-extrabold text-base sm:text-lg text-[#0284C7]">
                      ❓ {p.questionTemplate}
                    </p>
                    <p className="font-display font-extrabold text-base sm:text-lg text-[#16A34A]">
                      💬 {p.answerTemplate}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#475569]">💡 {p.grammarTipVi}</p>
                </SurfaceCard>
              ))}
              {filteredPatterns.length === 0 && (
                <p className="text-center py-8 font-bold text-[#64748B]">
                  Không tìm thấy mẫu câu nào khớp với &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: QUICK GRAMMAR & IRREGULAR VERBS CHEAT SHEET */}
      {activeTab === 'grammar' && grammar && <GrammarCheatSheetCard grammar={grammar} />}
    </div>
  );
}

