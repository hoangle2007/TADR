import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  Flag,
  LayoutGrid,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Send,
  Sun,
} from 'lucide-react';
import { getPaperContext } from '../data/examLoader';
import { useProgress } from '../store/progressStore';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import { useExamShortcuts } from '../hooks/useExamShortcuts';
import {
  calculateKetBand,
  formatCountdown,
  isAnswerCorrect,
  isGradableQuestion,
} from '../utils/grading';
import { ExamPaperHeader } from '../components/exam/ExamPaperHeader';
import { ExampleOmrBlock } from '../components/exam/ExampleOmrBlock';
import { ListeningNoticeBar } from '../components/exam/ListeningNoticeBar';
import {
  OriginalImageModal,
  type OriginalImageEntry,
} from '../components/exam/OriginalImageModal';
import {
  QuestionNavigator,
  type NavQuestionState,
} from '../components/exam/QuestionNavigator';
import { ConfirmDialog } from '../components/exam/ConfirmDialog';
import { PartRendererSwitch } from '../components/exam/renderers/PartRendererSwitch';
import type { ExamQuestion, MockExamRecord, MockPartBreakdown } from '../types/exam';

interface MockExamPageProps {
  onOpenShortcuts: () => void;
  shortcutsOpen: boolean;
}

export const MockExamPage: React.FC<MockExamPageProps> = ({
  onOpenShortcuts,
  shortcutsOpen,
}) => {
  const { testId = '', paperId = '' } = useParams();
  const navigate = useNavigate();
  const {
    state,
    saveMockResult,
    saveMockSession,
    clearMockSession,
    toggleWritingCheck,
    toggleTheme,
    setLastVisited,
  } = useProgress();

  const context = useMemo(() => getPaperContext(testId, paperId), [testId, paperId]);
  const existingSession = context ? state.activeMockSessions[context.paper.id] : undefined;

  const initialDurationSec = (context?.paper.duration_minutes ?? 70) * 60;

  const [timerSeedSeconds, setTimerSeedSeconds] = useState<number>(
    () => existingSession?.remainingSeconds ?? initialDurationSec
  );
  const [currentPartId, setCurrentPartId] = useState<string>(
    existingSession?.currentPartId ?? context?.paper.parts[0]?.id ?? ''
  );
  const [answers, setAnswers] = useState<Record<string, string>>(
    existingSession?.answers ?? {}
  );
  const [flagged, setFlagged] = useState<Record<string, boolean>>(
    existingSession?.flagged ?? {}
  );
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(
    context?.paper.parts[0]?.questions[0]?.id ?? null
  );
  const [submittedRecord, setSubmittedRecord] = useState<MockExamRecord | null>(null);
  const [reviewingPaper, setReviewingPaper] = useState<boolean>(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState<boolean>(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState<boolean>(false);
  const [desktopNavOpen, setDesktopNavOpen] = useState<boolean>(true);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [imageModalOpen, setImageModalOpen] = useState<boolean>(false);
  const [imageModalIndex, setImageModalIndex] = useState<number>(0);

  const startedAtRef = useRef<string>(
    existingSession?.startedAt ?? new Date().toISOString()
  );

  // Reset local state when paperId changes
  useEffect(() => {
    if (!context) return;
    const saved = state.activeMockSessions[context.paper.id];
    setCurrentPartId(saved?.currentPartId ?? context.paper.parts[0]?.id ?? '');
    setAnswers(saved?.answers ?? {});
    setFlagged(saved?.flagged ?? {});
    setActiveQuestionId(context.paper.parts[0]?.questions[0]?.id ?? null);
    setSubmittedRecord(null);
    setReviewingPaper(false);
    setTimerSeedSeconds(saved?.remainingSeconds ?? context.paper.duration_minutes * 60);
    startedAtRef.current = saved?.startedAt ?? new Date().toISOString();
    setLastVisited({
      route: `/mock/${context.test.id}/${context.paper.id}`,
      label: `Thi thử • ${context.test.title}`,
      sublabel: context.paper.title_vi,
      updatedAt: new Date().toISOString(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paperId]);

  const allPaperQuestions = useMemo(() => {
    if (!context) return [];
    return context.paper.parts.flatMap((p) => p.questions);
  }, [context]);

  const handleFinalizeSubmit = useCallback(
    (elapsedSec: number) => {
      if (!context || submittedRecord) return;
      const { test, paper } = context;

      let correctCount = 0;
      let totalGradable = 0;
      const breakdown: MockPartBreakdown[] = [];

      for (const part of paper.parts) {
        let partCorrect = 0;
        let partGradable = 0;
        for (const q of part.questions) {
          if (!isGradableQuestion(q)) continue;
          partGradable += 1;
          totalGradable += 1;
          const userAns = answers[q.id] ?? '';
          if (isAnswerCorrect(q, userAns)) {
            partCorrect += 1;
            correctCount += 1;
          }
        }
        breakdown.push({
          partId: part.id,
          partLabel: part.part_label,
          titleVi: part.title_vi,
          correct: partCorrect,
          total: part.questions.length,
          gradableTotal: partGradable,
        });
      }

      const percentage =
        totalGradable > 0 ? Math.round((correctCount / totalGradable) * 100) : 0;
      const band = calculateKetBand(percentage);

      const record: MockExamRecord = {
        id: `mock-${Date.now()}`,
        testId: test.id,
        paperId: paper.id,
        paperTitle: `${test.title} — ${paper.title_vi}`,
        submittedAt: new Date().toISOString(),
        durationSeconds: elapsedSec,
        correctCount,
        totalGradable,
        percentage,
        bandLabel: band.labelEn,
        answers,
        flaggedIds: Object.keys(flagged).filter((id) => flagged[id]),
        breakdown,
      };

      saveMockResult(record, allPaperQuestions);
      setSubmittedRecord(record);
      setSubmitConfirmOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [context, submittedRecord, answers, flagged, allPaperQuestions, saveMockResult]
  );

  const timerRunning = Boolean(context) && !submittedRecord;

  const { remainingSeconds, isAmberWarning, isRedUrgent, reset: resetTimer } =
    useCountdownTimer({
      initialSeconds: timerSeedSeconds,
      running: timerRunning,
      onExpire: () => handleFinalizeSubmit(initialDurationSec),
    });

  useEffect(() => {
    if (!context || submittedRecord) return;
    saveMockSession({
      paperId: context.paper.id,
      testId: context.test.id,
      startedAt: startedAtRef.current,
      remainingSeconds,
      answers,
      flagged,
      currentPartId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, flagged, currentPartId, Math.floor(remainingSeconds / 15), submittedRecord]);

  useEffect(() => {
    if (!timerRunning) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [timerRunning]);

  const activePart = useMemo(() => {
    if (!context) return null;
    return (
      context.paper.parts.find((p) => p.id === currentPartId) ??
      context.paper.parts[0] ??
      null
    );
  }, [context, currentPartId]);

  const activePartImages: OriginalImageEntry[] = useMemo(() => {
    if (!activePart || !context) return [];
    const seen = new Set<string>();
    const list: OriginalImageEntry[] = [];
    activePart.source_images.forEach((filename, idx) => {
      if (!filename || seen.has(filename)) return;
      seen.add(filename);
      list.push({
        filename,
        pageNumber: activePart.source_pages[idx] ?? activePart.source_pages[0] ?? null,
        caption: `${context.test.title} • ${activePart.part_label}`,
        defaultRotationDeg:
          activePart.image_rotations?.[filename] ?? activePart.default_rotation_deg,
      });
    });
    return list;
  }, [activePart, context]);

  const currentQuestions = activePart?.questions ?? [];
  const activeIdx = Math.max(
    0,
    currentQuestions.findIndex((q) => q.id === activeQuestionId)
  );
  const activeQuestion = currentQuestions[activeIdx] ?? null;

  const handleChangeAnswer = useCallback((question: ExamQuestion, answer: string) => {
    setAnswers((prev) => ({ ...prev, [question.id]: answer }));
  }, []);

  const handleToggleFlag = useCallback((questionId: string) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }, []);

  const scrollToPartQuestion = useCallback((pId: string, qId: string) => {
    setCurrentPartId(pId);
    setActiveQuestionId(qId);
    window.setTimeout(() => {
      const el = document.getElementById(`q-${qId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, []);

  const activeOptionKeys = useMemo(() => {
    if (!activeQuestion) return [];
    if (activeQuestion.options.length > 0) {
      return activeQuestion.options.map((o) => o.key.toUpperCase());
    }
    if (
      activePart?.layout_type === 'notices_matching' ||
      activePart?.layout_type === 'dialogue_matching'
    ) {
      return ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    }
    return [];
  }, [activeQuestion, activePart]);

  useExamShortcuts({
    enabled: Boolean(context) && (!submittedRecord || reviewingPaper),
    modalOpen:
      submitConfirmOpen ||
      exitConfirmOpen ||
      imageModalOpen ||
      shortcutsOpen ||
      mobileNavOpen,
    availableOptionKeys: activeOptionKeys,
    onSelectOption: (key) => {
      if (submittedRecord || !activeQuestion) return;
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
      if (currentQuestions.length === 0) return;
      const prevIdx = Math.max(0, activeIdx - 1);
      scrollToPartQuestion(activePart!.id, currentQuestions[prevIdx].id);
    },
    onNextQuestion: () => {
      if (currentQuestions.length === 0) return;
      const nextIdx = Math.min(currentQuestions.length - 1, activeIdx + 1);
      scrollToPartQuestion(activePart!.id, currentQuestions[nextIdx].id);
    },
    onToggleFlag: () => {
      if (activeQuestion) handleToggleFlag(activeQuestion.id);
    },
    onToggleImageModal: () => {
      if (activePartImages.length > 0) setImageModalOpen((v) => !v);
    },
    onToggleShortcutsModal: onOpenShortcuts,
    onEscape: () => {
      setImageModalOpen(false);
      setMobileNavOpen(false);
      setSubmitConfirmOpen(false);
      setExitConfirmOpen(false);
    },
  });

  if (!context || !activePart) {
    return (
      <main id="main-content" className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-bold">Không tìm thấy đề thi thử này</h1>
        <Link
          to="/"
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold no-underline"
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

  const { test, paper } = context;

  const answeredCount = allPaperQuestions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;
  const unansweredCount = allPaperQuestions.length - answeredCount;
  const flaggedCount = allPaperQuestions.filter((q) => Boolean(flagged[q.id])).length;
  const isDark = state.preferences.theme === 'dark';

  const handleRestartMock = () => {
    clearMockSession(paper.id);
    setAnswers({});
    setFlagged({});
    setSubmittedRecord(null);
    setReviewingPaper(false);
    setCurrentPartId(paper.parts[0]?.id ?? '');
    setActiveQuestionId(paper.parts[0]?.questions[0]?.id ?? null);
    startedAtRef.current = new Date().toISOString();
    setTimerSeedSeconds(initialDurationSec);
    resetTimer(initialDurationSec);
  };

  /* ========================================================================
     POST-SUBMIT EDITORIAL SCORE REPORT VIEW
     ======================================================================== */
  if (submittedRecord && !reviewingPaper) {
    const band = calculateKetBand(submittedRecord.percentage);
    const wrongCount = submittedRecord.totalGradable - submittedRecord.correctCount;

    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-muted)]"
            style={{ color: 'var(--color-foreground)' }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Về Kho đề</span>
          </Link>

          <span
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-muted)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Thời gian làm bài: {formatCountdown(submittedRecord.durationSeconds)}
          </span>
        </div>

        {/* Editorial Score Summary Card */}
        <section
          aria-label="Kết quả bài thi thử"
          className="rounded-2xl border p-6 sm:p-8"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Award className="h-4 w-4" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                <span>Báo cáo điểm thi thử Cambridge KET</span>
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {submittedRecord.paperTitle}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold"
                  style={{
                    backgroundColor:
                      band.tone === 'success'
                        ? 'var(--color-success-surface)'
                        : band.tone === 'info'
                          ? 'var(--color-info-surface)'
                          : 'var(--color-warning-surface)',
                    color:
                      band.tone === 'success'
                        ? 'var(--color-success-ink)'
                        : band.tone === 'info'
                          ? 'var(--color-info-ink)'
                          : 'var(--color-warning-ink)',
                  }}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{band.labelVi}</span>
                </span>
                <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>
                  {band.labelEn}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-3 sm:flex-col sm:items-end sm:gap-1">
              <div
                className="text-5xl font-extrabold tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary)' }}
              >
                {submittedRecord.percentage}%
              </div>
              <div
                className="text-sm font-bold tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted-foreground)' }}
              >
                {submittedRecord.correctCount} / {submittedRecord.totalGradable} câu đúng
              </div>
            </div>
          </div>

          <div
            className="mt-6 flex flex-wrap gap-2.5 border-t pt-5"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <button
              type="button"
              onClick={() => {
                setReviewingPaper(true);
                setCurrentPartId(paper.parts[0]?.id ?? '');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Xem lại toàn bộ bài & Giải thích</span>
            </button>

            {wrongCount > 0 ? (
              <Link
                to="/review?tab=mistakes"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold no-underline transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--color-destructive-surface)',
                  color: 'var(--color-destructive-ink)',
                }}
              >
                <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Chỉ ôn câu sai ({wrongCount} câu)</span>
              </Link>
            ) : null}

            <button
              type="button"
              onClick={handleRestartMock}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors hover:bg-[var(--color-muted)]"
              style={{
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }}
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Làm lại đề này</span>
            </button>
          </div>
        </section>

        {/* Per-Part Horizontal Bar Chart */}
        <section
          aria-label="Biểu đồ kết quả theo từng phần"
          className="rounded-2xl border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <h2 className="text-lg font-bold">Phân tích điểm theo từng Part</h2>
          <div className="space-y-3.5">
            {submittedRecord.breakdown.map((row) => {
              const pct =
                row.gradableTotal > 0
                  ? Math.round((row.correct / row.gradableTotal) * 100)
                  : null;
              return (
                <div key={row.partId} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">
                      <span
                        className="mr-2 rounded-md px-2 py-0.5 text-xs font-bold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'var(--ket-badge-bg)',
                          color: 'var(--ket-badge-ink)',
                        }}
                      >
                        {row.partLabel}
                      </span>
                      {row.titleVi}
                    </span>
                    <span
                      className="text-xs font-bold tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {pct !== null
                        ? `${row.correct}/${row.gradableTotal} (${pct}%)`
                        : 'Tự luận'}
                    </span>
                  </div>

                  {pct !== null ? (
                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${row.partLabel}: ${pct}%`}
                      style={{ backgroundColor: 'var(--color-muted)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            pct >= 70
                              ? 'var(--color-success)'
                              : pct >= 50
                                ? 'var(--color-warning)'
                                : 'var(--color-destructive)',
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Accessible HTML Breakdown Table */}
        <section
          aria-label="Bảng phân tích điểm chi tiết"
          className="overflow-x-auto rounded-2xl border"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Bảng thống kê số câu đúng và tỉ lệ phần trăm theo từng Part của bài thi thử
            </caption>
            <thead>
              <tr
                className="border-b text-xs uppercase tracking-wider"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-muted)',
                  color: 'var(--color-muted-foreground)',
                }}
              >
                <th scope="col" className="px-4 py-3 font-bold">Part</th>
                <th scope="col" className="px-4 py-3 font-bold">Nội dung</th>
                <th scope="col" className="px-4 py-3 font-bold text-right">Đúng / Tổng</th>
                <th scope="col" className="px-4 py-3 font-bold text-right">Tỉ lệ</th>
                <th scope="col" className="px-4 py-3 font-bold">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
              {submittedRecord.breakdown.map((row) => {
                const pct =
                  row.gradableTotal > 0
                    ? Math.round((row.correct / row.gradableTotal) * 100)
                    : null;
                return (
                  <tr key={row.partId}>
                    <td className="px-4 py-3 font-bold" style={{ fontFamily: 'var(--font-mono)' }}>
                      {row.partLabel}
                    </td>
                    <td className="px-4 py-3">{row.titleVi}</td>
                    <td
                      className="px-4 py-3 text-right font-bold tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {row.gradableTotal > 0 ? `${row.correct}/${row.gradableTotal}` : 'Tự luận'}
                    </td>
                    <td
                      className="px-4 py-3 text-right font-bold tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {pct !== null ? `${pct}%` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingPaper(true);
                          setCurrentPartId(row.partId);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)]"
                        style={{ color: 'var(--color-primary)' }}
                      >
                        Xem lại
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </main>
    );
  }

  /* ========================================================================
     LIVE MOCK EXAM & POST-SUBMIT REVIEW WORKSPACE
     ======================================================================== */
  const getNavState = (q: ExamQuestion): {
    status: NavQuestionState;
    answerPreview?: string;
    flagged: boolean;
  } => {
    const ans = answers[q.id] ?? '';
    let status: NavQuestionState = 'unanswered';
    if (submittedRecord && isGradableQuestion(q)) {
      status = isAnswerCorrect(q, ans) ? 'correct' : 'incorrect';
    } else if (ans.trim()) {
      status = 'answered';
    }
    return { status, answerPreview: ans.trim(), flagged: Boolean(flagged[q.id]) };
  };

  return (
    <div className="min-h-screen pb-14">
      {/* Sleek Distraction-Free Mock Exam Header */}
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: isDark
            ? 'rgba(17, 26, 44, 0.94)'
            : 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-6">
          <div className="flex items-center gap-2">
            {submittedRecord ? (
              <button
                type="button"
                onClick={() => setReviewingPaper(false)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors hover:bg-[var(--color-muted)] sm:text-sm"
                style={{ color: 'var(--color-primary)' }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Bảng điểm ({submittedRecord.percentage}%)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setExitConfirmOpen(true)}
                aria-label="Thoát phòng thi thử"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--color-muted)] sm:text-sm"
                style={{ color: 'var(--color-foreground)' }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Thoát</span>
              </button>
            )}

            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold sm:text-sm">
                {test.title} • {paper.title_vi}
              </div>
              <div
                className="text-[11px] tabular-nums"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                {submittedRecord
                  ? 'Xem lại đáp án sau khi nộp'
                  : `Đã làm ${answeredCount}/${allPaperQuestions.length} câu`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {!submittedRecord ? (
              <div
                role="timer"
                aria-label={`Thời gian còn lại ${formatCountdown(remainingSeconds)}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-sm font-extrabold tabular-nums sm:text-base"
                style={{
                  fontFamily: 'var(--font-mono)',
                  borderColor: isRedUrgent
                    ? 'var(--color-destructive)'
                    : isAmberWarning
                      ? 'var(--color-warning)'
                      : 'var(--color-border)',
                  backgroundColor: isRedUrgent
                    ? 'var(--color-destructive-surface)'
                    : isAmberWarning
                      ? 'var(--color-warning-surface)'
                      : 'var(--color-muted)',
                  color: isRedUrgent
                    ? 'var(--color-destructive-ink)'
                    : isAmberWarning
                      ? 'var(--color-warning-ink)'
                      : 'var(--color-foreground)',
                }}
              >
                {isRedUrgent ? (
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{formatCountdown(remainingSeconds)}</span>
              </div>
            ) : null}

            {activePartImages.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setImageModalIndex(0);
                  setImageModalOpen(true);
                }}
                aria-label="Xem ảnh đề gốc"
                className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 transition-colors hover:bg-[var(--color-muted)]"
                style={{ color: 'var(--color-foreground)' }}
              >
                <FileImage className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline text-xs font-semibold">Ảnh đề</span>
              </button>
            ) : null}

            {/* Collapsible OMR sidebar toggle on xl+ desktop */}
            <button
              type="button"
              onClick={() => setDesktopNavOpen((v) => !v)}
              aria-pressed={desktopNavOpen}
              aria-label={desktopNavOpen ? 'Ẩn phiếu OMR bên phải' : 'Hiện phiếu OMR bên phải'}
              title={desktopNavOpen ? 'Thu gọn phiếu OMR' : 'Mở phiếu OMR'}
              className="hidden h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)] xl:inline-flex"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              {desktopNavOpen ? (
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở phiếu câu hỏi OMR"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)] xl:hidden"
              style={{ color: 'var(--color-foreground)' }}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label="Đổi giao diện sáng tối"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
              style={{ color: 'var(--color-muted-foreground)' }}
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {!submittedRecord ? (
              <button
                type="button"
                onClick={() => setSubmitConfirmOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-on-primary)',
                }}
              >
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Nộp bài</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Clean Part Tabs Strip */}
        <div
          className="border-t px-3 py-1.5 sm:px-6"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-background)',
          }}
        >
          <div
            role="tablist"
            aria-label="Chuyển giữa các phần trong đề thi"
            className="snap-x-strip mx-auto flex max-w-[1440px] gap-1.5 overflow-x-auto pb-0.5"
          >
            {paper.parts.map((p) => {
              const active = p.id === activePart.id;
              const pAnswered = p.questions.filter((q) => (answers[q.id] ?? '').trim()).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCurrentPartId(p.id);
                    setActiveQuestionId(p.questions[0]?.id ?? null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--color-primary)' : 'transparent',
                    color: active ? 'var(--color-on-primary)' : 'var(--color-muted-foreground)',
                  }}
                >
                  <span>{p.part_label}</span>
                  <span
                    className="rounded px-1.5 py-0.5 text-[11px] tabular-nums"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: active
                        ? 'rgba(255,255,255,0.22)'
                        : 'var(--color-muted)',
                      color: active ? 'var(--color-on-primary)' : 'var(--color-muted-foreground)',
                    }}
                  >
                    {pAnswered}/{p.questions.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Spacious Exam Canvas + Sleek Collapsible OMR Sidebar */}
      <main
        id="main-content"
        className="mx-auto flex max-w-[1440px] flex-col gap-6 px-3 py-5 sm:px-6 lg:flex-row lg:items-start"
      >
        <div className="min-w-0 flex-1">
          <div className="ket-paper-sheet mx-auto max-w-[1200px] rounded-2xl p-5 sm:p-7">
            <ExamPaperHeader
              test={test}
              paper={paper}
              part={activePart}
              showFullPaperBanner={activePart.id === paper.parts[0]?.id}
            />

            <ListeningNoticeBar paper={paper} part={activePart} />

            {activePart.example ? <ExampleOmrBlock example={activePart.example} /> : null}

            <PartRendererSwitch
              part={activePart}
              mode={submittedRecord ? 'mock_review' : 'mock'}
              activeQuestionId={activeQuestionId}
              onFocusQuestion={setActiveQuestionId}
              getAnswer={(qId) => answers[qId] ?? ''}
              isChecked={() => Boolean(submittedRecord)}
              isCorrect={(qId) => {
                const q = allPaperQuestions.find((item) => item.id === qId);
                return q ? isAnswerCorrect(q, answers[qId] ?? '') : false;
              }}
              isFlagged={(qId) => Boolean(flagged[qId])}
              isHintOpen={() => false}
              onChangeAnswer={handleChangeAnswer}
              onToggleFlag={handleToggleFlag}
              onToggleHint={() => {}}
              onOpenImageForQuestion={(q) => {
                const idx = activePartImages.findIndex((img) => img.filename === q.source_image);
                setImageModalIndex(idx >= 0 ? idx : 0);
                setImageModalOpen(true);
              }}
              writingChecks={state.writingChecks}
              onToggleWritingCheck={toggleWritingCheck}
            />

            <footer
              className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
              style={{ borderColor: 'var(--paper-rule)' }}
            >
              {(() => {
                const idx = paper.parts.findIndex((p) => p.id === activePart.id);
                const prevPart = idx > 0 ? paper.parts[idx - 1] : null;
                const nextPart = idx < paper.parts.length - 1 ? paper.parts[idx + 1] : null;
                return (
                  <>
                    <div>
                      {prevPart ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentPartId(prevPart.id);
                            setActiveQuestionId(prevPart.questions[0]?.id ?? null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors hover:bg-[var(--color-muted)]"
                          style={{ borderColor: 'var(--color-border)' }}
                        >
                          ← {prevPart.part_label}
                        </button>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {nextPart ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentPartId(nextPart.id);
                            setActiveQuestionId(nextPart.questions[0]?.id ?? null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-opacity hover:opacity-90"
                          style={{
                            backgroundColor: 'var(--color-primary)',
                            color: 'var(--color-on-primary)',
                          }}
                        >
                          Tiếp sang {nextPart.part_label} →
                        </button>
                      ) : !submittedRecord ? (
                        <button
                          type="button"
                          onClick={() => setSubmitConfirmOpen(true)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-sm font-bold transition-opacity hover:opacity-90"
                          style={{
                            backgroundColor: 'var(--color-primary)',
                            color: 'var(--color-on-primary)',
                          }}
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Nộp bài thi</span>
                        </button>
                      ) : null}
                    </div>
                  </>
                );
              })()}
            </footer>
          </div>
        </div>

        <QuestionNavigator
          groups={paper.parts.map((p) => ({ part: p, questions: p.questions }))}
          currentQuestionId={activeQuestionId}
          getQuestionState={getNavState}
          onSelectQuestion={scrollToPartQuestion}
          desktopVisible={desktopNavOpen}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          title="Phiếu OMR toàn đề"
        />
      </main>

      <ConfirmDialog
        open={submitConfirmOpen}
        title="Xác nhận nộp bài thi thử?"
        description={
          <div className="space-y-2">
            <p>
              Bạn đã trả lời{' '}
              <strong style={{ color: 'var(--color-foreground)' }}>
                {answeredCount}/{allPaperQuestions.length}
              </strong>{' '}
              câu hỏi.
            </p>
            {unansweredCount > 0 ? (
              <p style={{ color: 'var(--color-warning-ink)' }}>
                Còn <strong>{unansweredCount} câu chưa trả lời</strong>.
              </p>
            ) : null}
            {flaggedCount > 0 ? (
              <p>
                Bạn đang đánh dấu xem lại <strong>{flaggedCount} câu</strong>.
              </p>
            ) : null}
            <p>Sau khi nộp bài, hệ thống sẽ chấm điểm tự động, xếp loại Band KET và mở lời giải chi tiết.</p>
          </div>
        }
        confirmLabel="Nộp bài & Chấm điểm"
        cancelLabel="Tiếp tục làm bài"
        onConfirm={() =>
          handleFinalizeSubmit(Math.max(0, initialDurationSec - remainingSeconds))
        }
        onCancel={() => setSubmitConfirmOpen(false)}
      />

      <ConfirmDialog
        open={exitConfirmOpen}
        title="Rời khỏi phòng thi thử?"
        description="Tiến độ bài thi hiện tại đã được tự động lưu tạm. Bạn có thể quay lại thi tiếp sau bất cứ lúc nào."
        confirmLabel="Về Kho đề (Lưu tạm)"
        cancelLabel="Ở lại làm bài"
        onConfirm={() => {
          setExitConfirmOpen(false);
          navigate('/');
        }}
        onCancel={() => setExitConfirmOpen(false)}
      />

      <OriginalImageModal
        open={imageModalOpen}
        images={activePartImages}
        initialIndex={imageModalIndex}
        onClose={() => setImageModalOpen(false)}
      />
    </div>
  );
};
