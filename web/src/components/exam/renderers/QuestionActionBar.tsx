import React from 'react';
import { CheckCircle2, FileImage, Flag, XCircle } from 'lucide-react';
import type { ExamQuestion } from '../../../types/exam';

interface QuestionActionBarProps {
  question: ExamQuestion;
  flagged: boolean;
  checked: boolean;
  correct: boolean;
  onToggleFlag: () => void;
  onOpenImage: () => void;
  showStatusPill?: boolean;
}

export const QuestionActionBar: React.FC<QuestionActionBarProps> = ({
  question,
  flagged,
  checked,
  correct,
  onToggleFlag,
  onOpenImage,
  showStatusPill = true,
}) => {
  return (
    <div className="flex shrink-0 items-center gap-1">
      {showStatusPill && checked && question.type !== 'writing' ? (
        <span
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold"
          style={{
            backgroundColor: correct
              ? 'var(--color-success-surface)'
              : 'var(--color-destructive-surface)',
            color: correct ? 'var(--color-success-ink)' : 'var(--color-destructive-ink)',
          }}
        >
          {correct ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Đúng</span>
            </>
          ) : (
            <>
              <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Sai</span>
            </>
          )}
        </span>
      ) : null}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFlag();
        }}
        aria-pressed={flagged}
        aria-label={
          flagged
            ? `Bỏ đánh dấu câu ${question.original_number}`
            : `Đánh dấu câu ${question.original_number}`
        }
        title={flagged ? 'Bỏ đánh dấu (F)' : 'Đánh dấu xem lại (F)'}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
        style={{
          backgroundColor: flagged ? 'var(--color-warning-surface)' : 'transparent',
          color: flagged ? 'var(--color-warning-ink)' : 'var(--color-muted-foreground)',
        }}
      >
        <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>

      {question.source_image ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenImage();
          }}
          aria-label={`Xem ảnh đề gốc câu ${question.original_number}`}
          title="Xem ảnh đề gốc (I)"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
          style={{
            color: 'var(--color-muted-foreground)',
          }}
        >
          <FileImage className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
};
