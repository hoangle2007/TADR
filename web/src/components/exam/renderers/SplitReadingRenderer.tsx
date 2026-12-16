import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const SplitReadingRenderer: React.FC<PartRendererProps> = ({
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
  const [mobileTab, setMobileTab] = useState<'passage' | 'questions'>('passage');

  const passageStimuli = useMemo(
    () => part.stimuli.filter((s) => Boolean(s.text && s.text.trim())),
    [part.stimuli]
  );

  const hasPassage = passageStimuli.length > 0;

  return (
    <div className="space-y-4">
      {hasPassage ? (
        <div
          className="sticky top-[110px] z-10 flex gap-1.5 rounded-xl border p-1.5 lg:hidden"
          role="tablist"
          aria-label="Chuyển đổi bài đọc và câu hỏi"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'passage'}
            onClick={() => setMobileTab('passage')}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor:
                mobileTab === 'passage' ? 'var(--color-primary)' : 'transparent',
              color:
                mobileTab === 'passage'
                  ? 'var(--color-on-primary)'
                  : 'var(--color-foreground)',
            }}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Bài đọc</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'questions'}
            onClick={() => setMobileTab('questions')}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold"
            style={{
              backgroundColor:
                mobileTab === 'questions' ? 'var(--color-primary)' : 'transparent',
              color:
                mobileTab === 'questions'
                  ? 'var(--color-on-primary)'
                  : 'var(--color-foreground)',
            }}
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Câu hỏi ({part.questions.length})</span>
          </button>
        </div>
      ) : null}

      <div
        className={
          hasPassage
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start'
            : 'space-y-4'
        }
      >
        {/* Left: Sticky Source Serif 4 Reading Passage */}
        {hasPassage ? (
          <div
            className={`lg:sticky lg:top-28 lg:col-span-7 ${
              mobileTab === 'passage' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div
              className="lg:max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-xl border p-6 sm:p-7 space-y-6"
              style={{
                backgroundColor: 'var(--notice-bg)',
                borderColor: 'var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {passageStimuli.map((stim) => (
                <article key={stim.id}>
                  {stim.title ? (
                    <h2
                      className="mb-2 text-xl font-bold leading-snug sm:text-2xl"
                      style={{
                        fontFamily: 'var(--font-reading)',
                        color: 'var(--paper-ink)',
                      }}
                    >
                      {stim.title}
                    </h2>
                  ) : null}
                  {stim.subtitle ? (
                    <p
                      className="mb-4 text-sm italic"
                      style={{
                        fontFamily: 'var(--font-reading)',
                        color: 'var(--paper-ink-secondary)',
                      }}
                    >
                      {stim.subtitle}
                    </p>
                  ) : null}
                  <div className="ket-reading-prose">
                    {renderParagraphsRichText(stim.text ?? '')}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {/* Right: Questions 21–27 */}
        <div
          className={`space-y-4 ${
            hasPassage
              ? `lg:col-span-5 ${mobileTab === 'questions' ? 'block' : 'hidden lg:block'}`
              : ''
          }`}
        >
          {part.questions.map((question) => {
            const answer = getAnswer(question.id).trim().toUpperCase();
            const checked = isChecked(question.id);
            const correct = isCorrect(question.id);
            const flagged = isFlagged(question.id);
            const isActive = activeQuestionId === question.id;
            const correctKey = question.correct_answer.trim().toUpperCase();

            const options =
              question.options.length > 0
                ? question.options
                : [
                    { key: 'A', text: 'Right' },
                    { key: 'B', text: 'Wrong' },
                    { key: 'C', text: "Doesn't say" },
                  ];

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
                      className="text-base font-medium leading-relaxed sm:text-[16.5px]"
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

                <div
                  className="mt-4 space-y-2"
                  role="radiogroup"
                  aria-label={`Chọn đáp án câu ${question.original_number}`}
                >
                  {options.map((opt) => {
                    const keyUpper = opt.key.toUpperCase();
                    const isSelected = answer === keyUpper;
                    const isRightOption = checked && keyUpper === correctKey;
                    const isWrongSelected = checked && isSelected && !correct;

                    let bg = 'var(--color-background)';
                    let fg = 'var(--color-foreground)';
                    let border = 'var(--color-border)';

                    if (isRightOption) {
                      bg = 'var(--color-success-surface)';
                      fg = 'var(--color-success-ink)';
                      border = 'var(--color-success)';
                    } else if (isWrongSelected) {
                      bg = 'var(--color-destructive-surface)';
                      fg = 'var(--color-destructive-ink)';
                      border = 'var(--color-destructive)';
                    } else if (isSelected) {
                      bg = 'var(--color-info-surface)';
                      fg = 'var(--color-info-ink)';
                      border = 'var(--color-primary)';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={mode === 'mock_review'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onFocusQuestion(question.id);
                          onChangeAnswer(question, keyUpper);
                        }}
                        className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors disabled:cursor-default"
                        style={{
                          backgroundColor: bg,
                          color: fg,
                          borderColor: border,
                        }}
                      >
                        <span
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-extrabold"
                          style={{
                            fontFamily: 'var(--font-mono)',
                            backgroundColor: isSelected
                              ? 'var(--color-primary)'
                              : 'var(--ket-badge-bg)',
                            color: isSelected
                              ? 'var(--color-on-primary)'
                              : 'var(--ket-badge-ink)',
                          }}
                        >
                          {opt.key}
                        </span>
                        <span className="flex-1">{renderInlineRichText(opt.text)}</span>
                        {isRightOption ? (
                          <CheckCircle2
                            className="h-5 w-5 shrink-0"
                            style={{ color: 'var(--color-success)' }}
                            aria-hidden="true"
                          />
                        ) : isWrongSelected ? (
                          <XCircle
                            className="h-5 w-5 shrink-0"
                            style={{ color: 'var(--color-destructive)' }}
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })}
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
      </div>
    </div>
  );
};
