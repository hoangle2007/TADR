import React, { useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_ITEMS: { keys: string[]; label: string }[] = [
  { keys: ['A', '–', 'H'], label: 'Chọn đáp án tương ứng (hoặc phím 1–4 cho A–D)' },
  { keys: ['←', '→'], label: 'Chuyển sang câu hỏi trước / câu hỏi tiếp theo' },
  { keys: ['Enter'], label: 'Kiểm tra đáp án hiện tại hoặc chuyển câu kế tiếp' },
  { keys: ['F'], label: 'Đánh dấu / bỏ đánh dấu câu hỏi (Shift + F ở phần nối A–H)' },
  { keys: ['H'], label: 'Mở / đóng gợi ý tiếng Việt (Shift + H ở phần nối A–H)' },
  { keys: ['I'], label: 'Mở / đóng cửa sổ xem ảnh đề gốc (Zoom & Xoay 90°)' },
  { keys: ['?'], label: 'Mở bảng phím tắt nhanh này' },
  { keys: ['Esc'], label: 'Đóng hộp thoại / ảnh đề đang mở' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const node = containerRef.current;
    const focusables = node?.querySelectorAll<HTMLElement>(
      'button, [href], [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="w-full max-w-lg rounded-2xl border p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--color-card)',
          color: 'var(--color-card-foreground)',
          borderColor: 'var(--color-border-strong)',
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--color-info-surface)',
                color: 'var(--color-info-ink)',
              }}
            >
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="shortcuts-modal-title" className="text-lg font-bold">
                Phím tắt làm bài nhanh
              </h2>
              <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                Tự động tạm tắt khi đang nhập chữ trong ô điền từ (an toàn bộ gõ Telex/VNI)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ul className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {SHORTCUT_ITEMS.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-sm">{item.label}</span>
              <span className="flex shrink-0 items-center gap-1">
                {item.keys.map((k, idx) =>
                  k === '–' ? (
                    <span
                      key={`${k}-${idx}`}
                      className="text-xs"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      –
                    </span>
                  ) : (
                    <kbd
                      key={`${k}-${idx}`}
                      className="rounded border px-2 py-0.5 text-xs font-bold"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: 'var(--color-muted)',
                        borderColor: 'var(--color-border-strong)',
                        color: 'var(--color-foreground)',
                      }}
                    >
                      {k}
                    </kbd>
                  )
                )}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            Đã hiểu (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
