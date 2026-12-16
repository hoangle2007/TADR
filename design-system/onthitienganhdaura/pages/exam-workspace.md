# Page Override: Exam & Practice Workspace (`exam-workspace`)

> Overrides `design-system/onthitienganhdaura/MASTER.md` for `/practice/:testId/:partId`, `/mock/:testId/:paperId`, and `/review`.
> Goal: **100% authentic Cambridge KET exam paper fidelity ("y chang đề gốc")** fused with modern interactive study ergonomics.

---

## 1. Dual-Mode Paper Fidelity

The workspace supports two clearly distinguished modes sharing the same authentic Cambridge paper renderer:

### A. Practice-by-Part Mode ("Ôn từng phần")
- **Sticky Exam Toolbar (`height: 56px`, `z-index: 20`)**:
  - Left: Back to Hub (`← Danh sách phần`), Breadcrumb (`Test 1 › Paper 1 › Part 1`), Part switcher dropdown.
  - Center: Progress pill (`Câu 3/5`, `tabular-nums`) + Instant Check toggle (`Kiểm tra ngay` on/off).
  - Right: `Xem ảnh đề gốc` button (opens Original Image Lightbox), `Phím tắt (?)`, `Light/Dark` toggle.
- **Authentic Cambridge Paper Sheet (`--paper-bg`, max-width `1120px`, `box-shadow: var(--shadow-paper)`)**:
  - **Exam Header Banner**: Replicates the real printed header (`Test 1` italic grey, `PAPER 1  READING AND WRITING  (1 hour 10 minutes)` bold uppercase, `PART X`, `QUESTIONS A–B`, bold instructions).
  - **Example Block (`Example: 0`)**: Renders verbatim `0` statement + shaded `[ 0 ]` box + **Cambridge OMR Lozenge Box** (`A B C D E F G H` or `A B C`) with the example cell filled solid (`--omr-cell-filled`), separated by a crisp horizontal rule (`--paper-rule`).
- **Study Aid Drawer / Inline Panel (below each question or collapsible right drawer on desktop)**:
  - **Hint (`Gợi ý`)**: Progressive disclosure (hidden until clicked or `H` pressed) — key clue in Vietnamese without spoiling the answer.
  - **Verification Badge**: If the photographed page had student pen marks (`marked_in_image`), clearly display a subtle academic pill:
    - Agrees with verified key: `Ảnh gốc khoanh: C (Khớp đáp án)`
    - Disagrees with verified key: `Ảnh gốc khoanh: B — Đáp án chuẩn: C` (prevents memorizing wrong handwritten marks from the photo!).
  - **Vietnamese Explanation (`Giải thích chi tiết`)**: Grammar rule, reading text evidence quote, and `key_vocab` badges (word + meaning).

### B. Full Mock Exam Mode ("Thi thử y chang đề gốc")
- **Locked Distraction-Free Header**:
  - Live Countdown Timer (`01:10:00` for Paper 1 R&W; `00:30:00` for Paper 2 Listening) in `JetBrains Mono` `tabular-nums`, amber warning at `<10 min`, red pulse-free border + icon alert at `<2 min`.
  - Part quick-jump tabs (`Part 1` .. `Part 9` or `Part 1` .. `Part 5`).
  - `Nộp bài` primary CTA (opens confirmation dialog listing unanswered & flagged counts; never pre-disabled).
- **Collapsible Right Question Navigator (OMR Sheet Sidebar, `width: 280px` on desktop, bottom drawer on mobile)**:
  - Grid of numbered cells (`44×44px` minimum tap targets on touch, `36×36px` with `8px` gap on desktop) grouped by Part.
  - **4 Distinct Color + Shape/Icon States** (never color-only):
    1. `Unanswered`: Hollow border (`--color-border-strong`), muted ink.
    2. `Answered`: Solid primary fill (`--color-primary`) + crisp checkmark dot / bold letter preview (e.g. `1:C`).
    3. `Flagged`: Amber outline (`--color-warning`) + SVG corner `Flag` icon.
    4. `Current`: 2px outer ring (`--color-ring`) + `aria-current="step"`.
- **Post-Submit Score Report**:
  - Overall score (`X / N`), Percentage, KET Grade Band (`Pass with Distinction`, `Pass with Merit`, `Pass`, `Level A1`), Time spent.
  - Per-Part horizontal stacked progress bar + accessible HTML `<table>` breakdown.
  - One-click buttons: `Xem lại toàn bộ bài`, `Chỉ ôn câu sai (K câu)`, `Làm lại đề này`.

