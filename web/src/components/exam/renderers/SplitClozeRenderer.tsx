import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const SplitClozeRenderer: React.FC<PartRendererProps> = ({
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

  const passageStimulus = useMemo(
    () => part.stimuli.find((s) => Boolean(s.text && s.text.trim().length > 0)),
    [part.stimuli]
  );

  const questionByNumber = useMemo(() => {
    const map: Record<string, (typeof part.questions)[number]> = {};
    for (const q of part.questions) {
      map[q.original_number.trim()] = q;
    }
    return map;
  }, [part.questions]);

  const hasPassage = Boolean(passageStimulus?.text && passageStimulus.text.trim().length > 0);

  const jumpToQuestion = (qId: string) => {
    onFocusQuestion(qId);
    setMobileTab('questions');
    const el = document.getElementById(`q-${qId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="space-y-4">
      {hasPassage ? (
        <div
          className="sticky top-[110px] z-10 flex gap-1.5 rounded-xl border p-1.5 lg:hidden"
          role="tablist"
          aria-label="Chuyển đổi đoạn văn và câu hỏi điền từ"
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
            <span>Đoạn văn Cloze</span>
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
            <span>Ô trống ({part.questions.length})</span>
          </button>
        </div>
      ) : null}

      <div
        className={
          hasPassage
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start'
            : 'grid grid-cols-1 gap-4 md:grid-cols-2'
        }
      >
        {/* Left: Sticky passage with interactive inline blank pills */}
        {hasPassage && passageStimulus ? (
          <div
            className={`lg:sticky lg:top-28 lg:col-span-7 ${
              mobileTab === 'passage' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div
              className="lg:max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-xl border p-6 sm:p-7"
              style={{
                backgroundColor: 'var(--notice-bg)',
                borderColor: 'var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {passageStimulus.title ? (
                <h2
                  className="mb-3 text-xl font-bold sm:text-2xl"
                  style={{
                    fontFamily: 'var(--font-reading)',
                    color: 'var(--paper-ink)',
                  }}
                >
                  {passageStimulus.title}
                </h2>
              ) : null}

              <div className="ket-reading-prose">
                {renderParagraphsRichText(passageStimulus.text ?? '', {
                  renderBlank: (blankNumber, _raw, key) => {
                    const q = questionByNumber[blankNumber];
                    if (!q) {
                      return (
                        <span
                          key={key}
                          className="mx-1 inline-flex items-center rounded border px-2 py-0.5 text-sm font-bold"
                          style={{
                            fontFamily: 'var(--font-mono)',
                            backgroundColor: 'var(--ket-badge-bg)',
                            borderColor: 'var(--ket-badge-border)',
                          }}
                        >
                          ({blankNumber}){' '}
                          {part.example?.number === blankNumber ? part.example.answer : '____'}
                        </span>
                      );
                    }

                    const selectedKey = getAnswer(q.id).trim().toUpperCase();
                    const selectedText =
                      q.options.find((o) => o.key.toUpperCase() === selectedKey)?.text ??
                      selectedKey;
                    const checked = isChecked(q.id);
                    const correct = isCorrect(q.id);
                    const isActive = activeQuestionId === q.id;

                    let bg = 'var(--ket-badge-bg)';
                    let fg = 'var(--ket-badge-ink)';
                    let border = 'var(--ket-badge-border)';

                    if (checked) {
                      bg = correct
                        ? 'var(--color-success-surface)'
                        : 'var(--color-destructive-surface)';
                      fg = correct
                        ? 'var(--color-success-ink)'
                        : 'var(--color-destructive-ink)';
                      border = correct ? 'var(--color-success)' : 'var(--color-destructive)';
                    } else if (selectedKey) {
                      bg = 'var(--color-info-surface)';
                      fg = 'var(--color-info-ink)';
                      border = 'var(--color-primary)';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => jumpToQuestion(q.id)}
                        className="mx-1 my-0.5 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 align-baseline text-sm font-bold transition-colors"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: bg,
                          color: fg,
                          borderColor: border,
                          boxShadow: isActive ? '0 0 0 2px var(--color-ring)' : undefined,
                        }}
                      >
                        <span>({blankNumber})</span>
                        <span>{selectedText || '______'}</span>
                      </button>
                    );
                  },
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Right (or clean 2-col grid when passage page is missing): A/B/C Cloze cards */}
        <div
          className={
            hasPassage
              ? `space-y-4 lg:col-span-5 ${mobileTab === 'questions' ? 'block' : 'hidden lg:block'}`
              : 'contents'
          }
        >
          {part.questions.map((question) => {
            const answer = getAnswer(question.id).trim().toUpperCase();
            const checked = isChecked(question.id);
            const correct = isCorrect(question.id);
            const flagged = isFlagged(question.id);
            const isActive = activeQuestionId === question.id;
            const correctKey = question.correct_answer.trim().toUpperCase();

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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="ket-num-box">{question.original_number}</span>
                    {question.prompt &&
                    question.prompt.trim() !== `(${question.original_number})` &&
                    question.prompt.trim() !== `Blank ${question.original_number}` ? (
                      <span
                        className="text-sm font-medium"
                        style={{ color: 'var(--paper-ink)' }}
                      >
                        {renderInlineRichText(question.prompt)}
                      </span>
                    ) : (
                      <span
                        className="text-sm font-semibold"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        Ô trống số {question.original_number}
                      </span>
                    )}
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
                  className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3"
                  role="radiogroup"
                  aria-label={`Chọn từ cho ô trống ${question.original_number}`}
                >
                  {question.options.map((opt) => {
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
                        className="flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-default"
                        style={{
                          backgroundColor: bg,
                          color: fg,
                          borderColor: border,
                        }}
                      >
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold"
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
                        <span className="truncate">{opt.text}</span>
                        {isRightOption ? (
                          <CheckCircle2
                            className="ml-auto h-4 w-4 shrink-0"
                            style={{ color: 'var(--color-success)' }}
                            aria-hidden="true"
                          />
                        ) : isWrongSelected ? (
                          <XCircle
                            className="ml-auto h-4 w-4 shrink-0"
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
