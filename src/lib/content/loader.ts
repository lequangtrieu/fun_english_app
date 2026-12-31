import fs from 'fs';
import path from 'path';
import { FEATURE_FLAGS, GUIDED_E5_UNITS } from '@/config/featureFlags';
import {
  GradeIdSchema,
  GradeIndexSchema,
  GradeMetaSchema,
  GuidedUnitSchema,
  MockExamDataSchema,
  SpeakingPracticeSetSchema,
  UnitDataSchema,
  type GradeId,
  type GradeIndex,
  type GradeMeta,
  type GuidedUnit,
  type MockExamData,
  type SpeakingPracticeSet,
  type UnitData,
} from '@/types/schema';

const CONTENT_ROOT = path.join(process.cwd(), 'content', 'grades');

function readJsonFile(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

export function getGradeIndex(): GradeIndex {
  const filePath = path.join(CONTENT_ROOT, 'index.json');
  return GradeIndexSchema.parse(readJsonFile(filePath));
}

export function getActiveGradeIds(): GradeId[] {
  return getGradeIndex()
    .grades.filter((g) => g.status === 'active')
    .map((g) => g.id);
}

export function isGradeActive(grade: string): grade is GradeId {
  const parsed = GradeIdSchema.safeParse(grade);
  if (!parsed.success) return false;
  return getActiveGradeIds().includes(parsed.data);
}

export function getGradeMeta(grade: GradeId): GradeMeta {
  const filePath = path.join(CONTENT_ROOT, grade, 'meta.json');
  return GradeMetaSchema.parse(readJsonFile(filePath));
}

export function validateGuidedMerge(unit: UnitData, guide: GuidedUnit): string[] {
  const errors: string[] = [];
  if (unit.patterns.length === 0) {
    errors.push(`${unit.id}: unit has no patterns`);
  }
  for (const p of unit.patterns) {
    const lesson = guide.lessons[p.id];
    if (!lesson) {
      errors.push(`${unit.id}/${p.id}: missing guided lesson definition`);
      continue;
    }
    const options = p.slots[0]?.options ?? [];
    if (options.length < 2) {
      errors.push(`${unit.id}/${p.id}: expected at least 2 picture options`);
    }
    for (const o of options) {
      const choice = lesson.choices[o.id];
      if (!choice) {
        errors.push(`${unit.id}/${p.id}/${o.id}: missing guided choice`);
        continue;
      }
      if (!o.questionEn || !o.answerEn || !o.imageUrl || !o.questionAudioUrl || !o.audioUrl) {
        errors.push(`${unit.id}/${p.id}/${o.id}: base option missing question/answer/media`);
        continue;
      }
      if (choice.questionHighlight && !o.questionEn.includes(choice.questionHighlight)) {
        errors.push(
          `${unit.id}/${p.id}/${o.id}: questionHighlight "${choice.questionHighlight}" not found in "${o.questionEn}"`
        );
      }
      if (choice.answerHighlight && !o.answerEn.includes(choice.answerHighlight)) {
        errors.push(
          `${unit.id}/${p.id}/${o.id}: answerHighlight "${choice.answerHighlight}" not found in "${o.answerEn}"`
        );
      }
    }
  }

  const index = unit.exercises.findIndex((e) => e.id === guide.replaces);
  if (index < 0) {
    errors.push(`${unit.id}: replaces "${guide.replaces}" not found in unit.exercises`);
  } else {
    const target = unit.exercises[index];
    if (unit.exercises.some((e) => e.id === guide.challenge.id)) {
      errors.push(`${unit.id}: challenge.id "${guide.challenge.id}" duplicates an existing exercise`);
    }
    if (guide.challenge.unitRef !== unit.id) {
      errors.push(`${unit.id}: challenge.unitRef "${guide.challenge.unitRef}" != "${unit.id}"`);
    }
    if (guide.challenge.tier !== target.tier) {
      errors.push(`${unit.id}: challenge.tier "${guide.challenge.tier}" != "${target.tier}"`);
    }
    if (guide.challenge.cognitiveLevel !== target.cognitiveLevel) {
      errors.push(
        `${unit.id}: challenge.cognitiveLevel "${guide.challenge.cognitiveLevel}" != "${target.cognitiveLevel}"`
      );
    }
    if (guide.challenge.kind === 'multiple_choice') {
      const optIds = guide.challenge.options.map((o) => o.id);
      if (new Set(optIds).size !== optIds.length) {
        errors.push(`${unit.id}: challenge "${guide.challenge.id}" has duplicate option IDs`);
      }
      if (!optIds.includes(guide.challenge.answerId)) {
        errors.push(`${unit.id}: challenge "${guide.challenge.id}" answerId not in options`);
      }
    }
  }

  return errors;
}

// Resolve once on the server for the Unit and Semester Review catalogues.
export function resolveUnit(
  data: unknown,
  enabled: boolean,
  allowlist: readonly string[] = GUIDED_E5_UNITS
): UnitData {
  const unit = UnitDataSchema.parse(data);
  if (!enabled || unit.grade !== 'e5' || !allowlist.includes(unit.id)) return unit;

  const pilotPath = path.join(CONTENT_ROOT, unit.grade, 'pilots', `${unit.id}.json`);
  if (!fs.existsSync(pilotPath)) {
    throw new Error(`Missing guided pilot file for ${unit.grade}/${unit.id}: ${pilotPath}`);
  }
  const guide = GuidedUnitSchema.parse(readJsonFile(pilotPath));
  const errors = validateGuidedMerge(unit, guide);
  if (errors.length > 0) {
    throw new Error(`Invalid guided data for ${unit.id}:\n- ${errors.join('\n- ')}`);
  }

  const index = unit.exercises.findIndex((e) => e.id === guide.replaces);
  const exercises = [...unit.exercises];
  exercises[index] = guide.challenge;
  return { ...unit, exercises, guided: guide };
}

export function getUnitData(grade: GradeId, unitSlug: string): UnitData | null {
  const filePath = path.join(CONTENT_ROOT, grade, 'units', `${unitSlug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return resolveUnit(readJsonFile(filePath), FEATURE_FLAGS.student.guidedE5);
}

export function getAllReadyUnits(grade: GradeId): UnitData[] {
  const unitsDir = path.join(CONTENT_ROOT, grade, 'units');
  if (!fs.existsSync(unitsDir)) return [];
  const files = fs
    .readdirSync(unitsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((f) => resolveUnit(readJsonFile(path.join(unitsDir, f)), FEATURE_FLAGS.student.guidedE5));
}

export function getAllExams(grade: GradeId): MockExamData[] {
  const examsDir = path.join(CONTENT_ROOT, grade, 'exams');
  if (!fs.existsSync(examsDir)) return [];
  const files = fs
    .readdirSync(examsDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('speaking-'))
    .sort();
  return files.map((f) => MockExamDataSchema.parse(readJsonFile(path.join(examsDir, f))));
}

export function getExamData(grade: GradeId, examId: string): MockExamData | null {
  const filePath = path.join(CONTENT_ROOT, grade, 'exams', `${examId}.json`);
  if (!fs.existsSync(filePath)) return null;
  return MockExamDataSchema.parse(readJsonFile(filePath));
}

export function getSpeakingPracticeSets(grade: GradeId): SpeakingPracticeSet[] {
  const examsDir = path.join(CONTENT_ROOT, grade, 'exams');
  if (!fs.existsSync(examsDir)) return [];
  const files = fs
    .readdirSync(examsDir)
    .filter((f) => f.startsWith('speaking-') && f.endsWith('.json'))
    .sort();
  return files.map((f) => SpeakingPracticeSetSchema.parse(readJsonFile(path.join(examsDir, f))));
}
