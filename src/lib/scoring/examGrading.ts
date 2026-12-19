import type { ExerciseItem, MockExamData } from '@/types/schema';
import { isAcceptedAnswer } from './normalize';

/**
 * Stored answer shapes keyed by question.id:
 * - listen_choose_picture / multiple_choice: string (option id: 'a' | 'b' | ...)
 * - listen_tick_cross: 'tick' | 'cross'
 * - listen_number: Record<string, number> (item.id -> assigned order 1..4)
 * - reading_comprehension: Record<string, string> (subQ.id -> option id)
 * - fill_in_blank: string
 * - reorder_words: string[] (ordered chunks)
 */
export type ExamAnswersMap = Record<string, unknown>;

export interface GradedQuestionDetail {
  questionId: string;
  sectionId: 'listening' | 'reading' | 'writing';
  taskTitle: string;
  unitRef: string;
  promptVi: string;
  promptEn: string;
  questionText?: string;
  audioUrl?: string;
  transcript?: string;
  earnedPoints: number;
  maxPoints: number;
  isFullyCorrect: boolean;
  studentAnswerDisplay: string;
  correctAnswerDisplay: string;
  explanationVi: string;
  subDetails?: Array<{
    label: string;
    correct: boolean;
    studentText: string;
    correctText: string;
    explanationVi: string;
  }>;
}

export interface ExamGradingResult {
  totalScore: number;
  maxScore: number;
  correctUnits: number;
  totalUnits: number;
  scoreBySkill: {
    listening: number;
    reading: number;
    writing: number;
  };
  maxBySkill: {
    listening: number;
    reading: number;
    writing: number;
  };
  weakUnits: Array<{ unitRef: string; wrongCount: number }>;
  wrongQuestionRefs: Array<{ questionId: string; unitRef: string }>;
  details: GradedQuestionDetail[];
}

export function isQuestionAnswered(q: ExerciseItem, raw: unknown): boolean {
  if (raw === undefined || raw === null) return false;
  switch (q.kind) {
    case 'listen_choose_picture':
    case 'multiple_choice':
    case 'listen_tick_cross':
    case 'fill_in_blank':
      return typeof raw === 'string' && raw.trim().length > 0;
    case 'reorder_words':
      return Array.isArray(raw) && raw.length > 0;
    case 'listen_number': {
      const rec = raw as Record<string, number>;
      return Object.keys(rec).length === q.items.length;
    }
    case 'reading_comprehension': {
      const rec = raw as Record<string, string>;
      return Object.keys(rec).length === q.subQuestions.length;
    }
    default:
      return false;
  }
}

export function countAnsweredUnits(exam: MockExamData, answers: ExamAnswersMap): {
  answered: number;
  total: number;
} {
  let answered = 0;
  let total = 0;
  for (const sec of exam.sections) {
    for (const task of sec.tasks) {
      for (const q of task.questions) {
        const raw = answers[q.id];
        if (q.kind === 'listen_number') {
          total += q.items.length;
          const rec = (raw as Record<string, number> | undefined) ?? {};
          answered += Object.keys(rec).length;
        } else if (q.kind === 'reading_comprehension') {
          total += q.subQuestions.length;
          const rec = (raw as Record<string, string> | undefined) ?? {};
          answered += Object.keys(rec).length;
        } else {
          total += 1;
          if (isQuestionAnswered(q, raw)) answered += 1;
        }
      }
    }
  }
  return { answered, total };
}

