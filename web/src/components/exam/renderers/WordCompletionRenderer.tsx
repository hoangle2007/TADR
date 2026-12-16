import React from 'react';
import { extractWordCompletionMaskInfo } from '../../../utils/grading';
import { renderInlineRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const WordCompletionRenderer: React.FC<PartRendererProps> = ({
  part,
  mode,
  activeQuestionId,
  onFocusQuestion,
  getAnswer,
  isChecked,
  isCorrect,
  isFlagged,
  isHintOpen,
  onChangeAnswer,
  onCheckSingle,
  onToggleFlag,
  onToggleHint,
  onOpenImageForQuestion,
}) => {
  return (
    <div className="space-y-4">
      {part.questions.map((question) => {
        const answer = getAnswer(question.id);
        const checked = isChecked(question.id);
        const correct = isCorrect(question.id);
        const flagged = isFlagged(question.id);
        const isActive = activeQuestionId === question.id;

        const { firstLetter, totalLetters } = extractWordCompletionMaskInfo(
          question.word_mask,
          question.correct_answer
        );

        const trimmed = answer.trim();
        const normalized = trimmed
          ? firstLetter &&
            !trimmed.toLowerCase().startsWith(firstLetter.toLowerCase()) &&
            trimmed.length <= Math.max(0, totalLetters - 1)
            ? firstLetter + trimmed
            : trimmed
          : '';

        const displayChars = trimmed
          ? Array.from({ length: Math.max(totalLetters, normalized.length) }, (_, idx) =>
              normalized[idx] ?? ''
            )
          : Array.from({ length: Math.max(totalLetters, 1) }, (_, idx) =>
              idx === 0 ? firstLetter : ''
            );

        const effectiveLength = trimmed ? normalized.length : 0;

        return (
          <article
            key={question.id}
            id={`q-${question.id}`}
            onClick={() => onFocusQuestion(question.id)}
            className="rounded-xl border p-5 transition-colors"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: isActive
                ? 'var(--color-primary)'
                : checked
                  ? correct
                    ? 'var(--color-success)'
                    : 'var(--color-destructive)'
                  : 'var(--color-border)',
              boxShadow: isActive ? '0 0 0 2px var(--color-ring)' : 'var(--shadow-sm)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="ket-num-box mt-0.5">{question.original_number}</span>
                <p
                  className="text-base font-medium leading-relaxed sm:text-[17px]"
                  style={{ color: 'var(--paper-ink)' }}
                >
                  {renderInlineRichText(question.prompt)}
                </p>
              </div>
              <QuestionActionBar
                question={question}
                flagged={flagged}
                checked={checked}
                correct={correct}
                onToggleFlag={() => onToggleFlag(question.id)}
                onOpenImage={() => onOpenImageForQuestion(question)}
              />
            </div>

            {/* Authentic Cambridge Letter-Slot Visual Mask */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5" aria-hidden="true">
              {displayChars.map((ch, idx) => (
                <span
                  key={idx}
                  className="inline-flex h-10 w-8 items-center justify-center rounded-md border-b-2 text-base font-bold uppercase"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    borderColor:
                      idx === 0
                        ? 'var(--paper-ink)'
                        : checked
                          ? correct
                            ? 'var(--color-success)'
                            : 'var(--color-destructive)'
                          : ch
                            ? 'var(--color-primary)'
                            : 'var(--color-border-strong)',
                    backgroundColor:
                      idx === 0 ? 'var(--ket-badge-bg)' : 'var(--notice-bg)',
                    color: 'var(--paper-ink)',
                  }}
                >
                  {ch || ''}
                </span>
              ))}
              {totalLetters > 0 ? (
                <span
                  className="ml-2 text-xs font-semibold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    color:
                      effectiveLength === totalLetters
                        ? 'var(--color-success)'
                        : 'var(--color-muted-foreground)',
                  }}
                >
                  {effectiveLength}/{totalLetters} chữ cái
                </span>
              ) : null}
            </div>

            {/* Accessible Single Text Input (IME-safe) */}
            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              <label htmlFor={`input-${question.id}`} className="sr-only">
                Nhập từ hoàn chỉnh cho câu {question.original_number}
              </label>
              <input
                id={`input-${question.id}`}
                type="text"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={mode === 'mock_review'}
                value={answer}
                onFocus={() => onFocusQuestion(question.id)}
                onChange={(e) => onChangeAnswer(question, e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  if (e.key === 'Enter' && mode === 'practice' && onCheckSingle) {
                    e.preventDefault();
                    onCheckSingle(question);
                  }
                }}
                placeholder={
                  firstLetter
                    ? `Nhập cả từ bắt đầu bằng "${firstLetter}" (${totalLetters} chữ cái)...`
                    : 'Nhập đáp án...'
                }
                className="min-h-[46px] w-full max-w-sm rounded-xl border px-3.5 text-base font-semibold tracking-wide"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--notice-bg)',
                  color: 'var(--paper-ink)',
                  borderColor: checked
                    ? correct
                      ? 'var(--color-success)'
                      : 'var(--color-destructive)'
                    : 'var(--color-border-strong)',
                }}
              />
              {question.word_mask ? (
                <span
                  className="text-xs font-medium"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--color-muted-foreground)',
                  }}
                >
                  Mẫu đề: {question.word_mask}
                </span>
              ) : null}
            </div>

            {mode !== 'mock' ? (
              <ExplanationDrawer
                question={question}
                userAnswer={answer}
                checked={checked}
                isCorrect={correct}
                hintOpen={isHintOpen(question.id)}
                onToggleHint={() => onToggleHint(question.id)}
                onCheckSingle={
                  mode === 'practice' && onCheckSingle
                    ? () => onCheckSingle(question)
                    : undefined
                }
                showHintControl={mode === 'practice'}
              />
            ) : null}
          </article>
        );
      })}
    </div>
  );
};
