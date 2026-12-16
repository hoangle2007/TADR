import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  Lightbulb,
  PenTool,
  Tag,
  XCircle,
} from 'lucide-react';
import type { ExamQuestion } from '../../types/exam';
import { renderInlineRichText } from '../../utils/richText';

export interface ExplanationDrawerProps {
  question: ExamQuestion;
  userAnswer: string;
  checked: boolean;
  isCorrect: boolean;
  hintOpen: boolean;
  onToggleHint: () => void;
  onCheckSingle?: () => void;
  showHintControl?: boolean;
  hideAnswerUntilChecked?: boolean;
}

export const ExplanationDrawer: React.FC<ExplanationDrawerProps> = ({
  question,
  userAnswer,
  checked,
  isCorrect,
  hintOpen,
  onToggleHint,
  onCheckSingle,
  showHintControl = true,
  hideAnswerUntilChecked = true,
}) => {
  const showExplanation = checked || !hideAnswerUntilChecked;
  const hasPhotoMark = Boolean(question.marked_in_image && question.marked_in_image.trim());
  const photoDisagrees = hasPhotoMark && question.marked_matches_key === false;

  return (
    <div className="mt-3.5 space-y-2.5">
      {/* Subtle Action Strip: Hint + Check Single (only shown when relevant) */}
      {(showHintControl && question.hint_vi && !checked) || (onCheckSingle && !checked) ? (
        <div className="flex flex-wrap items-center gap-2">
          {showHintControl && question.hint_vi && !checked ? (
            <button
              type="button"
              onClick={onToggleHint}
              aria-expanded={hintOpen}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
              style={{
                backgroundColor: hintOpen ? 'var(--color-warning-surface)' : 'transparent',
                color: hintOpen ? 'var(--color-warning-ink)' : 'var(--color-muted-foreground)',
              }}
            >
              <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{hintOpen ? 'Ẩn gợi ý' : 'Gợi ý (H)'}</span>
            </button>
          ) : null}

          {onCheckSingle && !checked ? (
            <button
              type="button"
              onClick={onCheckSingle}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kiểm tra câu {question.original_number}</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Progressive Disclosure Hint Panel */}
      {hintOpen && question.hint_vi ? (
        <div
          className="flex items-start gap-2.5 rounded-xl border-l-4 px-3.5 py-2.5 text-sm leading-relaxed"
          style={{
            borderLeftColor: 'var(--color-warning)',
            backgroundColor: 'var(--color-warning-surface)',
            color: 'var(--color-warning-ink)',
          }}
        >
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-bold">Gợi ý: </span>
            <span>{renderInlineRichText(question.hint_vi)}</span>
          </div>
        </div>
      ) : null}

      {/* Editorial Soft-Tinted Vietnamese Explanation Panel */}
      {showExplanation ? (
        <div
          className="rounded-xl border-l-4 p-4 text-[14.5px] leading-relaxed space-y-2.5"
          style={{
            borderLeftColor: checked
              ? isCorrect
                ? 'var(--color-success)'
                : 'var(--color-destructive)'
              : 'var(--color-primary)',
            backgroundColor: 'var(--color-muted)',
            color: 'var(--color-foreground)',
          }}
        >
          {/* Header Row: Result Status + Verified Key */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {checked && question.type !== 'writing' ? (
              <div
                className="inline-flex items-center gap-1.5 text-xs font-bold"
                style={{
                  color: isCorrect
                    ? 'var(--color-success-ink)'
                    : 'var(--color-destructive-ink)',
                }}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--color-success)' }}
                      aria-hidden="true"
                    />
                    <span>Chính xác</span>
                  </>
                ) : (
                  <>
                    <XCircle
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--color-destructive)' }}
                      aria-hidden="true"
                    />
                    <span>
                      {userAnswer.trim()
                        ? `Chưa đúng (Bạn chọn: ${userAnswer})`
                        : 'Chưa trả lời'}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <div
                className="inline-flex items-center gap-1.5 text-xs font-bold"
                style={{ color: 'var(--color-primary)' }}
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đáp án chuẩn & Giải thích</span>
              </div>
            )}

            {question.type !== 'writing' ? (
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-medium"
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  Đáp án chuẩn:
                </span>
                <span
                  className="rounded-md px-2.5 py-0.5 text-sm font-extrabold"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-success-surface)',
                    color: 'var(--color-success-ink)',
                  }}
                >
                  {question.correct_answer}
                </span>
              </div>
            ) : null}
          </div>

          {/* Vietnamese Explanation Prose */}
          {question.explanation_vi ? (
            <div style={{ color: 'var(--color-foreground)' }}>
              <span className="font-bold">Giải thích: </span>
              {renderInlineRichText(question.explanation_vi)}
            </div>
          ) : null}

          {/* Alternative accepted answers */}
          {question.accepted_answers && question.accepted_answers.length > 1 ? (
            <div className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
              <span className="font-semibold">Cách viết khác chấp nhận: </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {question.accepted_answers.join(' / ')}
              </span>
            </div>
          ) : null}

          {/* Transparent Photo Mark Comparison Pill */}
          {hasPhotoMark ? (
            <div
              className="inline-flex flex-wrap items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: photoDisagrees
                  ? 'var(--color-warning-surface)'
                  : 'var(--handwriting-note-bg)',
                color: photoDisagrees
                  ? 'var(--color-warning-ink)'
                  : 'var(--handwriting-note-ink)',
              }}
            >
              {photoDisagrees ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {photoDisagrees
                  ? `Ảnh gốc khoanh: ${question.marked_in_image} — Đáp án chuẩn: ${question.correct_answer}`
                  : `Ảnh gốc khoanh: ${question.marked_in_image} (Khớp đáp án)`}
              </span>
            </div>
          ) : null}

          {/* Grammar Point & Key Vocabulary Chips */}
          {(question.grammar_point ||
            (question.key_vocab && question.key_vocab.length > 0)) ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {question.grammar_point ? (
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-info-surface)',
                    color: 'var(--color-info-ink)',
                  }}
                >
                  <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{question.grammar_point}</span>
                </span>
              ) : null}

              {question.key_vocab?.map((vocab) => (
                <span
                  key={`${vocab.word}-${vocab.meaning_vi}`}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs"
                  style={{
                    backgroundColor: 'var(--color-card)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  <strong className="font-semibold">{vocab.word}</strong>
                  <span style={{ color: 'var(--color-muted-foreground)' }}>
                    — {vocab.meaning_vi}
                  </span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
