# Page Override: Home / Part Hub (`part-hub`)

> Overrides `design-system/onthitienganhdaura/MASTER.md` for the main entry dashboard (`/`).
> Pattern: **App Shell** (Swiss Modernism 2.0, Density 7/10 — zero marketing hero, instant study action).

---

## 1. Layout & Information Hierarchy

1. **Top Utility Bar (`height: 60px`, sticky, `z-index: 20`)**:
   - Left: App Brand Mark (SVG `BookOpenCheck` icon + **Ôn Thi Tiếng Anh Đầu Ra** + subtle badge `Cambridge KET A2`).
   - Center/Right: Test Selector segmented control (`Tất cả đề` / `Test 1` / `Test 2` / dynamically generated from `exam_master.json`), Global Search / Jump to Question trigger, Mistake & Bookmark counter pill (deep-links to `/review`), Theme Toggle (`Light Paper` / `Dark Focus` with `aria-pressed`).
2. **Compact KPI & Resume Strip (4-column grid on desktop, 2×2 on mobile)**:
   - Card 1: **Tiến độ tổng** (Answered / Total questions + linear progress bar + percentage in `tabular-nums`).
   - Card 2: **Độ chính xác** (Correct / Attempted + KET Band badge: `Distinction ≥90%`, `Merit 85–89%`, `Pass 70–84%`, `Cần ôn thêm <70%`).
   - Card 3: **Câu sai & Đánh dấu** (Mistakes count + Flagged count + direct button `Ôn tập ngay`).
   - Card 4: **Tiếp tục gần nhất / Thi thử trọn đề** (1 primary CTA: `Thi thử đề gốc` or `Tiếp tục Part X`).
3. **Paper Filter Tabs (`role="tablist"`)**:
   - `Tất cả phần` | `Paper 1: Reading & Writing (Parts 1–9)` | `Paper 2: Listening (Parts 1–5)`
   - Optional filter chips: `Chưa làm`, `Độ chính xác < 70%`, `Có đánh dấu`.
4. **Part Cards Grid (Swiss 12-col modular grid: `1 col` @375px, `2 cols` @768px, `3 cols` @1280px)**:
   - Each card represents ONE authentic exam Part (e.g. `Test 1 • Paper 1 • PART 1`, `Questions 1–5`, `Signs & Notices Matching`).
   - Displays:
     - Monospace badge (`PART 1` + `Q1–5`) and Skill Tag (`Matching`, `Cloze`, `Reading`, `Writing`, `Form Fill`).
     - Authentic Vietnamese + English Part title.
     - Mastery progress bar (fill + explicit numeric label `4/5 đúng · 80%`, never color-only).
     - Status indicator icon (SVG `CheckCircle2`, `CircleDashed`, `AlertTriangle` — zero emojis).
     - Two clear actions (`min-height: 44px`, `gap: 8px`):
       - Primary: `Ôn phần này` (Practice Mode)
       - Secondary ghost: `Xem ảnh đề` (quick preview of source pages) or `Làm lại câu sai` (when mistakes > 0).

---

## 2. Typography & Color Overrides (vs Master)

- Replace `EB Garamond / Crimson Text` on UI chrome with **`Be Vietnam Pro`** (`--font-ui`) so Vietnamese diacritics (`Ôn tập`, `Đánh dấu`, `Giải thích ngữ pháp`) render cleanly without clipping.
- Keep **`Source Serif 4`** (`--font-reading`) reserved for English exam previews and reading passages.
- Keep **`JetBrains Mono`** (`--font-mono`, `tabular-nums`) for Test/Part codes, timers, scores, and question counts.
- **No transform-hover layout shift** on dense cards: hover shifts `border-color` to `--color-primary` and elevates `--shadow-sm` → `--shadow-md` smoothly (`200ms`).

---

## 3. Accessibility & Responsive Rules

- Skip link at top: `<a href="#main-content">Bỏ qua điều hướng</a>`.
- Every interactive card button has `min-height: 44px`, `cursor: pointer`, and visible `focus-visible` ring (`2px solid var(--color-ring)`).
- Progress bars include `role="progressbar"`, `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`, and `aria-label`.
- Zero horizontal scroll from `375px` to `1440px+`.
