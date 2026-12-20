'use client';

import React, { useState } from 'react';
import { Printer, FileText, CheckSquare, Volume2 } from 'lucide-react';
import type { ExerciseItem, MockExamData } from '@/types/schema';
import { getMediaUrl } from '@/lib/media/mediaUrl';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { KidButton } from '@/components/ui/KidButton';
import { ProctorAudioConsole } from './ProctorAudioConsole';
import { cn } from '@/lib/cn';

function getOptionAnswerText(q: ExerciseItem): string {
  switch (q.kind) {
    case 'listen_choose_picture': {
      const idx = q.options.findIndex((o) => o.id === q.answerId);
      const letter = idx >= 0 ? String.fromCharCode(65 + idx) : q.answerId.toUpperCase();
      const label = q.options[idx]?.label ?? '';
      return `${letter}${label ? ` (${label})` : ''}`;
    }
    case 'listen_tick_cross':
      return q.expectedTick ? '✓ (Tick / Đúng)' : '✗ (Cross / Sai)';
    case 'listen_number':
      return q.items
        .map((it, idx) => `Tranh ${String.fromCharCode(65 + idx)}: ${it.expectedOrder}`)
        .join(' | ');
    case 'picture_to_word': {
      const idx = q.options.findIndex((o) => o === q.answer);
      const letter = idx >= 0 ? String.fromCharCode(65 + idx) : '';
      return letter ? `${letter}. ${q.answer}` : q.answer;
    }
    case 'multiple_choice': {
      const idx = q.options.findIndex((o) => o.id === q.answerId);
      const letter = idx >= 0 ? String.fromCharCode(65 + idx) : q.answerId.toUpperCase();
      return `${letter}. ${q.options[idx]?.text ?? ''}`;
    }
    case 'fill_in_blank':
      return q.acceptedAnswers[0] ?? '';
    case 'word_spelling':
      return q.answer;
    case 'reorder_words':
      return q.acceptedSentences[0] ?? '';
    case 'match_pairs':
      return q.pairs.map((p, i) => `${i + 1}-${p.right}`).join(' ; ');
    case 'reading_comprehension':
      return q.subQuestions
        .map((sq, i) => {
          const idx = sq.options.findIndex((o) => o.id === sq.answerId);
          const letter = idx >= 0 ? String.fromCharCode(65 + idx) : sq.answerId.toUpperCase();
          return `(${i + 1}) ${letter}`;
        })
        .join(' • ');
    default:
      return '';
  }
}

