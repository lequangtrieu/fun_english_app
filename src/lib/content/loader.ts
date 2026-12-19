import fs from 'fs';
import path from 'path';
import {
  GradeIndexSchema,
  GradeMetaSchema,
  MockExamDataSchema,
  SongsCatalogSchema,
  SpeakingPracticeSetSchema,
  UnitDataSchema,
  type GradeId,
  type GradeIndex,
  type GradeMeta,
  type MockExamData,
  type SongChantItem,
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

export function getGradeMeta(grade: GradeId): GradeMeta {
  const filePath = path.join(CONTENT_ROOT, grade, 'meta.json');
  return GradeMetaSchema.parse(readJsonFile(filePath));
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

export function getSpeakingPracticeSets(grade: GradeId): SpeakingPracticeSet[] {
  const examsDir = path.join(CONTENT_ROOT, grade, 'exams');
  if (!fs.existsSync(examsDir)) return [];
  const files = fs
    .readdirSync(examsDir)
    .filter((f) => f.startsWith('speaking-') && f.endsWith('.json'))
    .sort();
  return files.map((f) => SpeakingPracticeSetSchema.parse(readJsonFile(path.join(examsDir, f))));
}

export function getSongsCatalog(grade: GradeId): SongChantItem[] {
  const filePath = path.join(CONTENT_ROOT, grade, 'songs.json');
  if (!fs.existsSync(filePath)) return [];
  return SongsCatalogSchema.parse(readJsonFile(filePath)).items;
}

export function getUnitSongs(grade: GradeId, unitSlug: string): SongChantItem[] {
  return getSongsCatalog(grade).filter((s) => s.unitRef === unitSlug);
}
