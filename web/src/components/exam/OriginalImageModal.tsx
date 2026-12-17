import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileImage,
  Info,
  Maximize2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getDefaultImageRotation, resolveImageUrl } from '../../data/examLoader';

export interface OriginalImageEntry {
  filename: string;
  pageNumber?: number | null;
  caption?: string;
  defaultRotationDeg?: number | null;
}

export interface OriginalImageModalProps {
  open: boolean;
  images: OriginalImageEntry[];
  initialIndex?: number;
  onClose: () => void;
}

const ZOOM_STEPS = [100, 125, 150, 175, 200] as const;

export const OriginalImageModal: React.FC<OriginalImageModalProps> = ({
  open,
  images,
  initialIndex = 0,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [fitWidth, setFitWidth] = useState<boolean>(true);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [showCaption, setShowCaption] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const currentImage = images[activeIndex] ?? images[0];

  useEffect(() => {
    if (!open) return;
    const clampedIdx = Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1));
    setActiveIndex(clampedIdx);
    const img = images[clampedIdx];
    setRotationDeg(img ? getDefaultImageRotation(img.filename, img.defaultRotationDeg) : 0);
    setZoomPercent(100);
    setFitWidth(true);
    setImgError(false);
  }, [open, initialIndex, images]);

  useEffect(() => {
    if (!open || !currentImage) return;
    setRotationDeg(
      getDefaultImageRotation(currentImage.filename, currentImage.defaultRotationDeg)
    );
    setImgError(false);
  }, [activeIndex, open, currentImage]);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;

    const node = modalRef.current;
    const getFocusables = () =>
      node?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
      );

    getFocusables()?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getFocusables();
        if (focusables && focusables.length > 0) {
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
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open || !currentImage) return null;

  const isSideways = rotationDeg % 180 !== 0;

  const handleZoomIn = () => {
    setFitWidth(false);
    setZoomPercent((prev) => {
      const next = ZOOM_STEPS.find((s) => s > prev);
      return next ?? 200;
    });
  };

  const handleZoomOut = () => {
    setFitWidth(false);
    setZoomPercent((prev) => {
      const lower = [...ZOOM_STEPS].reverse().find((s) => s < prev);
      return lower ?? 100;
    });
  };

  const handleRotateRight = () => setRotationDeg((d) => (d + 90) % 360);
  const handleRotateLeft = () => setRotationDeg((d) => (d + 270) % 360);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/85 p-0 sm:p-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="original-image-modal-title"
        className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-none border-0 shadow-2xl sm:rounded-2xl sm:border"
        style={{
          backgroundColor: 'var(--color-card)',
          color: 'var(--color-card-foreground)',
          borderColor: 'var(--color-border-strong)',
        }}
      >
        {/* Clean Slim Top Bar: Title + Quick Page Selector (when >3 images) + Info + Close */}
        <div
          className="flex items-center justify-between gap-2 border-b px-3 py-2 sm:px-4"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <FileImage
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--color-primary)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 id="original-image-modal-title" className="truncate text-sm font-bold sm:text-base">
                Ảnh đề gốc
                {currentImage.pageNumber ? ` · Tr.${currentImage.pageNumber}` : ''}
              </h2>
              {images.length > 1 ? (
                <p
                  className="text-[11px] tabular-nums"
                  style={{ color: 'var(--color-muted-foreground)' }}
                >
                  Trang {activeIndex + 1}/{images.length}
                  {currentImage.caption ? ` · ${currentImage.caption}` : ''}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {images.length > 3 ? (
              <>
                <label htmlFor="lightbox-page-select" className="sr-only">
                  Chọn trang ảnh đề gốc
                </label>
                <select
                  id="lightbox-page-select"
                  value={activeIndex}
                  onChange={(e) => setActiveIndex(Number(e.target.value))}
                  className="min-h-[44px] max-w-[125px] truncate rounded-lg border px-2 text-base font-semibold sm:max-w-[200px] sm:text-xs"
                  style={{
                    backgroundColor: 'var(--color-background)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  {images.map((img, idx) => (
                    <option key={`${img.filename}-${idx}`} value={idx}>
                      {img.pageNumber ? `Tr.${img.pageNumber}` : `#${idx + 1}`}
                      {img.caption ? ` — ${img.caption}` : ''}
                    </option>
                  ))}
                </select>
              </>
            ) : null}

            <button
              type="button"
              onClick={() => setShowCaption((v) => !v)}
              aria-pressed={showCaption}
              aria-label="Ẩn hoặc hiện ghi chú ảnh đề"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border"
              style={{
                borderColor: showCaption ? 'var(--color-primary)' : 'var(--color-border)',
                color: showCaption ? 'var(--color-primary)' : 'var(--color-muted-foreground)',
              }}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ xem ảnh đề (Esc)"
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Đóng</span>
            </button>
          </div>
        </div>

        {/* Scrollable Touch-Friendly Pan Canvas */}
        <div
          className="relative flex-1 overflow-auto overscroll-contain p-3 sm:p-6"
          style={{ backgroundColor: 'var(--color-background)' }}
        >
          {imgError ? (
            <div
              className="mx-auto max-w-lg rounded-xl border p-6 text-center"
              style={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border-strong)',
              }}
            >
              <p className="font-semibold">Không tìm thấy tệp ảnh đề gốc.</p>
              <p
                className="mt-1 break-all text-xs"
                style={{ color: 'var(--color-muted-foreground)', fontFamily: 'var(--font-mono)' }}
              >
                {resolveImageUrl(currentImage.filename)}
              </p>
            </div>
          ) : (
            <div className="flex min-h-full items-center justify-center">
              <div
                className="inline-flex items-center justify-center transition-transform duration-200"
                style={{
                  width: fitWidth ? '100%' : `${zoomPercent}%`,
                  maxWidth: fitWidth ? '920px' : 'none',
                  padding: isSideways ? '4rem 0' : '0',
                }}
              >
                <img
                  src={resolveImageUrl(currentImage.filename)}
                  alt={`Ảnh đề gốc${currentImage.pageNumber ? ` trang ${currentImage.pageNumber}` : ''}`}
                  loading="lazy"
                  onError={() => setImgError(true)}
                  className="block max-w-full rounded-lg border shadow-md"
                  style={{
                    borderColor: 'var(--color-border-strong)',
                    transform: `rotate(${rotationDeg}deg)`,
                    transformOrigin: 'center center',
                    width: fitWidth ? '100%' : `${zoomPercent}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Optional Metadata & Handwritten Marks Caution Strip */}
        {showCaption ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs sm:px-4"
            style={{
              borderColor: 'var(--color-border)',
              backgroundColor: 'var(--color-muted)',
              color: 'var(--color-muted-foreground)',
            }}
          >
            <div className="flex flex-wrap items-center gap-2 break-all">
              {currentImage.pageNumber ? (
                <span
                  className="rounded px-2 py-0.5 font-bold"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--color-card)',
                    color: 'var(--color-foreground)',
                  }}
                >
                  Page {currentImage.pageNumber}
                </span>
              ) : null}
              <span style={{ fontFamily: 'var(--font-mono)' }}>{currentImage.filename}</span>
            </div>
            <span
              className="rounded-md px-2 py-0.5 font-medium"
              style={{
                backgroundColor: 'var(--color-warning-surface)',
                color: 'var(--color-warning-ink)',
              }}
            >
              Vết bút khoanh trong ảnh có thể là bài làm cũ — luôn đối chiếu đáp án chuẩn.
            </span>
          </div>
        ) : null}

        {/* Large Thumb-Friendly Bottom Action Bar (>= 44x44px every control!) */}
        <div
          className="safe-pb flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 sm:px-4"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-card)',
          }}
        >
          {/* Prev / Next Page */}
          <div className="flex items-center gap-1.5">
            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  disabled={activeIndex === 0}
                  aria-label="Ảnh trang trước"
                  className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border-strong)' }}
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  <span className="hidden sm:inline">Trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((i) => Math.min(images.length - 1, i + 1))}
                  disabled={activeIndex === images.length - 1}
                  aria-label="Ảnh trang sau"
                  className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border-strong)' }}
                >
                  <span className="hidden sm:inline">Sau</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {/* Zoom + Fit + Rotate Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={!fitWidth && zoomPercent <= 100}
              aria-label="Thu nhỏ ảnh"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-40"
              style={{ borderColor: 'var(--color-border-strong)' }}
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setFitWidth(true);
                setZoomPercent(100);
              }}
              aria-label="Đặt vừa khung 100%"
              className="inline-flex h-11 min-w-[54px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                borderColor: fitWidth ? 'var(--color-primary)' : 'var(--color-border-strong)',
                backgroundColor: fitWidth ? 'var(--color-info-surface)' : 'transparent',
                color: fitWidth ? 'var(--color-info-ink)' : 'var(--color-foreground)',
              }}
            >
              <Maximize2 className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
              <span>{fitWidth ? '100%' : `${zoomPercent}%`}</span>
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={!fitWidth && zoomPercent >= 200}
              aria-label="Phóng to ảnh"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-40"
              style={{ borderColor: 'var(--color-border-strong)' }}
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleRotateLeft}
              aria-label="Xoay trái 90 độ"
              className="hidden h-11 w-11 items-center justify-center rounded-xl border sm:inline-flex"
              style={{ borderColor: 'var(--color-border-strong)' }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleRotateRight}
              aria-label="Xoay phải 90 độ"
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold"
              style={{ borderColor: 'var(--color-border-strong)' }}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Xoay 90°</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
