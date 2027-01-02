import fs from 'fs';
import path from 'path';
import {
  GradeGrammarSchema,
  GradeIdSchema,
  GradeIndexSchema,
  GradeMetaSchema,
  MockExamDataSchema,
  UnitDataSchema,
  type GradeGrammar,
  type GradeId,
  type GradeIndex,
  type GradeMeta,
  type MockExamData,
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

export function validateGuidedUnit(unit: UnitData): string[] {
  const errors: string[] = [];
  if (!unit.guided) {
    errors.push(`${unit.id}: missing guided definition`);
    return errors;
  }
  if (unit.patterns.length === 0) {
    errors.push(`${unit.id}: unit has no patterns`);
  }
  for (const p of unit.patterns) {
    const lesson = unit.guided.lessons[p.id];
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
  return errors;
}

export function getUnitData(grade: GradeId, unitSlug: string): UnitData | null {
  const filePath = path.join(CONTENT_ROOT, grade, 'units', `${unitSlug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return UnitDataSchema.parse(readJsonFile(filePath));
}

export function getAllReadyUnits(grade: GradeId): UnitData[] {
  const unitsDir = path.join(CONTENT_ROOT, grade, 'units');
  if (!fs.existsSync(unitsDir)) return [];
  const files = fs
    .readdirSync(unitsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((f) => UnitDataSchema.parse(readJsonFile(path.join(unitsDir, f))));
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

export function getGradeGrammar(grade: GradeId): GradeGrammar | null {
  const filePath = path.join(CONTENT_ROOT, grade, 'grammar.json');
  if (!fs.existsSync(filePath)) return null;
  return GradeGrammarSchema.parse(readJsonFile(filePath));
}
