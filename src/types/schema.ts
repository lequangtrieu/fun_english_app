import { z } from 'zod';

export const GradeIdSchema = z.enum(['e1', 'e2', 'e3', 'e4', 'e5']);
export type GradeId = z.infer<typeof GradeIdSchema>;

export const SemesterIdSchema = z.enum(['hk1', 'hk2']);
export type SemesterId = z.infer<typeof SemesterIdSchema>;

export const CognitiveLevelSchema = z.enum(['M1', 'M2', 'M3']);
export type CognitiveLevel = z.infer<typeof CognitiveLevelSchema>;

export const GlobalSuccessCharacterSchema = z.string().min(1);

// ============================================================================
// 1. VOCABULARY & SENTENCE PATTERNS & PHONICS
// ============================================================================

export const VocabItemSchema = z.object({
  id: z.string().min(1),
  word: z.string().min(1),
  partOfSpeech: z.string().optional(),
  ipa: z.string().default(''),
  meaningVi: z.string().min(1),
  lesson: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  imageUrl: z.string().min(1),
  audioUrl: z.string().min(1),
  exampleEn: z.string().min(1),
  exampleVi: z.string().min(1),
  exampleAudioUrl: z.string().optional(),
  stressSyllable: z.number().int().positive().optional(),
  tags: z.array(z.string()).default([]),
});
export type VocabItem = z.infer<typeof VocabItemSchema>;

export const PatternSlotOptionSchema = z.object({
  id: z.string().min(1),
  en: z.string().min(1),
  vi: z.string().min(1),
  questionEn: z.string().optional(),
  answerEn: z.string().optional(),
  imageUrl: z.string().optional(),
  audioUrl: z.string().optional(),
  questionAudioUrl: z.string().optional(),
});

export const SentencePatternSchema = z.object({
  id: z.string().min(1),
  lesson: z.union([z.literal(1), z.literal(2)]),
  titleVi: z.string().min(1),
  questionTemplate: z.string().min(1),
  answerTemplate: z.string().min(1),
  grammarTipVi: z.string().min(1),
  slots: z.array(
    z.object({
      key: z.string().min(1),
      labelVi: z.string().min(1),
      options: z.array(PatternSlotOptionSchema).min(1),
    })
  ),
  dialogues: z.array(
    z.object({
      speaker: GlobalSuccessCharacterSchema,
      gender: z.enum(['boy', 'girl', 'woman', 'man']),
      en: z.string().min(1),
      vi: z.string().min(1),
      audioUrl: z.string().min(1),
    })
  ),
});
export type SentencePattern = z.infer<typeof SentencePatternSchema>;

export const PhonicsItemSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['word_stress', 'sentence_stress', 'intonation', 'letter_sound']),
  titleVi: z.string().min(1),
  ruleVi: z.string().min(1),
  items: z.array(
    z.object({
      text: z.string().min(1),
      highlight: z.string().min(1),
      ipa: z.string().optional(),
      audioUrl: z.string().min(1),
    })
  ),
});
export type PhonicsItem = z.infer<typeof PhonicsItemSchema>;

// ============================================================================
// 2. POLYMORPHIC EXERCISES (UNIT PRACTICE, SEMESTER REVIEW & MOCK EXAMS)
// ============================================================================

const BaseExerciseSchema = z.object({
  id: z.string().min(1),
  tier: z.enum(['standard', 'advance']).default('standard'),
  cognitiveLevel: CognitiveLevelSchema.default('M1'),
  unitRef: z.string().min(1),
  promptEn: z.string().min(1),
  promptVi: z.string().min(1),
  explanationVi: z.string().min(1),
});

