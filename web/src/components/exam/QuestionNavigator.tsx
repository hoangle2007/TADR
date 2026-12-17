import React from 'react';
import {
  CheckCircle2,
  Circle,
  Flag,
  LayoutGrid,
  X,
  XCircle,
} from 'lucide-react';
import type { ExamPart, ExamQuestion } from '../../types/exam';

export type NavQuestionState =
  | 'unanswered'
  | 'answered'
  | 'correct'
  | 'incorrect';

export interface QuestionNavigatorGroup {
  part: ExamPart;
  questions: ExamQuestion[];
}

export interface QuestionNavigatorProps {
  groups: QuestionNavigatorGroup[];
  currentQuestionId: string | null;
  getQuestionState: (question: ExamQuestion) => {
    status: NavQuestionState;
    answerPreview?: string;
    flagged: boolean;
  };
  onSelectQuestion: (partId: string, questionId: string) => void;
  desktopVisible?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  title?: string;
}

export const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  groups,
  currentQuestionId,
  getQuestionState,
  onSelectQuestion,
  desktopVisible = true,
  mobileOpen = false,
  onCloseMobile,
  title = 'Phiếu OMR',
}) => {
  const renderGridBody = () => {
    let totalCount = 0;
    let answeredCount = 0;
    let flaggedCount = 0;

    for (const g of groups) {
      for (const q of g.questions) {
        totalCount += 1;
        const st = getQuestionState(q);
        if (st.status !== 'unanswered') answeredCount += 1;
        if (st.flagged) flaggedCount += 1;
      }
    }

    return (
      <div className="flex h-full flex-col">
        <div
          className="border-b px-3.5 py-3"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LayoutGrid
                className="h-4 w-4"
                style={{ color: 'var(--color-primary)' }}
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold">{title}</h2>
            </div>
            {onCloseMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Đóng bảng câu hỏi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--color-muted)] xl:hidden"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            className="mt-1.5 flex items-center gap-3 text-xs font-medium tabular-nums"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            <span>
              Đã làm: <strong style={{ color: 'var(--color-foreground)' }}>{answeredCount}/{totalCount}</strong>
            </span>
            <span>
              Cờ: <strong style={{ color: 'var(--color-warning)' }}>{flaggedCount}</strong>
            </span>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
            <div className="flex items-center gap-1">
              <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Chưa làm</span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
              <span>Đã chọn</span>
            </div>
            <div className="flex items-center gap-1">
              <Flag className="h-3 w-3 shrink-0" style={{ color: 'var(--color-warning)' }} aria-hidden="true" />
              <span>Đánh dấu</span>
            </div>
            <div className="flex items-center gap-1">
              <span
                className="inline-block h-3 w-3 rounded-sm border-2"
                style={{ borderColor: 'var(--color-ring)' }}
                aria-hidden="true"
              />
              <span>Đang xem</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {groups.map(({ part, questions }) => (
            <div key={part.id}>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide">
                <span style={{ color: 'var(--color-muted-foreground)' }}>
                  {part.part_label}
                </span>
                <span
                  className="tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted-foreground)' }}
                >
                  {questions.length}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {questions.map((q) => {
                  const st = getQuestionState(q);
                  const isCurrent = currentQuestionId === q.id;
                  const shortPreview =
                    st.answerPreview && st.answerPreview.length <= 2
                      ? st.answerPreview.toUpperCase()
                      : '';

                  let bg = 'var(--color-background)';
                  let fg = 'var(--color-foreground)';
                  let border = 'var(--color-border)';

                  if (st.status === 'answered') {
                    bg = 'var(--color-primary)';
                    fg = 'var(--color-on-primary)';
                    border = 'var(--color-primary)';
                  } else if (st.status === 'correct') {
                    bg = 'var(--color-success-surface)';
                    fg = 'var(--color-success-ink)';
                    border = 'var(--color-success)';
                  } else if (st.status === 'incorrect') {
                    bg = 'var(--color-destructive-surface)';
                    fg = 'var(--color-destructive-ink)';
                    border = 'var(--color-destructive)';
                  }

                  if (st.flagged && st.status === 'unanswered') {
                    border = 'var(--color-warning)';
                    bg = 'var(--color-warning-surface)';
                    fg = 'var(--color-warning-ink)';
                  }

                  const stateLabel =
                    st.status === 'correct'
                      ? 'Đúng'
                      : st.status === 'incorrect'
                        ? 'Sai'
                        : st.status === 'answered'
                          ? 'Đã trả lời'
                          : 'Chưa làm';

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        onSelectQuestion(part.id, q.id);
                        onCloseMobile?.();
                      }}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`Câu ${q.original_number}: ${stateLabel}${st.flagged ? ', đang đánh dấu' : ''}`}
                      className="relative flex min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] flex-col items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: bg,
                        color: fg,
                        borderColor: border,
                        boxShadow: isCurrent ? '0 0 0 2px var(--color-ring)' : undefined,
                      }}
                    >
                      <span>{q.original_number}</span>
                      {shortPreview ? (
                        <span className="text-[9px] leading-none opacity-90">
                          {shortPreview}
                        </span>
                      ) : null}

                      {st.flagged ? (
                        <Flag
                          className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full p-0.5"
                          style={{
                            backgroundColor: 'var(--color-warning-surface)',
                            color: 'var(--color-warning-ink)',
                          }}
                          aria-hidden="true"
                        />
                      ) : st.status === 'correct' ? (
                        <CheckCircle2
                          className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            color: 'var(--color-success)',
                          }}
                          aria-hidden="true"
                        />
                      ) : st.status === 'incorrect' ? (
                        <XCircle
                          className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--color-card)',
                            color: 'var(--color-destructive)',
                          }}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {desktopVisible ? (
        <aside
          aria-label={title}
          className="hidden xl:sticky xl:top-[128px] xl:block xl:w-[240px] xl:shrink-0 xl:self-start"
        >
          <div
            className="flex max-h-[calc(100vh-144px)] flex-col overflow-hidden rounded-xl border"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            {renderGridBody()}
          </div>
        </aside>
      ) : null}

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 xl:hidden"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile?.();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="safe-pb max-h-[82vh] w-full overflow-hidden rounded-t-2xl border-t shadow-2xl"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border-strong)',
            }}
          >
            {renderGridBody()}
          </div>
        </div>
      ) : null}
    </>
  );
};
