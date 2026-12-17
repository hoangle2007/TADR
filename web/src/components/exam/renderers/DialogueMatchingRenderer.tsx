import React, { useMemo } from 'react';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import { renderInlineRichText, renderParagraphsRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { MobileStimulusPeek } from '../MobileStimulusPeek';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

export const DialogueMatchingRenderer: React.FC<PartRendererProps> = ({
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
  const replyBankStimulus = useMemo(
    () =>
      part.stimuli.find(
        (s) => s.kind === 'reply_bank' || (s.bank_options && s.bank_options.length > 0)
      ),
    [part.stimuli]
  );

  const scriptStimulus = useMemo(
    () =>
      part.stimuli.find(
        (s) =>
          s.kind === 'dialogue_script' ||
          (s.id !== replyBankStimulus?.id && Boolean(s.text))
      ),
    [part.stimuli, replyBankStimulus]
  );

  const bankOptions = useMemo(() => {
    if (replyBankStimulus?.bank_options && replyBankStimulus.bank_options.length > 0) {
      return replyBankStimulus.bank_options;
    }
    return part.questions[0]?.options ?? [];
  }, [replyBankStimulus, part.questions]);

  const optionMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const opt of bankOptions) {
      map[opt.key.toUpperCase()] = opt.text;
    }
    return map;
  }, [bankOptions]);

  const optionKeys = useMemo(() => {
    if (bankOptions.length > 0) return bankOptions.map((o) => o.key.toUpperCase());
    return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  }, [bankOptions]);

  const activeQuestion =
    part.questions.find((q) => q.id === activeQuestionId) ?? part.questions[0] ?? null;

  const usedByKey = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of part.questions) {
      const ans = getAnswer(q.id).trim().toUpperCase();
      if (ans) {
        if (!map[ans]) map[ans] = [];
        map[ans].push(q.original_number);
      }
    }
    return map;
  }, [part.questions, getAnswer]);

  const renderReplyBankContent = () => (
    <div className="space-y-2">
      {bankOptions.map((opt) => {
        const keyUpper = opt.key.toUpperCase();
        const paired = usedByKey[keyUpper] ?? [];
        const isSelectedForActive =
          activeQuestion &&
          getAnswer(activeQuestion.id).trim().toUpperCase() === keyUpper;

        return (
          <button
            key={opt.key}
            type="button"
            disabled={mode === 'mock_review'}
            onClick={() => {
              if (activeQuestion && mode !== 'mock_review') {
                onChangeAnswer(activeQuestion, keyUpper);
              }
            }}
            className="flex min-h-[48px] w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors disabled:cursor-default"
            style={{
              backgroundColor: isSelectedForActive
                ? 'var(--color-info-surface)'
                : 'var(--color-card)',
              color: isSelectedForActive
                ? 'var(--color-info-ink)'
                : 'var(--paper-ink)',
              borderColor: isSelectedForActive
                ? 'var(--color-primary)'
                : 'var(--color-border)',
            }}
          >
            <span
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-extrabold"
              style={{
                fontFamily: 'var(--font-mono)',
                backgroundColor: isSelectedForActive
                  ? 'var(--color-primary)'
                  : 'var(--ket-badge-bg)',
                color: isSelectedForActive
                  ? 'var(--color-on-primary)'
                  : 'var(--ket-badge-ink)',
              }}
            >
              {opt.key}
            </span>
            <div className="flex-1 leading-relaxed">
              <div>{renderInlineRichText(opt.text)}</div>
              {paired.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {paired.map((num) => (
                    <span
                      key={num}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: 'var(--color-info-surface)',
                        color: 'var(--color-info-ink)',
                      }}
                    >
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>#{num}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mobile & Portrait-Tablet Sticky Quick-Peek for Reply Bank A-H */}
      {bankOptions.length > 0 ? (
        <MobileStimulusPeek
          label={replyBankStimulus?.title || 'Xem khung phương án (A–H)'}
          subtitle={
            activeQuestion
              ? `Đang chọn câu ${activeQuestion.original_number} — Bấm phương án để nối nhanh`
              : 'Mở nhanh danh sách A–H ngay trên câu hỏi'
          }
        >
          {renderReplyBankContent()}
        </MobileStimulusPeek>
      ) : null}
      {/* Optional dialogue script context card with live interactive numbered slots */}
      {scriptStimulus?.text ? (
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--notice-bg)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div
            className="mb-2.5 flex items-center gap-2 text-sm font-bold"
            style={{ color: 'var(--paper-ink)' }}
          >
            <MessageSquare
              className="h-4 w-4"
              style={{ color: 'var(--color-primary)' }}
              aria-hidden="true"
            />
            <span>{scriptStimulus.title || 'Ngữ cảnh hội thoại'}</span>
          </div>
          <div className="ket-reading-prose text-base">
            {renderParagraphsRichText(scriptStimulus.text, {
              renderBlank: (blankNumber, _raw, key) => {
                const matchedQ = part.questions.find(
                  (q) => q.original_number.trim() === blankNumber
                );
                if (!matchedQ) {
                  return (
                    <span
                      key={key}
                      className="mx-1 inline-flex rounded border px-1.5 py-0.5 text-xs font-bold"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: 'var(--ket-badge-bg)',
                        borderColor: 'var(--ket-badge-border)',
                      }}
                    >
                      ({blankNumber})
                    </span>
                  );
                }
                const picked = getAnswer(matchedQ.id).trim().toUpperCase();
                const isSelectedSlot = activeQuestion?.id === matchedQ.id;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onFocusQuestion(matchedQ.id);
                      document
                        .getElementById(`q-${matchedQ.id}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="mx-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold transition-colors"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: picked
                        ? 'var(--color-info-surface)'
                        : 'var(--ket-badge-bg)',
                      color: picked ? 'var(--color-info-ink)' : 'var(--ket-badge-ink)',
                      borderColor: isSelectedSlot
                        ? 'var(--color-primary)'
                        : 'var(--ket-badge-border)',
                      boxShadow: isSelectedSlot ? '0 0 0 2px var(--color-ring)' : undefined,
                    }}
                  >
                    <span>({blankNumber})</span>
                    <span>{picked || '____'}</span>
                  </button>
                );
              },
            })}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Numbered Dialogue Turns / Matching Items */}
        <div className="space-y-4 lg:col-span-7">
          {part.questions.map((question) => {
            const answer = getAnswer(question.id).trim().toUpperCase();
            const checked = isChecked(question.id);
            const correct = isCorrect(question.id);
            const flagged = isFlagged(question.id);
            const isActive = activeQuestion?.id === question.id;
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
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="ket-num-box mt-0.5">{question.original_number}</span>
                    <div
                      className="text-base font-medium leading-relaxed sm:text-[16.5px]"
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

                {/* Live paired reply preview */}
                <div
                  className="mt-3.5 rounded-lg px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: answer ? 'var(--color-info-surface)' : 'var(--color-muted)',
                    color: answer ? 'var(--color-info-ink)' : 'var(--color-muted-foreground)',
                  }}
                >
                  {answer ? (
                    <div className="flex items-start gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 text-xs font-extrabold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'var(--color-primary)',
                          color: 'var(--color-on-primary)',
                        }}
                      >
                        {answer}
                      </span>
                      <span className="font-medium">
                        {optionMap[answer]
                          ? renderInlineRichText(optionMap[answer])
                          : `Phương án ${answer}`}
                      </span>
                    </div>
                  ) : (
                    <span>Chọn chữ cái A–H bên dưới hoặc bấm vào phương án bên phải</span>
                  )}
                </div>

                {/* Clean single-row 8-col letter strip */}
                <div
                  className="mt-3.5 grid grid-cols-4 gap-1.5 sm:grid-cols-8"
                  role="radiogroup"
                  aria-label={`Chọn phương án cho câu ${question.original_number}`}
                >
                  {optionKeys.map((letter) => {
                    const isSelected = answer === letter;
                    const showKey = checked || studyRevealMode;
                    const isRightKey = showKey && letter === correctKey;
                    const isWrongSelected = checked && isSelected && !correct;

                    let bg = 'var(--color-background)';
                    let fg = 'var(--color-foreground)';
                    let border = 'var(--color-border)';

                    if (isRightKey) {
                      bg = 'var(--color-success-surface)';
                      fg = 'var(--color-success-ink)';
                      border = 'var(--color-success)';
                    } else if (isWrongSelected) {
                      bg = 'var(--color-destructive-surface)';
                      fg = 'var(--color-destructive-ink)';
                      border = 'var(--color-destructive)';
                    } else if (isSelected) {
                      bg = 'var(--color-primary)';
                      fg = 'var(--color-on-primary)';
                      border = 'var(--color-primary)';
                    }

                    return (
                      <button
                        key={letter}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={mode === 'mock_review'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onFocusQuestion(question.id);
                          onChangeAnswer(question, letter);
                        }}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border text-sm font-bold transition-colors disabled:cursor-default"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: bg,
                          color: fg,
                          borderColor: border,
                        }}
                      >
                        {letter}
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
                    studyRevealMode={studyRevealMode}
                    defaultExpanded={explanationsExpanded}
                  />
                ) : null}
              </article>
            );
          })}
        </div>

        {/* Right: Sticky A-H Reply / Option Bank (Desktop) */}
        <div className="hidden lg:sticky lg:top-28 lg:block lg:max-h-[calc(100vh-8.5rem)] lg:overflow-y-auto lg:pr-1 lg:col-span-5">
          <div
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--notice-bg)',
              borderColor: 'var(--color-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <h3
              className="mb-3 border-b pb-2 text-xs font-extrabold uppercase tracking-wider"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--paper-ink-secondary)',
              }}
            >
              {replyBankStimulus?.title || 'Ngân hàng phương án (A–H)'}
            </h3>

            {renderReplyBankContent()}
          </div>
        </div>
      </div>
    </div>
  );
};