export const ExerciseItemSchema = z.discriminatedUnion('kind', [
  BaseExerciseSchema.extend({
    kind: z.literal('listen_choose_picture'),
    audioUrl: z.string().min(1),
    transcript: z.string().optional(),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          imageUrl: z.string().min(1),
          label: z.string().min(1),
        })
      )
      .min(2),
    answerId: z.string().min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('picture_to_word'),
    imageUrl: z.string().min(1),
    audioUrl: z.string().optional(),
    options: z.array(z.string().min(1)).min(2),
    answer: z.string().min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('listen_to_word'),
    audioUrl: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    answer: z.string().min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('match_pairs'),
    pairs: z
      .array(
        z.object({
          id: z.string().min(1),
          left: z.string().min(1),
          right: z.string().min(1),
          leftImageUrl: z.string().optional(),
          leftAudioUrl: z.string().optional(),
        })
      )
      .min(2),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('word_spelling'),
    imageUrl: z.string().optional(),
    audioUrl: z.string().optional(),
    meaningVi: z.string().min(1),
    answer: z.string().min(1),
    scrambledLetters: z.array(z.string().min(1)).optional(),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('fill_in_blank'),
    imageUrl: z.string().optional(),
    audioUrl: z.string().optional(),
    sentenceWithBlank: z.string().min(1),
    wordBank: z.array(z.string().min(1)).optional(),
    acceptedAnswers: z.array(z.string().min(1)).min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('multiple_choice'),
    audioUrl: z.string().optional(),
    transcript: z.string().optional(),
    imageUrl: z.string().optional(),
    questionText: z.string().min(1),
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          text: z.string().min(1),
        })
      )
      .min(2),
    answerId: z.string().min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('reorder_words'),
    imageUrl: z.string().optional(),
    hintVi: z.string().optional(),
    chunks: z.array(z.string().min(1)).min(2),
    acceptedSentences: z.array(z.string().min(1)).min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('reading_comprehension'),
    passageTitle: z.string().optional(),
    passageEn: z.string().min(1),
    passageImageUrl: z.string().optional(),
    subQuestions: z
      .array(
        z.object({
          id: z.string().min(1),
          question: z.string().min(1),
          options: z.array(z.object({ id: z.string(), text: z.string() })).min(2),
          answerId: z.string().min(1),
          explanationVi: z.string().min(1),
        })
      )
      .min(1),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('listen_number'),
    audioUrl: z.string().min(1),
    transcript: z.string().optional(),
    items: z
      .array(
        z.object({
          id: z.string().min(1),
          imageUrl: z.string().min(1),
          label: z.string().min(1),
          expectedOrder: z.number().int().positive(),
        })
      )
      .min(2),
  }),
  BaseExerciseSchema.extend({
    kind: z.literal('listen_tick_cross'),
    audioUrl: z.string().min(1),
    transcript: z.string().optional(),
    imageUrl: z.string().min(1),
    pictureLabel: z.string().min(1),
    expectedTick: z.boolean(),
  }),
]);
export type ExerciseItem = z.infer<typeof ExerciseItemSchema>;

// ============================================================================
// 3. UNIT & GRADE METADATA
// ============================================================================

export const GuidedVerbSchema = z.object({
  base: z.string().min(1),
  past: z.string().min(1),
  meaning: z.string().min(1),
});
export type GuidedVerb = z.infer<typeof GuidedVerbSchema>;

export const GuidedChoiceSchema = z.object({
  questionVi: z.string().min(1),
  answerVi: z.string().min(1),
  labelVi: z.string().min(1),
  questionHighlight: z.string().min(1).optional(),
  answerHighlight: z.string().min(1).optional(),
  speakingCueVi: z.string().min(1),
  verb: GuidedVerbSchema.optional(),
});
export type GuidedChoice = z.infer<typeof GuidedChoiceSchema>;

export const GuidedLessonSchema = z.object({
  title: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  tip: z.string().min(1),
  speakRole: z.enum(['answer', 'question']).default('answer'),
  choices: z.record(z.string(), GuidedChoiceSchema),
});
export type GuidedLesson = z.infer<typeof GuidedLessonSchema>;

export const GuidedUnitSchema = z.object({
  lessons: z.record(z.string(), GuidedLessonSchema),
});
export type GuidedUnit = z.infer<typeof GuidedUnitSchema>;

export const UnitDataSchema = z.object({
  id: z.string().min(1), // e.g. "unit-01"
  grade: GradeIdSchema,
  semester: SemesterIdSchema,
  number: z.number().int().min(0).max(20),
  titleEn: z.string().min(1),
  titleVi: z.string().min(1),
  summaryVi: z.string().min(1),
  icon: z.string().default('📘'),
  themeColor: z.string().default('#1CB0F6'),
  posterUrl: z.string().optional(),
  vocab: z.array(VocabItemSchema).min(1),
  patterns: z.array(SentencePatternSchema).min(1),
  phonics: z.array(PhonicsItemSchema).default([]),
  exercises: z.array(ExerciseItemSchema).default([]),
  guided: GuidedUnitSchema.optional(),
});
export type UnitData = z.infer<typeof UnitDataSchema>;

