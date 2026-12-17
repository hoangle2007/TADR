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
  | 'sign_notice'
  | 'mcq'
  | 'dialogue'
  | 'reading_mcq'
  | 'true_false_ng'
  | 'cloze'
  | 'word_completion'
  | 'fill_blank'
  | 'matching'
  | 'sentence_transform'
  | 'error_identification'
  | 'pronunciation_stress'
  | 'writing'
  | 'other';

export type PartLayoutType =
  | 'notices_matching'
  | 'mcq_list'
  | 'dialogue_matching'
  | 'split_reading'
  | 'split_cloze'
  | 'word_completion_list'
  | 'inline_open_cloze'
  | 'split_info_transfer'
  | 'guided_writing'
  | 'form_listening'
  | 'picture_listening';

export type NoticeStyleVariant =
  | 'single'
  | 'thick'
  | 'double'
  | 'rounded'
  | 'mono'
  | 'italic';

export interface ExamMaster {
  schema_version: string;
  meta: {
    title: string;
    exam_standard: string;
    generated_at: string;
    total_source_images: number;
    total_tests: number;
    total_parts: number;
    total_questions: number;
    verification_summary: {
      high_confidence: number;
      medium_confidence: number;
      needs_review: number;
      marked_disagreements: number;
    };
    image_rotations?: Record<string, number>;
    dataset_notes?: string[];
  };
  tests: ExamTest[];
}

export interface ExamTest {
  id: string;
  test_number: number;
  title: string;
  subtitle_vi: string;
  page_range: [number, number];
  papers: ExamPaper[];
}

export interface ExamPaper {
  id: string;
  paper_type: PaperType;
  paper_number: number;
  title_en: string;
  title_vi: string;
  duration_minutes: number;
  audio_available: boolean;
  total_questions: number;
  parts: ExamPart[];
}

export interface ExamExample {
  number: string;
  prompt: string;
  answer: string;
  omr_choices?: string[];
  note_vi?: string | null;
}

export interface NoticeCardItem {
  key: string;
  lines: string[];
  style_variant: NoticeStyleVariant;
  is_example_used?: boolean;
}

export interface FormHeaderField {
  label: string;
  value: string;
}

export interface ExamStimulus {
  id: string;
  kind:
    | 'notices_bank'
    | 'reply_bank'
    | 'reading_passage'
    | 'dialogue_script'
    | 'dual_source_cards'
    | 'form_card'
    | 'writing_prompt';
  title?: string | null;
  subtitle?: string | null;
  icon_hint?: 'phone' | 'mail' | 'ticket' | 'note' | 'poster' | null;
  text?: string | null;
  notices?: NoticeCardItem[];
  bank_options?: { key: string; text: string }[];
  secondary_card?: { title?: string | null; text: string } | null;
  form_header?: FormHeaderField[];
  footer_note?: string | null;
}

export interface ExamPart {
  id: string;
  part_number: number;
  part_label: string;
  question_range: string;
  title_en: string;
  title_vi: string;
  skill_category: SkillCategory;
  layout_type: PartLayoutType;
  instructions: string;
  example?: ExamExample | null;
  stimuli: ExamStimulus[];
  source_pages: number[];
  source_images: string[];
  missing_page_note?: string | null;
  visual_layout_notes?: string;
  default_rotation_deg?: number;
  image_rotations?: Record<string, number>;
  questions: ExamQuestion[];
}

export interface QuestionOption {
  key: string;
  text: string;
}

export interface ExamQuestion {
  id: string;
  original_number: string;
  type: QuestionType;
  stimulus_id?: string | null;
  prompt: string;
  blank_prefix?: string | null;
  blank_suffix?: string | null;
  word_mask?: string | null;
  options: QuestionOption[];
  correct_answer: string;
  accepted_answers?: string[];
  marked_in_image: string | null;
  marked_matches_key: boolean | null;
  answer_confidence: 'high' | 'medium' | 'needs_review';
  answer_verification_note: string | null;
  explanation_vi: string;
  translation_vi?: string | null;
  step_by_step_vi?: string[];
  wrong_options_vi?: string | null;
  exam_tip_vi?: string | null;
  hint_vi?: string | null;
  grammar_point?: string | null;
  key_vocab?: { word: string; meaning_vi: string }[];
  writing_rubric?: {
    min_words: number;
    max_words: number;
    checklist_vi: string[];
    sample_answer: string;
  } | null;
  has_visual_figure: boolean;
  figure_description: string | null;
  source_image: string;
  page_number: number | null;
  default_rotation_deg?: number;
}

/* ==========================================================================
   User Progress & Local Storage Schema (`ontadr_state_v1`)
   ========================================================================== */

export interface QuestionAttempt {
  questionId: string;
  answer: string;
  checked: boolean;
  isCorrect: boolean;
  everWrong: boolean;
  masteredMistake: boolean;
  attemptsCount: number;
  updatedAt: string;
}

export interface MockPartBreakdown {
  partId: string;
  partLabel: string;
  titleVi: string;
  correct: number;
  total: number;
  gradableTotal: number;
}

export interface MockExamRecord {
  id: string;
  testId: string;
  paperId: string;
  paperTitle: string;
  submittedAt: string;
  durationSeconds: number;
  correctCount: number;
  totalGradable: number;
  percentage: number;
  bandLabel: string;
  answers: Record<string, string>;
  flaggedIds: string[];
  breakdown: MockPartBreakdown[];
}

export interface ActiveMockSession {
  paperId: string;
  testId: string;
  startedAt: string;
  remainingSeconds: number;
  answers: Record<string, string>;
  flagged: Record<string, boolean>;
  currentPartId: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  fontSize: 'normal' | 'large';
  instantCheck: boolean;
}

export interface LastVisitedLocation {
  route: string;
  label: string;
  sublabel: string;
  updatedAt: string;
}

export interface UserProgressState {
  version: 1;
  attempts: Record<string, QuestionAttempt>;
  flags: Record<string, boolean>;
  writingDrafts: Record<string, string>;
  writingChecks: Record<string, boolean[]>;
  mockHistory: MockExamRecord[];
  activeMockSessions: Record<string, ActiveMockSession>;
  preferences: UserPreferences;
  lastVisited: LastVisitedLocation | null;
}

export interface FlatQuestionContext {
  question: ExamQuestion;
  part: ExamPart;
  paper: ExamPaper;
  test: ExamTest;
}
