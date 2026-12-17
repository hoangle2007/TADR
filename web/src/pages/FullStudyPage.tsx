import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CheckCheck,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  FileImage,
  Filter,
  Headphones,
  Images,
  ListTree,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  examMaster,
  getAllCanonicalImages,
  getAllQuestions,
} from '../data/examLoader';
import { useProgress } from '../store/progressStore';
import { isGradableQuestion } from '../utils/grading';
import { ExamPaperHeader } from '../components/exam/ExamPaperHeader';
import { ExampleOmrBlock } from '../components/exam/ExampleOmrBlock';
import { ListeningNoticeBar } from '../components/exam/ListeningNoticeBar';
import {
  OriginalImageModal,
  type OriginalImageEntry,
} from '../components/exam/OriginalImageModal';
import { PartRendererSwitch } from '../components/exam/renderers/PartRendererSwitch';
import type {
  ExamPaper,
  ExamPart,
  ExamQuestion,
  ExamTest,
  QuestionAttempt,
} from '../types/exam';

type ScopeFilter = 'all' | 'test-1' | 'test-2' | 'reading_writing' | 'listening';
type QuestionFilter = 'all' | 'unanswered' | 'mistakes' | 'disagreements';
type StudyMode = 'reveal' | 'practice';

function getShortPartBadge(part: ExamPart, paper: ExamPaper): string {
  const isListening = paper.paper_type === 'listening';
  const suffix = part.id.endsWith('-3a')
    ? '3a'
    : part.id.endsWith('-3b')
      ? '3b'
      : String(part.part_number);
  return isListening ? `L${suffix}` : `P${suffix}`;
}

interface FullBookletPartSectionProps {
  test: ExamTest;
  paper: ExamPaper;
  part: ExamPart;
  filteredQuestions: ExamQuestion[];
  studyMode: StudyMode;
  explanationsExpanded: boolean;
  attempts: Record<string, QuestionAttempt>;
  flags: Record<string, boolean>;
  writingDrafts: Record<string, string>;
  writingChecks: Record<string, boolean[]>;
  instantCheck: boolean;
  onAnswerChange: (question: ExamQuestion, answer: string) => void;
  onCheckQuestions: (questions: ExamQuestion[]) => void;
  onResetPart: (questionIds: string[]) => void;
  onToggleFlag: (questionId: string) => void;
  onToggleWritingCheck: (questionId: string, index: number, totalItems: number) => void;
  onOpenImages: (images: OriginalImageEntry[], initialIndex?: number) => void;
}

