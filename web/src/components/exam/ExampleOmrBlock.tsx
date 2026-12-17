import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ExamExample } from '../../types/exam';
import { renderInlineRichText } from '../../utils/richText';

interface ExampleOmrBlockProps {
  example: ExamExample;
  defaultOpen?: boolean;
}

export const ExampleOmrBlock: React.FC<ExampleOmrBlockProps> = ({
  example,
  defaultOpen = true,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  const choices =
    example.omr_choices && example.omr_choices.length > 0
      ? example.omr_choices
      : /^[A-H]$/i.test(example.answer.trim())
        ? ['A', 'B', 'C']
        : [];
  const normalizedAns = example.answer.trim().toUpperCase();

  return (
    <section
      aria-label="Ví dụ mẫu từ đề gốc (Example 0)"
      className="mb-4 rounded-xl border px-3.5 py-2.5"
      style={{
        borderColor: 'var(--paper-rule)',
        backgroundColor: 'var(--color-card)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg pr-2 text-left text-xs font-bold uppercase tracking-wider"
          style={{ color: 'var(--paper-ink-secondary)' }}
        >
          <span className="ket-num-box">{example.number || '0'}</span>
          <span>Ví dụ mẫu (Example)</span>
          {open ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {/* Compact Inline Preview when collapsed OR OMR strip when open */}
        {open ? (
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
            <div
              className="min-w-[200px] flex-1 text-sm font-medium leading-snug"
              style={{ color: 'var(--paper-ink)' }}
            >
              <span>{renderInlineRichText(example.prompt)}</span>
              {example.note_vi ? (
                <span
                  className="ml-2 text-xs font-normal"
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  — {example.note_vi}
                </span>
              ) : null}
            </div>

            {choices.length > 0 ? (
              <div className="max-w-full overflow-x-auto pb-0.5">
                <div
                  className="inline-flex items-stretch border"
                  style={{
                    borderColor: 'var(--omr-grid-border)',
                    backgroundColor: 'var(--omr-cell-bg)',
                  }}
                  aria-label={`Phiếu tô OMR mẫu: đáp án ${normalizedAns}`}
                >
                  <div
                    className="flex min-w-[1.5rem] sm:min-w-[1.75rem] items-center justify-center border-r px-1 sm:px-1.5 text-[11px] font-bold tabular-nums"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: 'var(--ket-badge-bg)',
                      borderColor: 'var(--omr-grid-border)',
                      color: 'var(--ket-badge-ink)',
                    }}
                  >
                    {example.number || '0'}
                  </div>
                  <div
                    className="flex items-stretch divide-x"
                    style={{ borderColor: 'var(--color-border)' }}
                  >
                    {choices.map((letter) => {
                      const isFilled = letter.toUpperCase() === normalizedAns;
                      return (
                        <div
                          key={letter}
                          className="flex w-5 sm:w-6 flex-col items-center justify-between px-0.5 py-1"
                        >
                          <span
                            className="text-[10px] font-bold leading-none"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: 'var(--paper-ink)',
                            }}
                          >
                            {letter}
                          </span>
                          <span
                            className="mt-1 block h-2 w-3 sm:w-3.5 rounded-[2px] border"
                            style={{
                              borderColor: 'var(--omr-grid-border)',
                              backgroundColor: isFilled
                                ? 'var(--omr-cell-filled)'
                                : 'transparent',
                            }}
                            aria-hidden="true"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <span
                className="rounded-md px-2.5 py-1 text-xs font-bold"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--color-muted)',
                  color: 'var(--paper-ink)',
                }}
              >
                Answer: {example.answer}
              </span>
            )}
          </div>
        ) : (
          <span
            className="text-xs font-semibold"
            style={{ color: 'var(--color-muted-foreground)' }}
          >
            Đáp án mẫu:{' '}
            <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--paper-ink)' }}>
              {example.answer}
            </strong>
          </span>
        )}
      </div>
    </section>
  );
};