export const GradeIndexItemSchema = z.object({
  id: GradeIdSchema,
  nameVi: z.string().min(1),
  subtitleVi: z.string().min(1),
  totalUnits: z.number().int().positive(),
  status: z.enum(['active', 'coming_soon']),
  accentColor: z.string().min(1),
});

export const GradeIndexSchema = z.object({
  grades: z.array(GradeIndexItemSchema).min(1),
});
export type GradeIndex = z.infer<typeof GradeIndexSchema>;

export const GradeMetaSchema = z.object({
  id: GradeIdSchema,
  nameVi: z.string().min(1),
  bookTitle: z.string().min(1),
  semesters: z.array(
    z.object({
      id: SemesterIdSchema,
      nameVi: z.string().min(1),
      unitSlugs: z.array(z.string()),
    })
  ),
  units: z.array(
    z.object({
      slug: z.string().min(1),
      number: z.number().int().min(0).max(20),
      semester: SemesterIdSchema,
      titleEn: z.string().min(1),
      titleVi: z.string().min(1),
      icon: z.string().default('📘'),
      themeColor: z.string().default('#1CB0F6'),
      ready: z.boolean().default(false),
    })
  ),
});
export type GradeMeta = z.infer<typeof GradeMetaSchema>;

// ============================================================================
// 3B. GRADE-SPECIFIC GRAMMAR REFERENCE (OPTIONAL PER GRADE, E.G. E3–E5)
// ============================================================================

export const CoreGrammarPointSchema = z.object({
  id: z.string().min(1),
  color: z.enum(['sky', 'amber', 'meadow', 'violet']).default('sky'),
  badgeVi: z.string().min(1),
  formulaEn: z.string().min(1),
  signalsEn: z.string().min(1),
  exampleHtml: z.object({
    prefix: z.string(),
    bold1: z.string(),
    mid: z.string().optional(),
    bold2: z.string().optional(),
    suffix: z.string(),
  }),
  tipVi: z.string().min(1),
});
export type CoreGrammarPoint = z.infer<typeof CoreGrammarPointSchema>;

export const IrregularVerbSchema = z.object({
  v1: z.string().min(1),
  v2: z.string().min(1),
  vi: z.string().min(1),
  unit: z.string().min(1),
});
export type IrregularVerb = z.infer<typeof IrregularVerbSchema>;

export const GradeGrammarSchema = z.object({
  grade: GradeIdSchema,
  titleVi: z.string().min(1),
  pointsTitleVi: z.string().min(1),
  pointsTabLabelVi: z.string().min(1),
  verbsTitleVi: z.string().optional(),
  verbsTabLabelVi: z.string().optional(),
  verbsSubtitleVi: z.string().optional(),
  points: z.array(CoreGrammarPointSchema).min(1),
  irregularVerbs: z.array(IrregularVerbSchema).default([]),
});
export type GradeGrammar = z.infer<typeof GradeGrammarSchema>;

// ============================================================================
// 4. MOCK EXAM (THÔNG TƯ 27 — THANG 10.0 ĐIỂM)
// ============================================================================

export const MockExamDataSchema = z.object({
  id: z.string().min(1),
  grade: GradeIdSchema,
  semester: SemesterIdSchema,
  title: z.string().min(1),
  subtitleVi: z.string().optional(),
  difficultyLabel: z.string().optional(),
  durationMinutes: z.number().int().positive().default(35),
  totalPoints: z.literal(10),
  maxAudioReplays: z.number().int().positive().default(2),
  matrixSummary: z.object({
    m1Percent: z.number(),
    m2Percent: z.number(),
    m3Percent: z.number(),
    unitCoverage: z.array(z.string()),
  }),
  sections: z.array(
    z.object({
      id: z.enum(['listening', 'reading', 'writing']),
      title: z.string().min(1),
      points: z.number().positive(),
      tasks: z.array(
        z.object({
          id: z.string().min(1),
          instructionEn: z.string().min(1),
          instructionVi: z.string().min(1),
          pointsPerQuestion: z.number().positive(),
          exampleText: z.string().optional(),
          questions: z.array(ExerciseItemSchema).min(1),
        })
      ),
    })
  ),
});
export type MockExamData = z.infer<typeof MockExamDataSchema>;

