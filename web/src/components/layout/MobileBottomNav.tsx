import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BookOpenText,
  Clock,
  Flag,
  Headphones,
  Home,
  Play,
  Timer,
  X,
} from 'lucide-react';
import { examMaster, getAllQuestions } from '../../data/examLoader';
import { useProgress } from '../../store/progressStore';

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { state } = useProgress();
  const [mockSheetOpen, setMockSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const isMockRoute = location.pathname.startsWith('/mock/');

  const reviewCount = useMemo(() => {
    const allQ = getAllQuestions();
    let count = 0;
    for (const { question } of allQ) {
      const attempt = state.attempts[question.id];
      const isFlagged = Boolean(state.flags[question.id]);
      const isActiveMistake =
        Boolean(attempt?.checked && !attempt.isCorrect && !attempt.masteredMistake) ||
        Boolean(attempt?.everWrong && !attempt.isCorrect && !attempt.masteredMistake);
      if (isFlagged || isActiveMistake) count += 1;
    }
    return count;
  }, [state.attempts, state.flags]);

  useEffect(() => {
    if (!mockSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMockSheetOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mockSheetOpen]);

  // Never show mobile bottom nav inside an active mock exam
  if (isMockRoute) return null;

  const isDark = state.preferences.theme === 'dark';
  const isHome = location.pathname === '/' || location.pathname.startsWith('/practice/');
  const isFull = location.pathname === '/full';
  const isReview = location.pathname === '/review';

  return (
    <>
      <nav
        aria-label="Điều hướng nhanh trên điện thoại"
        className="safe-pb fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md md:hidden"
        style={{
          backgroundColor: isDark
            ? 'rgba(17, 26, 44, 0.96)'
            : 'rgba(255, 255, 255, 0.96)',
          borderColor: 'var(--color-border)',
          boxShadow: '0 -4px 16px rgba(15, 23, 42, 0.08)',
        }}
      >
        <div className="grid grid-cols-4">
          <Link
            to="/"
            aria-current={isHome ? 'page' : undefined}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold no-underline transition-colors"
            style={{
              color: isHome ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
            }}
          >
            <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Kho đề</span>
          </Link>

          <Link
            to="/full"
            aria-current={isFull ? 'page' : undefined}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold no-underline transition-colors"
            style={{
              color: isFull ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
            }}
          >
            <BookOpenText className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Full Đề</span>
          </Link>

          <Link
            to="/review"
            aria-current={isReview ? 'page' : undefined}
            className="relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold no-underline transition-colors"
            style={{
              color: isReview ? 'var(--color-warning-ink)' : 'var(--color-muted-foreground)',
            }}
          >
            <span className="relative inline-flex">
              <Flag className="h-5 w-5 shrink-0" aria-hidden="true" />
              {reviewCount > 0 ? (
                <span
                  className="absolute -right-2.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums leading-4"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-warning)',
                    color: '#FFFFFF',
                  }}
                >
                  {reviewCount > 99 ? '99+' : reviewCount}
                </span>
              ) : null}
            </span>
            <span className="truncate">Ôn sai</span>
          </Link>

          <button
            type="button"
            onClick={() => setMockSheetOpen(true)}
            aria-expanded={mockSheetOpen}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors"
            style={{
              color: mockSheetOpen
                ? 'var(--color-primary)'
                : 'var(--color-muted-foreground)',
            }}
          >
            <Timer className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Thi thử</span>
          </button>
        </div>
      </nav>

      {/* Quick Mock Exam Selector Bottom Sheet */}
      {mockSheetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 md:hidden"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMockSheetOpen(false);
          }}
        >
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-mock-sheet-title"
            className="safe-pb w-full max-h-[82vh] overflow-y-auto rounded-t-2xl border-t p-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--color-card)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-card-foreground)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 id="mobile-mock-sheet-title" className="text-base font-extrabold">
                  Chọn đề Thi thử bấm giờ
                </h2>
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                  Mô phỏng phòng thi thật Cambridge KET kèm phiếu OMR
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMockSheetOpen(false)}
                aria-label="Đóng bảng chọn đề thi thử"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--color-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5 pb-2">
              {examMaster.tests.map((test) =>
                test.papers.map((paper) => {
                  const isListening = paper.paper_type === 'listening';
                  const hasResume = Boolean(state.activeMockSessions[paper.id]);
                  const qCount = paper.parts.reduce((s, p) => s + p.questions.length, 0);

                  return (
                    <button
                      key={paper.id}
                      type="button"
                      onClick={() => {
                        setMockSheetOpen(false);
                        navigate(`/mock/${test.id}/${paper.id}`);
                      }}
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors"
                      style={{
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-background)',
                        color: 'var(--color-foreground)',
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3">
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
                          <div className="truncate text-sm font-bold">
                            {test.title} · {isListening ? 'Listening' : 'Reading & Writing'}
                          </div>
                          <div
                            className="flex items-center gap-2 text-xs tabular-nums"
                            style={{ color: 'var(--color-muted-foreground)' }}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {paper.duration_minutes}p
                            </span>
                            <span>·</span>
                            <span>{qCount} câu</span>
                            {hasResume ? (
                              <span
                                className="font-bold"
                                style={{ color: 'var(--color-primary)' }}
                              >
                                · Đang làm dở
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <Play
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--color-primary)' }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};
