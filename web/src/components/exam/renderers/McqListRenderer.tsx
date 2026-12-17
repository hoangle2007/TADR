import React, { useState } from 'react';
import {
  CheckCircle2,
  FileImage,
  Image as ImageIcon,
  Strikethrough,
  XCircle,
} from 'lucide-react';
import { renderInlineRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const McqListRenderer: React.FC<PartRendererProps> = ({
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
  const [eliminated, setEliminated] = useState<Record<string, boolean>>({});

  const toggleEliminate = (questionId: string, optionKey: string) => {
    const key = `${questionId}::${optionKey}`;
    setEliminated((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {part.stimuli.map((stim) =>
        stim.text ? (
          <div
            key={stim.id}
            className="rounded-xl border p-5"
            style={{
              backgroundColor: 'var(--notice-bg)',
              borderColor: 'var(--color-border)',
            }}
          >
            {stim.title ? (
              <h3 className="mb-2 text-base font-bold" style={{ color: 'var(--paper-ink)' }}>
                {stim.title}
              </h3>
            ) : null}
            <div className="ket-reading-prose text-base">
              {renderInlineRichText(stim.text)}
            </div>
          </div>
        ) : null
      )}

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
            : question.type === 'true_false_ng'
              ? [
                  { key: 'A', text: 'Right' },
                  { key: 'B', text: 'Wrong' },
                  { key: 'C', text: "Doesn't say" },
                ]
              : [
                  { key: 'A', text: 'Option A' },
                  { key: 'B', text: 'Option B' },
                  { key: 'C', text: 'Option C' },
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
                <div
                  className="text-base font-medium leading-relaxed sm:text-[17px]"
                  style={{ color: 'var(--paper-ink)' }}
                >
                  {renderInlineRichText(question.prompt)}
                </div>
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

            {question.has_visual_figure && question.figure_description ? (
              <div
                className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm"
                style={{
                  backgroundColor: 'var(--color-muted)',
                  color: 'var(--color-foreground)',
                }}
              >
                <div className="flex items-start gap-2">
                  <ImageIcon
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: 'var(--color-primary)' }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Hình minh họa:</strong> {question.figure_description}
                  </span>
                </div>
                {question.source_image ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenImageForQuestion(question);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-card)',
                      color: 'var(--color-primary)',
                    }}
                  >
                    <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Xem hình gốc</span>
                  </button>
                ) : null}
              </div>
            ) : null}

            <div
              className="mt-4 space-y-2"
              role="radiogroup"
              aria-label={`Các lựa chọn cho câu ${question.original_number}`}
            >
              {options.map((opt) => {
                const keyUpper = opt.key.toUpperCase();
                const isSelected = answer === keyUpper;
                const showKey = checked || studyRevealMode;
                const isRightOption = showKey && keyUpper === correctKey;
                const isWrongSelected = checked && isSelected && !correct;
                const isEliminated = Boolean(eliminated[`${question.id}::${keyUpper}`]);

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
                  <div key={opt.key} className="flex items-stretch gap-1.5">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={mode === 'mock_review'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusQuestion(question.id);
                        onChangeAnswer(question, keyUpper);
                      }}
                      className="flex min-h-[48px] flex-1 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors sm:text-base disabled:cursor-default"
                      style={{
                        backgroundColor: bg,
                        color: fg,
                        borderColor: border,
                        opacity: isEliminated && !isSelected && !checked ? 0.5 : 1,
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
                      <span className={`flex-1 ${isEliminated ? 'line-through' : ''}`}>
                        {renderInlineRichText(opt.text)}
                      </span>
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

                    {mode !== 'mock_review' && !checked ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleEliminate(question.id, keyUpper);
                        }}
                        aria-pressed={isEliminated}
                        aria-label={`Gạch bỏ đáp án ${opt.key} câu ${question.original_number}`}
                        title="Gạch loại trừ đáp án"
                        className="inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[var(--color-muted)]"
                        style={{
                          backgroundColor: isEliminated ? 'var(--color-muted)' : 'transparent',
                          color: 'var(--color-muted-foreground)',
                        }}
                      >
                        <Strikethrough className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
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
                studyRevealMode={studyRevealMode}
                defaultExpanded={explanationsExpanded}
              />
            ) : null}
          </article>
        );
      })}
    </div>
  );
};
