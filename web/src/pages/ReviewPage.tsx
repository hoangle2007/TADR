import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  FileImage,
  Flag,
  PenTool,
  XCircle,
} from 'lucide-react';
import { examMaster, getAllQuestions } from '../data/examLoader';
import { useProgress } from '../store/progressStore';
import { isAnswerCorrect, isGradableQuestion } from '../utils/grading';
import { renderInlineRichText } from '../utils/richText';
import { ExplanationDrawer } from '../components/exam/ExplanationDrawer';
import {
  OriginalImageModal,
  type OriginalImageEntry,
} from '../components/exam/OriginalImageModal';
import type { FlatQuestionContext, PaperType } from '../types/exam';

type ReviewTab = 'all' | 'mistakes' | 'flagged' | 'disagreements';

export const ReviewPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as ReviewTab | null) ?? 'all';
  const [activeTab, setActiveTab] = useState<ReviewTab>(
    ['all', 'mistakes', 'flagged', 'disagreements'].includes(initialTab) ? initialTab : 'all'
  );
  const [testFilter, setTestFilter] = useState<string>('all');
  const [paperFilter, setPaperFilter] = useState<'all' | PaperType>('all');
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [checkedLocal, setCheckedLocal] = useState<Record<string, boolean>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [modalImages, setModalImages] = useState<OriginalImageEntry[]>([]);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  const { state, setAnswer, toggleFlag, markMastered } = useProgress();
  const allQuestions = useMemo(() => getAllQuestions(), []);

  const categorized = useMemo(() => {
    const mistakes: FlatQuestionContext[] = [];
    const flagged: FlatQuestionContext[] = [];
    const disagreements: FlatQuestionContext[] = [];
    const combinedSet = new Set<string>();
    const combined: FlatQuestionContext[] = [];

    for (const item of allQuestions) {
      const q = item.question;
      const attempt = state.attempts[q.id];
      const isFlag = Boolean(state.flags[q.id]);
      const isMistake =
        isGradableQuestion(q) &&
        Boolean(attempt) &&
        !attempt.masteredMistake &&
        ((attempt.checked && !attempt.isCorrect) || (attempt.everWrong && !attempt.isCorrect));
      const isDisagree = Boolean(q.marked_in_image && q.marked_matches_key === false);

      if (isMistake) mistakes.push(item);
      if (isFlag) flagged.push(item);
      if (isDisagree) disagreements.push(item);

      if ((isMistake || isFlag) && !combinedSet.has(q.id)) {
        combinedSet.add(q.id);
        combined.push(item);
      }
    }

    return { combined, mistakes, flagged, disagreements };
  }, [allQuestions, state.attempts, state.flags]);

  const activeList = useMemo(() => {
    const base =
      activeTab === 'mistakes'
        ? categorized.mistakes
        : activeTab === 'flagged'
          ? categorized.flagged
          : activeTab === 'disagreements'
            ? categorized.disagreements
            : categorized.combined;

    return base.filter(({ test, paper }) => {
      if (testFilter !== 'all' && test.id !== testFilter) return false;
      if (paperFilter !== 'all' && paper.paper_type !== paperFilter) return false;
      return true;
    });
  }, [activeTab, categorized, testFilter, paperFilter]);

  const handleOpenImage = (item: FlatQuestionContext) => {
    if (!item.question.source_image) return;
    setModalImages([
      {
        filename: item.question.source_image,
        pageNumber: item.question.page_number,
        caption: `${item.test.title} • ${item.part.part_label} • Câu ${item.question.original_number}`,
        defaultRotationDeg:
          item.question.default_rotation_deg ??
          item.part.image_rotations?.[item.question.source_image] ??
          item.part.default_rotation_deg,
      },
    ]);
    setModalOpen(true);
  };

  return (
    <main id="main-content" className="mx-auto max-w-[1040px] px-4 py-5 pb-24 sm:px-6 md:py-6 md:pb-12 space-y-6">
      {/* Slim Editorial Header */}
      <section
        className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">
            Ôn Tập Câu Sai & Đánh Dấu
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Luyện lại các câu làm sai, câu gắn cờ và đối chiếu câu có vết khoanh trong ảnh khác đáp án chuẩn.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-semibold no-underline transition-colors hover:bg-[var(--color-muted)]"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-card)',
            color: 'var(--color-foreground)',
          }}
        >
          <span>Quay về Kho đề</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Clean Segmented Tabs + Dropdown Filters */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Lọc danh sách ôn tập"
          className="inline-flex flex-wrap gap-1 rounded-xl p-1"
          style={{ backgroundColor: 'var(--color-muted)' }}
        >
          {(
            [
              { id: 'all', label: `Cần ôn (${categorized.combined.length})` },
              { id: 'mistakes', label: `Câu sai (${categorized.mistakes.length})` },
              { id: 'flagged', label: `Đánh dấu (${categorized.flagged.length})` },
              {
                id: 'disagreements',
                label: `Ảnh gốc khác đáp án (${categorized.disagreements.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="min-h-[44px] rounded-lg px-3.5 text-xs font-semibold transition-all sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--color-card)' : 'transparent',
                  color: active ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
                  boxShadow: active ? 'var(--shadow-sm)' : 'none',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="review-test-filter" className="sr-only">
            Lọc theo Test
          </label>
          <select
            id="review-test-filter"
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className="min-h-[44px] flex-1 rounded-xl border px-3 text-base font-medium sm:flex-none sm:text-sm"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <option value="all">Tất cả Test</option>
            {examMaster.tests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <label htmlFor="review-paper-filter" className="sr-only">
            Lọc theo Paper
          </label>
          <select
            id="review-paper-filter"
            value={paperFilter}
            onChange={(e) => setPaperFilter(e.target.value as 'all' | PaperType)}
            className="min-h-[44px] flex-1 rounded-xl border px-3 text-base font-medium sm:flex-none sm:text-sm"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-foreground)',
            }}
          >
            <option value="all">Mọi bài thi</option>
            <option value="reading_writing">Paper 1: Đọc & Viết</option>
            <option value="listening">Paper 2: Nghe hiểu</option>
          </select>
        </div>
      </section>

      {/* Queue List */}
      {activeList.length === 0 ? (
        <section
          className="rounded-2xl border p-12 text-center"
          style={{
            backgroundColor: 'var(--color-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          <CheckCircle2
            className="mx-auto h-10 w-10"
            style={{ color: 'var(--color-success)' }}
            aria-hidden="true"
          />
          <h2 className="mt-3 text-lg font-bold">Danh sách hiện đang trống</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            {activeTab === 'disagreements'
              ? 'Không có câu nào bị lệch giữa vết khoanh trong ảnh và đáp án chuẩn theo bộ lọc này.'
              : 'Tuyệt vời! Bạn chưa có câu sai hoặc câu đánh dấu nào cần xử lý trong mục này.'}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold no-underline"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-on-primary)',
            }}
          >
            <span>Tiếp tục luyện tập ở Kho đề</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <section aria-label="Danh sách câu hỏi cần ôn" className="space-y-4">
          {activeList.map((item) => {
            const { test, paper, part, question } = item;
            const currentAns = draftAnswers[question.id] ?? '';
            const isLocalChecked = Boolean(checkedLocal[question.id]);
            const localCorrect = isLocalChecked && isAnswerCorrect(question, currentAns);
            const isFlagged = Boolean(state.flags[question.id]);
            const prevAttempt = state.attempts[question.id];
            const photoDisagrees =
              Boolean(question.marked_in_image) && question.marked_matches_key === false;
            const hasOptions = question.options.length > 0;

            return (
              <article
                key={question.id}
                className="rounded-2xl border p-5 sm:p-6 space-y-4"
                style={{
                  backgroundColor: 'var(--color-card)',
                  borderColor: isLocalChecked
                    ? localCorrect
                      ? 'var(--color-success)'
                      : 'var(--color-destructive)'
                    : 'var(--color-border)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ket-num-box">{question.original_number}</span>
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      {test.title} • {paper.paper_type === 'listening' ? 'Nghe' : 'Đọc-Viết'} •{' '}
                      {part.part_label} ({part.title_vi})
                    </span>
                    {photoDisagrees ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: 'var(--color-warning-surface)',
                          color: 'var(--color-warning-ink)',
                        }}
                      >
                        <PenTool className="h-3 w-3" aria-hidden="true" />
                        Ảnh gốc khác đáp án
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleFlag(question.id)}
                      aria-pressed={isFlagged}
                      aria-label={isFlagged ? 'Bỏ đánh dấu câu này' : 'Đánh dấu câu này'}
                      title={isFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu'}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
                      style={{
                        backgroundColor: isFlagged
                          ? 'var(--color-warning-surface)'
                          : 'transparent',
                        color: isFlagged
                          ? 'var(--color-warning-ink)'
                          : 'var(--color-muted-foreground)',
                      }}
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {question.source_image ? (
                      <button
                        type="button"
                        onClick={() => handleOpenImage(item)}
                        aria-label={`Xem ảnh đề gốc câu ${question.original_number}`}
                        title="Xem ảnh đề gốc"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        <FileImage className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}

                    <Link
                      to={`/practice/${test.id}/${part.id}`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-xs font-bold no-underline transition-colors hover:bg-[var(--color-muted)]"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      <span>Mở cả phần</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div
                  className="text-base font-medium leading-relaxed sm:text-[17px]"
                  style={{ color: 'var(--paper-ink)' }}
                >
                  {renderInlineRichText(question.prompt)}
                  {prevAttempt?.answer && !isLocalChecked ? (
                    <p className="mt-1.5 text-xs" style={{ color: 'var(--color-destructive)' }}>
                      Lần trước bạn chọn:{' '}
                      <strong style={{ fontFamily: 'var(--font-mono)' }}>
                        {prevAttempt.answer}
                      </strong>
                    </p>
                  ) : null}
                </div>

                {hasOptions ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {question.options.map((opt) => {
                      const keyUpper = opt.key.toUpperCase();
                      const selected = currentAns.toUpperCase() === keyUpper;
                      const isRight =
                        isLocalChecked &&
                        keyUpper === question.correct_answer.trim().toUpperCase();
                      const isWrongPick = isLocalChecked && selected && !localCorrect;

                      let bg = 'var(--color-background)';
                      let fg = 'var(--color-foreground)';
                      let border = 'var(--color-border)';

                      if (isRight) {
                        bg = 'var(--color-success-surface)';
                        fg = 'var(--color-success-ink)';
                        border = 'var(--color-success)';
                      } else if (isWrongPick) {
                        bg = 'var(--color-destructive-surface)';
                        fg = 'var(--color-destructive-ink)';
                        border = 'var(--color-destructive)';
                      } else if (selected) {
                        bg = 'var(--color-info-surface)';
                        fg = 'var(--color-info-ink)';
                        border = 'var(--color-primary)';
                      }

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setDraftAnswers((prev) => ({ ...prev, [question.id]: keyUpper }));
                            setCheckedLocal((prev) => ({ ...prev, [question.id]: true }));
                            setAnswer(question, keyUpper, true);
                          }}
                          className="flex min-h-[48px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors"
                          style={{ backgroundColor: bg, color: fg, borderColor: border }}
                        >
                          <span
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-extrabold"
                            style={{
                              fontFamily: 'var(--font-mono)',
                              backgroundColor: selected
                                ? 'var(--color-primary)'
                                : 'var(--ket-badge-bg)',
                              color: selected
                                ? 'var(--color-on-primary)'
                                : 'var(--ket-badge-ink)',
                            }}
                          >
                            {opt.key}
                          </span>
                          <span className="flex-1">{renderInlineRichText(opt.text)}</span>
                          {isRight ? (
                            <CheckCircle2
                              className="h-5 w-5 shrink-0"
                              style={{ color: 'var(--color-success)' }}
                              aria-hidden="true"
                            />
                          ) : isWrongPick ? (
                            <XCircle
                              className="h-5 w-5 shrink-0"
                              style={{ color: 'var(--color-destructive)' }}
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : question.type !== 'writing' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Nhập lại đáp án cho câu ${question.original_number}`}
                      value={currentAns}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setCheckedLocal((prev) => ({ ...prev, [question.id]: true }));
                          setAnswer(question, currentAns, true);
                        }
                      }}
                      placeholder="Nhập lại đáp án..."
                      className="min-h-[46px] flex-1 max-w-sm rounded-xl border px-3.5 text-base font-semibold"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        backgroundColor: 'var(--notice-bg)',
                        borderColor: 'var(--color-border-strong)',
                        color: 'var(--paper-ink)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCheckedLocal((prev) => ({ ...prev, [question.id]: true }));
                        setAnswer(question, currentAns, true);
                      }}
                      className="inline-flex min-h-[46px] items-center rounded-xl px-4 text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--color-primary)',
                        color: 'var(--color-on-primary)',
                      }}
                    >
                      Kiểm tra lại
                    </button>
                  </div>
                ) : (
                  <div
                    className="flex items-center gap-2 rounded-xl p-3 text-xs"
                    style={{
                      backgroundColor: 'var(--color-muted)',
                      color: 'var(--color-muted-foreground)',
                    }}
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Câu viết tự luận — bấm "Mở cả phần" để luyện viết với bộ đếm 25–35 từ.</span>
                  </div>
                )}

                <ExplanationDrawer
                  question={question}
                  userAnswer={currentAns}
                  checked={isLocalChecked}
                  isCorrect={localCorrect}
                  hintOpen={Boolean(hintsOpen[question.id])}
                  onToggleHint={() =>
                    setHintsOpen((prev) => ({ ...prev, [question.id]: !prev[question.id] }))
                  }
                  hideAnswerUntilChecked={activeTab !== 'disagreements'}
                />

                {activeTab !== 'disagreements' ? (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => markMastered(question.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--color-success-surface)',
                        color: 'var(--color-success-ink)',
                      }}
                    >
                      <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Đánh dấu đã thuộc</span>
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </section>
      )}

      <OriginalImageModal
        open={modalOpen}
        images={modalImages}
        onClose={() => setModalOpen(false)}
      />
    </main>
  );
};
