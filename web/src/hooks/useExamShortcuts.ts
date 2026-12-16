import { useEffect } from 'react';

export interface ExamShortcutsOptions {
  enabled: boolean;
  modalOpen?: boolean;
  availableOptionKeys?: string[];
  onSelectOption?: (key: string) => void;
  onPrevQuestion?: () => void;
  onNextQuestion?: () => void;
  onToggleFlag?: () => void;
  onCheckOrAdvance?: () => void;
  onToggleHint?: () => void;
  onToggleImageModal?: () => void;
  onToggleShortcutsModal?: () => void;
  onEscape?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return false;
}

const DIGIT_TO_LETTER: Record<string, string> = {
  '1': 'A',
  '2': 'B',
  '3': 'C',
  '4': 'D',
};

/**
 * IME-safe keyboard shortcuts engine for exam & practice workspaces.
 * Automatically ignores keystrokes during Vietnamese IME composition (`isComposing` / `keyCode === 229`)
 * and disables single-letter shortcuts whenever focus is inside editable inputs/textareas.
 */
export function useExamShortcuts(options: ExamShortcutsOptions): void {
  const {
    enabled,
    modalOpen = false,
    availableOptionKeys = [],
    onSelectOption,
    onPrevQuestion,
    onNextQuestion,
    onToggleFlag,
    onCheckOrAdvance,
    onToggleHint,
    onToggleImageModal,
    onToggleShortcutsModal,
    onEscape,
  } = options;

  useEffect(() => {
    if (!enabled) return;

    const optionSet = new Set(availableOptionKeys.map((k) => k.toUpperCase()));

    const handleKeyDown = (e: KeyboardEvent) => {
      // IME composition guard (Vietnamese Telex / VNI safe)
      if (e.isComposing || e.keyCode === 229) return;

      if (e.key === 'Escape') {
        onEscape?.();
        return;
      }

      if (modalOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      const key = e.key;
      const upper = key.toUpperCase();

      if (key === '?') {
        e.preventDefault();
        onToggleShortcutsModal?.();
        return;
      }

      if (key === 'ArrowLeft') {
        e.preventDefault();
        onPrevQuestion?.();
        return;
      }

      if (key === 'ArrowRight') {
        e.preventDefault();
        onNextQuestion?.();
        return;
      }

      if (key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'button' || tag === 'a') return;
        e.preventDefault();
        onCheckOrAdvance?.();
        return;
      }

      if (upper === 'I') {
        e.preventDefault();
        onToggleImageModal?.();
        return;
      }

      // If current question has options F or H (e.g. A-H notice/dialogue matching),
      // Shift+F / Shift+H toggles Flag/Hint while plain F/H picks the option.
      // For standard A/B/C/D questions, plain F toggles Flag and plain H toggles Hint.
      if (upper === 'F') {
        if (optionSet.has('F') && !e.shiftKey && onSelectOption) {
          e.preventDefault();
          onSelectOption('F');
          return;
        }
        if (onToggleFlag) {
          e.preventDefault();
          onToggleFlag();
          return;
        }
      }

      if (upper === 'H') {
        if (optionSet.has('H') && !e.shiftKey && onSelectOption) {
          e.preventDefault();
          onSelectOption('H');
          return;
        }
        if (onToggleHint) {
          e.preventDefault();
          onToggleHint();
          return;
        }
      }

      if (DIGIT_TO_LETTER[key] && onSelectOption) {
        const mapped = DIGIT_TO_LETTER[key];
        if (optionSet.size === 0 || optionSet.has(mapped)) {
          e.preventDefault();
          onSelectOption(mapped);
          return;
        }
      }

      if (/^[A-H]$/.test(upper) && onSelectOption) {
        if (optionSet.size === 0 || optionSet.has(upper)) {
          e.preventDefault();
          onSelectOption(upper);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    modalOpen,
    availableOptionKeys,
    onSelectOption,
    onPrevQuestion,
    onNextQuestion,
    onToggleFlag,
    onCheckOrAdvance,
    onToggleHint,
    onToggleImageModal,
    onToggleShortcutsModal,
    onEscape,
  ]);
}
