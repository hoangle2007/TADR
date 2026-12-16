import type { ExamPart, ExamQuestion } from '../../../types/exam';

export interface PartRendererProps {
  part: ExamPart;
  mode: 'practice' | 'mock' | 'mock_review';
  activeQuestionId: string | null;
  onFocusQuestion: (questionId: string) => void;
  getAnswer: (questionId: string) => string;
  isChecked: (questionId: string) => boolean;
  isCorrect: (questionId: string) => boolean;
  isFlagged: (questionId: string) => boolean;
  isHintOpen: (questionId: string) => boolean;
  onChangeAnswer: (question: ExamQuestion, answer: string) => void;
  onCheckSingle?: (question: ExamQuestion) => void;
  onToggleFlag: (questionId: string) => void;
  onToggleHint: (questionId: string) => void;
  onOpenImageForQuestion: (question: ExamQuestion) => void;
  writingChecks?: Record<string, boolean[]>;
  onToggleWritingCheck?: (questionId: string, index: number, totalItems: number) => void;
}