export function PrintableMockExamBuilder({ exams }: { exams: MockExamData[] }) {
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id ?? '');
  const [schoolName, setSchoolName] = useState('TRƯỜNG TIỂU HỌC ............................');
  const [schoolYear, setSchoolYear] = useState('Năm học 2025 – 2026');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);

  const exam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
  if (!exam) {
    return (
      <SurfaceCard>
        <p className="font-bold text-[#64748B]">Chưa có bộ đề thi thử nào cho khối lớp này.</p>
      </SurfaceCard>
    );
  }

  const listeningScripts: Array<{ label: string; transcript: string }> = [];
  let qCounter = 0;

  return (
    <div className="space-y-4">
      {/* Teacher Controls — hidden on print */}
      <SurfaceCard className="no-print space-y-4 border-[#1CB0F6]/40 bg-[#F0F9FF]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0284C7]" />
            <h3 className="font-display font-extrabold text-lg text-[#1E293B]">
              In Đề thi thử Học kỳ chuẩn Thông tư 27 (Thang 10.0 điểm)
            </h3>
          </div>
          <KidButton variant="primary" size="md" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> In / Lưu PDF Đề thi A4
          </KidButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {exams.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExamId(ex.id)}
              className={cn(
                'text-left px-3.5 py-2.5 rounded-2xl border-2 cursor-pointer transition-all',
                selectedExamId === ex.id
                  ? 'bg-[#1CB0F6] text-white border-[#1492CE]'
                  : 'bg-white text-[#1E293B] border-[#E6ECF5] hover:border-[#1CB0F6]'
              )}
            >
              <p className="font-display font-extrabold text-sm leading-tight">{ex.title}</p>
              <p
                className={cn(
                  'text-xs font-semibold mt-0.5 line-clamp-1',
                  selectedExamId === ex.id ? 'text-white/90' : 'text-[#64748B]'
                )}
              >
                {ex.semester === 'hk1' ? 'Cuối kỳ 1 (U1–10)' : 'Cuối kỳ 2 (U11–20)'} • {ex.durationMinutes} phút
              </p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-extrabold uppercase text-[#64748B] mb-1">
              Tên Trường (in đầu trang đề)
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border-2 border-[#E6ECF5] bg-white font-semibold text-sm text-[#1E293B]"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase text-[#64748B] mb-1">
              Năm học
            </label>
            <input
              type="text"
              value={schoolYear}
              onChange={(e) => setSchoolYear(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border-2 border-[#E6ECF5] bg-white font-semibold text-sm text-[#1E293B]"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-bold text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={includeAnswerKey}
            onChange={(e) => setIncludeAnswerKey(e.target.checked)}
            className="w-4 h-4 accent-[#1CB0F6]"
          />
          <CheckSquare className="w-4 h-4 text-[#0284C7]" />
          Kèm trang Đáp án, Biểu điểm (0.25đ/ý) &amp; Audio Script GV (tự động tách sang trang mới)
        </label>
      </SurfaceCard>

      {/* Proctor Listening Audio Console for Classroom Paper Exams (D4 — Hidden on Print!) */}
      <ProctorAudioConsole exam={exam} />

      {/* Printable Official A4 Exam Paper */}
      <div className="print-sheet bg-white rounded-3xl border-2 border-[#E6ECF5] print:border-0 print:rounded-none p-5 sm:p-8 print:p-0 space-y-5 text-[#0F172A]">
        {/* Official Elementary School Exam Header */}
        <div className="border-2 border-[#0F172A] rounded-xl print:rounded-none p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#CBD5E1] pb-2">
            <div>
              <p className="font-extrabold text-xs sm:text-sm uppercase tracking-wide">{schoolName}</p>
              <p className="text-xs font-semibold text-[#475569]">{schoolYear}</p>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-xs sm:text-sm uppercase">
                BÀI KIỂM TRA ĐỊNH KỲ {exam.semester === 'hk1' ? 'CUỐI HỌC KỲ I' : 'CUỐI HỌC KỲ II'}
              </p>
              <p className="text-xs font-semibold text-[#475569]">
                Môn: Tiếng Anh – Lớp 5 (Global Success) • Thời gian: {exam.durationMinutes} phút
              </p>
            </div>
          </div>

          <div className="text-center">
            <h2 className="font-display font-extrabold text-lg sm:text-xl uppercase">
              {exam.title}
            </h2>
            <p className="text-xs font-semibold text-[#475569]">
              Chuẩn Thông tư 27 • Tổng điểm: 10.0 (Listening 3.0đ – Reading 3.5đ – Writing 3.5đ)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs sm:text-sm font-bold">
            <div>Họ và tên: ..................................................</div>
            <div>Lớp: 5......</div>
            <div>Điểm: ............ / 10.0</div>
          </div>
        </div>

        {/* Exam Sections */}
        {exam.sections.map((section) => (
          <section key={section.id} className="space-y-4">
            <div className="bg-[#F1F5F9] print:bg-gray-100 border-l-4 border-[#0F172A] px-3 py-1.5">
              <h3 className="font-display font-extrabold text-sm sm:text-base uppercase text-[#0F172A]">
                {section.title}
              </h3>
            </div>

            {section.tasks.map((task) => (
              <div key={task.id} className="space-y-3">
                <div className="border-b border-[#E2E8F0] pb-1">
                  <p className="font-extrabold text-sm text-[#0F172A]">
                    {task.instructionEn}{' '}
                    <span className="font-semibold text-xs text-[#475569]">
                      ({task.pointsPerQuestion} pt/item)
                    </span>
                  </p>
                  <p className="text-xs font-semibold text-[#475569] italic">{task.instructionVi}</p>
                </div>

                <div className="space-y-3.5">
                  {task.questions.map((q) => {
                    qCounter += 1;
                    const qNum = qCounter;
                    if ('transcript' in q && q.transcript) {
                      listeningScripts.push({
                        label: `Q${qNum} (${task.instructionEn.split('.')[0]})`,
                        transcript: q.transcript,
                      });
                    }

                    return (
                      <div
                        key={q.id}
                        className="print:break-inside-avoid rounded-xl border border-[#E2E8F0] p-3 space-y-2"
                      >
                        <p className="font-bold text-sm text-[#0F172A]">
                          <span className="font-extrabold mr-1.5">Q{qNum}.</span>
                          {q.promptEn}
                        </p>

                        {/* 1. Listen & Choose Picture */}
                        {q.kind === 'listen_choose_picture' && (
                          <div className="grid grid-cols-3 gap-2.5 pt-1">
                            {q.options.map((opt, idx) => (
                              <div
                                key={opt.id}
                                className="border border-[#CBD5E1] rounded-lg p-2 text-center space-y-1"
                              >
                                <img
                                  src={getMediaUrl(opt.imageUrl)}
                                  alt={opt.label}
                                  className="h-20 w-auto mx-auto object-contain"
                                />
                                <p className="text-xs font-extrabold">
                                  ☐ {String.fromCharCode(65 + idx)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* 2. Listen & Tick/Cross */}
                        {q.kind === 'listen_tick_cross' && (
                          <div className="flex items-center gap-4 pt-1">
                            <img
                              src={getMediaUrl(q.imageUrl)}
                              alt={q.pictureLabel}
                              className="h-20 w-auto object-contain rounded border border-[#E2E8F0] p-1"
                            />
                            <div className="flex items-center gap-4 text-sm font-extrabold">
                              <span>☐ ✓ (Tick)</span>
                              <span>☐ ✗ (Cross)</span>
                            </div>
                          </div>
                        )}

                        {/* 3. Listen & Number */}
                        {q.kind === 'listen_number' && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                            {q.items.map((it, idx) => (
                              <div
                                key={it.id}
                                className="border border-[#CBD5E1] rounded-lg p-2 text-center space-y-1.5"
                              >
                                <img
                                  src={getMediaUrl(it.imageUrl)}
                                  alt={it.label}
                                  className="h-20 w-auto mx-auto object-contain"
                                />
                                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold">
                                  <span>{String.fromCharCode(65 + idx)}.</span>
                                  <span className="inline-block w-7 h-6 border border-[#0F172A] rounded" />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* 4. Picture to Word */}
                        {q.kind === 'picture_to_word' && (
                          <div className="flex flex-wrap items-center gap-4">
                            <img
                              src={getMediaUrl(q.imageUrl)}
                              alt="minh họa"
                              className="h-20 w-auto object-contain rounded border border-[#E2E8F0] p-1"
                            />
                            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm font-semibold">
                              {q.options.map((opt, idx) => (
                                <span key={`${q.id}-opt-${idx}`}>
                                  {String.fromCharCode(65 + idx)}. {opt}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. Multiple Choice */}
                        {q.kind === 'multiple_choice' && (
                          <div className="space-y-1.5">
                            {q.questionText && (
                              <p className="text-sm font-bold text-[#1E293B]">{q.questionText}</p>
                            )}
                            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm font-semibold">
                              {q.options.map((opt, idx) => (
                                <span key={opt.id}>
                                  {String.fromCharCode(65 + idx)}. {opt.text}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 6. Reading Comprehension */}
                        {q.kind === 'reading_comprehension' && (
                          <div className="space-y-2.5">
                            <div className="rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] p-3 text-sm leading-relaxed font-semibold">
                              {q.passageTitle && (
                                <p className="font-extrabold text-center mb-1">{q.passageTitle}</p>
                              )}
                              <p className="whitespace-pre-line">{q.passageEn}</p>
                            </div>
                            <div className="space-y-2 pl-2">
                              {q.subQuestions.map((sq, sIdx) => (
                                <div key={sq.id} className="space-y-1">
                                  <p className="text-sm font-bold">
                                    {sIdx + 1}. {sq.question}
                                  </p>
                                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm font-semibold">
                                    {sq.options.map((opt, oIdx) => (
                                      <span key={opt.id}>
                                        {String.fromCharCode(65 + oIdx)}. {opt.text}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 7. Match Pairs */}
                        {q.kind === 'match_pairs' && (
                          <div className="grid grid-cols-2 gap-4 text-sm font-semibold">
                            <div className="space-y-1">
                              {q.pairs.map((p, idx) => (
                                <p key={p.id}>
                                  {idx + 1}. {p.left}
                                </p>
                              ))}
                            </div>
                            <div className="space-y-1">
                              {[...q.pairs]
                                .sort((a, b) => a.right.localeCompare(b.right))
                                .map((p, idx) => (
                                  <p key={p.id}>
                                    {String.fromCharCode(65 + idx)}. {p.right}
                                  </p>
                                ))}
                            </div>
                          </div>
                        )}

                        {/* 8. Fill in Blank */}
                        {q.kind === 'fill_in_blank' && (
                          <div className="space-y-1.5">
                            {q.wordBank && q.wordBank.length > 0 && (
                              <p className="text-xs font-bold bg-[#F8FAFC] border border-[#CBD5E1] rounded px-2.5 py-1 inline-block">
                                Word bank: {[...q.wordBank].sort((a, b) => a.localeCompare(b)).join('  /  ')}
                              </p>
                            )}
                            <p className="text-sm font-bold">
                              {q.sentenceWithBlank.replace(/___+/g, '____________________')}
                            </p>
                          </div>
                        )}

                        {/* 9. Word Spelling */}
                        {q.kind === 'word_spelling' && (
                          <div className="flex items-center gap-4">
                            {q.imageUrl && (
                              <img
                                src={getMediaUrl(q.imageUrl)}
                                alt="gợi ý"
                                className="h-16 w-auto object-contain rounded border border-[#E2E8F0] p-1"
                              />
                            )}
                            <p className="text-sm font-bold">
                              Gợi ý: <span className="text-[#475569]">{q.meaningVi}</span> →{' '}
                              <span className="inline-block min-w-[140px] border-b border-[#0F172A]" />
                            </p>
                          </div>
                        )}

                        {/* 10. Reorder Words */}
                        {q.kind === 'reorder_words' && (
                          <div className="space-y-2">
                            <p className="text-sm font-bold text-[#334155]">
                              {q.chunks.join('  /  ')}
                            </p>
                            <p className="text-sm font-semibold">
                              → ..........................................................................................................
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        ))}

        {/* Separate Teacher Answer Key + Audio Script Page */}
        {includeAnswerKey && (
          <div className="print:break-before-page pt-6 border-t-2 border-dashed border-[#94A3B8] space-y-5">
            <div className="text-center border-b-2 border-[#0F172A] pb-2">
              <h3 className="font-display font-extrabold text-lg uppercase">
                ĐÁP ÁN, BIỂU ĐIỂM &amp; AUDIO SCRIPT — {exam.title}
              </h3>
              <p className="text-xs font-semibold text-[#475569]">
                (Bản dành cho Giáo viên — Mỗi ý đúng đạt 0.25 điểm • Tổng 40 ý = 10.0 điểm)
              </p>
            </div>

            {/* Answer Key Grid */}
            <div className="space-y-3">
              {(() => {
                let keyIdx = 0;
                return exam.sections.map((section) => (
                  <div key={section.id} className="space-y-1.5">
                    <p className="font-extrabold text-sm text-[#0F172A]">{section.title}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm font-semibold">
                      {section.tasks.flatMap((t) =>
                        t.questions.map((q) => {
                          keyIdx += 1;
                          return (
                            <p key={q.id} className="bg-[#F8FAFC] px-2.5 py-1 rounded border border-[#E2E8F0]">
                              <strong className="text-[#0F172A]">Q{keyIdx}:</strong>{' '}
                              {getOptionAnswerText(q)}
                            </p>
                          );
                        })
                      )}
                    </div>
                  </div>
                ));
              })()}
            </div>

            {/* Audio Script for Part 1 Listening */}
            {listeningScripts.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#CBD5E1]">
                <p className="font-display font-extrabold text-sm uppercase flex items-center gap-1.5 text-[#0F172A]">
                  <Volume2 className="w-4 h-4" /> LỜI BĂNG NGHE CHUẨN SGK (LISTENING TRANSCRIPT)
                </p>
                <div className="space-y-1.5 text-xs sm:text-sm font-semibold text-[#334155]">
                  {listeningScripts.map((sc, i) => (
                    <p key={i}>
                      <strong className="text-[#0F172A]">{sc.label}:</strong> {sc.transcript}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
