import type { ExerciseItem, GradeId, SemesterId } from '@/types/schema';

export type GradeProfileId = 'upper_primary' | 'early_primary';
export type TeacherStageMode = 'vocab' | 'theory' | 'patterns' | 'roleplay' | 'quiz';

export interface GradeProfileConfig {
  id: GradeProfileId;
  totalUnits: number;
  hk1MaxUnit: number;
  reviewChunkSize: number;
  student: {
    hasLessonFilter: boolean;
    practiceTiers: ReadonlyArray<'standard' | 'advance'>;
    allowedExerciseKinds: ReadonlyArray<ExerciseItem['kind']>;
    showSemesterReview: boolean;
    showMockExams: boolean;
    showGrammarSheet: boolean;
    stageLabels: {
      vocab: string;
      patterns: string;
      practice: string;
    };
  };
  teacher: {
    presentModes: ReadonlyArray<TeacherStageMode>;
    showGrammarModal: boolean;
    showExamProjector: boolean;
  };
  validator: {
    requireGuided: boolean;
    minExercisesPerUnit: number;
    maxExercisesPerUnit: number;
    forbidStressExercises: boolean;
  };
}

export const GRADE_PROFILES: Record<GradeProfileId, GradeProfileConfig> = {
  upper_primary: {
    id: 'upper_primary',
    totalUnits: 20,
    hk1MaxUnit: 10,
    reviewChunkSize: 5,
    student: {
      hasLessonFilter: true,
      practiceTiers: ['standard', 'advance'],
      allowedExerciseKinds: [
        'listen_choose_picture',
        'listen_tick_cross',
        'picture_to_word',
        'match_pairs',
        'word_spelling',
        'fill_in_blank',
        'reorder_words',
        'multiple_choice',
      ],
      showSemesterReview: true,
      showMockExams: true,
      showGrammarSheet: true,
      stageLabels: {
        vocab: 'Học từ',
        patterns: 'Mẫu câu',
        practice: 'Luyện tập',
      },
    },
    teacher: {
      presentModes: ['vocab', 'theory', 'patterns', 'roleplay', 'quiz'],
      showGrammarModal: true,
      showExamProjector: true,
    },
    validator: {
      requireGuided: true,
      minExercisesPerUnit: 16,
      maxExercisesPerUnit: 20,
      forbidStressExercises: true,
    },
  },
  early_primary: {
    id: 'early_primary',
    totalUnits: 16,
    hk1MaxUnit: 8,
    reviewChunkSize: 4,
    student: {
      hasLessonFilter: false,
      practiceTiers: ['standard'],
      allowedExerciseKinds: [
        'listen_choose_picture',
        'listen_tick_cross',
        'picture_to_word',
        'match_pairs',
      ],
      // Theo quyết định đã chốt: E1–E2 tắt hẳn Ôn Học kỳ & Thi thử (chỉ giữ Bản đồ 16 Unit)
      showSemesterReview: false,
      showMockExams: false,
      showGrammarSheet: false,
      stageLabels: {
        vocab: 'Học từ & Âm',
        patterns: 'Nghe & Nói',
        practice: 'Chơi bài tập',
      },
    },
    teacher: {
      presentModes: ['vocab', 'patterns', 'quiz'],
      showGrammarModal: false,
      showExamProjector: false,
    },
    validator: {
      requireGuided: false,
      minExercisesPerUnit: 6,
      maxExercisesPerUnit: 12,
      forbidStressExercises: false,
    },
  },
};

export function getGradeProfileId(grade: GradeId): GradeProfileId {
  return grade === 'e1' || grade === 'e2' ? 'early_primary' : 'upper_primary';
}

export function getGradeProfile(grade: GradeId): GradeProfileConfig {
  return GRADE_PROFILES[getGradeProfileId(grade)];
}

export function getGradeNumber(grade: GradeId): number {
  return Number(grade.replace(/^e/i, '')) || 5;
}

export function getSemesterUnitRange(
  grade: GradeId,
  semester: SemesterId
): { start: number; end: number } {
  const profile = getGradeProfile(grade);
  return semester === 'hk1'
    ? { start: 1, end: profile.hk1MaxUnit }
    : { start: profile.hk1MaxUnit + 1, end: profile.totalUnits };
}

export function formatSemesterUnitRange(grade: GradeId, semester: SemesterId): string {
  const { start, end } = getSemesterUnitRange(grade, semester);
  return `Unit ${start}–${end}`;
}