export const SongChantItemSchema = z.object({
  id: z.string().min(1),
  unitRef: z.string().min(1),
  unitNumber: z.number().int().min(1).max(20),
  semester: SemesterIdSchema,
  kind: z.enum(['song', 'chant']),
  lesson: z.number().int().min(1).max(3),
  titleEn: z.string().min(1),
  titleVi: z.string().min(1),
  icon: z.string().default('🎵'),
  themeColor: z.string().default('#1CB0F6'),
  audioUrl: z.string().min(1),
  durationSeconds: z.number().int().positive(),
  lyrics: z.array(z.string().min(1)).min(1),
});
export type SongChantItem = z.infer<typeof SongChantItemSchema>;

export const SongsCatalogSchema = z.object({
  grade: GradeIdSchema,
  items: z.array(SongChantItemSchema).min(1),
});
export type SongsCatalog = z.infer<typeof SongsCatalogSchema>;

// ============================================================================
// 5. STUDENT PROGRESS (LOCALSTORAGE NOW -> SUPABASE PHASE 4)
// ============================================================================

export const StudentProgressSchema = z.object({
  version: z.literal(1).default(1),
  profile: z.object({
    displayName: z.string().default(''),
    className: z.string().default(''),
    avatarId: z.string().default('owl'),
    grade: GradeIdSchema.default('e5'),
  }),
  preferences: z.object({
    sfxEnabled: z.boolean().default(true),
  }),
  gamification: z.object({
    totalStars: z.number().int().min(0).default(0),
    xp: z.number().int().min(0).default(0),
    rewardCoins: z.number().int().min(0).default(30),
    streakDays: z.number().int().min(0).default(0),
    lastActiveDate: z.string().default(''),
    weekendShieldActive: z.boolean().default(true),
    unlockedBadges: z.array(z.string()).default([]),
    unlockedAvatars: z.array(z.string()).default(['owl']),
    unlockedFrames: z.array(z.string()).default(['classic']),
    equippedFrame: z.string().default('classic'),
    gamesPlayed: z.number().int().min(0).default(0),
    memoryWins: z.number().int().min(0).default(0),
    wordPopWins: z.number().int().min(0).default(0),
    speakingPracticed: z.number().int().min(0).default(0),
    songsListened: z.number().int().min(0).default(0),
  }),
  vocabMastery: z
    .record(
      z.string(),
      z.object({
        status: z.enum(['new', 'learning', 'mastered']),
        correctCount: z.number().int().min(0).default(0),
        wrongCount: z.number().int().min(0).default(0),
        lastReviewedAt: z.string(),
      })
    )
    .default({}),
  unitProgress: z
    .record(
      z.string(),
      z.object({
        vocabDone: z.boolean().default(false),
        patternsDone: z.boolean().default(false),
        phonicsDone: z.boolean().default(false),
        practiceBestScore: z.number().min(0).max(100).default(0),
        starsEarned: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(0),
        completedAt: z.string().optional(),
      })
    )
    .default({}),
  mistakesBank: z
    .array(
      z.object({
        grade: GradeIdSchema.optional(),
        questionId: z.string(),
        unitId: z.string(),
        wrongCount: z.number().int().min(1),
        lastWrongAt: z.string(),
        resolved: z.boolean().default(false),
      })
    )
    .default([]),
  examHistory: z
    .array(
      z.object({
        grade: GradeIdSchema.optional(),
        attemptId: z.string(),
        examId: z.string(),
        takenAt: z.string(),
        score: z.number().min(0).max(10),
        maxScore: z.number().default(10),
        durationSeconds: z.number().int().min(0),
        scoreBySkill: z.object({
          listening: z.number(),
          reading: z.number(),
          writing: z.number(),
        }),
        weakUnits: z.array(z.string()),
      })
    )
    .default([]),
});
export type StudentProgress = z.infer<typeof StudentProgressSchema>;

export function createDefaultProgress(): StudentProgress {
  return StudentProgressSchema.parse({
    version: 1,
    profile: { displayName: '', className: '', avatarId: 'owl', grade: 'e5' },
    preferences: { sfxEnabled: true },
    gamification: {
      totalStars: 0,
      xp: 0,
      rewardCoins: 30,
      streakDays: 0,
      lastActiveDate: '',
      weekendShieldActive: true,
      unlockedBadges: [],
      unlockedAvatars: ['owl'],
      unlockedFrames: ['classic'],
      equippedFrame: 'classic',
      gamesPlayed: 0,
      memoryWins: 0,
      wordPopWins: 0,
      speakingPracticed: 0,
      songsListened: 0,
    },
    vocabMastery: {},
    unitProgress: {},
    mistakesBank: [],
    examHistory: [],
  });
}
