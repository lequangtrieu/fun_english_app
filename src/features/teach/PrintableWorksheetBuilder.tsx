'use client';

import React, { useMemo, useState } from 'react';
import { Check, Printer, Shuffle } from 'lucide-react';
import type { ExerciseItem, UnitData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { cn } from '@/lib/cn';

/** Only pick paper-friendly exercises (no listening audio required!) */
function isPrintableExercise(ex: ExerciseItem): boolean {
  return (
    ex.kind === 'picture_to_word' ||
    ex.kind === 'multiple_choice' ||
    ex.kind === 'fill_in_blank' ||
    ex.kind === 'reorder_words' ||
    ex.kind === 'match_pairs'
  );
}

function getAnswerKeyText(ex: ExerciseItem): string {
  switch (ex.kind) {
    case 'picture_to_word':
      return ex.answer;
    case 'multiple_choice': {
      const opt = ex.options.find((o) => o.id === ex.answerId);
      return opt ? `${opt.id.toUpperCase()}. ${opt.text}` : ex.answerId.toUpperCase();
    }
    case 'fill_in_blank':
      return ex.acceptedAnswers[0];
    case 'reorder_words':
      return ex.acceptedSentences[0];
    case 'match_pairs':
      return ex.pairs.map((p, idx) => `${idx + 1} – ${p.right}`).join(' | ');
    default:
      return '';
  }
}

export function PrintableWorksheetBuilder({ units }: { units: UnitData[] }) {
  const [semester, setSemester] = useState<'hk1' | 'hk2'>('hk1');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(['unit-01', 'unit-02']);
  const [questionCount, setQuestionCount] = useState<10 | 15 | 20>(10);
  const [schoolName, setSchoolName] = useState('TRƯỜNG TIỂU HỌC .....................');
  const [sheetTitle, setSheetTitle] = useState('PHIẾU ÔN TẬP TIẾNG ANH 5 (MINI-TEST 15 PHÚT)');
  const [includeKey, setIncludeKey] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(1);

  const semesterUnits = useMemo(
    () => units.filter((u) => u.semester === semester),
    [units, semester]
  );

  const toggleUnit = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSwitchSemester = (sem: 'hk1' | 'hk2') => {
    setSemester(sem);
    const defaults = units
      .filter((u) => u.semester === sem)
      .slice(0, 2)
      .map((u) => u.id);
    setSelectedSlugs(defaults);
  };

  const selectedQuestions = useMemo(() => {
    const chosenUnits = units.filter((u) => selectedSlugs.includes(u.id));
    const pool = chosenUnits.flatMap((u) =>
      u.exercises.filter(isPrintableExercise).map((ex) => ({ ex, unitNumber: u.number }))
    );

    // Deterministic shuffle controlled by shuffleSeed so teacher can regenerate sets
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(((i + 1) * (shuffleSeed * 29 + 7) * 19) % (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, questionCount);
  }, [units, selectedSlugs, questionCount, shuffleSeed]);

  const unitBadgeText = useMemo(() => {
    const nums = units
      .filter((u) => selectedSlugs.includes(u.id))
      .map((u) => `Unit ${u.number}`)
      .join(', ');
    return nums || 'Chưa chọn Unit';
  }, [units, selectedSlugs]);

  return (
    <div className="space-y-5">
      {/* Configuration Controls — Automatically Hidden When Printing! */}
      <SurfaceCard className="no-print p-4 sm:p-5 space-y-4 border-[#BFDBFE] bg-gradient-to-b from-[#EFF6FF]/60 to-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#1E293B]">
              🖨️ Tạo &amp; In nhanh Phiếu Bài tập A4 (kèm Đáp án)
            </h2>
            <p className="text-sm font-semibold text-[#64748B]">
              Tự động lọc các câu hỏi làm trên giấy (không cần loa) và dàn trang chuẩn khổ A4!
            </p>
          </div>
          <div className="inline-flex bg-white p-1 rounded-xl border-2 border-[#E6ECF5]">
            <button
              type="button"
              onClick={() => handleSwitchSemester('hk1')}
              className={cn(
                'px-3 py-1.5 rounded-lg font-display font-extrabold text-xs sm:text-sm cursor-pointer',
                semester === 'hk1' ? 'bg-[#1CB0F6] text-white' : 'text-[#64748B]'
              )}
            >
              HK1 (U1–10)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSemester('hk2')}
              className={cn(
                'px-3 py-1.5 rounded-lg font-display font-extrabold text-xs sm:text-sm cursor-pointer',
                semester === 'hk2' ? 'bg-[#FF8A3D] text-white' : 'text-[#64748B]'
              )}
            >
              HK2 (U11–20)
            </button>
          </div>
        </div>

        {/* Unit Multi-Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {semesterUnits.map((u) => {
            const active = selectedSlugs.includes(u.id);
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => toggleUnit(u.id)}
                className={cn(
                  'px-2.5 py-2 rounded-xl border-2 text-left text-xs font-extrabold flex items-center justify-between gap-1 cursor-pointer',
                  active
                    ? 'bg-[#ECFDDF] border-[#58CC02] text-[#166534]'
                    : 'bg-white border-[#E6ECF5] text-[#475569]'
                )}
              >
                <span className="truncate">
                  {u.icon} U{u.number}: {u.titleEn}
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0 text-[#58CC02]" />}
              </button>
            );
          })}
        </div>

        {/* Title & Options Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-extrabold text-[#64748B] mb-1">
              Tên Trường (dòng đầu phiếu):
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#CBD5E1] bg-white font-bold text-sm focus:border-[#1CB0F6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#64748B] mb-1">
              Tiêu đề Phiếu bài tập:
            </label>
            <input
              type="text"
              value={sheetTitle}
              onChange={(e) => setSheetTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#CBD5E1] bg-white font-bold text-sm focus:border-[#1CB0F6] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-[#E6ECF5]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-[#64748B]">Số câu:</span>
              {([10, 15, 20] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuestionCount(cnt)}
                  className={cn(
                    'px-3 py-1 rounded-xl font-display font-bold text-xs sm:text-sm border-2 cursor-pointer',
                    questionCount === cnt
                      ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                      : 'bg-white text-[#475569] border-[#E6ECF5]'
                  )}
                >
                  {cnt} câu
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={includeKey}
                onChange={(e) => setIncludeKey(e.target.checked)}
                className="w-4 h-4 accent-[#58CC02]"
              />
              <span>In kèm Trang Đáp án (Answer Key)</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <KidButton
              variant="secondary"
              size="sm"
              onClick={() => setShuffleSeed((s) => s + 1)}
            >
              <Shuffle className="w-4 h-4" /> Trộn đề khác
            </KidButton>
            <KidButton
              variant="primary"
              size="md"
              disabled={selectedQuestions.length === 0}
              onClick={() => window.print()}
            >
              <Printer className="w-5 h-5" /> In / Lưu PDF (A4)
            </KidButton>
          </div>
        </div>
      </SurfaceCard>

      {/* A4 PRINTABLE WORKSHEET SHEET */}
      <div className="printable-sheet bg-white rounded-3xl border-2 border-[#E6ECF5] print:border-0 print:rounded-none p-6 sm:p-10 print:p-0 shadow-sm print:shadow-none text-[#0F172A]">
        {/* Official Elementary School Header */}
        <div className="border-b-2 border-[#1E293B] pb-3 mb-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide">
            <span>{schoolName}</span>
            <span>FunEnglish • Global Success 5</span>
          </div>
          <h1 className="text-center font-display font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
            {sheetTitle}
          </h1>
          <p className="text-center text-xs font-bold text-[#475569]">
            Phạm vi: {unitBadgeText} • Tổng số: {selectedQuestions.length} câu
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2 text-sm font-bold">
            <div>Full name: ....................................</div>
            <div>Class: 5........</div>
            <div>Score: .......... / 10</div>
          </div>
        </div>

        {selectedQuestions.length === 0 ? (
          <p className="text-center py-10 font-bold text-[#64748B]">
            Hãy chọn ít nhất 1 Unit ở phía trên để tạo phiếu bài tập nhé!
          </p>
        ) : (
          <div className="space-y-4">
            {selectedQuestions.map(({ ex, unitNumber }, idx) => (
              <div
                key={`${ex.id}-${idx}`}
                className="print:break-inside-avoid rounded-xl border border-[#E2E8F0] print:border-[#CBD5E1] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-sm sm:text-base">
                    <span className="font-extrabold">Question {idx + 1}.</span> {ex.promptEn}{' '}
                    <span className="text-xs font-semibold text-[#64748B]">({ex.promptVi})</span>
                  </p>
                  <span className="text-[11px] font-bold text-[#64748B] shrink-0">
                    [U{unitNumber}]
                  </span>
                </div>

                {ex.kind === 'picture_to_word' && (
                  <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                    <img
                      src={getMediaUrl(ex.imageUrl)}
                      alt="Picture prompt"
                      className="h-24 w-32 object-contain border border-[#E2E8F0] rounded-lg p-1 shrink-0"
                    />
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm font-semibold flex-1">
                      {ex.options.map((opt, oIdx) => (
                        <div key={oIdx}>
                          <span className="font-extrabold">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>{' '}
                          {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {ex.kind === 'multiple_choice' && (
                  <div className="space-y-1.5 pl-2">
                    <p className="font-bold text-sm sm:text-base">{ex.questionText}</p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm font-semibold">
                      {ex.options.map((opt) => (
                        <div key={opt.id}>
                          <span className="font-extrabold">{opt.id.toUpperCase()}.</span> {opt.text}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {ex.kind === 'fill_in_blank' && (
                  <div className="space-y-1.5 pl-2">
                    {ex.wordBank && ex.wordBank.length > 0 && (
                      <p className="text-xs font-bold bg-[#F8FAFC] border border-[#CBD5E1] rounded px-2.5 py-1 inline-block">
                        Word bank: {[...ex.wordBank].sort((a, b) => a.localeCompare(b)).join('  /  ')}
                      </p>
                    )}
                    <p className="font-bold text-sm sm:text-base">
                      {ex.sentenceWithBlank.replace('_____', '______________________')}
                    </p>
                  </div>
                )}

                {ex.kind === 'reorder_words' && (
                  <div className="space-y-2 pl-2">
                    <p className="font-bold text-sm">{ex.chunks.join('  /  ')}</p>
                    <p className="text-sm font-semibold text-[#64748B]">
                      → ..........................................................................................................
                    </p>
                  </div>
                )}

                {ex.kind === 'match_pairs' && (
                  <div className="grid grid-cols-2 gap-4 pl-2 text-sm font-semibold">
                    <div className="space-y-1">
                      {ex.pairs.map((p, pIdx) => (
                        <div key={p.id}>
                          <strong>{pIdx + 1}.</strong> {p.left}
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1">
                      {[...ex.pairs].reverse().map((p, pIdx) => (
                        <div key={p.id}>
                          <strong>{String.fromCharCode(65 + pIdx)}.</strong> {p.right}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Separate Answer Key Page for Teacher */}
        {includeKey && selectedQuestions.length > 0 && (
          <div className="print:break-before-page mt-8 pt-6 border-t-2 border-dashed border-[#94A3B8] print:border-0 print:mt-0 print:pt-0 space-y-3">
            <h2 className="font-display font-extrabold text-xl uppercase text-center border-b-2 border-[#1E293B] pb-2">
              ANSWER KEY (ĐÁP ÁN DÀNH CHO GIÁO VIÊN)
            </h2>
            <p className="text-center text-xs font-bold text-[#475569]">
              {sheetTitle} — {unitBadgeText}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              {selectedQuestions.map(({ ex }, idx) => (
                <div
                  key={`key-${ex.id}-${idx}`}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5"
                >
                  <strong>Q{idx + 1}:</strong>{' '}
                  <span className="font-bold text-[#15803D]">{getAnswerKeyText(ex)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
