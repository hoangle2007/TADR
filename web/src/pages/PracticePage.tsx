import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileImage,
  Flag,
  Keyboard,
  Moon,
  RotateCcw,
  Sun,
  Type,
  XCircle,
  Zap,
} from 'lucide-react';
import { getAdjacentParts, getAllParts, getPartContext } from '../data/examLoader';
import { useProgress } from '../store/progressStore';
import { useExamShortcuts } from '../hooks/useExamShortcuts';
import { isGradableQuestion } from '../utils/grading';
import { ExamPaperHeader } from '../components/exam/ExamPaperHeader';
import { ExampleOmrBlock } from '../components/exam/ExampleOmrBlock';
import { ListeningNoticeBar } from '../components/exam/ListeningNoticeBar';
import {
  OriginalImageModal,
  type OriginalImageEntry,
} from '../components/exam/OriginalImageModal';
import { PartRendererSwitch } from '../components/exam/renderers/PartRendererSwitch';
import type { ExamQuestion, PartLayoutType } from '../types/exam';

interface PracticePageProps {
  onOpenShortcuts: () => void;
  shortcutsOpen: boolean;
}

const SPLIT_LAYOUTS = new Set<PartLayoutType>([
  'notices_matching',
  'dialogue_matching',
  'split_reading',
  'split_cloze',
  'split_info_transfer',
]);