const FullBookletPartSection: React.FC<FullBookletPartSectionProps> = React.memo(
  ({
    test,
    paper,
    part,
    filteredQuestions,
    studyMode,
    explanationsExpanded,
    attempts,
    flags,
    writingDrafts,
    writingChecks,
    onAnswerChange,
    onCheckQuestions,
    onResetPart,
    onToggleFlag,
    onToggleWritingCheck,
    onOpenImages,
  }) => {
    const [activeQuestionId, setActiveQuestionId] = useState<string | null>(
      filteredQuestions[0]?.id ?? null
    );
    const [openHints, setOpenHints] = useState<Record<string, boolean>>({});

    const displayPart = useMemo<ExamPart>(
      () =>
        filteredQuestions.length === part.questions.length
          ? part
          : { ...part, questions: filteredQuestions },
      [part, filteredQuestions]
    );

    const partImages: OriginalImageEntry[] = useMemo(() => {
      const seen = new Set<string>();
      const list: OriginalImageEntry[] = [];
      part.source_images.forEach((filename, idx) => {
        if (!filename || seen.has(filename)) return;
        seen.add(filename);
        list.push({
          filename,
          pageNumber: part.source_pages[idx] ?? part.source_pages[0] ?? null,
          caption: `${test.title} • ${part.part_label}`,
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
    }, [part, test.title]);

    const getAnswer = useCallback(
      (qId: string): string => {
        const q = part.questions.find((item) => item.id === qId);
        if (q?.type === 'writing') return writingDrafts[qId] ?? '';
        return attempts[qId]?.answer ?? '';
      },
      [part.questions, attempts, writingDrafts]
    );

    const isChecked = useCallback(
      (qId: string) => Boolean(attempts[qId]?.checked),
      [attempts]
    );

    const isCorrect = useCallback(
      (qId: string) => Boolean(attempts[qId]?.isCorrect),
      [attempts]
    );

    const isFlagged = useCallback((qId: string) => Boolean(flags[qId]), [flags]);

    const isHintOpen = useCallback((qId: string) => Boolean(openHints[qId]), [openHints]);

    const handleToggleHint = useCallback((qId: string) => {
      setOpenHints((prev) => ({ ...prev, [qId]: !prev[qId] }));
    }, []);

    const handleOpenForQuestion = useCallback(
      (question: ExamQuestion) => {
        const idx = partImages.findIndex((img) => img.filename === question.source_image);
        onOpenImages(partImages, idx >= 0 ? idx : 0);
      },
      [partImages, onOpenImages]
    );

    const gradableQuestions = useMemo(
      () => filteredQuestions.filter(isGradableQuestion),
      [filteredQuestions]
    );

    const isReveal = studyMode === 'reveal';

    return (
      <section
        id={`full-part-${part.id}`}
        data-part-id={part.id}
        className="ket-paper-sheet scroll-mt-32 rounded-2xl p-4 sm:p-7"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="rounded-md px-2 py-0.5 text-xs font-bold tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                backgroundColor: 'var(--ket-badge-bg)',
                color: 'var(--ket-badge-ink)',
              }}
            >
              {getShortPartBadge(part, paper)}
            </span>
            <span className="text-xs font-semibold" style={{ color: 'var(--color-muted-foreground)' }}>
              {filteredQuestions.length}/{part.questions.length} câu
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {partImages.length > 0 ? (
              <button
                type="button"
                onClick={() => onOpenImages(partImages, 0)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-card)',
                  color: 'var(--color-foreground)',
                }}
              >
                <FileImage className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Ảnh gốc
                  {part.source_pages.length > 0 ? ` (Tr.${part.source_pages.join('–')})` : ''}
                </span>
              </button>
            ) : null}

            <Link
              to={`/practice/${test.id}/${part.id}`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-xs font-bold no-underline transition-colors hover:bg-[var(--color-muted)]"
              style={{ color: 'var(--color-primary)' }}
            >
              <span>Ôn riêng</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <ExamPaperHeader
          test={test}
          paper={paper}
          part={part}
          showFullPaperBanner={false}
        />

        <ListeningNoticeBar paper={paper} part={part} />

        {part.example ? <ExampleOmrBlock example={part.example} defaultOpen={false} /> : null}

        <PartRendererSwitch
          part={displayPart}
          mode="practice"
          activeQuestionId={activeQuestionId}
          onFocusQuestion={setActiveQuestionId}
          getAnswer={getAnswer}
          isChecked={isChecked}
          isCorrect={isCorrect}
          isFlagged={isFlagged}
          isHintOpen={isHintOpen}
          onChangeAnswer={onAnswerChange}
          onCheckSingle={(q) => onCheckQuestions([q])}
          onToggleFlag={onToggleFlag}
          onToggleHint={handleToggleHint}
          onOpenImageForQuestion={handleOpenForQuestion}
          writingChecks={writingChecks}
          onToggleWritingCheck={onToggleWritingCheck}
          studyRevealMode={isReveal}
          explanationsExpanded={explanationsExpanded}
        />

        {!isReveal && gradableQuestions.length > 0 ? (
          <div
            className="mt-5 flex flex-wrap items-center gap-2 border-t pt-4"
            style={{ borderColor: 'var(--paper-rule)' }}
          >
            <button
              type="button"
              onClick={() => onCheckQuestions(gradableQuestions)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kiểm tra {part.part_label}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetPart(part.questions.map((q) => q.id));
                setOpenHints({});
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Làm lại</span>
            </button>
          </div>
        ) : null}
      </section>
    );
  }
);

FullBookletPartSection.displayName = 'FullBookletPartSection';

export const FullStudyPage: React.FC = () => {
  const {
    state,
    setAnswer,
    checkQuestions,
    resetQuestions,
    toggleFlag,
    setWritingDraft,
    toggleWritingCheck,
    setLastVisited,
  } = useProgress();

  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>('all');
  const [studyMode, setStudyMode] = useState<StudyMode>('reveal');
  const [explanationsExpanded, setExplanationsExpanded] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [desktopTocOpen, setDesktopTocOpen] = useState<boolean>(true);
  const [mobileTocOpen, setMobileTocOpen] = useState<boolean>(false);
  const [mobileFilterSheetOpen, setMobileFilterSheetOpen] = useState<boolean>(false);
  const [activePartId, setActivePartId] = useState<string>(
    examMaster.tests[0]?.papers[0]?.parts[0]?.id ?? ''
  );

  const [modalImages, setModalImages] = useState<OriginalImageEntry[]>([]);
  const [modalInitialIndex, setModalInitialIndex] = useState<number>(0);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  const allQuestions = useMemo(() => getAllQuestions(), []);
  const canonicalImages = useMemo(() => getAllCanonicalImages(), []);

  useEffect(() => {
    setLastVisited({
      route: '/full',
      label: 'Menu Full Đề (160 câu)',
      sublabel: 'Tất cả 2 Test • 4 Paper • 28 Part + Lời giải chi tiết',
      updatedAt: new Date().toISOString(),
    });
  }, [setLastVisited]);

  useEffect(() => {
    if (!mobileTocOpen && !mobileFilterSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileTocOpen(false);
        setMobileFilterSheetOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileTocOpen, mobileFilterSheetOpen]);

  const disagreementCount = useMemo(
    () =>
      allQuestions.filter(
        ({ question }) =>
          Boolean(question.marked_in_image) && question.marked_matches_key === false
      ).length,
    [allQuestions]
  );

  const matchesQuestionFilter = useCallback(
    (q: ExamQuestion, part: ExamPart, qLower: string): boolean => {
      const attempt = state.attempts[q.id];

      if (questionFilter === 'unanswered') {
        const hasAns =
          q.type === 'writing'
            ? (state.writingDrafts[q.id] ?? '').trim().length > 0
            : Boolean(attempt?.answer?.trim());
        if (hasAns) return false;
      } else if (questionFilter === 'mistakes') {
        const isMistake =
          isGradableQuestion(q) &&
          Boolean(attempt) &&
          !attempt.masteredMistake &&
          ((attempt.checked && !attempt.isCorrect) ||
            (attempt.everWrong && !attempt.isCorrect));
        if (!isMistake) return false;
      } else if (questionFilter === 'disagreements') {
        const isDisagree = Boolean(q.marked_in_image) && q.marked_matches_key === false;
        if (!isDisagree) return false;
      }

      if (qLower) {
        const vocabText = (q.key_vocab ?? [])
          .map((v) => `${v.word} ${v.meaning_vi}`)
          .join(' ');
        const stepsText = (q.step_by_step_vi ?? []).join(' ');
        const haystack = [
          part.part_label,
          part.title_vi,
          part.title_en,
          q.original_number,
          q.prompt,
          q.correct_answer,
          q.explanation_vi,
          q.translation_vi ?? '',
          stepsText,
          q.wrong_options_vi ?? '',
          q.exam_tip_vi ?? '',
          q.grammar_point ?? '',
          vocabText,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }

      return true;
    },
    [questionFilter, state.attempts, state.writingDrafts]
  );

  const filteredHierarchy = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    const groups: {
      test: ExamTest;
      paper: ExamPaper;
      parts: { part: ExamPart; filteredQuestions: ExamQuestion[] }[];
    }[] = [];

    for (const test of examMaster.tests) {
      if (scopeFilter === 'test-1' && test.test_number !== 1) continue;
      if (scopeFilter === 'test-2' && test.test_number !== 2) continue;

      for (const paper of test.papers) {
        if (scopeFilter === 'reading_writing' && paper.paper_type !== 'reading_writing') {
          continue;
        }
        if (scopeFilter === 'listening' && paper.paper_type !== 'listening') {
          continue;
        }

        const matchedParts: { part: ExamPart; filteredQuestions: ExamQuestion[] }[] = [];
        for (const part of paper.parts) {
          const qs = part.questions.filter((q) => matchesQuestionFilter(q, part, qLower));
          if (qs.length > 0) {
            matchedParts.push({ part, filteredQuestions: qs });
          }
        }
        if (matchedParts.length > 0) {
          groups.push({ test, paper, parts: matchedParts });
        }
      }
    }
    return groups;
  }, [scopeFilter, searchQuery, matchesQuestionFilter]);

  const totalVisibleQuestions = useMemo(
    () =>
      filteredHierarchy.reduce(
        (sum, g) =>
          sum + g.parts.reduce((pSum, item) => pSum + item.filteredQuestions.length, 0),
        0
      ),
    [filteredHierarchy]
  );

  const totalVisibleParts = useMemo(
    () => filteredHierarchy.reduce((sum, g) => sum + g.parts.length, 0),
    [filteredHierarchy]
  );

  const activeFilterCount =
    (scopeFilter !== 'all' ? 1 : 0) +
    (questionFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-part-id]');
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const partId = visible[0].target.getAttribute('data-part-id');
          if (partId) setActivePartId(partId);
        }
      },
      {
        rootMargin: '-130px 0px -60% 0px',
        threshold: 0.05,
      }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [filteredHierarchy]);

  const handleAnswerChange = useCallback(
    (question: ExamQuestion, answer: string) => {
      if (question.type === 'writing') {
        setWritingDraft(question.id, answer);
        return;
      }
      const isTextTyping =
        question.type === 'fill_blank' || question.type === 'word_completion';
      const checkImmediately =
        studyMode === 'reveal'
          ? !isTextTyping
          : !isTextTyping && state.preferences.instantCheck;
      setAnswer(question, answer, checkImmediately);
    },
    [setAnswer, setWritingDraft, studyMode, state.preferences.instantCheck]
  );

  const handleOpenImages = useCallback(
    (images: OriginalImageEntry[], initialIndex = 0) => {
      setModalImages(images);
      setModalInitialIndex(initialIndex);
      setModalOpen(true);
    },
    []
  );

  const handleOpenAll34Gallery = useCallback(() => {
    setMobileFilterSheetOpen(false);
    setModalImages(
      canonicalImages.map((img) => ({
        filename: img.filename,
        pageNumber: img.pageNumber,
        caption: img.caption,
        defaultRotationDeg: img.defaultRotationDeg,
      }))
    );
    setModalInitialIndex(0);
    setModalOpen(true);
  }, [canonicalImages]);

  const jumpToPart = useCallback((partId: string) => {
    setActivePartId(partId);
    setMobileTocOpen(false);
    const el = document.getElementById(`full-part-${partId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const isDark = state.preferences.theme === 'dark';

  const getPartProgress = (part: ExamPart) => {
    const gradable = part.questions.filter(isGradableQuestion);
    let correct = 0;
    let answered = 0;
    for (const q of part.questions) {
      const att = state.attempts[q.id];
      if (att?.answer?.trim()) answered += 1;
      if (att?.checked && att.isCorrect) correct += 1;
    }
    const mastered = gradable.length > 0 && correct === gradable.length;
    return { answered, correct, total: part.questions.length, mastered };
  };

  const renderTocBody = (isDrawer: boolean) => (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="shrink-0 space-y-3 border-b p-3.5"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListTree
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-primary)' }}
              aria-hidden="true"
            />
            <h2 className="text-sm font-extrabold">Mục lục Full Đề</h2>
          </div>
          {isDrawer ? (
            <button
              type="button"
              onClick={() => setMobileTocOpen(false)}
              aria-label="Đóng mục lục"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--color-muted)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <span
              className="text-[11px] font-bold tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--color-muted-foreground)',
              }}
            >
              {totalVisibleParts}p · {totalVisibleQuestions}c
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc phạm vi bộ đề">
          {(
            [
              { id: 'all', label: `Tất cả (${allQuestions.length})` },
              { id: 'test-1', label: 'Test 1' },
              { id: 'test-2', label: 'Test 2' },
              { id: 'reading_writing', label: 'Đọc & Viết' },
              { id: 'listening', label: 'Nghe hiểu' },
            ] as const
          ).map((pill) => {
            const active = scopeFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => setScopeFilter(pill.id)}
                className="min-h-[44px] rounded-lg px-2.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--color-primary)' : 'var(--color-muted)',
                  color: active ? 'var(--color-on-primary)' : 'var(--color-muted-foreground)',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--color-muted-foreground)' }}
            aria-hidden="true"
          />
          <label
            htmlFor={isDrawer ? 'toc-search-mobile' : 'toc-search-desktop'}
            className="sr-only"
          >
            Tìm câu hỏi, từ vựng hoặc giải thích
          </label>
          <input
            id={isDrawer ? 'toc-search-mobile' : 'toc-search-desktop'}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm câu, từ vựng, giải thích..."
            className="min-h-[44px] w-full rounded-xl border pl-8 pr-3 text-base sm:text-xs"
            style={{
              backgroundColor: 'var(--color-background)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          />
        </div>
      </div>

      <nav
        aria-label="Danh mục 28 phần thi theo thứ tự trang đề gốc"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 space-y-4"
      >
        {filteredHierarchy.length === 0 ? (
          <p className="p-3 text-center text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
            Không có phần nào khớp bộ lọc.
          </p>
        ) : (
          filteredHierarchy.map(({ test, paper, parts }) => {
            const isListening = paper.paper_type === 'listening';
            return (
              <div key={paper.id} className="space-y-1">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                  {isListening ? (
                    <Headphones
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-info-ink)' }}
                      aria-hidden="true"
                    />
                  ) : (
                    <BookOpen
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-primary)' }}
                      aria-hidden="true"
                    />
                  )}
                  <span style={{ color: 'var(--color-muted-foreground)' }}>
                    {test.title} · {isListening ? 'Paper 2 Listening' : 'Paper 1 R&W'}
                  </span>
                </div>

                <ul className="space-y-0.5">
                  {parts.map(({ part }) => {
                    const isActive = activePartId === part.id;
                    const prog = getPartProgress(part);
                    const badge = getShortPartBadge(part, paper);

                    return (
                      <li key={part.id}>
                        <button
                          type="button"
                          onClick={() => jumpToPart(part.id)}
                          aria-current={isActive ? 'location' : undefined}
                          className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? 'var(--color-info-surface)'
                              : 'transparent',
                            color: isActive
                              ? 'var(--color-info-ink)'
                              : 'var(--color-foreground)',
                          }}
                        >
                          <span
                            className="inline-flex h-6 min-w-[30px] shrink-0 items-center justify-center rounded text-[11px] font-bold tabular-nums"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              backgroundColor: isActive
                                ? 'var(--color-primary)'
                                : 'var(--ket-badge-bg)',
                              color: isActive
                                ? 'var(--color-on-primary)'
                                : 'var(--ket-badge-ink)',
                            }}
                          >
                            {badge}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                            {part.title_vi}
                          </span>
                          <span
                            className="shrink-0 text-[10px] font-semibold tabular-nums"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: 'var(--color-muted-foreground)',
                            }}
                          >
                            {part.source_pages.length > 0 ? `Tr.${part.source_pages[0]}` : ''}
                          </span>
                          {prog.mastered ? (
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: 'var(--color-success)' }}
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                              style={{
                                fontFamily: 'var(--font-mono)',
                                backgroundColor: 'var(--color-muted)',
                                color: 'var(--color-muted-foreground)',
                              }}
                            >
                              {prog.answered}/{prog.total}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen pb-24 md:pb-14">
      {/* Slim Sticky Study Control Bar (Zero-Cramp single slim bar on Mobile; Full Inline Controls on md+) */}
      <div
        className="sticky top-[60px] z-10 border-b backdrop-blur-md"
        style={{
          backgroundColor: isDark
            ? 'rgba(11, 18, 32, 0.95)'
            : 'rgba(246, 248, 251, 0.95)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Mobile Slim Bar (< md): 3 crisp thumb-friendly controls (zero label truncation at 360px/390px) */}
        <div className="mx-auto flex items-center justify-between gap-1.5 px-2.5 py-1.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileTocOpen(true)}
            aria-label={`Mở mục lục ${totalVisibleParts} phần`}
            className="inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold"
            style={{
              borderColor: 'var(--color-border)',
              backgroundColor: 'var(--color-card)',
              color: 'var(--color-foreground)',
            }}
          >
            <ListTree className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[410px]:inline">Mục lục</span>
          </button>

          {/* Compact 2-Mode Toggle on Mobile (text-only crisp labels, never truncates!) */}
          <div
            role="tablist"
            aria-label="Chế độ học trên điện thoại"
            className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl p-1"
            style={{ backgroundColor: 'var(--color-muted)' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={studyMode === 'practice'}
              onClick={() => setStudyMode('practice')}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-xs font-bold transition-all"
              style={{
                backgroundColor:
                  studyMode === 'practice' ? 'var(--color-card)' : 'transparent',
                color:
                  studyMode === 'practice'
                    ? 'var(--color-primary)'
                    : 'var(--color-muted-foreground)',
                boxShadow: studyMode === 'practice' ? 'var(--shadow-sm)' : 'none',
              }}
            >
              Tự luyện
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studyMode === 'reveal'}
              onClick={() => setStudyMode('reveal')}
              className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-xs font-bold transition-all"
              style={{
                backgroundColor:
                  studyMode === 'reveal' ? 'var(--color-primary)' : 'transparent',
                color:
                  studyMode === 'reveal'
                    ? 'var(--color-on-primary)'
                    : 'var(--color-muted-foreground)',
                boxShadow: studyMode === 'reveal' ? 'var(--shadow-sm)' : 'none',
              }}
            >
              Ôn tủ
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterSheetOpen(true)}
            aria-label="Mở bảng lọc và bộ 34 ảnh đề gốc"
            className="relative inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold"
            style={{
              borderColor:
                activeFilterCount > 0 ? 'var(--color-primary)' : 'var(--color-border)',
              backgroundColor:
                activeFilterCount > 0 ? 'var(--color-info-surface)' : 'var(--color-card)',
              color:
                activeFilterCount > 0 ? 'var(--color-info-ink)' : 'var(--color-foreground)',
            }}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[410px]:inline">Lọc & Ảnh</span>
            {activeFilterCount > 0 ? (
              <span
                className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-on-primary)',
                }}
              >
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {/* Tablet & Desktop Full Control Bar (md+) */}
        <div className="mx-auto hidden max-w-[1440px] flex-wrap items-center justify-between gap-2 px-6 py-2 md:flex">
          <div className="flex flex-wrap items-center gap-2">
            {/* Tablet TOC Drawer Button (md..lg, hidden at xl where permanent sidebar shows) */}
            <button
              type="button"
              onClick={() => setMobileTocOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold xl:hidden"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: 'var(--color-card)',
                color: 'var(--color-foreground)',
              }}
            >
              <ListTree className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Mục lục ({totalVisibleParts})</span>
            </button>

            {/* Desktop xl TOC Collapse Toggle */}
            <button
              type="button"
              onClick={() => setDesktopTocOpen((v) => !v)}
              aria-pressed={desktopTocOpen}
              aria-label={desktopTocOpen ? 'Thu gọn mục lục bên trái' : 'Mở mục lục bên trái'}
              title={desktopTocOpen ? 'Ẩn mục lục' : 'Hiện mục lục'}
              className="hidden h-11 w-11 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--color-muted)] xl:inline-flex"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: 'var(--color-card)',
                color: 'var(--color-foreground)',
              }}
            >
              {desktopTocOpen ? (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div
              role="tablist"
              aria-label="Chọn chế độ xem toàn bộ đề"
              className="inline-flex items-center gap-1 rounded-xl p-1"
              style={{ backgroundColor: 'var(--color-muted)' }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'practice'}
                onClick={() => setStudyMode('practice')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all lg:text-sm"
                style={{
                  backgroundColor:
                    studyMode === 'practice' ? 'var(--color-card)' : 'transparent',
                  color:
                    studyMode === 'practice'
                      ? 'var(--color-primary)'
                      : 'var(--color-muted-foreground)',
                  boxShadow: studyMode === 'practice' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tự luyện (Ẩn đáp án)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'reveal'}
                onClick={() => setStudyMode('reveal')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all lg:text-sm"
                style={{
                  backgroundColor:
                    studyMode === 'reveal' ? 'var(--color-primary)' : 'transparent',
                  color:
                    studyMode === 'reveal'
                      ? 'var(--color-on-primary)'
                      : 'var(--color-muted-foreground)',
                  boxShadow: studyMode === 'reveal' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ôn tủ (Hiện Đáp án & Giải thích)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExplanationsExpanded((v) => !v)}
              aria-pressed={explanationsExpanded}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: 'var(--color-card)',
                color: 'var(--color-foreground)',
              }}
            >
              {explanationsExpanded ? (
                <>
                  <ChevronsDownUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">Thu gọn giải thích</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">Mở tất cả giải thích</span>
                </>
              )}
            </button>

            <div className="relative inline-flex items-center">
              <Filter
                className="pointer-events-none absolute left-3 h-3.5 w-3.5"
                style={{ color: 'var(--color-muted-foreground)' }}
                aria-hidden="true"
              />
              <label htmlFor="full-question-filter" className="sr-only">
                Lọc theo trạng thái câu hỏi
              </label>
              <select
                id="full-question-filter"
                value={questionFilter}
                onChange={(e) => setQuestionFilter(e.target.value as QuestionFilter)}
                className="min-h-[44px] rounded-xl border pl-8 pr-3 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }}
              >
                <option value="all">Lọc: Tất cả ({allQuestions.length})</option>
                <option value="unanswered">Chỉ câu chưa làm</option>
                <option value="mistakes">Chỉ câu đã làm sai</option>
                <option value="disagreements">Lệch ảnh gốc ({disagreementCount})</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleOpenAll34Gallery}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-info-surface)',
                color: 'var(--color-info-ink)',
              }}
            >
              <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Bộ {canonicalImages.length} ảnh đề gốc</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Shell: Sticky Left TOC (>= 1280px xl) + Full Booklet Stream */}
      <div className="mx-auto flex max-w-[1440px] items-start gap-6 px-3 py-5 sm:px-6">
        {/* Desktop (xl+) Sticky TOC Sidebar — sticky directly on <aside> with self-start (Fixes #37!) */}
        {desktopTocOpen ? (
          <aside
            aria-label="Mục lục toàn bộ đề thi"
            className="hidden xl:sticky xl:top-[136px] xl:block xl:w-[280px] xl:shrink-0 xl:self-start"
          >
            <div
              className="flex max-h-[calc(100vh-152px)] flex-col overflow-hidden rounded-2xl border"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {renderTocBody(false)}
            </div>
          </aside>
        ) : null}

        {/* Mobile & Tablet (< xl) TOC Slide-Over Drawer */}
        {mobileTocOpen ? (
          <div
            className="fixed inset-0 z-50 flex bg-black/55 xl:hidden"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileTocOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mục lục toàn bộ đề thi"
              className="safe-pb h-full w-[310px] max-w-[88vw] overflow-hidden shadow-2xl"
              style={{ backgroundColor: 'var(--color-card)' }}
            >
              {renderTocBody(true)}
            </div>
          </div>
        ) : null}

        {/* Mobile Filter & 34-Page Gallery Slide-Up Bottom Sheet */}
        {mobileFilterSheetOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 md:hidden"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileFilterSheetOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Bộ lọc và Thư viện ảnh đề gốc"
              className="safe-pb max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border-t p-4 shadow-2xl space-y-4"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-card-foreground)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">Bộ lọc & Tiện ích ôn tập</h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterSheetOpen(false)}
                  aria-label="Đóng bảng lọc"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--color-muted)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Search (16px text-base prevents iOS auto-zoom) */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--color-muted-foreground)' }}
                  aria-hidden="true"
                />
                <label htmlFor="mobile-sheet-search" className="sr-only">
                  Tìm câu hỏi, từ vựng hoặc giải thích
                </label>
                <input
                  id="mobile-sheet-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm câu hỏi, từ vựng, giải thích..."
                  className="min-h-[46px] w-full rounded-xl border pl-9 pr-3 text-base"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-foreground)',
                  }}
                />
              </div>

              {/* Scope Filter Pills */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>
                  Phạm vi đề thi
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${allQuestions.length})` },
                      { id: 'test-1', label: 'Test 1' },
                      { id: 'test-2', label: 'Test 2' },
                      { id: 'reading_writing', label: 'Đọc & Viết' },
                      { id: 'listening', label: 'Nghe hiểu' },
                    ] as const
                  ).map((pill) => {
                    const active = scopeFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setScopeFilter(pill.id)}
                        className="min-h-[44px] rounded-xl px-3 text-xs font-semibold"
                        style={{
                          backgroundColor: active ? 'var(--color-primary)' : 'var(--color-muted)',
                          color: active ? 'var(--color-on-primary)' : 'var(--color-foreground)',
                        }}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question Status Filter Pills */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--color-muted-foreground)' }}>
                  Trạng thái câu hỏi
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'unanswered', label: 'Chưa làm' },
                      { id: 'mistakes', label: 'Đã làm sai' },
                      { id: 'disagreements', label: `Lệch ảnh gốc (${disagreementCount})` },
                    ] as const
                  ).map((pill) => {
                    const active = questionFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setQuestionFilter(pill.id)}
                        className="min-h-[44px] rounded-xl px-3 text-xs font-semibold"
                        style={{
                          backgroundColor: active ? 'var(--color-primary)' : 'var(--color-muted)',
                          color: active ? 'var(--color-on-primary)' : 'var(--color-foreground)',
                        }}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expand/Collapse + 34-Page Gallery CTA */}
              <div className="grid grid-cols-1 gap-2 border-t pt-3" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  type="button"
                  onClick={() => setExplanationsExpanded((v) => !v)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold"
                  style={{
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  {explanationsExpanded ? (
                    <>
                      <ChevronsDownUp className="h-4 w-4" aria-hidden="true" />
                      <span>Thu gọn tất cả giải thích</span>
                    </>
                  ) : (
                    <>
                      <ChevronsUpDown className="h-4 w-4" aria-hidden="true" />
                      <span>Mở tất cả giải thích</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenAll34Gallery}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold"
                  style={{
                    backgroundColor: 'var(--color-info-surface)',
                    color: 'var(--color-info-ink)',
                  }}
                >
                  <Images className="h-4 w-4" aria-hidden="true" />
                  <span>Xem Bộ {canonicalImages.length} ảnh đề gốc (Tr.16 → Tr.55)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileFilterSheetOpen(false)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-4 text-sm font-bold"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  Xem {totalVisibleQuestions} câu phù hợp
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Full-Booklet Content Stream */}
        <main id="main-content" className="min-w-0 flex-1 space-y-6 sm:space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight sm:text-2xl">
                Menu Full Đề Cambridge KET 6
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                Hiển thị{' '}
                <strong style={{ color: 'var(--color-foreground)' }}>
                  {totalVisibleParts} phần • {totalVisibleQuestions} câu hỏi
                </strong>{' '}
                (Trang 16 → Trang 55).
              </p>
            </div>
          </div>

          {filteredHierarchy.length === 0 ? (
            <section
              className="rounded-2xl border p-8 text-center sm:p-12"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
              }}
            >
              <p className="text-base font-bold">Không tìm thấy câu hỏi nào khớp bộ lọc.</p>
              <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                Hãy thử đặt lại bộ lọc hoặc xóa từ khóa tìm kiếm để xem toàn bộ 160 câu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('all');
                  setQuestionFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-on-primary)',
                }}
              >
                Hiện toàn bộ 160 câu
              </button>
            </section>
          ) : (
            filteredHierarchy.map(({ test, paper, parts }) => {
              const isListening = paper.paper_type === 'listening';
              const pageNums = parts.flatMap((p) => p.part.source_pages);
              const minPage = pageNums.length > 0 ? Math.min(...pageNums) : null;
              const maxPage = pageNums.length > 0 ? Math.max(...pageNums) : null;
              const paperQCount = parts.reduce((acc, p) => acc + p.filteredQuestions.length, 0);

              return (
                <div key={paper.id} className="space-y-5 sm:space-y-6">
                  <div
                    className="flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4"
                    style={{
                      backgroundColor: 'var(--color-card)',
                      borderColor: 'var(--color-border)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: isListening
                            ? 'var(--color-info-surface)'
                            : 'var(--color-primary)',
                          color: isListening
                            ? 'var(--color-info-ink)'
                            : 'var(--color-on-primary)',
                        }}
                      >
                        {isListening ? (
                          <Headphones className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <BookOpen className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span
                            className="text-base font-bold italic sm:text-lg"
                            style={{ fontFamily: 'var(--font-reading)' }}
                          >
                            {test.title}
                          </span>
                          <span
                            className="text-xs font-extrabold uppercase tracking-wide sm:text-sm"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            • {paper.title_en}
                          </span>
                        </div>
                        <p
                          className="text-xs font-medium tabular-nums"
                          style={{ color: 'var(--color-muted-foreground)' }}
                        >
                          {parts.length} phần • {paperQCount} câu • {paper.duration_minutes}p
                          {minPage && maxPage ? ` • Tr.${minPage}–${maxPage}` : ''}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={`/mock/${test.id}/${paper.id}`}
                      className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold no-underline transition-colors hover:bg-[var(--color-muted)] sm:w-auto"
                      style={{
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-primary)',
                      }}
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Thi thử đề này</span>
                    </Link>
                  </div>

                  <div className="space-y-5 sm:space-y-6">
                    {parts.map(({ part, filteredQuestions }) => (
                      <FullBookletPartSection
                        key={part.id}
                        test={test}
                        paper={paper}
                        part={part}
                        filteredQuestions={filteredQuestions}
                        studyMode={studyMode}
                        explanationsExpanded={explanationsExpanded}
                        attempts={state.attempts}
                        flags={state.flags}
                        writingDrafts={state.writingDrafts}
                        writingChecks={state.writingChecks}
                        instantCheck={state.preferences.instantCheck}
                        onAnswerChange={handleAnswerChange}
                        onCheckQuestions={checkQuestions}
                        onResetPart={resetQuestions}
                        onToggleFlag={toggleFlag}
                        onToggleWritingCheck={toggleWritingCheck}
                        onOpenImages={handleOpenImages}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </main>
      </div>

      <OriginalImageModal
        open={modalOpen}
        images={modalImages}
        initialIndex={modalInitialIndex}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};
