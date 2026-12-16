import type { ExamQuestion } from '../types/exam';

export interface KetBandInfo {
  code: 'distinction' | 'merit' | 'pass' | 'a1';
  labelEn: string;
  labelVi: string;
  shortLabel: string;
  tone: 'success' | 'info' | 'warning' | 'muted';
}

export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,;:!?()[\]"']+|[\s.,;:!?()[\]"']+$/g, '');
}

function normalizeTimeAndNumber(raw: string): string {
  return normalizeAnswer(raw)
    .replace(/(\d+)\s*:\s*(\d+)/g, '$1.$2')
    .replace(/(\d+)\s*(st|nd|rd|th)\b/g, '$1')
    .replace(/[£$€]\s*/g, '')
    .replace(/\s*(p\.?m\.?|a\.?m\.?)$/i, (m) => ` ${m.replace(/\./g, '').trim().toLowerCase()}`)
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractWordCompletionMaskInfo(
  wordMask?: string | null,
  correctAnswer?: string
): { firstLetter: string; totalLetters: number } {
  const cleanCorrect = (correctAnswer ?? '').trim();
  if (wordMask && wordMask.trim().length > 0) {
    const tokens = wordMask
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length > 1) {
      const firstToken = tokens[0].replace(/[^a-zA-Z]/g, '');
      const slotCount = tokens.reduce((acc, tok) => {
        if (tok === '_' || tok === '-') return acc + 1;
        return acc + tok.length;
      }, 0);
      return {
        firstLetter: firstToken || cleanCorrect.charAt(0) || '',
        totalLetters: Math.max(slotCount, cleanCorrect.length),
      };
    }
    const stripped = wordMask.replace(/\s+/g, '');
    return {
      firstLetter: stripped.charAt(0) || cleanCorrect.charAt(0) || '',
      totalLetters: Math.max(stripped.length, cleanCorrect.length),
    };
  }
  return {
    firstLetter: cleanCorrect.charAt(0) || '',
    totalLetters: cleanCorrect.length,
  };
}

export function isGradableQuestion(question: ExamQuestion): boolean {
  return question.type !== 'writing';
}

export function isAnswerCorrect(question: ExamQuestion, userAnswer: string): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;
  if (question.type === 'writing') {
    const wc = countWords(userAnswer);
    const min = question.writing_rubric?.min_words ?? 25;
    const max = question.writing_rubric?.max_words ?? 35;
    return wc >= min && wc <= max + 10;
  }

  const normalizedUser = normalizeAnswer(userAnswer);
  const candidates = new Set<string>();

  if (question.correct_answer) {
    candidates.add(normalizeAnswer(question.correct_answer));
  }
  if (question.accepted_answers) {
    for (const alt of question.accepted_answers) {
      if (alt && alt.trim()) {
        candidates.add(normalizeAnswer(alt));
      }
    }
  }

  // Exact normalized match (handles A-H options & standard text)
  if (candidates.has(normalizedUser)) return true;

  // Choice-type questions: compare single leading option key (e.g. "A")
  if (question.options && question.options.length > 0) {
    const userKey = normalizedUser.toUpperCase();
    for (const c of candidates) {
      if (c.toUpperCase() === userKey) return true;
    }
    return false;
  }

  // Word completion: also accept if user typed only the missing suffix (without repeating first letter)
  if (question.type === 'word_completion') {
    const { firstLetter } = extractWordCompletionMaskInfo(
      question.word_mask,
      question.correct_answer
    );
    if (firstLetter) {
      const prefixed = normalizeAnswer(firstLetter + userAnswer.trim());
      if (candidates.has(prefixed)) return true;
    }
  }

  // Forgiving numeric / time / punctuation / prefix-suffix normalization for fill_blank
  const looseUser = normalizeTimeAndNumber(userAnswer);
  const looseCompactUser = looseUser.replace(/\s+/g, '');

  for (const rawTarget of [question.correct_answer, ...(question.accepted_answers ?? [])]) {
    if (!rawTarget) continue;
    const looseTarget = normalizeTimeAndNumber(rawTarget);
    if (looseUser === looseTarget) return true;
    // Phone numbers / spaced codes (e.g. "07743 982165" vs "07743982165")
    if (/^\d[\d\s-]+$/.test(rawTarget.trim()) && looseCompactUser === looseTarget.replace(/\s+/g, '')) {
      return true;
    }
    // If learner included printed prefix/suffix around the blank
    const combinedTarget = normalizeTimeAndNumber(
      `${question.blank_prefix ?? ''} ${rawTarget} ${question.blank_suffix ?? ''}`
    );
    if (looseUser === combinedTarget) return true;
  }

  return false;
}

export function calculateKetBand(percentage: number): KetBandInfo {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  if (clamped >= 90) {
    return {
      code: 'distinction',
      labelEn: 'Pass with Distinction (Grade A)',
      labelVi: 'Xuất sắc (Distinction ≥90%)',
      shortLabel: 'Distinction',
      tone: 'success',
    };
  }
  if (clamped >= 85) {
    return {
      code: 'merit',
      labelEn: 'Pass with Merit (Grade B)',
      labelVi: 'Giỏi (Merit 85–89%)',
      shortLabel: 'Merit',
      tone: 'info',
    };
  }
  if (clamped >= 70) {
    return {
      code: 'pass',
      labelEn: 'Pass (Grade C — A2 Key)',
      labelVi: 'Đạt chuẩn đầu ra (Pass 70–84%)',
      shortLabel: 'Pass (A2)',
      tone: 'success',
    };
  }
  return {
    code: 'a1',
    labelEn: 'Council of Europe Level A1',
    labelVi: 'Cần ôn thêm (Level A1 <70%)',
    shortLabel: 'Cần ôn thêm (<70%)',
    tone: 'warning',
  };
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
