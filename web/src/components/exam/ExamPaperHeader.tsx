import React from 'react';
import { AlertCircle, Clock } from 'lucide-react';
import type { ExamPaper, ExamPart, ExamTest } from '../../types/exam';
import { renderInlineRichText } from '../../utils/richText';

interface ExamPaperHeaderProps {
  test: ExamTest;
  paper: ExamPaper;
  part: ExamPart;
  showFullPaperBanner?: boolean;
}

export const ExamPaperHeader: React.FC<ExamPaperHeaderProps> = ({
  test,
  paper,
  part,
  showFullPaperBanner = true,
}) => {
  return (
    <section
      aria-label="Tiêu đề phần thi chuẩn Cambridge KET"
      className="mb-4 border-b pb-4"
      style={{ borderColor: 'var(--paper-rule)' }}
    >
      {/* Compact Authentic Cambridge Exam Masthead */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span
            className="text-xl font-semibold italic tracking-tight sm:text-2xl"
            style={{
              fontFamily: 'var(--font-reading)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            {test.title}
          </span>
          {showFullPaperBanner ? (
            <span
              className="text-xs font-extrabold uppercase tracking-wider sm:text-sm"
              style={{ color: 'var(--paper-ink-secondary)' }}
            >
              · {paper.title_en}
            </span>
          ) : null}
          <span
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wide"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            {part.part_label}
          </span>
          <span
            className="text-xs font-bold uppercase tracking-wide tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--paper-ink-secondary)',
            }}
          >
            {part.question_range}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums"
          style={{ color: 'var(--color-muted-foreground)' }}
        >
          <span>{part.title_vi}</span>
          {part.source_pages.length > 0 ? (
            <span
              className="rounded px-1.5 py-0.5 font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                backgroundColor: 'var(--ket-badge-bg)',
                color: 'var(--ket-badge-ink)',
              }}
            >
              Tr. {part.source_pages.join('–')}
            </span>
          ) : null}
          {showFullPaperBanner ? (
            <span className="hidden items-center gap-1 sm:inline-flex">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {paper.duration_minutes}p
            </span>
          ) : null}
        </div>
      </div>

      {/* Crisp Verbatim Cambridge Instructions */}
      {part.instructions ? (
        <p
          className="mt-2.5 rounded-lg border-l-[3px] px-3.5 py-2 text-sm font-medium leading-relaxed"
          style={{
            borderLeftColor: 'var(--color-primary)',
            backgroundColor: 'var(--color-muted)',
            color: 'var(--paper-ink)',
          }}
        >
          {renderInlineRichText(part.instructions)}
        </p>
      ) : null}

      {/* Honest missing-page study notice */}
      {part.missing_page_note ? (
        <div
          role="note"
          className="mt-3 flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm"
          style={{
            backgroundColor: 'var(--color-warning-surface)',
            color: 'var(--color-warning-ink)',
          }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-bold">Thiếu trang ảnh gốc: </strong>
            {part.missing_page_note}
          </p>
        </div>
      ) : null}
    </section>
  );
};