---

## 2. Part-Specific Authentic Renderers ("Y Chang Đề Gốc")

| Part Pattern | Authentic Visual Layout | Interaction Craft |
|---|---|---|
| **R&W Part 1 (Signs & Notices A–H)** | 2-column split on desktop (`45%` Statements 1–5 left, `55%` Stylized Notice Boxes A–H right, matching `.ket-notice--single/thick/double/rounded/mono/italic` styles!). | Click statement then click Notice A–H OR click OMR letter pill `A..H` next to statement; used notices subtly show badge `Đã nối #2` without locking reuse; hover/focus highlights paired items. |
| **R&W Part 2 & 3a (MCQ A/B/C)** | Clean exam list with sentence blanks (`_________`) and horizontal/stacked `A`, `B`, `C` OMR option rows. | Full-row `44px+` clickable buttons, keyboard `A/B/C` or `1/2/3`, instant strike-through elimination right-click/button. |
| **R&W Part 3b (Dialogue Matching A–H)** | Split-pane: Left = Speaker A / Speaker B conversation with shaded `[16] ...` drop slots; Right = Sticky reply bank `A–H`. | Click slot + click reply `A–H` OR dropdown selector (accessible single-pointer & keyboard alternative — zero drag-only traps!). |
| **R&W Part 4 (Reading: Right / Wrong / Doesn't say or A/B/C)** | Split-pane (`55%` Sticky Reading Passage in `--font-reading` 18px / `1.7` line-height / `65ch` measure; `45%` scrollable Questions 21–27). | Passage paragraph markers + highlight clue anchor when explanation opens; mobile uses clean tab/accordion switcher (`Đọc bài` / `Câu hỏi`). |
| **R&W Part 5 (Multiple-Choice Cloze)** | Split-pane: Sticky passage with inline interactive blank pills `(28) [ ___ ]` synced to active question on right (`A / B / C`). | Clicking blank `(28)` scrolls & focuses Question 28; selected option previews live inside the blank! |
| **R&W Part 6 (Word Completion)** | Definition sentence + authentic letter-slot visual: first letter printed bold + exact letter count boxes (`s [ _ ] [ _ ] [ _ ] [ _ ] [ _ ] [ _ ]`). | Single accessible text input overlaid/formatted with character counter + forgiving whitespace/case normalization (`trim().toLowerCase()`). |
| **R&W Part 7 (Open Cloze)** | Email/Letter card in authentic framed paper style with inline numbered text inputs `(41) [_____]` directly inside the paragraph flow! | Tab moves smoothly `(41) → (42) → ... → (50)`; IME-safe Enter handling. |
| **R&W Part 8 (Information Transfer)** | Split-pane: Left = 2 authentic framed source cards (Poster/Ad + Note/Email); Right = Framed Form Card (e.g. `Booking Form / Notes`) with shaded `[51]` boxes + dotted-line inputs! | Forgiving format checker (accepts `6.45`, `6:45`, `6.45 pm`, `29`, `29th`). |
| **R&W Part 9 (Guided Writing)** | Authentic prompt postcard/email + 3 checklist bullet points + lined writing area + live word counter (`25–35 words` target meter) + Band-5 Sample Answer & Self-Check Rubric drawer. | Auto-saves draft to `localStorage`; never blocks paste. |
| **Listening Parts 1–5 (incl. Part 5 `Telephone message` form)** | Replicates authentic form frame (double grey border, vintage SVG phone icons, shaded `[21]`..`[25]` boxes, dotted input lines, `You now have 8 minutes...` footer). | When no `.mp3` audio exists: shows clear `Chế độ không có file audio` banner + **Web Speech API (EN-GB) TTS Reader** (if transcript exists) + `Ôn theo đề in & đáp án chuẩn` toggle + `Xem ảnh đề gốc`. |

---

## 3. Original Image Lightbox Modal (`Xem ảnh đề gốc`)

- Uses native `<dialog>` or focus-trapped modal (`role="dialog"`, `aria-modal="true"`).
- Features:
  - High-res original `.jpg` photo from `g:\onTADR\` (`loading="lazy"` until opened).
  - Zoom controls (`100%`, `150%`, `200%`, Fit Width, Pan/Scroll without gesture trap) + Rotate 90° (in case any photo is sideways).
  - Toggle caption showing `Page XX • Source filename` and warning if photo contains handwritten student marks.
  - Closes on `Escape`, backdrop click, or `Đóng (Esc)` button (`44×44px`), returning focus cleanly to the opener button.
