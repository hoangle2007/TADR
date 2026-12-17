import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  PenLine,
  Square,
} from 'lucide-react';
import { countWords } from '../../../utils/grading';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const GuidedWritingRenderer: React.FC<PartRendererProps> = ({
  part,
  mode,
  onFocusQuestion,
  getAnswer,
  isChecked,
  isCorrect,
  isFlagged,
  onChangeAnswer,
  onToggleFlag,
  onOpenImageForQuestion,
  writingChecks = {},
  onToggleWritingCheck,
  studyRevealMode = false,
}) => {
  const [showSampleById, setShowSampleById] = useState<Record<string, boolean>>({});
  const promptStimulus = part.stimuli[0] ?? null;

  return (
    <div className="space-y-6">
      {part.questions.map((question) => {
        const draft = getAnswer(question.id);
        const words = countWords(draft);
        const minWords = question.writing_rubric?.min_words ?? 25;
        const maxWords = question.writing_rubric?.max_words ?? 35;
        const inRange = words >= minWords && words <= maxWords;
        const tooShort = words < minWords;
        const checklist = question.writing_rubric?.checklist_vi ?? [
          'Trả lời đủ ý hỏi thứ nhất trong đề bài',
          'Trả lời đủ ý hỏi thứ hai trong đề bài',
          'Trả lời đủ ý hỏi thứ ba và đúng độ dài 25–35 từ',
        ];
        const checks = writingChecks[question.id] ?? [];
        const sampleOpen =
          Boolean(showSampleById[question.id]) || mode === 'mock_review' || studyRevealMode;
        const flagged = isFlagged(question.id);

        return (
          <article
            key={question.id}
            id={`q-${question.id}`}
            onClick={() => onFocusQuestion(question.id)}
            className="space-y-5"
          >
            {/* Authentic Prompt Postcard / Note Card */}
            <div
              className="rounded-xl border-2 p-5 sm:p-6"
              style={{
                backgroundColor: 'var(--notice-bg)',
                borderColor: 'var(--notice-border-ink)',
              }}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="ket-num-box">{question.original_number}</span>
                  <h2 className="text-base font-bold sm:text-lg" style={{ color: 'var(--paper-ink)' }}>
                    {promptStimulus?.title || 'Guided Writing Task (25–35 words)'}
                  </h2>
                </div>
                <QuestionActionBar
                  question={question}
                  flagged={flagged}
                  checked={isChecked(question.id)}
                  correct={isCorrect(question.id)}
                  onToggleFlag={() => onToggleFlag(question.id)}
                  onOpenImage={() => onOpenImageForQuestion(question)}
                  showStatusPill={false}
                />
              </div>

              {promptStimulus?.text ? (
                <div className="ket-reading-prose mb-3">
                  {renderParagraphsRichText(promptStimulus.text)}
                </div>
              ) : null}

              {question.prompt ? (
                <div
                  className="ket-reading-prose rounded-lg border p-4 text-base"
                  style={{
                    borderColor: 'var(--color-border)',
                    backgroundColor: 'var(--color-card)',
                  }}
                >
                  {renderParagraphsRichText(question.prompt)}
                </div>
              ) : null}
            </div>

            {/* Interactive 3-Point Cambridge Content Checklist */}
            <div
              className="rounded-xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
              }}
            >
              <h3 className="mb-3 text-sm font-bold" style={{ color: 'var(--color-foreground)' }}>
                Danh sách kiểm tra 3 ý bắt buộc (Tiêu chí chấm Band 5 KET):
              </h3>
              <ul className="space-y-2">
                {checklist.map((item, idx) => {
                  const done = Boolean(checks[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleWritingCheck?.(question.id, idx, checklist.length)
                        }
                        aria-pressed={done}
                        className="flex min-h-[44px] w-full items-center gap-3 rounded-lg border px-3.5 py-2 text-left text-sm font-medium transition-colors"
                        style={{
                          borderColor: done
                            ? 'var(--color-success)'
                            : 'var(--color-border)',
                          backgroundColor: done
                            ? 'var(--color-success-surface)'
                            : 'var(--color-background)',
                          color: done
                            ? 'var(--color-success-ink)'
                            : 'var(--color-foreground)',
                        }}
                      >
                        {done ? (
                          <CheckSquare className="h-5 w-5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Square className="h-5 w-5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{renderInlineRichText(item)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Lined Writing Editor + Live 25–35 Word Counter */}
            <div
              className="rounded-xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border-strong)',
              }}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`writing-${question.id}`}
                  className="inline-flex items-center gap-2 text-sm font-bold"
                >
                  <PenLine className="h-4 w-4" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                  <span>Bài viết của bạn (tự động lưu nháp)</span>
                </label>

                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: inRange
                      ? 'var(--color-success-surface)'
                      : 'var(--color-warning-surface)',
                    color: inRange
                      ? 'var(--color-success-ink)'
                      : 'var(--color-warning-ink)',
                  }}
                >
                  {inRange ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>
                    {words} / {minWords}–{maxWords} từ
                    {inRange
                      ? ' (Đạt chuẩn độ dài)'
                      : tooShort
                        ? ` (Cần thêm ${minWords - words} từ)`
                        : ' (Hơi dài — nên rút gọn)'}
                  </span>
                </div>
              </div>

              <textarea
                id={`writing-${question.id}`}
                rows={7}
                disabled={mode === 'mock_review'}
                value={draft}
                onFocus={() => onFocusQuestion(question.id)}
                onChange={(e) => onChangeAnswer(question, e.target.value)}
                placeholder="Write your note / email / postcard here (25–35 words)..."
                className="ket-lined-textarea w-full rounded-lg border px-4 py-2 outline-none"
                style={{ borderColor: 'var(--color-border-strong)' }}
              />
            </div>

            {/* Band-5 Sample Answer & Vietnamese Rubric (hidden during live mock exam) */}
            {mode !== 'mock' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    setShowSampleById((prev) => ({
                      ...prev,
                      [question.id]: !prev[question.id],
                    }))
                  }
                  aria-expanded={sampleOpen}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-sm font-semibold"
                  style={{
                    borderColor: 'var(--color-primary)',
                    backgroundColor: sampleOpen ? 'var(--color-info-surface)' : 'var(--color-card)',
                    color: sampleOpen ? 'var(--color-info-ink)' : 'var(--color-primary)',
                  }}
                >
                  {sampleOpen ? (
                    <>
                      <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Ẩn bài mẫu Band 5</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Xem bài mẫu Band 5 & Nhận xét</span>
                    </>
                  )}
                </button>

                {sampleOpen ? (
                  <div
                    className="rounded-xl border p-5 space-y-3"
                    style={{
                      borderColor: 'var(--color-success)',
                      backgroundColor: 'var(--color-card)',
                    }}
                  >
                    <div
                      className="inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--color-success-surface)',
                        color: 'var(--color-success-ink)',
                      }}
                    >
                      <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Bài mẫu đạt điểm tối đa (Band 5 — Cambridge KET)</span>
                    </div>

                    <div
                      className="ket-reading-prose rounded-lg border p-4 text-base"
                      style={{
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--notice-bg)',
                      }}
                    >
                      {renderParagraphsRichText(
                        question.writing_rubric?.sample_answer || question.correct_answer
                      )}
                    </div>

                    {question.explanation_vi ? (
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--color-foreground)' }}>
                        <strong>Lưu ý ăn điểm: </strong>
                        {renderInlineRichText(question.explanation_vi)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
};
