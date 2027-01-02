import type { ExerciseItem, MockExamData, UnitData } from '@/types/schema';

export type LessonScope = 'all' | 1 | 2;
export type QuestionSource = 'vocab' | 'pattern' | 'exercise' | 'exam';
export type GameScopeMode = 'current_unit' | 'multi_unit' | 'hk1' | 'hk2';

export interface GameScopeConfig {
  mode: GameScopeMode;
  lessonScope: LessonScope;
  selectedUnitIds: string[];
  includeExams: boolean;
}

export interface ClassroomQuestionItem {
  id: string;
  source: QuestionSource;
  unitLabel?: string;
  points: number;
  titleVi: string;
  imageUrl?: string;
  audioUrl?: string;
  questionText?: string;
  answerText: string;
  extraVi?: string;
  exerciseItem?: ExerciseItem;
}

export function createDefaultGameScope(currentUnit: UnitData): GameScopeConfig {
  return {
    mode: 'current_unit',
    lessonScope: 'all',
    selectedUnitIds: [currentUnit.id],
    includeExams: false,
  };
}

export function hasMultipleLessons(unit: UnitData): boolean {
  return unit.vocab.some((v) => v.lesson === 1) && unit.vocab.some((v) => v.lesson === 2);
}

export function resolveScopeUnits(
  allUnits: readonly UnitData[],
  currentUnit: UnitData,
  scope: GameScopeConfig
): UnitData[] {
  if (scope.mode === 'current_unit') {
    return [currentUnit];
  }
  if (scope.mode === 'hk1' || scope.mode === 'hk2') {
    const semUnits = allUnits.filter((u) => u.semester === scope.mode);
    return semUnits.length > 0 ? semUnits : [currentUnit];
  }
  const picked = allUnits.filter((u) => scope.selectedUnitIds.includes(u.id));
  return picked.length > 0 ? picked : [currentUnit];
}

export function resolveScopeExams(
  examPapers: readonly MockExamData[],
  resolvedUnits: readonly UnitData[],
  scope: GameScopeConfig
): MockExamData[] {
  if (!scope.includeExams || examPapers.length === 0) return [];
  if (scope.mode === 'hk1' || scope.mode === 'hk2') {
    return examPapers.filter((e) => e.semester === scope.mode);
  }
  const semesters = new Set(resolvedUnits.map((u) => u.semester));
  return examPapers.filter((e) => semesters.has(e.semester));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Chuyển đổi các dạng ExerciseItem nhanh gọn (loại bỏ reading_comprehension, listen_number, match_pairs)
 * sang ClassroomQuestionItem thống nhất cho cả MysteryBoxGame và PassTheBallGame.
 */
function exerciseToQuestionItem(
  ex: ExerciseItem,
  source: 'exercise' | 'exam',
  unitLabel: string,
  includeAllFastKinds: boolean
): ClassroomQuestionItem | null {
  if (ex.kind === 'multiple_choice') {
    const correct = ex.options.find((o) => o.id === ex.answerId);
    if (!correct) return null;
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 20,
      titleVi: '⚡ Trắc nghiệm nhanh',
      imageUrl: ex.imageUrl,
      audioUrl: ex.audioUrl,
      questionText: ex.questionText,
      answerText: correct.text,
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'fill_in_blank') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 20,
      titleVi: '✍️ Điền từ còn thiếu',
      imageUrl: ex.imageUrl,
      audioUrl: ex.audioUrl,
      questionText: ex.sentenceWithBlank,
      answerText: ex.acceptedAnswers[0],
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'reorder_words') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 25,
      titleVi: '🧩 Sắp xếp thành câu đúng',
      imageUrl: ex.imageUrl,
      questionText: ex.chunks.join('  /  '),
      answerText: ex.acceptedSentences[0],
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (!includeAllFastKinds) return null;

  if (ex.kind === 'picture_to_word') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 15,
      titleVi: '🖼️ Nhìn tranh chọn từ đúng',
      imageUrl: ex.imageUrl,
      audioUrl: ex.audioUrl,
      answerText: ex.answer,
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'listen_choose_picture') {
    const correct = ex.options.find((o) => o.id === ex.answerId);
    if (!correct) return null;
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 20,
      titleVi: '🎧 Nghe và chọn tranh đúng',
      audioUrl: ex.audioUrl,
      answerText: correct.label,
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'listen_to_word') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 15,
      titleVi: '🎧 Nghe và chọn từ đúng',
      audioUrl: ex.audioUrl,
      answerText: ex.answer,
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'listen_tick_cross') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 15,
      titleVi: '🎧 Nghe và chọn Đúng (✓) hay Sai (✗)',
      imageUrl: ex.imageUrl,
      audioUrl: ex.audioUrl,
      answerText: ex.expectedTick ? '✓ Đúng (Tick)' : '✗ Sai (Cross)',
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  if (ex.kind === 'word_spelling') {
    return {
      id: `${source}:${ex.id}`,
      source,
      unitLabel,
      points: 20,
      titleVi: '🔤 Đánh vần từ tiếng Anh',
      imageUrl: ex.imageUrl,
      audioUrl: ex.audioUrl,
      questionText: ex.meaningVi,
      answerText: ex.answer,
      extraVi: ex.explanationVi,
      exerciseItem: ex,
    };
  }

  // Loại bỏ reading_comprehension, listen_number, match_pairs để giữ nhịp chơi nhanh
  return null;
}

