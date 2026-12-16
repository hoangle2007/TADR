# OnThiTiengAnhDauRa — UI/UX Pro Max Design System & Technical Architecture

> **Workspace:** `g:\onTADR` (Windows / PowerShell 5.1)  
> **Target Product:** Web Ôn Tập Tiếng Anh Đầu Ra — **Cambridge English: Key (KET / A2 Key) Authentic Practice & Mock Exam Studio**  
> **Design System Source of Truth:** [`design-system/onthitienganhdaura/MASTER.md`](../design-system/onthitienganhdaura/MASTER.md), [`tokens.css`](../design-system/onthitienganhdaura/tokens.css), [`exam-tokens.css`](../design-system/onthitienganhdaura/exam-tokens.css)  
> **Page Overrides:** [`pages/part-hub.md`](../design-system/onthitienganhdaura/pages/part-hub.md), [`pages/exam-workspace.md`](../design-system/onthitienganhdaura/pages/exam-workspace.md)

---

## 1. Visual & Structural Audit of Sample Exam Images

Three representative exam photos from the 34 `.jpg` files in `g:\onTADR` were visually audited to determine the exact exam standard, layout grammar, and ordering characteristics.

### 1.1 Exam Standard Identified
- **Format:** **Cambridge English: Key (KET — CEFR Level A2, classic pre-2020 past-paper booklet)** — widely used by Vietnamese universities as the English Exit Exam ("Tiếng Anh đầu ra bậc 2 / chuẩn A2–B1").
- **Structure of the Official Booklet:**
  - **Paper 1: Reading and Writing (`1 hour 10 minutes`)** — **9 Parts** (55 objective questions + 1 guided writing task):
    - **Part 1 (Q1–5):** Signs & Notices Matching (`A–H` stylized signs, 5 statements + Example `0`)
    - **Part 2 (Q6–10):** Sentence Completion Multiple-Choice (`A / B / C`, 5 questions + Example `0`)
    - **Part 3 (Q11–15 & Q16–20):** Short Conversations (`A / B / C`) + Longer Dialogue Matching (`A–H`)
    - **Part 4 (Q21–27):** Reading Comprehension (`Right / Wrong / Doesn't say` or 3-option MCQ `A / B / C`)
    - **Part 5 (Q28–35):** Multiple-Choice Cloze Passage (`A / B / C`, 8 gaps + Example `0`)
    - **Part 6 (Q36–40):** Word Completion / Spelling (`first letter + exact dash count`, 5 words)
    - **Part 7 (Q41–50):** Open Cloze (letter/email/note, write ONE word per numbered gap)
    - **Part 8 (Q51–55):** Information Transfer (2 short source texts → fill 5 form fields)
    - **Part 9 (Q56):** Guided Writing (short note/email/postcard, `25–35 words`, 3 required prompts)
  - **Paper 2: Listening (`~30 minutes` including 8 minutes answer-sheet transfer)** — **5 Parts (25 questions)**:
    - **Parts 1–3:** Picture / Matching / 3-option MCQ listening tasks
    - **Parts 4–5:** Note / Form Completion (e.g., `Telephone message`, Q21–25)

### 1.2 Forensic Audit of the 3 Sample Images

