import React, { useMemo } from 'react';
import { ClipboardList, FileText, Mail } from 'lucide-react';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { MobileStimulusPeek } from '../MobileStimulusPeek';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const InfoTransferRenderer: React.FC<PartRendererProps> = ({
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
  const sourceStimuli = useMemo(
    () =>
      part.stimuli.filter(
        (s) =>
          s.kind === 'dual_source_cards' ||
          s.kind === 'reading_passage' ||
          (s.kind !== 'form_card' && Boolean(s.text || s.secondary_card))
      ),
    [part.stimuli]
  );

  const formStimulus = useMemo(
    () => part.stimuli.find((s) => s.kind === 'form_card'),
    [part.stimuli]
  );

  const renderSourceCards = () => (
    <div className="space-y-4">
      {sourceStimuli.map((stim) => (
        <React.Fragment key={stim.id}>
          {stim.text ? (
            <article
              className="rounded-xl border-2 p-4 sm:p-6"
              style={{
                backgroundColor: 'var(--notice-bg)',
                borderColor: 'var(--notice-border-ink)',
              }}
            >
              {stim.title ? (
                <div
                  className="mb-3 flex items-center gap-2 border-b pb-2.5"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <FileText
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--color-primary)' }}
                    aria-hidden="true"
                  />
                  <h3
                    className="text-sm font-extrabold uppercase tracking-wide sm:text-base"
                    style={{ color: 'var(--paper-ink)' }}
                  >
                    {stim.title}
                  </h3>
                </div>
              ) : null}
              <div className="ket-reading-prose text-base">
                {renderParagraphsRichText(stim.text)}
              </div>
            </article>
          ) : null}

          {stim.secondary_card ? (
            <article
              className="rounded-xl border p-4 sm:p-6"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {stim.secondary_card.title ? (
                <div
                  className="mb-3 flex items-center gap-2 border-b pb-2.5"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <Mail
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--color-primary)' }}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold sm:text-base" style={{ color: 'var(--paper-ink)' }}>
                    {stim.secondary_card.title}
                  </h3>
                </div>
              ) : null}
              <div className="ket-reading-prose text-base">
                {renderParagraphsRichText(stim.secondary_card.text)}
              </div>
            </article>
          ) : null}
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div>
      {sourceStimuli.length > 0 ? (
        <MobileStimulusPeek
          label="Xem 2 nguồn tin gốc (Quảng cáo & Email)"
          subtitle="Mở xem thông tin gốc ngay phía trên phiếu điền"
          defaultOpen
        >
          {renderSourceCards()}
        </MobileStimulusPeek>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Sticky Dual Source Cards (Desktop) */}
        <div className="hidden lg:sticky lg:top-28 lg:block lg:max-h-[calc(100vh-8.5rem)] lg:overflow-y-auto lg:pr-1 lg:col-span-6">
          {renderSourceCards()}
        </div>

      {/* Right: Framed Booking / Notes Form Card with shaded [51]-[55] badges */}
      <div className="lg:col-span-6">
        <div className="ket-form-frame rounded-xl p-5 sm:p-6">
          <div
            className="mb-4 flex items-center justify-center gap-2 border-b pb-3 text-center"
            style={{ borderColor: 'var(--paper-rule)' }}
          >
            <ClipboardList
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--color-primary)' }}
              aria-hidden="true"
            />
            <h2
              className="text-lg font-extrabold uppercase tracking-wide"
              style={{ color: 'var(--paper-ink)' }}
            >
              {formStimulus?.title || 'Notes / Information Form'}
            </h2>
          </div>

          {formStimulus?.form_header && formStimulus.form_header.length > 0 ? (
            <div
              className="mb-4 space-y-1.5 border-b pb-3 text-sm"
              style={{ borderColor: 'var(--color-border)' }}
            >
              {formStimulus.form_header.map((row, idx) => (
                <div key={idx} className="flex flex-wrap gap-2">
                  <span className="font-bold" style={{ color: 'var(--paper-ink-secondary)' }}>
                    {row.label}
                  </span>
                  <span className="font-medium" style={{ color: 'var(--paper-ink)' }}>
                    {row.value}
                  </span>
                </div>
              ))}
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
                  className="rounded-xl border p-4 transition-colors"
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
                  <div className="flex items-start justify-between gap-2">
                    <label
                      htmlFor={`form-q-${question.id}`}
                      className="pt-1 text-sm font-bold leading-snug sm:text-base"
                      style={{ color: 'var(--paper-ink)' }}
                    >
                      {renderInlineRichText(question.prompt)}
                    </label>
                    <QuestionActionBar
                      question={question}
                      flagged={flagged}
                      checked={checked}
                      correct={correct}
                      onToggleFlag={() => onToggleFlag(question.id)}
                      onOpenImage={() => onOpenImageForQuestion(question)}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
                      id={`form-q-${question.id}`}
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
                      placeholder={studyRevealMode ? question.correct_answer : 'Điền thông tin...'}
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
              className="mt-5 border-t pt-3 text-center text-xs font-semibold italic sm:text-sm"
              style={{
                borderColor: 'var(--paper-rule)',
                color: 'var(--paper-ink-secondary)',
              }}
            >
              {formStimulus.footer_note}
            </p>
          ) : null}
        </div>
      </div>
    </div>
    </div>
  );
};