export function buildMultiUnitQuestionPool(
  units: readonly UnitData[],
  options: {
    lessonScope?: LessonScope;
    seed: number;
    sources?: ReadonlyArray<QuestionSource>;
    examPapers?: readonly MockExamData[];
    includeAllFastExerciseKinds?: boolean;
    limit?: number;
    padToCount?: number;
  }
): ClassroomQuestionItem[] {
  const lessonScope = options.lessonScope ?? 'all';
  const includeAllFastKinds = options.includeAllFastExerciseKinds ?? true;
  const allowedSources = new Set<QuestionSource>(
    options.sources ?? ['vocab', 'pattern', 'exercise', 'exam']
  );

  const unitSeedHash = units.reduce((acc, u, idx) => acc + u.number * (idx + 17), 0);
  const rng = mulberry32(
    options.seed * 9973 + unitSeedHash * 313 + (lessonScope === 'all' ? 7 : lessonScope * 41)
  );

  const candidates: ClassroomQuestionItem[] = [];
  const allVocabForPad: Array<{ v: UnitData['vocab'][number]; unitLabel: string }> = [];

  for (const unit of units) {
    const unitLabel = `U${unit.number}`;
    const applyLessonFilter = units.length === 1 && lessonScope !== 'all';

    const filteredVocab = applyLessonFilter
      ? unit.vocab.filter((v) => v.lesson === lessonScope)
      : unit.vocab;
    const vocabList = filteredVocab.length > 0 ? filteredVocab : unit.vocab;

    for (const v of vocabList) {
      allVocabForPad.push({ v, unitLabel });
    }

    const filteredPatterns = applyLessonFilter
      ? unit.patterns.filter((p) => p.lesson === lessonScope)
      : unit.patterns;
    const patternList = filteredPatterns.length > 0 ? filteredPatterns : unit.patterns;

    // 1. Kho câu hỏi Từ vựng (nhìn tranh nói từ)
    if (allowedSources.has('vocab')) {
      for (const v of vocabList) {
        candidates.push({
          id: `vocab:${unit.id}:${v.id}`,
          source: 'vocab',
          unitLabel,
          points: 15,
          titleVi: '🖼️ Nhìn tranh nói từ tiếng Anh',
          imageUrl: v.imageUrl,
          audioUrl: v.audioUrl,
          answerText: v.word,
          extraVi: v.ipa ? `${v.ipa} • ${v.meaningVi}` : v.meaningVi,
        });
      }
    }

    // 2. Kho câu hỏi Mẫu câu SGK
    if (allowedSources.has('pattern')) {
      for (const p of patternList) {
        for (const opt of p.slots[0]?.options ?? []) {
          candidates.push({
            id: `pattern:${unit.id}:${p.id}:${opt.id}`,
            source: 'pattern',
            unitLabel,
            points: 20,
            titleVi: '💬 Trả lời mẫu câu chuẩn SGK',
            imageUrl: opt.imageUrl,
            audioUrl: opt.questionAudioUrl ?? opt.audioUrl,
            questionText: opt.questionEn ?? p.questionTemplate,
            answerText: opt.answerEn ?? p.answerTemplate,
            extraVi: opt.vi,
          });
        }
      }
    }

    // 3. Kho Bài tập của Unit (khi chơi cả Unit hoặc nhiều Unit)
    if (allowedSources.has('exercise') && !applyLessonFilter) {
      for (const ex of unit.exercises) {
        const mapped = exerciseToQuestionItem(ex, 'exercise', unitLabel, includeAllFastKinds);
        if (mapped) candidates.push(mapped);
      }
    }
  }

  // 4. Tùy chọn bổ sung câu hỏi từ Đề thi thử trên web (nếu GV bật)
  if (allowedSources.has('exam') && options.examPapers && options.examPapers.length > 0) {
    for (const exam of options.examPapers) {
      const examLabel = exam.semester === 'hk1' ? 'Đề HK1' : 'Đề HK2';
      for (const sec of exam.sections) {
        for (const task of sec.tasks) {
          for (const ex of task.questions) {
            const mapped = exerciseToQuestionItem(ex, 'exam', examLabel, includeAllFastKinds);
            if (mapped) candidates.push(mapped);
          }
        }
      }
    }
  }

  const shuffled = seededShuffle(candidates, rng);
  const pool = options.limit !== undefined ? shuffled.slice(0, options.limit) : shuffled;

  // Nếu 1 lesson chưa đủ số câu tối thiểu, bổ sung thẻ nghe-đọc từ vựng trong cùng phạm vi
  const padTo = options.padToCount ?? 0;
  let extraIdx = 0;
  while (pool.length < padTo && allVocabForPad.length > 0) {
    const { v, unitLabel } = allVocabForPad[extraIdx % allVocabForPad.length];
    pool.push({
      id: `vocab-pad:${unitLabel}:${v.id}:${extraIdx}`,
      source: 'vocab',
      unitLabel,
      points: 15,
      titleVi: '🔊 Nghe giọng SGK & đọc to nghĩa tiếng Việt',
      audioUrl: v.audioUrl,
      questionText: v.word,
      answerText: `${v.word} — ${v.meaningVi}`,
      extraVi: v.exampleEn,
    });
    extraIdx += 1;
  }

  return pool;
}

export function buildUnitQuestionPool(
  unit: UnitData,
  lessonScope: LessonScope,
  seed: number,
  options?: {
    limit?: number;
    includeExercises?: boolean;
    sources?: ReadonlyArray<QuestionSource>;
    padToCount?: number;
  }
): ClassroomQuestionItem[] {
  const sources: QuestionSource[] = options?.sources
    ? [...options.sources]
    : options?.includeExercises === false
      ? ['vocab', 'pattern']
      : ['vocab', 'pattern', 'exercise'];

  return buildMultiUnitQuestionPool([unit], {
    lessonScope,
    seed,
    sources,
    includeAllFastExerciseKinds: false,
    limit: options?.limit,
    padToCount: options?.padToCount,
  });
}