| Sample Image | Printed Page | Identified Exam / Part | Exact Visual & Content Observations |
|---|---|---|---|
| `1797400651643_..._d60f800721e6c8efa29cadc224295a1e.jpg` (File #1) | **Page 51** | **Test 2 • Paper 2: Listening • Part 5 (Q21–25)** | Thick double-shaded framed card titled **`Telephone message`** flanked by two vintage telephone icons; header lines `To: Jamie` / `From: Michael` separated by a horizontal rule; 5 labeled rows (`Name of play`, `Date`, `The theatre is opposite`, `Meet Michael at`, `Mobile number`) each pairing a **grey-shaded square number box `[21]`–`[25]`** with a boxed dotted-line input containing printed prefix/suffix text (`The _____ Party`, `_____ August`, `the _____`, `_____ pm`). Contains **blue student handwriting** AND a **red pen correction** on Q25 (`07743 982165` vs `0774 32316`). Bottom footer: `You now have 8 minutes to write your answers on the answer sheet.` |
| `1797400652077_..._87e29b30616db52beee503f263adc741.jpg` (File #17) | **Page 36** | **Test 2 • Paper 1: Reading & Writing • Part 1 (Q1–5)** | Bold sans instructions (`Which notice (A–H) says this (1–5)?` / `For questions 1–5, mark the correct letter A–H on your answer sheet.`). `Example:` block with `0 You must not take photographs in here.` on the left and `Answer: [ 0 ]` + **Cambridge OMR Lozenge Grid (`A B C D E F G H`, `H` filled solid black)** on the right, separated by a full-width rule. Two-column body: statements `1–5` on the left, **8 individually stylized notice boxes (`A–H`)** on the right (thin border, thick border, double border, monospace typewriter box, italic serif, rounded corners, underlined `<u>no</u>`). Contains red/blue handwritten student letters next to statements and notices. |
| `1797400652547_..._0a07758344cf43093e4dea62ae24ad98.jpg` (File #34) | **Page 16** | **Test 1 • Paper 1: Reading & Writing (`1 hour 10 minutes`) • Part 1 (Q1–5)** | Full test-opening header: large italic grey `Test 1`, heavy bold uppercase `PAPER 1   READING AND WRITING` with `(1 hour 10 minutes)`, bold `PART 1` / `QUESTIONS 1–5`. Identical `Example: 0` + OMR grid (`E` filled solid black; notice `E` crossed out in pen). 8 stylized notice boxes (`A–H`) on right. Faint bleed-through from Page 17 confirms Part 2 (`Q6–10`) uses 3 horizontal options `A / B / C`. |

### 1.3 Critical Pipeline Discovery: Reverse Page Ordering & Handwritten Marks
1. **Reverse Chronological Photo Order:** File #1 is **Page 51**, File #17 is **Page 36**, and File #34 is **Page 16** (34 photographed pages spanning roughly pages 16–51 across Test 1 and Test 2). The ETL merger **MUST NOT** rely on raw filename/image index order; it must canonically sort by `(test_number ASC, paper_order ASC, page_number ASC, part_number ASC, question_number ASC)`.
2. **Student Pen Marks ≠ Ground Truth:** The photos include blue/red student answers and corrections (`marked_in_image`). The app must ALWAYS grade against the OCR-verified `correct_answer`, while optionally surfacing a clear badge (`Ảnh gốc khoanh: X`) so the learner recognizes any discrepancy between the photographed booklet and the verified key.
3. **Listening Paper Without Audio Files:** Currently `g:\onTADR` contains only `.jpg` exam pages (no `.mp3` tracks). Paper 2 Listening parts must still be 100% first-class citizens: clearly labeled `Đề giấy không kèm audio`, offering **Study with Authentic Form + Verified Key**, **Original Photo Inspection**, and **Optional Web Speech API (`en-GB`) TTS Read-Aloud** if a transcript/prompt is available.

### 1.4 Visual Cues Required to Replicate "Y Chang Đề Gốc"
1. **Authentic Paper Header Anatomy:** Italic muted `Test N` → uppercase bold `PAPER X  TITLE` + inline duration `(1 hour 10 minutes)` → stacked `PART N` / `QUESTIONS A–B` → crisp bold instructions.
2. **Cambridge `Example: 0` + OMR Answer Lozenge Strip:** Shaded `[ 0 ]` badge paired with an authentic boxed `A B C D E F G H` (or `A B C`) grid with the example lozenge solidly filled (`--omr-cell-filled`), followed by a full-width hairline divider.
3. **Stylized Notice Cards (Part 1 `A–H`):** Six deterministic CSS variants (`.ket-notice--single`, `--thick`, `--double`, `--rounded`, `--mono`, `--italic`) preserving `<u>underlined</u>` emphasis and centered multi-line poster typography.
4. **Shaded Question Number Badges (`[21]`–`[25]`, `[51]`–`[55]`) & Framed Form Cards:** Double/thick-bordered cards (`Telephone message`, `Booking Form`, `Notes`) with dotted inline input baselines and printed prefix/suffix scaffolding (`The [21] _____ Party`).
5. **Warm Exam Paper Surface inside Modern Studio Shell:** Anti-glare exam sheet (`#FCFBF7` in light mode, `#131C2E` in dark mode) framed inside a high-clarity Swiss Modernism app shell (`#F8FAFC` / `#0B1220`).

---

## 2. UI/UX Pro Max Design Decisions

Generated and persisted via `ui-ux-pro-max/scripts/search.py` (`--design-system --density 7 --persist --tokens css --preview -p "OnThiTiengAnhDauRa" --output-dir "g:\onTADR"`), then supplemented with verified `--domain ux`, `--domain typography`, `--domain google-fonts`, `--domain color`, `--domain icons`, `--domain chart`, `--stack react`, and `--stack html-tailwind` queries.

### 2.1 Visual Direction & Pattern
- **Style:** **Swiss Modernism 2.0** (mathematical 4/8px grid, crisp 1px borders, high legibility, zero gimmicky blur/claymorphism, full Light + Dark support, low accessibility risk).
- **Layout Pattern:** **App Shell (Density 7/10)** — optimized for keyboard speed, scan clarity, and study focus rather than marketing conversion.
- **Design System Artifacts:**
  - Master spec: [`g:\onTADR\design-system\onthitienganhdaura\MASTER.md`](../design-system/onthitienganhdaura/MASTER.md)
  - Machine-readable W3C DTCG tokens: [`tokens.json`](../design-system/onthitienganhdaura/tokens.json) & [`tokens.css`](../design-system/onthitienganhdaura/tokens.css)
  - Extended Exam + Dark Mode + KET Paper stylesheet: [`exam-tokens.css`](../design-system/onthitienganhdaura/exam-tokens.css)
  - Interactive static preview: [`preview.html`](../design-system/onthitienganhdaura/preview.html)
  - Page-specific override specs: [`pages/part-hub.md`](../design-system/onthitienganhdaura/pages/part-hub.md), [`pages/exam-workspace.md`](../design-system/onthitienganhdaura/pages/exam-workspace.md)

### 2.2 Verified Vietnamese-Safe Typography Stack
All three Google Fonts were verified in `google-fonts.csv` to include full `latin | latin-ext | vietnamese` subsets:

| Role | Font Family | Weights | Usage |
|---|---|---|---|
| **UI & Vietnamese Controls** (`--font-ui`) | **Be Vietnam Pro** (fallback: `system-ui, sans-serif`) | 400, 500, 600, 700 | Navigation, Vietnamese instructions, explanations, MCQ options, buttons (zero stacked-diacritic clipping). |
| **Exam Passages & Reading** (`--font-reading`) | **Source Serif 4** (optical size `8..60`) | 400, 500, 600, 700 (+ italic) | Long reading passages (Part 4/5/7/8), framed letters, italic/serif notices (`18px`, `line-height: 1.7`, `max-width: 68ch`). |
| **Monospace / OMR / Timers** (`--font-mono`) | **JetBrains Mono** (`tabular-nums`) | 400, 500, 600, 700 | Countdown clock (`01:10:00`), shaded `[21]` badges, OMR letter strips, Part 6 letter masks, typewriter Notice cards. |

### 2.3 Mathematically Verified WCAG 2.1 Color Tokens (Light & Dark)
Every foreground/background pair was computed with exact WCAG 2.1 relative luminance (`>= 4.5:1` for normal text, `>= 3.0:1` for non-text UI borders):

| Semantic Token | Light Mode ("Calm Exam Paper") | Contrast (Light) | Dark Mode ("Night Study Focus") | Contrast (Dark) |
|---|---|---|---|---|
| `--color-primary` / `--color-on-primary` | `#1E3A5F` / `#FFFFFF` | **11.50:1 (AAA)** | `#60A5FA` / `#0B1220` | **7.36:1 (AAA)** |
| `--color-foreground` / `--color-background` | `#0F172A` / `#F8FAFC` | **17.06:1 (AAA)** | `#F1F5F9` / `#0B1220` | **17.09:1 (AAA)** |
| `--paper-ink` / `--paper-bg` | `#111827` / `#FCFBF7` | **17.13:1 (AAA)** | `#F1F5F9` / `#131C2E` | **15.54:1 (AAA)** |
| `--color-muted-foreground` / `--color-card` | `#475569` / `#FFFFFF` | **7.58:1 (AAA)** | `#94A3B8` / `#131C2E` | **6.64:1 (AA)** |
| `--color-secondary` / surface | `#2563EB` on `#FFFFFF` | **5.17:1 (AA)** | `#93C5FD` on `#131C2E` | **9.44:1 (AAA)** |
| `--color-accent` / surface | `#A16207` on `#FFFFFF` | **4.92:1 (AA)** | `#FBBF24` on `#131C2E` | **10.20:1 (AAA)** |
| `--color-success-ink` / `--color-success-surface` | `#14532D` / `#DCFCE7` | **8.30:1 (AAA)** | `#86EFAC` / `#052E16` | **10.62:1 (AAA)** |
| `--color-destructive-ink` / `--color-destructive-surface` | `#991B1B` / `#FEE2E2` | **6.80:1 (AA)** | `#FCA5A5` / `#450A0A` | **8.51:1 (AAA)** |
| `--color-warning-ink` / `--color-warning-surface` | `#92400E` / `#FEF3C7` | **6.37:1 (AA)** | `#FDE68A` / `#451A03` | **12.03:1 (AAA)** |
| `--color-border-strong` (inputs/OMR/boxes) | `#64748B` on `#FFFFFF` | **4.76:1 (UI Pass)** | `#6E8098` on `#131C2E` | **4.22:1 (UI Pass)** |

### 2.4 Non-Negotiable UX & Accessibility Contracts
1. **SVG-Only Iconography (`lucide-react`, 1.75px stroke):** ZERO emojis used as UI icons. Decorative icons beside text MUST carry `aria-hidden="true"`; icon-only buttons MUST carry explicit Vietnamese `aria-label` + `aria-pressed` / `aria-expanded` where stateful.
2. **Touch Targets & Spacing:** All primary controls, option rows, OMR navigator buttons, and modal triggers have `min-height: 44px` and `min-width: 44px` (with `>= 8px` gap between adjacent targets), `cursor: pointer`, and `touch-action: manipulation`.
3. **Color-Never-Alone Feedback:** Correct (`CheckCircle2` + `Đúng`), Incorrect (`XCircle` + `Sai`), Flagged (`Flag` + `Đánh dấu`), Unanswered (`Circle` + `Chưa làm`) ALWAYS pair semantic color with icon + explicit label.
4. **WCAG 2.2 Keyboard & Focus Safety:**
   - Visible `2px solid var(--color-ring)` with `outline-offset: 2px` (`:focus-visible`).
   - `scroll-padding-top: calc(var(--header-height) + 16px)` so sticky bars never obscure focused controls (`focus-not-obscured`).
   - Modals (`OriginalImageModal`, `SubmitConfirmDialog`, `ShortcutsModal`) trap `Tab`, close on `Escape`, and restore focus to the opener button on close.
   - **IME-Safe Enter Shortcut:** All custom `Enter` keyboard listeners check `!e.nativeEvent.isComposing && e.keyCode !== 229` so Vietnamese Telex/VNI typing in fill-in-the-blank or writing inputs never triggers premature check/submit.
   - **No Drag-Only Traps:** Part 1 Notice Matching and Part 3b Dialogue Matching use click-to-pair / button / select controls (100% single-pointer & keyboard operable).
5. **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` zeroes transitions/animations; normal transitions use `120ms–200ms` transform/opacity/color only (no width/height reflow animation).

---

## 3. Recommended Tech Stack & One-Click Startup Architecture

### 3.1 Verified Local Toolchain
- **Node.js:** `v26.13.0` (installed)
- **npm:** `11.20.0` (installed)
- **Python:** `3.11.0` (installed)
- **Existing `package.json`:** None (`False`) — clean greenfield web workspace in `g:\onTADR\web\`.

### 3.2 Selected Stack (`g:\onTADR\web\`)

| Layer | Technology | Rationale |
|---|---|---|
| **UI Framework** | **React 19 + TypeScript 5 (strict)** | Ideal for stateful split-pane exam engines, instant grading, Part 1–9 specialized renderers, and strict schema safety. |
| **Bundler** | **Vite 6** (`base: './'`) | Instant HMR during build, lean static production output in `web/dist/`, clean relative asset URLs. |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/vite`) + `exam-tokens.css` | Direct CSS custom-property theming (Light/Dark), Swiss grid precision, zero runtime CSS-in-JS overhead. |
| **Icons** | **Lucide React** | Crisp, uniform 1.75px stroke SVG icons across all controls, navigator states, and KET badges. |
| **Routing** | **Hash-based or Lightweight Client Router** (`react-router-dom` with `HashRouter`, or lightweight state + URL hash sync `#/practice/test-1/rw-part-1`) | **Critical for static hosting / local server**: `HashRouter` guarantees deep links, browser Back/Forward, and page refresh NEVER 404 on `python -m http.server` or `file://`! |
| **State & Persistence** | React Context + `useReducer` + versioned `localStorage` (`ontadr_state_v1`) | Zero backend required; instant auto-save of every answer, timer, bookmark, mistake history, and theme preference. |
| **Data & Assets Pipeline** | `scripts/build_exam_master.py` (Python 3.11) | Merges `data/raw/batch_1..5.json` → `data/exam_master.json`, validates integrity, copies `exam_master.json` into `web/src/data/exam_master.json` (statically imported into bundle!) and syncs the 34 `.jpg` photos to `web/public/images/` for lazy on-demand Lightbox loading. |

### 3.3 One-Click Launch Strategy (Zero Friction for User)
After `npm run build` generates `g:\onTADR\web\dist\`:
1. **`g:\onTADR\start-app.bat`** (Windows double-click 1-click launcher):
   - Checks if `web\dist\index.html` exists (runs `npm run build` automatically if missing).
   - Starts a lightweight local HTTP server on `http://127.0.0.1:4173` using `python -m http.server 4173 --directory "g:\onTADR\web\dist"` (falls back to `npx vite preview` if needed).
   - Automatically opens `http://127.0.0.1:4173` in the default browser so the user clicks ONCE and starts practicing immediately!
2. **Offline / Direct-Open Resilience:** Because `exam_master.json` is imported as a static ES module (not `fetch('/data/...')`) and `HashRouter` + `base: './'` are used, even opening `web\dist\index.html` directly renders the full exam app and relative `./images/<filename>.jpg` photos cleanly without CORS failures.

---

## 4. Exact Unified Data Schema (`g:\onTADR\data\exam_master.json`)

### 4.1 TypeScript Schema Contract (`web/src/types/exam.ts`)

```ts
export type PaperType = 'reading_writing' | 'listening';

export type SkillCategory =
  | 'Signs & Notices'
  | 'Vocabulary & Grammar'
  | 'Dialogue'
  | 'Reading Comprehension'
  | 'Cloze Test'
  | 'Word Completion'
  | 'Open Cloze'
  | 'Information Transfer'
  | 'Writing'
  | 'Listening'
  | 'Matching'
  | 'Other';

export type QuestionType =
  | 'sign_notice'          // R&W Part 1: match statement to Notice A-H
  | 'mcq'                  // R&W Part 2, 3a, Listening Part 1/3 (3-4 options)
  | 'dialogue'             // R&W Part 3a/3b: conversation response or A-H dialogue match
  | 'reading_mcq'          // R&W Part 4: 3-option MCQ from reading text
  | 'true_false_ng'        // R&W Part 4: A=Right, B=Wrong, C=Doesn't say
  | 'cloze'                // R&W Part 5: multiple-choice cloze inside passage
  | 'word_completion'      // R&W Part 6: definition + first letter + exact letter blanks
  | 'fill_blank'           // R&W Part 7 (Open Cloze), Part 8, Listening Part 4/5 form fill
  | 'matching'             // General / Listening Part 2 matching A-H
  | 'sentence_transform'   // Optional sentence rewrite
  | 'error_identification' // Optional error spotting
  | 'pronunciation_stress' // Optional phonetic MCQ
  | 'writing'              // R&W Part 9: 25-35 word guided writing
  | 'other';

export type PartLayoutType =
  | 'notices_matching'     // 2-col statements left + stylized notices A-H right
  | 'mcq_list'             // Standard exam sentence list with A/B/C rows
  | 'dialogue_matching'    // 2-col conversation with numbered slots left + reply bank A-H right
  | 'split_reading'        // Sticky reading passage left + questions right
  | 'split_cloze'          // Sticky passage with clickable inline blanks left + A/B/C options right
  | 'word_completion_list' // Definition + first-letter dash grid
  | 'inline_open_cloze'    // Framed letter/email with inline text inputs inside flow
  | 'split_info_transfer'  // 2 source cards left + framed booking/notes form right
  | 'guided_writing'       // Prompt card + 3 bullet checklist + lined editor + word counter
  | 'form_listening'       // Framed message/notes card (e.g. Telephone message [21]-[25])
  | 'picture_listening';   // Visual description / photo-backed MCQ listening

export type NoticeStyleVariant =
  | 'single'
  | 'thick'
  | 'double'
  | 'rounded'
  | 'mono'
  | 'italic';

export interface ExamMaster {
  schema_version: '1.0.0';
  meta: {
    title: string;                // e.g. "Ôn Tập Tiếng Anh Đầu Ra — Cambridge KET"
    exam_standard: string;        // e.g. "Cambridge English: Key (KET / A2 Key)"
    generated_at: string;         // ISO-8601 timestamp
    total_source_images: number;  // 34
    total_tests: number;
    total_parts: number;
    total_questions: number;
    verification_summary: {
      high_confidence: number;
      medium_confidence: number;
      needs_review: number;
      marked_disagreements: number; // Count where photo pen mark != verified key
    };
    image_rotations?: Record<string, number>; // Filenames needing default rotation (e.g. 270 for 90° CW photos)
    dataset_notes?: string[];     // Honest dataset-level notes (e.g. missing pages in photo set)
  };
  tests: ExamTest[];
}

export interface ExamTest {
  id: string;                     // e.g. "test-1"
  test_number: number;            // 1, 2, ... (canonical ascending order)
  title: string;                  // e.g. "Test 1"
  subtitle_vi: string;            // e.g. "Đề thi mẫu số 1 (Trang 16–35)"
  page_range: [number, number];   // e.g. [16, 35]
  papers: ExamPaper[];
}

export interface ExamPaper {
  id: string;                     // e.g. "test-1-rw" | "test-1-listening"
  paper_type: PaperType;
  paper_number: number;           // 1 or 2
  title_en: string;               // e.g. "PAPER 1  READING AND WRITING"
  title_vi: string;               // e.g. "Đọc & Viết (Reading and Writing)"
  duration_minutes: number;       // 70 for Paper 1, 30 for Paper 2
  audio_available: boolean;       // false for printed book photos unless mp3 provided
  total_questions: number;
  parts: ExamPart[];
}

export interface ExamExample {
  number: string;                 // Usually "0"
  prompt: string;                 // e.g. "You must not take photographs in here."
  answer: string;                 // e.g. "H" or "B" or "going"
  omr_choices?: string[];         // e.g. ["A","B","C","D","E","F","G","H"] or ["A","B","C"]
  note_vi?: string | null;
}

export interface NoticeCardItem {
  key: string;                    // "A" .. "H"
  lines: string[];                // Preserves verbatim line breaks; supports <u> and **
  style_variant: NoticeStyleVariant;
  is_example_used?: boolean;
}

export interface FormHeaderField {
  label: string;                  // e.g. "To:", "From:"
  value: string;                  // e.g. "Jamie", "Michael"
}

export interface ExamStimulus {
  id: string;                     // e.g. "t1-rw-p1-notices"
  kind:
    | 'notices_bank'              // Part 1 A-H notices
    | 'reply_bank'                // Part 3b / Listening Part 2 A-H replies/options
    | 'reading_passage'           // Part 4 / Part 5 / Part 7 passage
    | 'dialogue_script'           // Part 3b dialogue with numbered gaps [16]-[20]
    | 'dual_source_cards'         // Part 8: two source cards (ad + email)
    | 'form_card'                 // Listening Part 5 / R&W Part 8 framed form (e.g. Telephone message)
    | 'writing_prompt';           // Part 9 prompt card + bullet points
  title?: string | null;          // e.g. "Telephone message"
  subtitle?: string | null;
  icon_hint?: 'phone' | 'mail' | 'ticket' | 'note' | 'poster' | null;
  text?: string | null;           // Verbatim markdown/inline HTML (<u>, **, \n\n, (28) ______)
  notices?: NoticeCardItem[];     // When kind === 'notices_bank'
  bank_options?: { key: string; text: string }[]; // When kind === 'reply_bank'
  secondary_card?: { title?: string | null; text: string } | null; // For Part 8 2nd source
  form_header?: FormHeaderField[];// e.g. To: Jamie / From: Michael
  footer_note?: string | null;    // e.g. "You now have 8 minutes to write your answers on the answer sheet."
}

export interface ExamPart {
  id: string;                     // e.g. "test-1-rw-part-1"
  part_number: number;            // 1..9 (R&W) or 1..5 (Listening)
  part_label: string;             // Exact printed label: "PART 1"
  question_range: string;         // Exact printed range: "QUESTIONS 1–5"
  title_en: string;               // e.g. "Signs & Notices"
  title_vi: string;               // e.g. "Biển báo & Thông báo (Nối A–H)"
  skill_category: SkillCategory;
  layout_type: PartLayoutType;
  instructions: string;           // Exact verbatim printed instructions
  example?: ExamExample | null;
  stimuli: ExamStimulus[];
  source_pages: number[];         // e.g. [16] or [22, 23]
  source_images: string[];        // Relative filenames in public/images/
  missing_page_note?: string | null; // Optional honest notice if a photo page was skipped (e.g. Test 2 p.42 Part 5 passage)
  visual_layout_notes?: string;   // Preserved from OCR for fidelity checks
  questions: ExamQuestion[];
}

export interface QuestionOption {
  key: string;                    // "A", "B", "C", ... "H"
  text: string;                   // Exact verbatim option text
}

export interface ExamQuestion {
  id: string;                     // Globally unique: "t1-rw-p1-q1", "t2-ls-p5-q21"
  original_number: string;        // Exact printed number: "1", "21", "56"
  type: QuestionType;
  stimulus_id?: string | null;    // Links question to its passage/notice bank/form card
  prompt: string;                 // Exact verbatim text (supports <u>, **, blanks)
  blank_prefix?: string | null;   // For form fill: "The " (in "The [21] _____ Party")
  blank_suffix?: string | null;   // For form fill: " Party" or " August" or " pm"
  word_mask?: string | null;      // For Part 6 spelling: "s _ _ _ _ _ _ _"
  options: QuestionOption[];      // Empty array [] for fill_blank / word_completion / writing
  correct_answer: string;         // Verified ground-truth answer ("C", "Dinner", sample text)
  accepted_answers?: string[];    // Normalized alternate keys: ["29", "29th", "29 august"]
  marked_in_image: string | null; // Verbatim student/book mark observed in photo
  marked_matches_key: boolean | null; // true / false / null (when unmarked)
  answer_confidence: 'high' | 'medium' | 'needs_review';
  answer_verification_note: string | null;
  explanation_vi: string;         // Concise Vietnamese study explanation
  hint_vi?: string | null;        // Progressive disclosure study hint
  grammar_point?: string | null;  // Tag e.g. "Modal prohibition (must not)", "Prepositions"
  key_vocab?: { word: string; meaning_vi: string }[];
  writing_rubric?: {              // Only for R&W Part 9 (Q56)
    min_words: number;            // 25
    max_words: number;            // 35
    checklist_vi: string[];       // 3 required content points
    sample_answer: string;        // Band-5 model answer
  } | null;
  has_visual_figure: boolean;
  figure_description: string | null;
  source_image: string;           // Exact .jpg filename for "Xem ảnh đề gốc" modal
  page_number: number | null;     // Printed page number (e.g. 16, 36, 51)
  default_rotation_deg?: number;  // Optional initial Lightbox rotation (e.g. 270 for 90° CW rotated photos)
}
```

### 4.2 Concrete JSON Excerpt (Real Audited Items from Images #1 & #17)

```json
{
  "schema_version": "1.0.0",
  "meta": {
    "title": "Ôn Tập Tiếng Anh Đầu Ra — Cambridge KET",
    "exam_standard": "Cambridge English: Key (KET / A2 Key)",
    "total_source_images": 34
  },
  "tests": [
    {
      "id": "test-2",
      "test_number": 2,
      "title": "Test 2",
      "subtitle_vi": "Đề thi mẫu số 2",
      "papers": [
        {
          "id": "test-2-rw",
          "paper_type": "reading_writing",
          "paper_number": 1,
          "title_en": "PAPER 1  READING AND WRITING",
          "title_vi": "Đọc & Viết (Reading and Writing)",
          "duration_minutes": 70,
          "audio_available": false,
          "parts": [
            {
              "id": "test-2-rw-part-1",
              "part_number": 1,
              "part_label": "PART 1",
              "question_range": "QUESTIONS 1–5",
              "title_en": "Signs & Notices",
              "title_vi": "Biển báo & Thông báo (Nối A–H)",
              "skill_category": "Signs & Notices",
              "layout_type": "notices_matching",
              "instructions": "Which notice (A–H) says this (1–5)? For questions 1–5, mark the correct letter A–H on your answer sheet.",
              "example": {
                "number": "0",
                "prompt": "You must not take photographs in here.",
                "answer": "H",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"]
              },
              "stimuli": [
                {
                  "id": "t2-rw-p1-notices",
                  "kind": "notices_bank",
                  "notices": [
                    { "key": "A", "lines": ["School Trip to the Sea", "*Don't forget your picnic!*"], "style_variant": "single" },
                    { "key": "B", "lines": ["**City Airport**", "Please keep exits free from luggage"], "style_variant": "thick" },
                    { "key": "C", "lines": ["**INGHAM COUNTRY PARK**", "After eating, take your picnic things home"], "style_variant": "double" },
                    { "key": "D", "lines": ["Please write your name and address on all your suitcases"], "style_variant": "mono" },
                    { "key": "E", "lines": ["*Internet Café*", "Send emails, surf the net", "£2 per hour"], "style_variant": "italic" },
                    { "key": "F", "lines": ["Central Station", "Keep your luggage with you at all times"], "style_variant": "rounded" },
                    { "key": "G", "lines": ["Pietro's Café", "Please only eat food you have bought here"], "style_variant": "single" },
                    { "key": "H", "lines": ["**SOUTHPORT ART MUSEUM**", "Sorry, <u>no</u> cameras"], "style_variant": "thick", "is_example_used": true }
                  ]
                }
              ],
              "source_pages": [36],
              "source_images": ["1797400652077_6703342410886711425_6703342410886711425_87e29b30616db52beee503f263adc741.jpg"],
              "questions": [
                {
                  "id": "t2-rw-p1-q1",
                  "original_number": "1",
                  "type": "sign_notice",
                  "stimulus_id": "t2-rw-p1-notices",
                  "prompt": "Do not leave any food here.",
                  "options": [
                    { "key": "A", "text": "Notice A" },
                    { "key": "B", "text": "Notice B" },
                    { "key": "C", "text": "Notice C" },
                    { "key": "D", "text": "Notice D" },
                    { "key": "E", "text": "Notice E" },
                    { "key": "F", "text": "Notice F" },
                    { "key": "G", "text": "Notice G" },
                    { "key": "H", "text": "Notice H" }
                  ],
                  "correct_answer": "C",
                  "marked_in_image": "C (red pen)",
                  "marked_matches_key": true,
                  "answer_confidence": "high",
                  "answer_verification_note": null,
                  "explanation_vi": "Biển C (Ingham Country Park) ghi 'After eating, take your picnic things home' — mang đồ ăn picnic về sau khi ăn, đồng nghĩa với không bỏ lại thức ăn ở đây.",
                  "hint_vi": "Tìm biển báo nhắc việc mang đồ ăn picnic về sau khi ăn xong.",
                  "grammar_point": "Paraphrase: leave food ↔ take picnic things home",
                  "has_visual_figure": true,
                  "figure_description": "Double-bordered park notice C",
                  "source_image": "1797400652077_6703342410886711425_6703342410886711425_87e29b30616db52beee503f263adc741.jpg",
                  "page_number": 36
                }
              ]
            }
          ]
        },
        {
          "id": "test-2-listening",
          "paper_type": "listening",
          "paper_number": 2,
          "title_en": "PAPER 2  LISTENING",
          "title_vi": "Nghe hiểu (Listening)",
          "duration_minutes": 30,
          "audio_available": false,
          "parts": [
            {
              "id": "test-2-ls-part-5",
              "part_number": 5,
              "part_label": "PART 5",
              "question_range": "QUESTIONS 21–25",
              "title_en": "Telephone message",
              "title_vi": "Điền thông tin tin nhắn điện thoại",
              "skill_category": "Listening",
              "layout_type": "form_listening",
              "instructions": "You will hear some information twice. Listen and complete questions 21–25.",
              "stimuli": [
                {
                  "id": "t2-ls-p5-form",
                  "kind": "form_card",
                  "title": "Telephone message",
                  "icon_hint": "phone",
                  "form_header": [
                    { "label": "To:", "value": "Jamie" },
                    { "label": "From:", "value": "Michael" }
                  ],
                  "footer_note": "You now have 8 minutes to write your answers on the answer sheet."
                }
              ],
              "source_pages": [51],
              "source_images": ["1797400651643_6703342410886711425_6703342410886711425_d60f800721e6c8efa29cadc224295a1e.jpg"],
              "questions": [
                {
                  "id": "t2-ls-p5-q21",
                  "original_number": "21",
                  "type": "fill_blank",
                  "stimulus_id": "t2-ls-p5-form",
                  "prompt": "Name of play:",
                  "blank_prefix": "The ",
                  "blank_suffix": " Party",
                  "options": [],
                  "correct_answer": "Dinner",
                  "accepted_answers": ["Dinner", "dinner"],
                  "marked_in_image": "Dinner (blue pen)",
                  "marked_matches_key": true,
                  "answer_confidence": "high",
                  "answer_verification_note": null,
                  "explanation_vi": "Tên vở kịch là 'The Dinner Party'. Cần điền danh từ 'Dinner' viết hoa chữ đầu.",
                  "has_visual_figure": true,
                  "figure_description": "Telephone message form row 21",
                  "source_image": "1797400651643_6703342410886711425_6703342410886711425_d60f800721e6c8efa29cadc224295a1e.jpg",
                  "page_number": 51
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### 4.3 Deterministic ETL Pipeline (`data/raw/batch_1..5.json` → `data/exam_master.json`)
The merger script (`scripts/build_exam_master.py`) executes 6 deterministic steps:
1. **Load & Validate:** Read `batch_1.json` through `batch_5.json`, asserting all 34 images are present with zero JSON parse errors.
2. **Canonical Page Ordering:** Extract integer `page_number` from `page_header` (falling back to reverse `image_index` order `35 - image_index` when cropped) and sort all 34 pages **ascending** by page number so Test 1 Paper 1 → Test 1 Paper 2 → Test 2 Paper 1 → Test 2 Paper 2 appear in authentic booklet order.
3. **Test & Paper Boundary Assignment:** Detect `Test 1` / `Test 2` and `PAPER 1 READING AND WRITING` / `PAPER 2 LISTENING` headers, propagating active `(test_id, paper_type)` forward across subsequent pages until the next boundary header.
4. **Cross-Page Continuation Stitching & Missing-Page Guard:** Merge sections where `continuation === "continues_from_prev"` or `"both"` into the immediately preceding `ExamPart` (joining `passage_text`, appending `questions[]`, deduplicating `source_pages[]` and `source_images[]`). If a passage-only page (e.g. p.20 / p.40) precedes a questions-only page (p.21 / p.41), attach the passage as `stimuli[0]` on the same `ExamPart`. If a photo page was skipped in the user's booklet (e.g. `p.42` Test 2 Part 5 `"Tigers"` passage), set `missing_page_note` and gracefully collapse the left split-pane to a single-column study banner rather than an empty pane!
5. **Stimulus Extraction & Layout Classification:**
   - Infer `layout_type` from `(paper_type, part_number, skill_category, question.type)`.
   - Assign deterministic Notice `style_variant` (`single`, `thick`, `double`, `rounded`, `mono`, `italic`) for Part 1 signs.
   - Generate `accepted_answers[]` for all `fill_blank` and `word_completion` questions (lowercase, trimmed, stripping optional currency/time punctuation variants like `6.45` ↔ `6:45`).
   - Compute `marked_matches_key` by normalizing `marked_in_image` against `correct_answer` & `accepted_answers`.
6. **Artifact Sync & Verification Gate:** Write `g:\onTADR\data\exam_master.json`, mirror into `g:\onTADR\web\src\data\exam_master.json`, copy the 34 `.jpg` images into `g:\onTADR\web\public\images/`, and print a summary table (tests, parts, questions, `needs_review` count, `marked_disagreements` count).

---

## 5. Complete Feature Matrix & Interaction Flows

| Module | Route (Hash) | Core Capabilities & UI/UX Pro Max Craft |
|---|---|---|
| **1. Home / Part Hub** | `#/` | • Test selector (`Tất cả`, `Test 1`, `Test 2`), Paper tabs (`Reading & Writing` vs `Listening`), mastery filter chips.<br>• 4-KPI strip (Overall Progress, Accuracy + KET Band, Mistakes/Flagged pill, Quick Resume / Launch Mock Exam).<br>• Modular Part cards grouped by Part 1–9 / Part 1–5 showing mastery bar, `X/Y đúng`, skill badge, `Ôn phần này` CTA, and quick `Xem ảnh đề` preview. |
| **2. Practice-by-Part Mode ("Ôn từng phần")** | `#/practice/:testId/:partId` | • Authentic Cambridge KET paper header, `Example: 0` + OMR grid, and Part-specific renderer (`Part 1`–`Part 9`, `Listening Part 1`–`5`).<br>• **Instant Check Toggle (`Kiểm tra ngay`):** Check immediately per question OR check whole part at once.<br>• **Vietnamese Explanation Drawer:** Grammar rule, text evidence, `key_vocab` chips, `hint_vi` progressive disclosure, and transparent `Ảnh gốc khoanh` comparison badge.<br>• **Bookmark / Flag (`F`)** per question.<br>• **Original Image Lightbox (`I` / `Xem ảnh đề gốc`):** Zoom (`100%`–`200%`), Rotate 90°, Pan, Page metadata.<br>• **Listening Fallback Banner:** Clearly indicates printed-paper mode when `audio_available === false`, with Web Speech API (`en-GB`) read-aloud for prompts/transcripts + key review. |
| **3. Full Mock Exam Mode ("Thi thử y chang đề gốc")** | `#/mock/:testId/:paperId` | • Distraction-free exam header with live `tabular-nums` countdown (`1:10:00` R&W / `0:30:00` Listening), amber warning `<10m`, red icon alert `<2m`.<br>• Part navigation tabs + **Collapsible OMR Question Navigator Grid** with 4 icon+color states (`Unanswered`, `Answered`, `Flagged`, `Current`).<br>• Responsive Split-Pane (`55% / 45%`) for Reading, Cloze, Notices, Dialogue Matching, and Information Transfer.<br>• Unsaved-exit confirmation guard + Submit Confirmation Dialog listing unanswered & flagged counts.<br>• **Detailed Score Report:** Overall %, Cambridge KET Band (`Distinction ≥90%`, `Merit 85–89%`, `Pass 70–84%`, `A1 <70%`), per-part horizontal bar chart + accessible `<table>`, instant `Ôn lại các câu sai` launcher. |
| **4. Mistake & Bookmark Review Mode ("Ôn câu sai & đánh dấu")** | `#/review` | • Unified queue combining all incorrect attempts (`mistakes`) and bookmarked questions (`flagged`), filterable by Test, Paper, Part, or Type (`Câu sai` / `Đánh dấu` / `Ảnh gốc khác đáp án`).<br>• Smart Mastery Graduation: answering a mistake correctly offers `Đánh dấu đã thuộc` (or auto-clears from active mistakes while preserving attempt stats). |
| **5. Keyboard Shortcuts & Local Persistence** | Global | • **Shortcuts (auto-disabled inside `<input>`/`<textarea>`, IME-safe):** `A`–`H` or `1`–`4` pick option, `←` / `→` prev/next question, `F` toggle flag, `Enter` check answer / advance, `H` toggle hint, `I` toggle original exam photo modal, `?` open shortcuts cheat-sheet, `Esc` close modal.<br>• **Persistence (`localStorage` key `ontadr_state_v1`):** Stores per-question attempt history, latest answers, flags, Part 9 writing drafts, completed mock exam history, theme (`light`/`dark`), and font-size preference (`normal`/`large`).<br>• **Data Portability:** One-click `Xuất tiến độ (.json)`, `Nhập tiến độ (.json)`, and confirmed `Đặt lại tiến độ` (with clear destructive confirmation dialog). |

---

## 6. Frontend Component Architecture (`g:\onTADR\web\`)

```text
g:\onTADR\
├── data\
│   ├── architecture.md               # This specification
│   ├── exam_master.json              # Canonical merged exam database
│   └── raw\batch_1..5.json           # OCR worker outputs (read-only after extraction)
├── design-system\
│   └── onthitienganhdaura\
│       ├── MASTER.md                 # UI/UX Pro Max master system
│       ├── tokens.css / tokens.json  # Generated base tokens
│       ├── exam-tokens.css           # Extended Light/Dark + KET paper tokens
│       ├── preview.html              # Visual design system preview
│       └── pages\
│           ├── part-hub.md           # Hub layout & hierarchy override
│           └── exam-workspace.md     # Exam paper & Part 1-9 renderer override
├── scripts\
│   └── build_exam_master.py          # ETL merger + validator + asset sync
├── start-app.bat                     # 1-click Windows launcher (serves web/dist)
└── web\
    ├── index.html                    # Viewport meta, Google Fonts, root mount
    ├── package.json                  # React 19, Vite 6, Tailwind v4, Lucide React
    ├── vite.config.ts                # base: './', @tailwindcss/vite
    ├── public\images\                # Synced 34 original exam .jpg photos
    └── src\
        ├── main.tsx                  # App mount + exam-tokens.css import
        ├── App.tsx                   # HashRouter + ThemeProvider + StoreProvider
        ├── types\exam.ts             # Canonical ExamMaster & UserProgress types
        ├── data\exam_master.json     # Static bundled exam data
        ├── store\
        │   └── progressStore.tsx     # Reducer + localStorage ontadr_state_v1 + export/import
        ├── hooks\
        │   ├── useExamShortcuts.ts   # IME-safe keyboard engine
        │   └── useCountdownTimer.ts  # Tabular-nums mock exam timer
        ├── utils\
        │   ├── grading.ts            # Forgiving answer normalizer & KET band scorer
        │   └── richText.tsx          # Safe renderer for <u>, **, *, inline (N) blanks (no raw XSS)
        ├── components\
        │   ├── layout\
        │   │   ├── TopNavBar.tsx
        │   │   └── SkipLink.tsx
        │   ├── exam\
        │   │   ├── ExamPaperHeader.tsx       # Authentic Test N / PAPER X / PART N banner
        │   │   ├── ExampleOmrBlock.tsx       # Example 0 + filled A-H / A-C OMR grid
        │   │   ├── QuestionNavigator.tsx     # OMR sidebar / mobile drawer (4 states)
        │   │   ├── ExplanationDrawer.tsx     # Vietnamese explanation + vocab + photo mark diff
        │   │   ├── OriginalImageModal.tsx    # Zoom/Rotate focus-trapped Lightbox
        │   │   ├── ShortcutsModal.tsx        # Keyboard shortcut reference
        │   │   ├── ListeningNoticeBar.tsx    # Graceful no-audio notice + EN-GB TTS
        │   │   └── renderers\
        │   │       ├── NoticesMatchingRenderer.tsx   # Part 1 (A-H stylized notices)
        │   │       ├── McqListRenderer.tsx           # Part 2, 3a, Listening MCQ
        │   │       ├── DialogueMatchingRenderer.tsx  # Part 3b (slot + reply bank)
        │   │       ├── SplitReadingRenderer.tsx      # Part 4 (sticky passage + Q21-27)
        │   │       ├── SplitClozeRenderer.tsx        # Part 5 (interactive blank pills)
        │   │       ├── WordCompletionRenderer.tsx    # Part 6 (first letter + dash slots)
        │   │       ├── OpenClozeRenderer.tsx         # Part 7 (inline inputs in letter)
        │   │       ├── InfoTransferRenderer.tsx      # Part 8 (dual cards + form)
        │   │       ├── FormListeningRenderer.tsx     # Listening Part 4-5 (Telephone message)
        │   │       └── GuidedWritingRenderer.tsx     # Part 9 (word counter + Band-5 rubric)
        └── pages\
            ├── PartHubPage.tsx               # Home / Part Hub (#/)
            ├── PracticePage.tsx              # Practice-by-Part (#/practice/:testId/:partId)
            ├── MockExamPage.tsx              # Full Mock Exam + Score Report (#/mock/:testId/:paperId)
            └── ReviewPage.tsx                # Mistakes & Bookmarks (#/review)
```

---

## 7. Pre-Delivery Quality Gate (For Builder & Verifier)

Before marking the Web App complete, verify EVERY item below:
1. **Build & Type Safety:** `npx tsc --noEmit` and `npm run build` pass with 0 errors and 0 broken asset links; `start-app.bat` launches cleanly on `http://127.0.0.1:4173`.
2. **Data Fidelity:** All 34 images accounted for, sorted ascending by real printed page number; zero truncated passages; every `source_image` resolves in `OriginalImageModal`; handwritten mark disagreements visibly flagged.
3. **UI/UX Pro Max Compliance:**
   - Zero emojis as UI icons (100% `lucide-react` SVGs with proper `aria-hidden` / `aria-label`).
   - All light & dark theme pairs match `exam-tokens.css` (`>= 4.5:1` text, `>= 3.0:1` UI borders).
   - Touch targets `>= 44×44px` with `>= 8px` gaps; zero horizontal overflow at `375px`, `768px`, `1024px`, `1440px`.
   - Visible `:focus-visible` rings, unobscured behind sticky toolbars (`scroll-padding-top`), focus-trapped modals closing on `Escape`, and `prefers-reduced-motion` honored.
   - Safe rich-text renderer (`<u>`, `**`, `*`) uses React AST/tokens — NEVER unsafe `dangerouslySetInnerHTML` on untrusted strings.
4. **End-to-End Functional Verification:**
   - Complete at least 1 full Part in Practice Mode (instant check, hint, Vietnamese explanation, original photo lightbox, flag).
   - Complete & submit 1 Mock Exam (timer ticks in `tabular-nums`, OMR navigator updates all 4 states, Score Report renders per-part chart + table, `Ôn lại các câu sai` populates Review Mode).
   - Reload page → verify `localStorage` (`ontadr_state_v1`) preserves answers, flags, theme, and progress; verify Export/Import/Reset works cleanly.