export function gradeMockExam(exam: MockExamData, answers: ExamAnswersMap): ExamGradingResult {
  const scoreBySkill = { listening: 0, reading: 0, writing: 0 };
  const maxBySkill = { listening: 0, reading: 0, writing: 0 };
  const unitWrongCounter: Record<string, number> = {};
  const wrongQuestionRefs: Array<{ questionId: string; unitRef: string }> = [];
  const details: GradedQuestionDetail[] = [];

  let correctUnits = 0;
  let totalUnits = 0;

  for (const sec of exam.sections) {
    maxBySkill[sec.id] = sec.points;
    for (const task of sec.tasks) {
      const pt = task.pointsPerQuestion;
      for (const q of task.questions) {
        const raw = answers[q.id];

        if (q.kind === 'listen_choose_picture') {
          totalUnits += 1;
          const ans = typeof raw === 'string' ? raw : '';
          const ok = ans === q.answerId;
          if (ok) {
            correctUnits += 1;
            scoreBySkill[sec.id] += pt;
          } else {
            unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          const chosenOpt = q.options.find((o) => o.id === ans);
          const rightOpt = q.options.find((o) => o.id === q.answerId);
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            audioUrl: q.audioUrl,
            transcript: q.transcript,
            earnedPoints: ok ? pt : 0,
            maxPoints: pt,
            isFullyCorrect: ok,
            studentAnswerDisplay: chosenOpt
              ? `${chosenOpt.id.toUpperCase()}. ${chosenOpt.label}`
              : '(Chưa chọn)',
            correctAnswerDisplay: rightOpt
              ? `${rightOpt.id.toUpperCase()}. ${rightOpt.label}`
              : q.answerId.toUpperCase(),
            explanationVi: q.explanationVi,
          });
        } else if (q.kind === 'listen_tick_cross') {
          totalUnits += 1;
          const ans = typeof raw === 'string' ? raw : '';
          const expected = q.expectedTick ? 'tick' : 'cross';
          const ok = ans === expected;
          if (ok) {
            correctUnits += 1;
            scoreBySkill[sec.id] += pt;
          } else {
            unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            questionText: `Tranh minh họa: ${q.pictureLabel}`,
            audioUrl: q.audioUrl,
            transcript: q.transcript,
            earnedPoints: ok ? pt : 0,
            maxPoints: pt,
            isFullyCorrect: ok,
            studentAnswerDisplay:
              ans === 'tick' ? '✓ Đúng (Tick)' : ans === 'cross' ? '✗ Sai (Cross)' : '(Chưa chọn)',
            correctAnswerDisplay: q.expectedTick ? '✓ Đúng (Tick)' : '✗ Sai (Cross)',
            explanationVi: q.explanationVi,
          });
        } else if (q.kind === 'listen_number') {
          const rec = (raw as Record<string, number> | undefined) ?? {};
          let subRight = 0;
          const subDetails: NonNullable<GradedQuestionDetail['subDetails']> = [];
          for (const item of q.items) {
            totalUnits += 1;
            const chosenOrder = rec[item.id];
            const ok = chosenOrder === item.expectedOrder;
            if (ok) {
              subRight += 1;
              correctUnits += 1;
              scoreBySkill[sec.id] += pt;
            } else {
              unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            }
            subDetails.push({
              label: item.label,
              correct: ok,
              studentText: chosenOrder ? `Số ${chosenOrder}` : 'Chưa đánh số',
              correctText: `Số ${item.expectedOrder}`,
              explanationVi: ok ? 'Đúng thứ tự!' : `Tranh "${item.label}" nằm ở vị trí số ${item.expectedOrder}.`,
            });
          }
          if (subRight < q.items.length) {
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            audioUrl: q.audioUrl,
            transcript: q.transcript,
            earnedPoints: subRight * pt,
            maxPoints: q.items.length * pt,
            isFullyCorrect: subRight === q.items.length,
            studentAnswerDisplay: `Đúng ${subRight}/${q.items.length} tranh`,
            correctAnswerDisplay: 'Đúng cả 4 thứ tự 1 → 4',
            explanationVi: q.explanationVi,
            subDetails,
          });
        } else if (q.kind === 'multiple_choice') {
          totalUnits += 1;
          const ans = typeof raw === 'string' ? raw : '';
          const ok = ans === q.answerId;
          if (ok) {
            correctUnits += 1;
            scoreBySkill[sec.id] += pt;
          } else {
            unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          const chosenOpt = q.options.find((o) => o.id === ans);
          const rightOpt = q.options.find((o) => o.id === q.answerId);
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            questionText: q.questionText,
            audioUrl: q.audioUrl,
            transcript: q.transcript,
            earnedPoints: ok ? pt : 0,
            maxPoints: pt,
            isFullyCorrect: ok,
            studentAnswerDisplay: chosenOpt
              ? `${chosenOpt.id.toUpperCase()}. ${chosenOpt.text}`
              : '(Chưa chọn)',
            correctAnswerDisplay: rightOpt
              ? `${rightOpt.id.toUpperCase()}. ${rightOpt.text}`
              : q.answerId.toUpperCase(),
            explanationVi: q.explanationVi,
          });
        } else if (q.kind === 'reading_comprehension') {
          const rec = (raw as Record<string, string> | undefined) ?? {};
          let subRight = 0;
          const subDetails: NonNullable<GradedQuestionDetail['subDetails']> = [];
          for (const sq of q.subQuestions) {
            totalUnits += 1;
            const chosenId = rec[sq.id] ?? '';
            const ok = chosenId === sq.answerId;
            if (ok) {
              subRight += 1;
              correctUnits += 1;
              scoreBySkill[sec.id] += pt;
            } else {
              unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            }
            const chosenOpt = sq.options.find((o) => o.id === chosenId);
            const rightOpt = sq.options.find((o) => o.id === sq.answerId);
            subDetails.push({
              label: sq.question,
              correct: ok,
              studentText: chosenOpt ? chosenOpt.text : '(Chưa chọn)',
              correctText: rightOpt ? rightOpt.text : sq.answerId,
              explanationVi: sq.explanationVi,
            });
          }
          if (subRight < q.subQuestions.length) {
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            questionText: q.passageTitle ?? 'Đọc hiểu đoạn văn',
            earnedPoints: subRight * pt,
            maxPoints: q.subQuestions.length * pt,
            isFullyCorrect: subRight === q.subQuestions.length,
            studentAnswerDisplay: `Đúng ${subRight}/${q.subQuestions.length} câu`,
            correctAnswerDisplay: `Đúng cả ${q.subQuestions.length} câu`,
            explanationVi: q.explanationVi,
            subDetails,
          });
        } else if (q.kind === 'fill_in_blank') {
          totalUnits += 1;
          const ans = typeof raw === 'string' ? raw.trim() : '';
          const ok = ans.length > 0 && isAcceptedAnswer(ans, q.acceptedAnswers);
          if (ok) {
            correctUnits += 1;
            scoreBySkill[sec.id] += pt;
          } else {
            unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            questionText: q.sentenceWithBlank,
            earnedPoints: ok ? pt : 0,
            maxPoints: pt,
            isFullyCorrect: ok,
            studentAnswerDisplay: ans || '(Bỏ trống)',
            correctAnswerDisplay: q.acceptedAnswers[0],
            explanationVi: q.explanationVi,
          });
        } else if (q.kind === 'reorder_words') {
          totalUnits += 1;
          const arr = Array.isArray(raw) ? (raw as string[]) : [];
          const built = arr.join(' ').trim();
          const ok = built.length > 0 && isAcceptedAnswer(built, q.acceptedSentences);
          if (ok) {
            correctUnits += 1;
            scoreBySkill[sec.id] += pt;
          } else {
            unitWrongCounter[q.unitRef] = (unitWrongCounter[q.unitRef] ?? 0) + 1;
            wrongQuestionRefs.push({ questionId: q.id, unitRef: q.unitRef });
          }
          details.push({
            questionId: q.id,
            sectionId: sec.id,
            taskTitle: task.instructionEn,
            unitRef: q.unitRef,
            promptVi: q.promptVi,
            promptEn: q.promptEn,
            questionText: q.hintVi ? `Gợi ý: ${q.hintVi}` : q.chunks.join(' / '),
            earnedPoints: ok ? pt : 0,
            maxPoints: pt,
            isFullyCorrect: ok,
            studentAnswerDisplay: built || '(Chưa sắp xếp)',
            correctAnswerDisplay: q.acceptedSentences[0],
            explanationVi: q.explanationVi,
          });
        }
      }
    }
  }

  const totalScore = Math.round((scoreBySkill.listening + scoreBySkill.reading + scoreBySkill.writing) * 100) / 100;
  const weakUnits = Object.entries(unitWrongCounter)
    .map(([unitRef, wrongCount]) => ({ unitRef, wrongCount }))
    .sort((a, b) => b.wrongCount - a.wrongCount);

  return {
    totalScore,
    maxScore: 10,
    correctUnits,
    totalUnits,
    scoreBySkill: {
      listening: Math.round(scoreBySkill.listening * 100) / 100,
      reading: Math.round(scoreBySkill.reading * 100) / 100,
      writing: Math.round(scoreBySkill.writing * 100) / 100,
    },
    maxBySkill,
    weakUnits,
    wrongQuestionRefs,
    details,
  };
}
