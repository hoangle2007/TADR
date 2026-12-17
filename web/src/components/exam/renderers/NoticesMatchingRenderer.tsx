import React, { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { NoticeCardItem, NoticeStyleVariant } from '../../../types/exam';
import { renderInlineRichText } from '../../../utils/richText';
import { ExplanationDrawer } from '../ExplanationDrawer';
import { MobileStimulusPeek } from '../MobileStimulusPeek';
import { QuestionActionBar } from './QuestionActionBar';
import type { PartRendererProps } from './rendererTypes';

const FALLBACK_VARIANTS: NoticeStyleVariant[] = [
  'single',
  'thick',
  'double',
  'mono',
  'italic',
  'rounded',
  'single',
  'thick',
];

function buildFallbackNotices(part: PartRendererProps['part']): NoticeCardItem[] {
  const bankStimulus = part.stimuli.find(
    (s) => s.kind === 'notices_bank' || (s.notices && s.notices.length > 0)
  );
  if (bankStimulus?.notices && bankStimulus.notices.length > 0) {
    return bankStimulus.notices;
  }

  const replyBank = part.stimuli.find((s) => s.bank_options && s.bank_options.length > 0);
  if (replyBank?.bank_options) {
    return replyBank.bank_options.map((opt, idx) => ({
      key: opt.key,
      lines: opt.text.split('\n'),
      style_variant: FALLBACK_VARIANTS[idx % FALLBACK_VARIANTS.length],
    }));
  }

  return [];
}

export const NoticesMatchingRenderer: React.FC<PartRendererProps> = ({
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
  const notices = useMemo(() => buildFallbackNotices(part), [part]);
  const optionKeys = useMemo(() => {
    if (notices.length > 0) return notices.map((n) => n.key);
    return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  }, [notices]);

  const activeQuestion =
    part.questions.find((q) => q.id === activeQuestionId) ?? part.questions[0] ?? null;

  const usedByNotice = useMemo(() => {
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

  const handleNoticeClick = (noticeKey: string) => {
    if (mode === 'mock_review') return;
    if (!activeQuestion) return;
    onChangeAnswer(activeQuestion, noticeKey);
  };

  const renderNoticeCardsGrid = (compact = false) => (
    <div
      className={
        compact
          ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
          : 'grid grid-cols-1 gap-3.5 sm:grid-cols-2'
      }
    >
      {notices.map((notice) => {
        const keyUpper = notice.key.toUpperCase();
        const pairedNumbers = usedByNotice[keyUpper] ?? [];
        const isPairedWithActive =
          activeQuestion &&
          getAnswer(activeQuestion.id).trim().toUpperCase() === keyUpper;
        const variantClass = `ket-notice--${notice.style_variant || 'single'}`;

        return (
          <button
            key={notice.key}
            type="button"
            disabled={mode === 'mock_review'}
            onClick={() => handleNoticeClick(keyUpper)}
            aria-label={`Biển báo ${notice.key}${
              activeQuestion
                ? ` — Bấm để nối với câu ${activeQuestion.original_number}`
                : ''
            }`}
            className={`ket-notice ${variantClass} relative flex min-h-[96px] flex-col items-center justify-center pt-7 pb-3.5 text-center disabled:cursor-default`}
            style={{
              boxShadow: isPairedWithActive
                ? '0 0 0 2.5px var(--color-primary)'
                : 'var(--shadow-sm)',
            }}
          >
            <span
              className="absolute left-2.5 top-2 inline-flex h-6 w-6 items-center justify-center rounded text-xs font-extrabold"
              style={{
                fontFamily: 'var(--font-mono)',
                backgroundColor: isPairedWithActive
                  ? 'var(--color-primary)'
                  : 'var(--ket-badge-bg)',
                color: isPairedWithActive
                  ? 'var(--color-on-primary)'
                  : 'var(--ket-badge-ink)',
              }}
            >
              {notice.key}
            </span>

            {notice.is_example_used || pairedNumbers.length > 0 ? (
              <span className="absolute right-2.5 top-2 flex items-center gap-1">
                {notice.is_example_used ? (
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: 'var(--ket-badge-bg)',
                      color: 'var(--ket-badge-ink)',
                    }}
                  >
                    Mẫu 0
                  </span>
                ) : null}
                {pairedNumbers.map((num) => (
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
              </span>
            ) : null}

            <div className="space-y-1 text-sm sm:text-[15px]">
              {notice.lines.map((line, idx) => (
                <div key={`${notice.key}-l-${idx}`}>{renderInlineRichText(line)}</div>
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div>
      {/* Sticky Mobile & Portrait-Tablet Quick-Peek Bar for 8 Notices A-H */}
      {notices.length > 0 ? (
        <MobileStimulusPeek
          label={`Xem ${notices.length} biển báo (A–H)`}
          subtitle={
            activeQuestion
              ? `Đang chọn câu ${activeQuestion.original_number} — Bấm biển báo để nối nhanh`
              : 'Mở nhanh các biển báo ngay trên câu hỏi'
          }
        >
          {renderNoticeCardsGrid(true)}
        </MobileStimulusPeek>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left Column (~44% -> 5 cols): Statements 1–5 */}
      <div className="space-y-4 lg:col-span-5">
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

              {/* Clean Single-Row 8-Column Letter Strip A..H (zero orphan H!) */}
              <div
                className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8"
                role="radiogroup"
                aria-label={`Chọn biển báo cho câu ${question.original_number}`}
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

      {/* Right Column (~56% -> 7 cols): Sticky 8 Authentic Stylized Notice Cards (A–H) on Desktop */}
      <div className="hidden lg:sticky lg:top-28 lg:block lg:max-h-[calc(100vh-8.5rem)] lg:overflow-y-auto lg:pr-1 lg:col-span-7">
        {renderNoticeCardsGrid(false)}
      </div>
    </div>
    </div>
  );
};
