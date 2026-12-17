import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

export interface MobileStimulusPeekProps {
  label: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

/**
 * Sticky Quick-Peek Bar / Collapsible Inline Sheet for `< lg` (phones & portrait tablets).
 * Lets learners glance at Notices A-H, Reading Passages, Dialogue Reply Banks, or Part 8 dual sources
 * right above the active questions without endless vertical scrolling.
 */
export const MobileStimulusPeek: React.FC<MobileStimulusPeekProps> = ({
  label,
  subtitle,
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = useState<boolean>(defaultOpen);

  return (
    <div
      className="sticky top-[112px] z-[8] mb-4 overflow-hidden rounded-xl border lg:hidden"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: open ? 'var(--color-primary)' : 'var(--color-border-strong)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left transition-colors"
        style={{
          backgroundColor: open ? 'var(--color-info-surface)' : 'var(--color-card)',
          color: open ? 'var(--color-info-ink)' : 'var(--color-foreground)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--color-primary)' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{label}</div>
            {subtitle && !open ? (
              <div
                className="truncate text-[11px]"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
          style={{
            backgroundColor: open ? 'var(--color-card)' : 'var(--color-muted)',
            color: 'var(--color-primary)',
          }}
        >
          <span>{open ? 'Thu gọn' : 'Mở xem'}</span>
          {open ? (
            <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </span>
      </button>

      {open ? (
        <div
          className="max-h-[45vh] overflow-y-auto overscroll-contain border-t p-3.5 sm:p-4"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--notice-bg)',
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
};
