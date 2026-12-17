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

export interface CanonicalImageMeta {
  filename: string;
  pageNumber: number | null;
  caption: string;
  defaultRotationDeg: number;
}

const canonicalImagesCache: CanonicalImageMeta[] = (() => {
  const byFile = new Map<string, CanonicalImageMeta>();

  for (const { test, paper, part } of allPartsCache) {
    const paperShort = paper.paper_type === 'listening' ? 'Listening' : 'R&W';
    part.source_images.forEach((filename, idx) => {
      if (!filename || byFile.has(filename)) return;
      const pageNum = part.source_pages[idx] ?? part.source_pages[0] ?? null;
      byFile.set(filename, {
        filename,
        pageNumber: pageNum,
        caption: `${test.title} • ${paperShort} • ${part.part_label}`,
        defaultRotationDeg: getDefaultImageRotation(
          filename,
          part.image_rotations?.[filename] ?? part.default_rotation_deg
        ),
      });
    });

    for (const q of part.questions) {
      if (!q.source_image || byFile.has(q.source_image)) continue;
      byFile.set(q.source_image, {
        filename: q.source_image,
        pageNumber: q.page_number,
        caption: `${test.title} • ${paperShort} • ${part.part_label}`,
        defaultRotationDeg: getDefaultImageRotation(
          q.source_image,
          q.default_rotation_deg ?? part.image_rotations?.[q.source_image]
        ),
      });
    }
  }

  return Array.from(byFile.values()).sort((a, b) => {
    const pa = a.pageNumber ?? 9999;
    const pb = b.pageNumber ?? 9999;
    return pa - pb;
  });
})();

export function getAllCanonicalImages(): CanonicalImageMeta[] {
  return canonicalImagesCache;
}
