import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileImage,
  Flag,
  Headphones,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { examMaster, getAllQuestions } from '../data/examLoader';
import { useProgress } from '../store/progressStore';
import { calculateKetBand, isGradableQuestion } from '../utils/grading';
import {
  OriginalImageModal,
  type OriginalImageEntry,
} from '../components/exam/OriginalImageModal';
import type { ExamPart, SkillCategory } from '../types/exam';

type StatusFilter = 'all' | 'unstarted' | 'needs_review';

const SKILL_VI_LABELS: Record<SkillCategory, string> = {
  'Signs & Notices': 'Biển báo',
  'Vocabulary & Grammar': 'Từ vựng & Ngữ pháp',
  Dialogue: 'Hội thoại',
  'Reading Comprehension': 'Đọc hiểu',
  'Cloze Test': 'Đục lỗ',
  'Word Completion': 'Hoàn thành từ',
  'Open Cloze': 'Điền 1 từ',
  'Information Transfer': 'Chuyển thông tin',
  Writing: 'Viết ngắn',
  Listening: 'Nghe hiểu',
  Matching: 'Ghép nối',
  Other: 'Tổng hợp',
};

export const PartHubPage: React.FC = () => {
  const { state } = useProgress();
  const navigate = useNavigate();

  // Default to Test 1 so screen is focused, scannable, and immediately shows Parts above the fold
  const [selectedTestId, setSelectedTestId] = useState<string>(
    examMaster.tests[0]?.id ?? 'all'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewImages, setPreviewImages] = useState<OriginalImageEntry[]>([]);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  const allQuestions = useMemo(() => getAllQuestions(), []);

  // Compact global progress summary for Slim Top Overview Strip
  const summary = useMemo(() => {
    let answeredCount = 0;
    let checkedCount = 0;
    let correctCount = 0;
    let activeMistakes = 0;
    let flaggedCount = 0;

    for (const { question } of allQuestions) {
      const attempt = state.attempts[question.id];
      if (state.flags[question.id]) flaggedCount += 1;

      if (isGradableQuestion(question)) {
        if (attempt?.answer?.trim()) answeredCount += 1;
        if (attempt?.checked) {
          checkedCount += 1;
          if (attempt.isCorrect) correctCount += 1;
          else if (!attempt.masteredMistake) activeMistakes += 1;
        }
      } else if ((state.writingDrafts[question.id] ?? '').trim().length >= 10) {
        answeredCount += 1;
      }
    }

    const totalAll = allQuestions.length;
    const progressPct = totalAll > 0 ? Math.round((answeredCount / totalAll) * 100) : 0;
    const accuracyPct = checkedCount > 0 ? Math.round((correctCount / checkedCount) * 100) : null;
    const band = accuracyPct !== null ? calculateKetBand(accuracyPct) : null;
    const reviewTotal = activeMistakes + flaggedCount;

    return {
      totalAll,
      answeredCount,
      checkedCount,
      correctCount,
      progressPct,
      accuracyPct,
      band,
      activeMistakes,
      flaggedCount,
      reviewTotal,
    };
  }, [allQuestions, state.attempts, state.flags, state.writingDrafts]);

  const getPartStats = (part: ExamPart) => {
    const gradable = part.questions.filter(isGradableQuestion);
    const total = part.questions.length;
    let answered = 0;
    let checked = 0;
    let correct = 0;
    let flagged = 0;
    let mistakes = 0;

    for (const q of part.questions) {
      const attempt = state.attempts[q.id];
      if (state.flags[q.id]) flagged += 1;
      if (q.type === 'writing') {
        if ((state.writingDrafts[q.id] ?? '').trim().length >= 10) answered += 1;
      } else {
        if (attempt?.answer?.trim()) answered += 1;
        if (attempt?.checked) {
          checked += 1;
          if (attempt.isCorrect) correct += 1;
          else if (!attempt.masteredMistake) mistakes += 1;
        }
      }
    }

    const accuracyPct =
      gradable.length > 0 && checked > 0 ? Math.round((correct / checked) * 100) : null;
    const masteryPct =
      gradable.length > 0
        ? Math.round((correct / gradable.length) * 100)
        : total > 0
          ? Math.round((answered / total) * 100)
          : 0;

    return {
      total,
      gradableCount: gradable.length,
      answered,
      checked,
      correct,
      flagged,
      mistakes,
      accuracyPct,
      masteryPct,
    };
  };

  const visibleTests = useMemo(() => {
    if (selectedTestId === 'all') return examMaster.tests;
    return examMaster.tests.filter((t) => t.id === selectedTestId);
  }, [selectedTestId]);

  const filterPart = (testTitle: string, paperTitleVi: string, part: ExamPart): boolean => {
    const stats = getPartStats(part);
    if (statusFilter === 'unstarted' && stats.answered > 0) return false;
    if (
      statusFilter === 'needs_review' &&
      stats.mistakes === 0 &&
      stats.flagged === 0 &&
      (stats.accuracyPct === null || stats.accuracyPct >= 70)
    ) {
      return false;
    }

    const qLower = searchQuery.trim().toLowerCase();
    if (qLower) {
      const haystack = [
        testTitle,
        paperTitleVi,
        part.part_label,
        part.question_range,
        part.title_en,
        part.title_vi,
        part.skill_category,
        SKILL_VI_LABELS[part.skill_category] ?? '',
        ...part.questions.map((q) => `${q.original_number} ${q.prompt}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(qLower)) return false;
    }
    return true;
  };

  const openPartPreview = (part: ExamPart) => {
    const entries: OriginalImageEntry[] = part.source_images.map((filename, idx) => ({
      filename,
      pageNumber: part.source_pages[idx] ?? part.source_pages[0] ?? null,
      caption: `${part.part_label} • ${part.title_vi}`,
      defaultRotationDeg: part.image_rotations?.[filename] ?? part.default_rotation_deg,
    }));
    if (entries.length === 0) return;
    setPreviewImages(entries);
    setPreviewOpen(true);
  };

  const totalMatchingParts = useMemo(() => {
    let count = 0;
    for (const test of visibleTests) {
      for (const paper of test.papers) {
        for (const part of paper.parts) {
          if (filterPart(test.title, paper.title_vi, part)) count += 1;
        }
      }
    }
    return count;
  }, [visibleTests, statusFilter, searchQuery, state]);

  return (
    <main id="main-content" className="mx-auto max-w-[1280px] px-4 py-5 pb-24 sm:px-6 md:py-6 md:pb-10 space-y-6">
      {/* 1. Slim, Airy Top Overview Strip */}
      <section className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between" style={{ borderColor: 'var(--color-border)' }}>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px] leading-tight">
            Kho Đề Ôn Tiếng Anh Đầu Ra
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Cambridge KET 6 • {examMaster.meta.total_tests} Đề thi • {examMaster.meta.total_parts} Phần •{' '}
            {examMaster.meta.total_questions} Câu hỏi
          </p>
        </div>

        {/* Compact Inline Progress Summary + Full All Menu Quick Access */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/full"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold no-underline transition-opacity hover:opacity-90 sm:w-auto sm:text-sm"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            <BookOpenText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Mở Menu Full All (160 câu + Lời giải)</span>
          </Link>

          <div
            className="flex items-center gap-3 rounded-xl border px-3.5 py-2"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-foreground)' }}>
                  {summary.answeredCount}/{summary.totalAll} câu
                </span>
                <span style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-mono)' }}>
                  ({summary.progressPct}%)
                </span>
              </div>
              <div
                className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full"
                role="progressbar"
                aria-valuenow={summary.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Tiến độ hoàn thành ${summary.progressPct} phần trăm`}
                style={{ backgroundColor: 'var(--color-muted)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${summary.progressPct}%`,
                    backgroundColor: 'var(--color-primary)',
                  }}
                />
              </div>
            </div>

            {summary.accuracyPct !== null && summary.band ? (
              <>
                <span className="h-6 w-px" style={{ backgroundColor: 'var(--color-border)' }} aria-hidden="true" />
                <div className="text-xs">
                  <span
                    className="inline-flex items-center rounded-md px-2 py-0.5 font-bold tabular-nums"
                    style={{
                      backgroundColor:
                        summary.band.tone === 'success'
                          ? 'var(--color-success-surface)'
                          : summary.band.tone === 'info'
                            ? 'var(--color-info-surface)'
                            : 'var(--color-warning-surface)',
                      color:
                        summary.band.tone === 'success'
                          ? 'var(--color-success-ink)'
                          : summary.band.tone === 'info'
                            ? 'var(--color-info-ink)'
                            : 'var(--color-warning-ink)',
                    }}
                  >
                    Đúng {summary.accuracyPct}% · {summary.band.shortLabel}
                  </span>
                </div>
              </>
            ) : null}
          </div>

          {summary.reviewTotal > 0 ? (
            <Link
              to="/review"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold no-underline transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-warning-surface)',
                color: 'var(--color-warning-ink)',
              }}
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ôn sai & Đánh dấu ({summary.reviewTotal})</span>
            </Link>
          ) : null}

          {state.lastVisited ? (
            <Link
              to={state.lastVisited.route}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold no-underline transition-colors hover:bg-[var(--color-muted)]"
              style={{
                borderColor: 'var(--color-border)',
                backgroundColor: 'var(--color-card)',
                color: 'var(--color-primary)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[170px] truncate">Tiếp tục: {state.lastVisited.label}</span>
            </Link>
          ) : null}
        </div>
      </section>

      {/* 2. Focused Single-Row Control Bar: Primary Test Switcher + Search & Lightweight Status Filter */}
      <section
        aria-label="Chọn đề thi và lọc phần học"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Primary Test Switcher (Default: Test 1) */}
        <div
          role="tablist"
          aria-label="Chọn bộ đề thi"
          className="grid w-full grid-cols-3 gap-1 rounded-xl p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center"
          style={{ backgroundColor: 'var(--color-muted)' }}
        >
          {examMaster.tests.map((t) => {
            const active = selectedTestId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTestId(t.id)}
                className="min-h-[44px] rounded-lg px-2.5 text-xs font-semibold transition-all sm:px-4 sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--color-card)' : 'transparent',
                  color: active ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
                  boxShadow: active ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <span className="sm:hidden">{t.title}</span>
                <span className="hidden sm:inline">{t.title} — Đề mẫu {t.test_number}</span>
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={selectedTestId === 'all'}
            onClick={() => setSelectedTestId('all')}
            className="min-h-[44px] rounded-lg px-2.5 text-xs font-semibold transition-all sm:px-3.5 sm:text-sm"
            style={{
              backgroundColor: selectedTestId === 'all' ? 'var(--color-card)' : 'transparent',
              color:
                selectedTestId === 'all'
                  ? 'var(--color-primary)'
                  : 'var(--color-muted-foreground)',
              boxShadow: selectedTestId === 'all' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Tất cả
          </button>
        </div>

        {/* Right: Compact Search + Lightweight Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:w-60 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--color-muted-foreground)' }}
              aria-hidden="true"
            />
            <label htmlFor="part-search" className="sr-only">
              Tìm theo phần thi, kỹ năng hoặc số câu
            </label>
            <input
              id="part-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm Part, kỹ năng..."
              className="min-h-[44px] w-full rounded-xl border pl-9 pr-3 text-base sm:text-sm"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            />
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-xl p-1"
            role="group"
            aria-label="Lọc trạng thái học"
            style={{ backgroundColor: 'var(--color-muted)' }}
          >
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'unstarted', label: 'Chưa làm' },
                { id: 'needs_review', label: 'Cần ôn lại' },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className="min-h-[44px] rounded-lg px-3 text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: active ? 'var(--color-card)' : 'transparent',
                    color: active ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
                    boxShadow: active ? 'var(--shadow-sm)' : 'none',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Structured Paper Sections (Paper 1 R&W & Paper 2 Listening with integrated Mock CTA!) */}
      {totalMatchingParts === 0 ? (
        <section
          className="rounded-2xl border p-10 text-center"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          <p className="text-base font-bold">Không tìm thấy phần thi nào khớp bộ lọc.</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Thử đổi bộ lọc trạng thái hoặc xóa từ khóa tìm kiếm để xem lại các phần học.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            Đặt lại bộ lọc
          </button>
        </section>
      ) : (
        <div className="space-y-10">
          {visibleTests.map((test) => {
            const papersWithVisibleParts = test.papers
              .map((paper) => ({
                paper,
                parts: paper.parts.filter((part) =>
                  filterPart(test.title, paper.title_vi, part)
                ),
              }))
              .filter((entry) => entry.parts.length > 0);

            if (papersWithVisibleParts.length === 0) return null;

            return (
              <div key={test.id} className="space-y-8">
                {selectedTestId === 'all' ? (
                  <div className="flex items-center gap-3">
                    <span
                      className="text-xs font-extrabold uppercase tracking-widest"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {test.title} · {test.subtitle_vi}
                    </span>
                    <div
                      className="h-px flex-1"
                      style={{ backgroundColor: 'var(--color-border)' }}
                    />
                  </div>
                ) : null}

                {papersWithVisibleParts.map(({ paper, parts }) => {
                  const isListening = paper.paper_type === 'listening';
                  const qCount = paper.parts.reduce((sum, p) => sum + p.questions.length, 0);
                  const latestMock = state.mockHistory.find((m) => m.paperId === paper.id);
                  const hasResume = Boolean(state.activeMockSessions[paper.id]);

                  return (
                    <section
                      key={paper.id}
                      aria-labelledby={`heading-${paper.id}`}
                      className="space-y-4"
                    >
                      {/* Clean Section Header with Integrated Mock Exam Button */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <span
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: isListening
                                ? 'var(--color-info-surface)'
                                : 'var(--color-muted)',
                              color: isListening
                                ? 'var(--color-info-ink)'
                                : 'var(--color-primary)',
                            }}
                          >
                            {isListening ? (
                              <Headphones className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <BookOpen className="h-5 w-5" aria-hidden="true" />
                            )}
                          </span>
                          <div>
                            <h2
                              id={`heading-${paper.id}`}
                              className="text-lg font-extrabold tracking-tight"
                            >
                              {isListening
                                ? 'Paper 2: Listening'
                                : 'Paper 1: Reading & Writing'}
                            </h2>
                            <div
                              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-medium tabular-nums"
                              style={{ color: 'var(--color-muted-foreground)' }}
                            >
                              <span>{paper.parts.length} phần</span>
                              <span>·</span>
                              <span>{qCount} câu</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {paper.duration_minutes} phút
                              </span>
                              {latestMock ? (
                                <>
                                  <span>·</span>
                                  <span
                                    className="font-bold"
                                    style={{ color: 'var(--color-success)' }}
                                  >
                                    Gần nhất: {latestMock.percentage}%
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <Link
                          to={`/mock/${test.id}/${paper.id}`}
                          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold no-underline transition-opacity hover:opacity-90 sm:w-auto"
                          style={{
                            backgroundColor: isListening
                              ? 'var(--color-info-surface)'
                              : 'var(--color-primary)',
                            color: isListening
                              ? 'var(--color-info-ink)'
                              : 'var(--color-on-primary)',
                          }}
                        >
                          <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {hasResume
                              ? isListening
                                ? 'Thi tiếp Nghe (30p)'
                                : 'Thi tiếp Đọc & Viết (70p)'
                              : isListening
                                ? `Thi thử Nghe (${paper.duration_minutes}p)`
                                : `Thi thử Đọc & Viết (${paper.duration_minutes}p)`}
                          </span>
                        </Link>
                      </div>

                      {/* Scannable Responsive Part Cards Grid (1-col phone, 2-col sm/tablet, 3-col xl desktop) */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {parts.map((part) => {
                          const stats = getPartStats(part);
                          const isMastered = stats.gradableCount > 0 && stats.masteryPct >= 80;
                          const needsWork = stats.accuracyPct !== null && stats.accuracyPct < 70;
                          const skillLabel =
                            SKILL_VI_LABELS[part.skill_category] ?? part.skill_category;
                          const targetRoute = `/practice/${test.id}/${part.id}`;

                          return (
                            <article
                              key={part.id}
                              onClick={() => navigate(targetRoute)}
                              className="hub-part-card group flex cursor-pointer flex-col justify-between rounded-2xl border p-5"
                              style={{
                                backgroundColor: 'var(--color-card)',
                                borderColor: 'var(--color-border)',
                                boxShadow: 'var(--shadow-sm)',
                              }}
                            >
                              <div>
                                {/* Top Row: Numbered Pill + Subtle Skill Tag + Quick Image Icon */}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className="rounded-md px-2 py-0.5 text-xs font-bold tabular-nums"
                                      style={{
                                        fontFamily: 'var(--font-mono)',
                                        backgroundColor: 'var(--ket-badge-bg)',
                                        color: 'var(--ket-badge-ink)',
                                      }}
                                    >
                                      {part.part_label}
                                    </span>
                                    <span
                                      className="text-xs font-semibold tabular-nums"
                                      style={{
                                        fontFamily: 'var(--font-mono)',
                                        color: 'var(--color-muted-foreground)',
                                      }}
                                    >
                                      {part.question_range.replace(/^QUESTIONS\s*/i, 'Q')}
                                    </span>
                                    <span
                                      className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                                      style={{
                                        backgroundColor: 'var(--color-muted)',
                                        color: 'var(--color-muted-foreground)',
                                      }}
                                    >
                                      {skillLabel}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-0.5">
                                    {isMastered ? (
                                      <CheckCircle2
                                        className="h-4 w-4 shrink-0"
                                        style={{ color: 'var(--color-success)' }}
                                        aria-hidden="true"
                                      />
                                    ) : needsWork ? (
                                      <AlertTriangle
                                        className="h-4 w-4 shrink-0"
                                        style={{ color: 'var(--color-warning)' }}
                                        aria-hidden="true"
                                      />
                                    ) : null}

                                    {part.source_images.length > 0 ? (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openPartPreview(part);
                                        }}
                                        aria-label={`Xem ảnh đề gốc ${test.title} ${part.part_label}`}
                                        title="Xem ảnh đề gốc"
                                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
                                        style={{ color: 'var(--color-muted-foreground)' }}
                                      >
                                        <FileImage className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    ) : null}
                                  </div>
                                </div>

                                {/* Clear Bold Vietnamese Title (max 2 lines, generous whitespace) */}
                                <h3 className="mt-2.5 line-clamp-2 text-[16px] font-bold leading-snug">
                                  <Link
                                    to={targetRoute}
                                    onClick={(e) => e.stopPropagation()}
                                    className="no-underline"
                                    style={{ color: 'var(--color-foreground)' }}
                                  >
                                    {part.title_vi}
                                  </Link>
                                </h3>

                                {part.missing_page_note ? (
                                  <p
                                    className="mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                                    style={{
                                      backgroundColor: 'var(--color-warning-surface)',
                                      color: 'var(--color-warning-ink)',
                                    }}
                                  >
                                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    <span>Thiếu trang đoạn văn gốc</span>
                                  </p>
                                ) : null}
                              </div>

                              {/* Slim Bottom Bar: Thin Progress + X/Y đúng + Ôn ngay → */}
                              <div className="mt-5 space-y-2.5">
                                <div
                                  className="h-1.5 w-full overflow-hidden rounded-full"
                                  role="progressbar"
                                  aria-valuenow={stats.masteryPct}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-label={`Tiến độ ${test.title} ${part.part_label}: ${stats.masteryPct}%`}
                                  style={{ backgroundColor: 'var(--color-muted)' }}
                                >
                                  <div
                                    className="h-full rounded-full transition-all duration-200"
                                    style={{
                                      width: `${stats.masteryPct}%`,
                                      backgroundColor: isMastered
                                        ? 'var(--color-success)'
                                        : needsWork
                                          ? 'var(--color-warning)'
                                          : 'var(--color-primary)',
                                    }}
                                  />
                                </div>

                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span
                                    className="flex items-center gap-2 font-semibold tabular-nums"
                                    style={{ color: 'var(--color-muted-foreground)' }}
                                  >
                                    <span>
                                      {stats.gradableCount > 0
                                        ? `${stats.correct}/${stats.gradableCount} đúng`
                                        : `${stats.answered}/${stats.total} bài`}
                                    </span>
                                    {stats.flagged > 0 ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 font-bold"
                                        style={{ color: 'var(--color-warning)' }}
                                      >
                                        <Flag className="h-3 w-3" aria-hidden="true" />
                                        {stats.flagged}
                                      </span>
                                    ) : null}
                                  </span>

                                  <span
                                    className="inline-flex items-center gap-1 font-bold transition-transform group-hover:translate-x-0.5"
                                    style={{ color: 'var(--color-primary)' }}
                                  >
                                    <span>Ôn ngay</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </span>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible Low-Key Dataset Transparency Footnote */}
      {examMaster.meta.dataset_notes && examMaster.meta.dataset_notes.length > 0 ? (
        <details
          className="rounded-xl border px-4 py-3 text-xs"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-muted-foreground)',
          }}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold" style={{ color: 'var(--color-foreground)' }}>
            <span>
              Thông tin bộ dữ liệu đề thi ({examMaster.meta.total_source_images} ảnh đề gốc đã đối chiếu)
            </span>
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </summary>
          <ul className="mt-2.5 list-disc space-y-1 pl-4 leading-relaxed">
            {examMaster.meta.dataset_notes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </details>
      ) : null}

      <OriginalImageModal
        open={previewOpen}
        images={previewImages}
        onClose={() => setPreviewOpen(false)}
      />
    </main>
  );
};
