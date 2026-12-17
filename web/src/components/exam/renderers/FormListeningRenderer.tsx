import React, { useMemo } from 'react';
import { ClipboardList, Mail, Phone, Ticket } from 'lucide-react';
import { renderInlineRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const FormListeningRenderer: React.FC<PartRendererProps> = ({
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
  const formStimulus = useMemo(
    () => part.stimuli.find((s) => s.kind === 'form_card') ?? part.stimuli[0] ?? null,
    [part.stimuli]
  );

  const renderHeaderIcon = () => {
    switch (formStimulus?.icon_hint) {
      case 'phone':
        return <Phone className="h-6 w-6 shrink-0" aria-hidden="true" />;
      case 'mail':
        return <Mail className="h-6 w-6 shrink-0" aria-hidden="true" />;
      case 'ticket':
        return <Ticket className="h-6 w-6 shrink-0" aria-hidden="true" />;
      default:
        return <ClipboardList className="h-6 w-6 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="ket-form-frame rounded-xl p-5 sm:p-8">
        <div
          className="mb-5 flex items-center justify-center gap-4 border-b pb-4 text-center"
          style={{ borderColor: 'var(--paper-rule)', color: 'var(--paper-ink)' }}
        >
          {renderHeaderIcon()}
          <div>
            <h2
              className="text-xl font-extrabold tracking-tight sm:text-2xl"
              style={{ fontFamily: 'var(--font-reading)' }}
            >
              {formStimulus?.title || part.title_en}
            </h2>
            {formStimulus?.subtitle ? (
              <p
                className="mt-0.5 text-sm"
                style={{ color: 'var(--paper-ink-secondary)' }}
              >
                {formStimulus.subtitle}
              </p>
            ) : null}
          </div>
          {renderHeaderIcon()}
        </div>

        {formStimulus?.form_header && formStimulus.form_header.length > 0 ? (
          <div
            className="mb-5 space-y-2 border-b pb-4 text-base"
            style={{ borderColor: 'var(--paper-rule)' }}
          >
            {formStimulus.form_header.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 items-baseline gap-2">
                <span
                  className="col-span-4 font-bold sm:col-span-3"
                  style={{ color: 'var(--paper-ink-secondary)' }}
                >
                  {row.label}
                </span>
                <span
                  className="col-span-8 font-semibold sm:col-span-9"
                  style={{ color: 'var(--paper-ink)' }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {formStimulus?.text ? (
          <div
            className="mb-5 rounded-lg px-4 py-3 text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--color-muted)',
              color: 'var(--paper-ink)',
            }}
          >
            {renderInlineRichText(formStimulus.text)}
          </div>
        ) : null}

        <div className="space-y-4">
          {part.questions.map((question) => {
            const answer = getAnswer(question.id);
            const checked = isChecked(question.id);
            const correct = isCorrect(question.id);
            const flagged = isFlagged(question.id);
            const isActive = activeQuestionId === question.id;

            return (
              <div
                key={question.id}
                id={`q-${question.id}`}
                onClick={() => onFocusQuestion(question.id)}
                className="rounded-xl border p-4 sm:p-5 transition-colors"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: isActive
                    ? 'var(--color-primary)'
                    : checked
                      ? correct
                        ? 'var(--color-success)'
                        : 'var(--color-destructive)'
                      : 'var(--color-border)',
                  boxShadow: isActive ? '0 0 0 2px var(--color-ring)' : undefined,
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <label
                      htmlFor={`ls-q-${question.id}`}
                      className="min-w-[150px] text-sm font-bold sm:w-5/12 sm:text-base"
                      style={{ color: 'var(--paper-ink)' }}
                    >
                      {renderInlineRichText(question.prompt)}
                    </label>

                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <span className="ket-num-box">{question.original_number}</span>
                      {question.blank_prefix ? (
                        <span
                          className="text-sm font-semibold sm:text-base"
                          style={{ color: 'var(--paper-ink)' }}
                        >
                          {question.blank_prefix}
                        </span>
                      ) : null}
                      <input
                        id={`ls-q-${question.id}`}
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
                        placeholder={studyRevealMode ? question.correct_answer : 'Điền đáp án...'}
                        className="ket-dotted-input min-w-[84px] w-full max-w-full flex-1 text-base"
                        style={{
                          borderBottomColor: checked
                            ? correct
                              ? 'var(--color-success)'
                              : 'var(--color-destructive)'
                            : studyRevealMode
                              ? 'var(--color-success)'
                              : undefined,
                        }}
                      />
                      {question.blank_suffix ? (
                        <span
                          className="text-sm font-semibold sm:text-base"
                          style={{ color: 'var(--paper-ink)' }}
                        >
                          {question.blank_suffix}
                        </span>
                      ) : null}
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
              </div>
            );
          })}
        </div>

        {formStimulus?.footer_note ? (
          <p
            className="mt-6 border-t pt-4 text-center text-sm font-bold"
            style={{
              borderColor: 'var(--paper-rule)',
              color: 'var(--paper-ink)',
            }}
          >
            {formStimulus.footer_note}
          </p>
        ) : null}
      </div>
    </div>
  );
};
