import rawData from './exam_master.json';
import type {
  ExamMaster,
  ExamPaper,
  ExamPart,
  ExamTest,
  FlatQuestionContext,
} from '../types/exam';

export const examMaster: ExamMaster = rawData as unknown as ExamMaster;

export interface PartContext {
  test: ExamTest;
  paper: ExamPaper;
  part: ExamPart;
}

export interface PaperContext {
  test: ExamTest;
  paper: ExamPaper;
}

const allPartsCache: PartContext[] = [];
const allQuestionsCache: FlatQuestionContext[] = [];

for (const test of examMaster.tests) {
  for (const paper of test.papers) {
    for (const part of paper.parts) {
      allPartsCache.push({ test, paper, part });
      for (const question of part.questions) {
        allQuestionsCache.push({ test, paper, part, question });
      }
    }
  }
}

export function getAllParts(): PartContext[] {
  return allPartsCache;
}

export function getAllQuestions(): FlatQuestionContext[] {
  return allQuestionsCache;
}

export function getTestById(testId: string): ExamTest | undefined {
  return examMaster.tests.find((t) => t.id === testId);
}

export function getPaperContext(testId: string, paperId: string): PaperContext | undefined {
  const test = getTestById(testId);
  if (!test) return undefined;
  const paper = test.papers.find((p) => p.id === paperId);
  if (!paper) return undefined;
  return { test, paper };
}

export function getPartContext(testId: string, partId: string): PartContext | undefined {
  return allPartsCache.find(
    (entry) => entry.test.id === testId && entry.part.id === partId
  );
}

export function getAdjacentParts(
  testId: string,
  partId: string
): { prev: PartContext | null; next: PartContext | null } {
  const idx = allPartsCache.findIndex(
    (entry) => entry.test.id === testId && entry.part.id === partId
  );
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? allPartsCache[idx - 1] : null,
    next: idx < allPartsCache.length - 1 ? allPartsCache[idx + 1] : null,
  };
}

export function getDefaultImageRotation(
  filename: string,
  explicitDeg?: number | null
): number {
  if (typeof explicitDeg === 'number' && !Number.isNaN(explicitDeg)) {
    return ((explicitDeg % 360) + 360) % 360;
  }
  const fromMeta = examMaster.meta.image_rotations?.[filename];
  if (typeof fromMeta === 'number' && !Number.isNaN(fromMeta)) {
    return ((fromMeta % 360) + 360) % 360;
  }
  return 0;
}

export function resolveImageUrl(filename: string): string {
  if (!filename) return '';
  if (/^https?:\/\//i.test(filename) || filename.startsWith('./') || filename.startsWith('/')) {
    return filename;
  }
  return `./images/${filename}`;
}
