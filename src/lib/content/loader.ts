import fs from 'fs';
import path from 'path';
import { FEATURE_FLAGS } from '@/config/featureFlags';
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

// Resolve once on the server for the Unit, review and mistake catalogues.
export function resolveUnit(data: unknown, enabled: boolean): UnitData {
  const unit = UnitDataSchema.parse(data);
  if (!enabled || unit.grade !== 'e5' || unit.id !== 'unit-11') return unit;
  const guide = GuidedUnitSchema.parse(
    readJsonFile(path.join(CONTENT_ROOT, unit.grade, 'pilots', unit.id + '.json'))
  );
  if (unit.patterns.length !== 2) throw new Error('Expected two Unit 11 lessons');
  for (const p of unit.patterns) {
    const lesson = guide.lessons[p.id];
    if (p.slots[0]?.options.length !== 4) throw new Error('Expected four pictures: ' + p.id);
    for (const o of p.slots[0].options) {
      if (!lesson?.choices[o.id] || !o.questionEn || !o.answerEn || !o.imageUrl ||
          !o.questionAudioUrl || !o.audioUrl) throw new Error('Missing guided example: ' + o.id);
    }
  }
  const index = unit.exercises.findIndex(e => e.id === guide.replaces);
  if (index < 0 || unit.exercises.some(e => e.id === guide.challenge.id) ||
      guide.challenge.unitRef !== unit.id || guide.challenge.tier !== unit.exercises[index].tier ||
      guide.challenge.cognitiveLevel !== unit.exercises[index].cognitiveLevel) {
    throw new Error('Invalid Unit 11 challenge replacement');
  }
  unit.exercises[index] = guide.challenge;
  return { ...unit, guided: guide };
}

export function getUnitData(grade: GradeId, unitSlug: string): UnitData | null {
  const filePath = path.join(CONTENT_ROOT, grade, 'units', `${unitSlug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return resolveUnit(readJsonFile(filePath), FEATURE_FLAGS.student.unit11Pilot);
}

export function getAllReadyUnits(grade: GradeId): UnitData[] {
  const unitsDir = path.join(CONTENT_ROOT, grade, 'units');
  if (!fs.existsSync(unitsDir)) return [];
  const files = fs
    .readdirSync(unitsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((f) => resolveUnit(readJsonFile(path.join(unitsDir, f)), FEATURE_FLAGS.student.unit11Pilot));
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