export const PracticePage: React.FC<PracticePageProps> = ({
  onOpenShortcuts,
  shortcutsOpen,
}) => {
  const { testId = '', partId = '' } = useParams();
  const navigate = useNavigate();
  const {
    state,
    setAnswer,
    checkQuestions,
    resetQuestions,
    toggleFlag,
    setWritingDraft,
    toggleWritingCheck,
    setInstantCheck,
    toggleTheme,
    toggleFontSize,
    setLastVisited,
  } = useProgress();

  const context = useMemo(() => getPartContext(testId, partId), [testId, partId]);
  const allParts = useMemo(() => getAllParts(), []);
  const adjacent = useMemo(() => getAdjacentParts(testId, partId), [testId, partId]);

  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [imageModalOpen, setImageModalOpen] = useState<boolean>(false);
  const [imageModalIndex, setImageModalIndex] = useState<number>(0);

  useEffect(() => {
    if (!context) return;
    setActiveQuestionId(context.part.questions[0]?.id ?? null);
    setOpenHints({});
    setLastVisited({
      route: `/practice/${context.test.id}/${context.part.id}`,
      label: `${context.test.title} • ${context.part.part_label}`,
      sublabel: context.part.title_vi,
      updatedAt: new Date().toISOString(),
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [context, setLastVisited]);

  const partImages: OriginalImageEntry[] = useMemo(() => {
    if (!context) return [];
    const { part } = context;
    const seen = new Set<string>();
    const list: OriginalImageEntry[] = [];

    part.source_images.forEach((filename, idx) => {
      if (!filename || seen.has(filename)) return;
      seen.add(filename);
      list.push({
        filename,
        pageNumber: part.source_pages[idx] ?? part.source_pages[0] ?? null,
        caption: `${context.test.title} • ${part.part_label}`,
        defaultRotationDeg: part.image_rotations?.[filename] ?? part.default_rotation_deg,
      });
    });

    for (const q of part.questions) {
      if (q.source_image && !seen.has(q.source_image)) {
        seen.add(q.source_image);
        list.push({
          filename: q.source_image,
          pageNumber: q.page_number,
          caption: `Câu ${q.original_number}`,
          defaultRotationDeg: q.default_rotation_deg ?? part.image_rotations?.[q.source_image],
        });
      }
    }
    return list;
  }, [context]);

  const questions = context?.part.questions ?? [];
  const activeIdx = Math.max(
    0,
    questions.findIndex((q) => q.id === activeQuestionId)
  );
  const activeQuestion = questions[activeIdx] ?? null;

  const getAnswer = useCallback(
    (qId: string): string => {
      const q = questions.find((item) => item.id === qId);
      if (q?.type === 'writing') {
        return state.writingDrafts[qId] ?? '';
      }
      return state.attempts[qId]?.answer ?? '';
    },
    [questions, state.attempts, state.writingDrafts]
  );

  const isChecked = useCallback(
    (qId: string) => Boolean(state.attempts[qId]?.checked),
    [state.attempts]
  );

  const isCorrect = useCallback(
    (qId: string) => Boolean(state.attempts[qId]?.isCorrect),
    [state.attempts]
  );

  const isFlagged = useCallback(
    (qId: string) => Boolean(state.flags[qId]),
    [state.flags]
  );

  const isHintOpen = useCallback(
    (qId: string) => Boolean(openHints[qId]),
    [openHints]
  );

  const handleToggleHint = useCallback((qId: string) => {
    setOpenHints((prev) => ({ ...prev, [qId]: !prev[qId] }));
  }, []);

  const handleChangeAnswer = useCallback(
    (question: ExamQuestion, answer: string) => {
      if (question.type === 'writing') {
        setWritingDraft(question.id, answer);
        return;
      }
      const isTextTyping =
        question.type === 'fill_blank' || question.type === 'word_completion';
      const checkImmediately = !isTextTyping && state.preferences.instantCheck;
      setAnswer(question, answer, checkImmediately);
    },
    [setAnswer, setWritingDraft, state.preferences.instantCheck]
  );

  const handleCheckSingle = useCallback(
    (question: ExamQuestion) => {
      checkQuestions([question]);
    },
    [checkQuestions]
  );

  const handleOpenImageForQuestion = useCallback(
    (question: ExamQuestion) => {
      const idx = partImages.findIndex((img) => img.filename === question.source_image);
      setImageModalIndex(idx >= 0 ? idx : 0);
      setImageModalOpen(true);
    },
    [partImages]
  );

  const scrollToQuestion = useCallback((qId: string) => {
    setActiveQuestionId(qId);
    const el = document.getElementById(`q-${qId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const activeOptionKeys = useMemo(() => {
    if (!activeQuestion) return [];
    if (activeQuestion.options.length > 0) {
      return activeQuestion.options.map((o) => o.key.toUpperCase());
    }
    if (
      context?.part.layout_type === 'notices_matching' ||
      context?.part.layout_type === 'dialogue_matching'
    ) {
      return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    }
    if (activeQuestion.type === 'true_false_ng') {
      return ['A', 'B', 'C'];
    }
    return [];
  }, [activeQuestion, context]);

  useExamShortcuts({
    enabled: Boolean(context),
    modalOpen: imageModalOpen || shortcutsOpen,
    availableOptionKeys: activeOptionKeys,
    onSelectOption: (key) => {
      if (!activeQuestion) return;
      if (
        activeQuestion.type === 'fill_blank' ||
        activeQuestion.type === 'word_completion' ||
        activeQuestion.type === 'writing'
      ) {
        return;
      }
      handleChangeAnswer(activeQuestion, key);
    },
    onPrevQuestion: () => {
      if (questions.length === 0) return;
      const prevIdx = Math.max(0, activeIdx - 1);
      scrollToQuestion(questions[prevIdx].id);
    },
    onNextQuestion: () => {
      if (questions.length === 0) return;
      const nextIdx = Math.min(questions.length - 1, activeIdx + 1);
      scrollToQuestion(questions[nextIdx].id);
    },
    onToggleFlag: () => {
      if (activeQuestion) toggleFlag(activeQuestion.id);
    },
    onToggleHint: () => {
      if (activeQuestion) handleToggleHint(activeQuestion.id);
    },
    onToggleImageModal: () => {
      if (partImages.length > 0) setImageModalOpen((v) => !v);
    },
    onToggleShortcutsModal: onOpenShortcuts,
    onCheckOrAdvance: () => {
      if (!activeQuestion) return;
      if (!isChecked(activeQuestion.id) && isGradableQuestion(activeQuestion)) {
        handleCheckSingle(activeQuestion);
      } else if (activeIdx < questions.length - 1) {
        scrollToQuestion(questions[activeIdx + 1].id);
      }
    },
    onEscape: () => {
      setImageModalOpen(false);
    },
  });

  if (!context) {
    return (
      <main id="main-content" className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-bold">Không tìm thấy phần thi này</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
          Liên kết phần thi có thể đã thay đổi hoặc không tồn tại trong bộ dữ liệu hiện tại.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold no-underline"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-on-primary)',
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay về Kho đề</span>
        </Link>
      </main>
    );
  }

  const { test, paper, part } = context;

  const answeredInPart = part.questions.filter((q) => getAnswer(q.id).trim().length > 0).length;
  const checkedInPart = part.questions.filter((q) => isChecked(q.id)).length;
  const correctInPart = part.questions.filter((q) => isChecked(q.id) && isCorrect(q.id)).length;
  const gradableQuestions = part.questions.filter(isGradableQuestion);

  const isDark = state.preferences.theme === 'dark';
  const isLargeFont = state.preferences.fontSize === 'large';
  const isSplitLayout = SPLIT_LAYOUTS.has(part.layout_type);
  const paperMaxWidth = isSplitLayout ? 'max-w-[1280px]' : 'max-w-[960px]';

  return (
    <div className="min-h-screen pb-24 md:pb-14">
      {/* Unified Sleek Sticky Practice Header + Integrated Horizontal Question Strip */}
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: isDark
            ? 'rgba(17, 26, 44, 0.94)'
            : 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Row 1: Navigation + Part Switcher + Utility Actions */}
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-1.5 px-2.5 py-1.5 sm:gap-2 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none sm:gap-2">
            <Link
              to="/"
              aria-label="Quay về kho đề"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold no-underline transition-colors hover:bg-[var(--color-muted)] sm:px-2.5 sm:text-sm"
              style={{ color: 'var(--color-foreground)' }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Kho đề</span>
            </Link>

            <label htmlFor="practice-part-switcher" className="sr-only">
              Chuyển nhanh sang phần thi khác
            </label>
            <select
              id="practice-part-switcher"
              value={`${test.id}::${part.id}`}
              onChange={(e) => {
                const [nextTestId, nextPartId] = e.target.value.split('::');
                navigate(`/practice/${nextTestId}/${nextPartId}`);
              }}
              className="min-h-[44px] min-w-0 flex-1 max-w-[180px] truncate rounded-lg border px-2 text-base font-bold sm:max-w-[230px] sm:px-2.5 sm:text-sm lg:max-w-[340px]"
              style={{
                backgroundColor: 'var(--color-background)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              {allParts.map((entry) => (
                <option
                  key={entry.part.id}
                  value={`${entry.test.id}::${entry.part.id}`}
                >
                  {entry.test.title} • {entry.paper.paper_type === 'listening' ? 'Nghe' : 'Đọc-Viết'} • {entry.part.part_label}: {entry.part.title_vi}
                </option>
              ))}
            </select>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {/* Instant Check Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={state.preferences.instantCheck}
              aria-label={`Kiểm tra ngay: ${state.preferences.instantCheck ? 'Đang bật' : 'Đang tắt'}`}
              onClick={() => setInstantCheck(!state.preferences.instantCheck)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors sm:px-3"
              style={{
                backgroundColor: state.preferences.instantCheck
                  ? 'var(--color-success-surface)'
                  : 'var(--color-muted)',
                color: state.preferences.instantCheck
                  ? 'var(--color-success-ink)'
                  : 'var(--color-muted-foreground)',
              }}
            >
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Kiểm tra ngay:</span>
              <span>{state.preferences.instantCheck ? 'Bật' : 'Tắt'}</span>
            </button>

            {/* Single Primary "Xem ảnh đề gốc" Button */}
            {partImages.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setImageModalIndex(0);
                  setImageModalOpen(true);
                }}
                aria-label="Mở ảnh đề gốc (phím I)"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-card)',
                  color: 'var(--color-foreground)',
                }}
              >
                <FileImage className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">
                  Xem ảnh đề gốc ({partImages.length})
                </span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={toggleFontSize}
              aria-pressed={isLargeFont}
              aria-label="Đổi cỡ chữ đọc"
              title="Đổi cỡ chữ"
              className="hidden h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)] sm:inline-flex"
              style={{
                backgroundColor: isLargeFont ? 'var(--color-info-surface)' : 'transparent',
                color: isLargeFont ? 'var(--color-info-ink)' : 'var(--color-muted-foreground)',
              }}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label="Đổi giao diện sáng tối"
              title="Sáng / Tối"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenShortcuts}
              aria-label="Mở bảng phím tắt"
              title="Phím tắt (?)"
              className="hidden h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)] lg:inline-flex"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Row 2: Compact Horizontal Question Strip (Replaces Permanent 280px Right Sidebar!) */}
        <div
          className="border-t"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-background)',
          }}
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-3 py-1.5 sm:px-6">
            {/* Scrollable Horizontal Numbered Question Pills (scroll-snap) */}
            <div
              className="snap-x-strip flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
              role="navigation"
              aria-label={`Điều hướng câu hỏi ${part.part_label}`}
            >
              <span
                className="mr-1 hidden shrink-0 text-xs font-bold tabular-nums md:inline"
                style={{
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--color-muted-foreground)',
                }}
              >
                {answeredInPart}/{part.questions.length}
              </span>

              {part.questions.map((q) => {
                const ans = getAnswer(q.id).trim();
                const checked = isChecked(q.id);
                const correct = isCorrect(q.id);
                const flagged = isFlagged(q.id);
                const isActive = activeQuestionId === q.id;

                let bg = 'var(--color-card)';
                let fg = 'var(--color-foreground)';
                let border = 'var(--color-border)';

                if (checked && q.type !== 'writing') {
                  bg = correct
                    ? 'var(--color-success-surface)'
                    : 'var(--color-destructive-surface)';
                  fg = correct ? 'var(--color-success-ink)' : 'var(--color-destructive-ink)';
                  border = correct ? 'var(--color-success)' : 'var(--color-destructive)';
                } else if (ans) {
                  bg = 'var(--color-primary)';
                  fg = 'var(--color-on-primary)';
                  border = 'var(--color-primary)';
                } else if (flagged) {
                  bg = 'var(--color-warning-surface)';
                  fg = 'var(--color-warning-ink)';
                  border = 'var(--color-warning)';
                }

                const statusText =
                  checked && q.type !== 'writing'
                    ? correct
                      ? 'Đúng'
                      : 'Sai'
                    : ans
                      ? 'Đã trả lời'
                      : 'Chưa làm';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => scrollToQuestion(q.id)}
                    aria-current={isActive ? 'step' : undefined}
                    aria-label={`Câu ${q.original_number}: ${statusText}${flagged ? ', đã đánh dấu' : ''}`}
                    className="relative inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-bold tabular-nums transition-colors"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: bg,
                      color: fg,
                      borderColor: border,
                      boxShadow: isActive ? '0 0 0 2px var(--color-ring)' : undefined,
                    }}
                  >
                    <span>{q.original_number}</span>
                    {flagged ? (
                      <Flag
                        className="h-3 w-3 shrink-0"
                        style={{ color: 'var(--color-warning)' }}
                        aria-hidden="true"
                      />
                    ) : checked && q.type !== 'writing' ? (
                      correct ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Compact Right Actions: Check All + Reset */}
            <div className="flex shrink-0 items-center gap-1.5">
              {gradableQuestions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => checkQuestions(gradableQuestions)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Kiểm tra tất cả</span>
                  <span className="sm:hidden">Chấm</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  resetQuestions(part.questions.map((q) => q.id));
                  setOpenHints({});
                }}
                aria-label="Làm lại phần này"
                title="Làm lại phần này"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Làm lại</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Full-Width Comfortable Exam Paper Sheet */}
      <main id="main-content" className={`mx-auto ${paperMaxWidth} px-3 py-5 sm:px-6`}>
        <div className="ket-paper-sheet rounded-2xl p-5 sm:p-7">
          <ExamPaperHeader test={test} paper={paper} part={part} />

          <ListeningNoticeBar paper={paper} part={part} />

          {part.example ? <ExampleOmrBlock example={part.example} /> : null}

          <PartRendererSwitch
            part={part}
            mode="practice"
            activeQuestionId={activeQuestionId}
            onFocusQuestion={setActiveQuestionId}
            getAnswer={getAnswer}
            isChecked={isChecked}
            isCorrect={isCorrect}
            isFlagged={isFlagged}
            isHintOpen={isHintOpen}
            onChangeAnswer={handleChangeAnswer}
            onCheckSingle={handleCheckSingle}
            onToggleFlag={toggleFlag}
            onToggleHint={handleToggleHint}
            onOpenImageForQuestion={handleOpenImageForQuestion}
            writingChecks={state.writingChecks}
            onToggleWritingCheck={toggleWritingCheck}
          />

          {/* Bottom Part Action & Navigation Footer */}
          <footer
            className="mt-8 flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between"
            style={{ borderColor: 'var(--paper-rule)' }}
          >
            <div className="flex flex-wrap items-center gap-2">
              {gradableQuestions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => checkQuestions(gradableQuestions)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Kiểm tra cả phần</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  resetQuestions(part.questions.map((q) => q.id));
                  setOpenHints({});
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors hover:bg-[var(--color-muted)]"
                style={{
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Làm lại</span>
              </button>

              {checkedInPart > 0 && gradableQuestions.length > 0 ? (
                <span
                  className="rounded-xl px-3.5 py-2 text-sm font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-muted)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  Kết quả: {correctInPart}/{gradableQuestions.length} đúng
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
              {adjacent.prev ? (
                <Link
                  to={`/practice/${adjacent.prev.test.id}/${adjacent.prev.part.id}`}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-muted)] sm:px-3.5"
                  style={{
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Phần trước</span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}

              {adjacent.next ? (
                <Link
                  to={`/practice/${adjacent.next.test.id}/${adjacent.next.part.id}`}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold no-underline transition-opacity hover:opacity-90 sm:px-4"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  <span>Phần tiếp</span>
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </footer>
        </div>
      </main>

      <OriginalImageModal
        open={imageModalOpen}
        images={partImages}
        initialIndex={imageModalIndex}
        onClose={() => setImageModalOpen(false)}
      />
    </div>
  );
};
