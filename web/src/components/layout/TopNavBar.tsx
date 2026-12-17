import React, { useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpenCheck,
  BookOpenText,
  Database,
  Download,
  Flag,
  Home,
  Keyboard,
  Moon,
  RotateCcw,
  Sun,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { getAllQuestions } from '../../data/examLoader';
import { useProgress } from '../../store/progressStore';
import { ConfirmDialog } from '../exam/ConfirmDialog';

interface TopNavBarProps {
  onOpenShortcuts: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ onOpenShortcuts }) => {
  const {
    state,
    toggleTheme,
    toggleFontSize,
    exportProgressJson,
    importProgressJson,
    resetAllProgress,
  } = useProgress();
  const location = useLocation();
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ontadr-tien-do-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportFeedback({ type: 'success', message: 'Đã xuất tệp tiến độ thành công.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importProgressJson(String(reader.result ?? ''));
      if (res.ok) {
        setImportFeedback({ type: 'success', message: 'Đã nhập tiến độ học tập thành công.' });
      } else {
        setImportFeedback({
          type: 'error',
          message: res.error ?? 'Tệp không hợp lệ.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const isDark = state.preferences.theme === 'dark';
  const isLargeFont = state.preferences.fontSize === 'large';

  return (
    <>
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          height: 'var(--header-height)',
          backgroundColor: isDark
            ? 'rgba(17, 26, 44, 0.92)'
            : 'rgba(255, 255, 255, 0.92)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Clean Brand Mark */}
          <Link
            to="/"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg pr-2 no-underline"
            style={{ color: 'var(--color-foreground)' }}
          >
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight sm:text-base">
                  Ôn Thi Tiếng Anh Đầu Ra
                </span>
                <span
                  className="hidden rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide sm:inline-block"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-muted)',
                    color: 'var(--color-muted-foreground)',
                  }}
                >
                  KET A2
                </span>
              </div>
            </div>
          </Link>

          {/* Right: Desktop Primary Nav Tabs (hidden < md, moved to MobileBottomNav) + Clean Utility Icons */}
          <nav aria-label="Điều hướng chính" className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/"
              aria-label="Kho đề"
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold no-underline transition-colors md:inline-flex"
              style={{
                backgroundColor:
                  location.pathname === '/' ? 'var(--color-muted)' : 'transparent',
                color:
                  location.pathname === '/'
                    ? 'var(--color-primary)'
                    : 'var(--color-muted-foreground)',
              }}
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kho đề</span>
            </Link>

            <Link
              to="/full"
              aria-label="Menu Full Đề"
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold no-underline transition-colors md:inline-flex"
              style={{
                backgroundColor:
                  location.pathname === '/full'
                    ? 'var(--color-info-surface)'
                    : 'transparent',
                color:
                  location.pathname === '/full'
                    ? 'var(--color-info-ink)'
                    : 'var(--color-muted-foreground)',
              }}
            >
              <BookOpenText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Menu Full Đề</span>
            </Link>

            <Link
              to="/review"
              aria-label="Ôn sai và đánh dấu"
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold no-underline transition-colors md:inline-flex"
              style={{
                backgroundColor:
                  location.pathname === '/review'
                    ? 'var(--color-warning-surface)'
                    : 'transparent',
                color:
                  location.pathname === '/review'
                    ? 'var(--color-warning-ink)'
                    : 'var(--color-muted-foreground)',
              }}
            >
              <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ôn sai & Đánh dấu</span>
              {reviewCount > 0 ? (
                <span
                  className="inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-warning-surface)',
                    color: 'var(--color-warning-ink)',
                  }}
                >
                  {reviewCount}
                </span>
              ) : null}
            </Link>

            <span
              className="mx-0.5 hidden h-5 w-px md:block"
              style={{ backgroundColor: 'var(--color-border)' }}
              aria-hidden="true"
            />

            {/* Clean Borderless Utility Icon Group (Spacious on 360px phones!) */}
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={toggleFontSize}
                aria-pressed={isLargeFont}
                aria-label={
                  isLargeFont ? 'Chuyển cỡ chữ đọc bình thường' : 'Phóng to cỡ chữ đọc'
                }
                title={isLargeFont ? 'Cỡ chữ lớn' : 'Cỡ chữ chuẩn'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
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
                aria-label={
                  isDark
                    ? 'Chuyển sang giao diện sáng'
                    : 'Chuyển sang giao diện tối'
                }
                title={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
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
                className="hidden h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)] md:inline-flex"
                style={{ color: 'var(--color-muted-foreground)' }}
              >
                <Keyboard className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setDataMenuOpen((v) => !v);
                    setImportFeedback(null);
                  }}
                  aria-expanded={dataMenuOpen}
                  aria-label="Sao lưu và quản lý dữ liệu tiến độ"
                  title="Xuất / Nhập / Đặt lại tiến độ"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-muted)]"
                  style={{
                    backgroundColor: dataMenuOpen ? 'var(--color-muted)' : 'transparent',
                    color: dataMenuOpen
                      ? 'var(--color-primary)'
                      : 'var(--color-muted-foreground)',
                  }}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                </button>

                {dataMenuOpen ? (
                  <div
                    className="absolute right-0 mt-2 w-72 rounded-xl border p-4 shadow-lg"
                    style={{
                      zIndex: 50,
                      backgroundColor: 'var(--color-card)',
                      borderColor: 'var(--color-border-strong)',
                      color: 'var(--color-card-foreground)',
                    }}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold">Quản lý tiến độ học</h3>
                      <button
                        type="button"
                        onClick={() => setDataMenuOpen(false)}
                        aria-label="Đóng bảng dữ liệu"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--color-muted)]"
                        style={{ color: 'var(--color-muted-foreground)' }}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p
                      className="mb-3 text-xs leading-relaxed"
                      style={{ color: 'var(--color-muted-foreground)' }}
                    >
                      Tiến độ tự lưu trên trình duyệt (
                      <code style={{ fontFamily: 'var(--font-mono)' }}>ontadr_state_v1</code>).
                    </p>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors hover:bg-[var(--color-muted)]"
                        style={{
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-foreground)',
                        }}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Xuất tiến độ (.json)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors hover:bg-[var(--color-muted)]"
                        style={{
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-foreground)',
                        }}
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>Nhập tiến độ (.json)</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleFileChange}
                        className="sr-only"
                        aria-label="Chọn tệp JSON tiến độ"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setDataMenuOpen(false);
                          setConfirmResetOpen(true);
                        }}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: 'var(--color-destructive-surface)',
                          color: 'var(--color-destructive-ink)',
                        }}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Đặt lại toàn bộ tiến độ</span>
                      </button>
                    </div>

                    {importFeedback ? (
                      <p
                        role="status"
                        className="mt-3 rounded-lg px-3 py-2 text-xs font-medium"
                        style={{
                          backgroundColor:
                            importFeedback.type === 'success'
                              ? 'var(--color-success-surface)'
                              : 'var(--color-destructive-surface)',
                          color:
                            importFeedback.type === 'success'
                              ? 'var(--color-success-ink)'
                              : 'var(--color-destructive-ink)',
                        }}
                      >
                        {importFeedback.message}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </nav>
        </div>
      </header>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Đặt lại toàn bộ tiến độ học tập?"
        description="Tất cả câu trả lời đã lưu, danh sách câu sai, đánh dấu, bản nháp Part 9 và lịch sử thi thử sẽ bị xóa khỏi trình duyệt này. Bạn nên xuất bản sao lưu (.json) trước nếu cần."
        confirmLabel="Xác nhận đặt lại"
        cancelLabel="Hủy bỏ"
        tone="destructive"
        onConfirm={() => {
          resetAllProgress();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
};
