import React, { useMemo } from 'react';
import { Mail } from 'lucide-react';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const OpenClozeRenderer: React.FC<PartRendererProps> = ({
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
  studyRevealMode = false,
  explanationsExpanded = true,
}) => {
  const passageStimulus = useMemo(
    () => part.stimuli.find((s) => Boolean(s.text && s.text.trim())),
    [part.stimuli]
  );

  const questionByNumber = useMemo(() => {
    const map: Record<string, (typeof part.questions)[number]> = {};
    for (const q of part.questions) {
      map[q.original_number.trim()] = q;
    }
    return map;
  }, [part.questions]);

  const inlineMatchedNumbers = useMemo(() => {
    const matched = new Set<string>();
    const text = passageStimulus?.text ?? '';
    const regex = /(?:\((\d+)\)|\[(\d+)\])\s*_{2,}/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      const num = m[1] || m[2];
      if (num) matched.add(num);
    }
    return matched;
  }, [passageStimulus]);

  const fallbackQuestions = useMemo(
    () => part.questions.filter((q) => !inlineMatchedNumbers.has(q.original_number.trim())),
    [part.questions, inlineMatchedNumbers]
  );

  return (
    <div className="space-y-6">
      {passageStimulus?.text ? (
        <div
          className="rounded-xl border p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--notice-bg)',
            borderColor: 'var(--color-border-strong)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {passageStimulus.title ? (
            <div
              className="mb-4 flex items-center gap-2 border-b pb-3"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <Mail
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--color-primary)' }}
                aria-hidden="true"
              />
              <h2
                className="text-lg font-bold"
                style={{ fontFamily: 'var(--font-reading)', color: 'var(--paper-ink)' }}
              >
                {passageStimulus.title}
              </h2>
            </div>
          ) : null}

          <div className="ket-reading-prose leading-[2.45]">
            {renderParagraphsRichText(passageStimulus.text, {
              renderBlank: (blankNumber, _raw, key) => {
                const q = questionByNumber[blankNumber];
                if (!q) {
                  if (part.example && part.example.number === blankNumber) {
                    return (
                      <span
                        key={key}
                        className="mx-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm font-bold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'var(--ket-badge-bg)',
                          borderColor: 'var(--ket-badge-border)',
                          color: 'var(--ket-badge-ink)',
                        }}
                      >
                        <span>({blankNumber})</span>
                        <span className="underline">{part.example.answer}</span>
                      </span>
                    );
                  }
                  return (
                    <span
                      key={key}
                      className="mx-1 font-bold"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      ({blankNumber}) ______
                    </span>
                  );
                }

                const answer = getAnswer(q.id);
                const checked = isChecked(q.id);
                const correct = isCorrect(q.id);
                const isActive = activeQuestionId === q.id;

                return (
                  <span
                    key={key}
                    id={`q-${q.id}`}
                    className="mx-1 inline-flex items-center gap-1 align-baseline"
                  >
                    <span
                      className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: isActive
                          ? 'var(--color-primary)'
                          : 'var(--ket-badge-bg)',
                        color: isActive
                          ? 'var(--color-on-primary)'
                          : 'var(--ket-badge-ink)',
                      }}
                    >
                      {q.original_number}
                    </span>
                    <input
                      type="text"
                      aria-label={`Điền một từ vào ô trống số ${q.original_number}`}
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={mode === 'mock_review'}
                      value={answer}
                      onFocus={() => onFocusQuestion(q.id)}
                      onChange={(e) => onChangeAnswer(q, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                        if (e.key === 'Enter' && mode === 'practice' && onCheckSingle) {
                          e.preventDefault();
                          onCheckSingle(q);
                        }
                      }}
                      placeholder={studyRevealMode ? q.correct_answer : '...'}
                      className="ket-dotted-input min-w-[84px] w-24 max-w-full text-base sm:w-32"
                      style={{
                        minHeight: '36px',
                        padding: '2px 6px',
                        borderBottomColor: checked
                          ? correct
                            ? 'var(--color-success)'
                            : 'var(--color-destructive)'
                          : studyRevealMode
                            ? 'var(--color-success)'
                            : isActive
                              ? 'var(--color-primary)'
                              : 'var(--color-border-strong)',
                        backgroundColor: checked
                          ? correct
                            ? 'var(--color-success-surface)'
                            : 'var(--color-destructive-surface)'
                          : studyRevealMode && !answer.trim()
                            ? 'var(--color-success-surface)'
                            : undefined,
                        color: checked
                          ? correct
                            ? 'var(--color-success-ink)'
                            : 'var(--color-destructive-ink)'
                          : 'var(--paper-ink)',
                      }}
                    />
                  </span>
                );
              },
            })}
          </div>
        </div>
      ) : null}

      {fallbackQuestions.length > 0 ? (
        <div className="space-y-3">
          {fallbackQuestions.map((question) => {
            const answer = getAnswer(question.id);
            const checked = isChecked(question.id);
            const correct = isCorrect(question.id);
            const flagged = isFlagged(question.id);
            const isActive = activeQuestionId === question.id;

            return (
              <article
                key={question.id}
                id={`q-${question.id}`}
                onClick={() => onFocusQuestion(question.id)}
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: isActive
                    ? 'var(--color-primary)'
                    : checked
                      ? correct
                        ? 'var(--color-success)'
                        : 'var(--color-destructive)'
                      : 'var(--color-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="ket-num-box">{question.original_number}</span>
                    <span className="text-sm font-medium">
                      {renderInlineRichText(question.prompt)}
                    </span>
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
                <input
                  type="text"
                  aria-label={`Đáp án câu ${question.original_number}`}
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
                  placeholder="Nhập 1 từ tiếng Anh..."
                  className="ket-dotted-input mt-2 w-full max-w-xs text-base"
                />
              </article>
            );
          })}
        </div>
      ) : null}

      {mode !== 'mock' ? (
        <div className="space-y-3">
          <h3
            className="text-xs font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            Kiểm tra & Giải thích từng ô trống ({part.questions.length} câu)
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {part.questions.map((question) => {
              const answer = getAnswer(question.id);
              const checked = isChecked(question.id);
              const correct = isCorrect(question.id);
              const flagged = isFlagged(question.id);
              const isActive = activeQuestionId === question.id;

              return (
                <div
                  key={`detail-${question.id}`}
                  onClick={() => onFocusQuestion(question.id)}
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: isActive ? 'var(--color-primary)' : 'var(--color-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="ket-num-box">{question.original_number}</span>
                      <span className="text-sm font-medium" style={{ color: 'var(--paper-ink)' }}>
                        Bạn điền:{' '}
                        <strong style={{ fontFamily: 'var(--font-mono)' }}>
                          {answer.trim() || '(chưa điền)'}
                        </strong>
                      </span>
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
                    studyRevealMode={studyRevealMode}
                    defaultExpanded={explanationsExpanded}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};
