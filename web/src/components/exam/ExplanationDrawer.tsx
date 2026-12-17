import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Languages,
  Lightbulb,
  ListChecks,
  PenTool,
  ShieldAlert,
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
  studyRevealMode?: boolean;
  defaultExpanded?: boolean;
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
  studyRevealMode = false,
  defaultExpanded = true,
}) => {
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const showExplanation = checked || studyRevealMode || !hideAnswerUntilChecked;
  const hasPhotoMark = Boolean(question.marked_in_image && question.marked_in_image.trim());
  const photoDisagrees = hasPhotoMark && question.marked_matches_key === false;

  const hasSteps = Array.isArray(question.step_by_step_vi) && question.step_by_step_vi.length > 0;
  const hasTranslation = Boolean(question.translation_vi && question.translation_vi.trim());
  const hasWrongOptions = Boolean(question.wrong_options_vi && question.wrong_options_vi.trim());
  const hasExamTip = Boolean(question.exam_tip_vi && question.exam_tip_vi.trim());
  const hasKeyVocab = Array.isArray(question.key_vocab) && question.key_vocab.length > 0;

  return (
    <div className="mt-3.5 space-y-2.5">
      {/* Subtle Action Strip: Hint + Check Single (only shown before answer is revealed) */}
      {!showExplanation &&
      ((showHintControl && question.hint_vi) || onCheckSingle) ? (
        <div className="flex flex-wrap items-center gap-2">
          {showHintControl && question.hint_vi ? (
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

          {onCheckSingle ? (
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
      {hintOpen && question.hint_vi && !showExplanation ? (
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

      {/* Structured "Cầm Tay Chỉ Việc" Explanation Card */}
      {showExplanation ? (
        <div
          className="rounded-xl border border-l-4 transition-colors"
          style={{
            borderColor: 'var(--color-border)',
            borderLeftColor: checked
              ? isCorrect
                ? 'var(--color-success)'
                : 'var(--color-destructive)'
              : 'var(--color-primary)',
            backgroundColor: 'var(--color-muted)',
            color: 'var(--color-foreground)',
          }}
        >
          {/* Top Verdict & Answer Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex flex-wrap items-center gap-2">
              {checked && question.type !== 'writing' ? (
                <span
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-bold"
                  style={{
                    backgroundColor: isCorrect
                      ? 'var(--color-success-surface)'
                      : 'var(--color-destructive-surface)',
                    color: isCorrect
                      ? 'var(--color-success-ink)'
                      : 'var(--color-destructive-ink)',
                  }}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Chính xác</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {userAnswer.trim()
                          ? `Chưa đúng (Bạn chọn: ${userAnswer})`
                          : 'Chưa trả lời'}
                      </span>
                    </>
                  )}
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold"
                  style={{ color: 'var(--color-primary)' }}
                >
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Đáp án chuẩn</span>
                </span>
              )}

              {question.type !== 'writing' ? (
                <span
                  className="inline-flex items-center rounded-md px-2.5 py-0.5 text-sm font-extrabold"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-success-surface)',
                    color: 'var(--color-success-ink)',
                  }}
                >
                  {question.correct_answer}
                </span>
              ) : null}

              {question.grammar_point ? (
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-info-surface)',
                    color: 'var(--color-info-ink)',
                  }}
                >
                  <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{question.grammar_point}</span>
                </span>
              ) : null}
            </div>

            {/* Clean individual collapse toggle (especially helpful in Full Study "Ôn tủ" mode) */}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--color-card)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <span>{expanded ? 'Thu gọn' : 'Xem giải thích'}</span>
              {expanded ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Expandable Rich Study Body */}
          {expanded ? (
            <div
              className="space-y-3 break-words border-t p-3.5 text-[14.5px] leading-relaxed sm:p-5"
              style={{ borderColor: 'var(--color-border)' }}
            >
              {/* Alternate Accepted Answers */}
              {question.accepted_answers && question.accepted_answers.length > 1 ? (
                <div className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                  <span className="font-semibold">Cách viết khác chấp nhận: </span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-foreground)' }}>
                    {question.accepted_answers.join(' / ')}
                  </span>
                </div>
              ) : null}

              {/* Block 1 — Dịch nghĩa */}
              {hasTranslation ? (
                <div
                  className="rounded-lg p-3"
                  style={{ backgroundColor: 'var(--color-card)' }}
                >
                  <div
                    className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Dịch nghĩa dễ hiểu</span>
                  </div>
                  <p style={{ color: 'var(--color-foreground)' }}>
                    {renderInlineRichText(question.translation_vi ?? '')}
                  </p>
                </div>
              ) : null}

              {/* Block 2 — Cách hiểu từng bước (or fallback to explanation_vi) */}
              {hasSteps ? (
                <div
                  className="rounded-lg p-3"
                  style={{ backgroundColor: 'var(--color-card)' }}
                >
                  <div
                    className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--color-success-ink)' }}
                  >
                    <ListChecks
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-success)' }}
                      aria-hidden="true"
                    />
                    <span>Cách làm từng bước</span>
                  </div>
                  <ol className="space-y-2">
                    {question.step_by_step_vi!.map((step, idx) => {
                      const cleanStep = step.replace(/^Bước\s*\d+\s*[:.\-–]\s*/i, '');
                      return (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              backgroundColor: 'var(--color-success-surface)',
                              color: 'var(--color-success-ink)',
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span className="flex-1" style={{ color: 'var(--color-foreground)' }}>
                            {renderInlineRichText(cleanStep)}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : question.explanation_vi ? (
                <div
                  className="rounded-lg p-3"
                  style={{ backgroundColor: 'var(--color-card)' }}
                >
                  <div
                    className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    <ListChecks className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Giải thích chi tiết</span>
                  </div>
                  <p style={{ color: 'var(--color-foreground)' }}>
                    {renderInlineRichText(question.explanation_vi)}
                  </p>
                </div>
              ) : null}

              {/* Block 3 — Loại trừ đáp án nhiễu / Lưu ý bẫy */}
              {hasWrongOptions ? (
                <div
                  className="rounded-lg p-3"
                  style={{ backgroundColor: 'var(--color-card)' }}
                >
                  <div
                    className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--color-destructive-ink)' }}
                  >
                    <ShieldAlert
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-destructive)' }}
                      aria-hidden="true"
                    />
                    <span>Loại trừ đáp án nhiễu & Lưu ý bẫy</span>
                  </div>
                  <p style={{ color: 'var(--color-foreground)' }}>
                    {renderInlineRichText(question.wrong_options_vi ?? '')}
                  </p>
                </div>
              ) : null}

              {/* Block 4 — Mẹo nhớ nhanh đi thi */}
              {hasExamTip ? (
                <div
                  className="flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--color-warning-surface)',
                    color: 'var(--color-warning-ink)',
                  }}
                >
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="font-bold">Mẹo nhớ nhanh: </span>
                    <span>
                      {renderInlineRichText(
                        (question.exam_tip_vi ?? '').replace(
                          /^Mẹo(?:\s+nhớ(?:\s+nhanh)?)?\s*[:.\-–]\s*/i,
                          ''
                        )
                      )}
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Block 5 — Từ vựng trọng tâm */}
              {hasKeyVocab ? (
                <div className="space-y-1.5 pt-0.5">
                  <div
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--color-muted-foreground)' }}
                  >
                    <BookMarked className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Từ vựng trọng tâm</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {question.key_vocab!.map((vocab, idx) => (
                      <span
                        key={`${vocab.word}-${idx}`}
                        className="inline-flex max-w-full flex-wrap items-center gap-1 break-words rounded-lg border px-2.5 py-1 text-xs"
                        style={{
                          borderColor: 'var(--color-border)',
                          backgroundColor: 'var(--color-card)',
                          color: 'var(--color-foreground)',
                        }}
                      >
                        <strong className="font-bold">{vocab.word}</strong>
                        <span style={{ color: 'var(--color-muted-foreground)' }}>
                          — {vocab.meaning_vi}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Block 6 — Đối chiếu vết bút trên ảnh đề gốc */}
              {hasPhotoMark ? (
                <div
                  className="flex items-start gap-2 rounded-lg px-3 py-2 text-xs font-medium"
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
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <PenTool className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {photoDisagrees
                      ? `Đối chiếu ảnh gốc: Ảnh khoanh "${question.marked_in_image}" nhưng đáp án chuẩn đã kiểm chứng là "${question.correct_answer}".`
                      : `Đối chiếu ảnh gốc: Khoanh "${question.marked_in_image}" (Khớp đáp án chuẩn).`}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
