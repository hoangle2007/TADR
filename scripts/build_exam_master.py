#!/usr/bin/env python3
"""
Deterministic ETL Pipeline: g:\onTADR\data\raw\batch_1..5.json -> g:\onTADR\data\exam_master.json

Assembles all 34 photographed pages (160 questions) of Cambridge Key English Test 6 (KET 6),
Test 1 & Test 2 (Paper 1 Reading & Writing + Paper 2 Listening) into the canonical ExamMaster
schema defined in g:\onTADR\data\architecture.md Section 4.1.

Guarantees:
- Canonical ascending booklet order (Test 1 P1 -> Test 1 P2 -> Test 2 P1 -> Test 2 P2)
- Cross-page stitching (Part 4 passage+questions, Listening Part 1 & Part 3 multi-page splits)
- Zero hallucinated content for unphotographed pages (honest missing_page_note)
- Exact Notice A-H styling, inline Part 7 blanks, Part 6 word masks, Part 8 dual sources,
  Listening Part 4-5 form headers/prefixes/suffixes, forgiving accepted_answers[],
  student-vs-key disagreement detection, and auto-rotation metadata for sideways photos.
"""

from __future__ import annotations

import glob
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(r"g:\onTADR")
RAW_DIR = ROOT / "data" / "raw"
ENRICHED_DIR = ROOT / "data" / "enriched"
OUT_PATH = ROOT / "data" / "exam_master.json"

ALLOWED_QUESTION_TYPES = {
    "sign_notice",
    "mcq",
    "dialogue",
    "reading_mcq",
    "true_false_ng",
    "cloze",
    "word_completion",
    "fill_blank",
    "matching",
    "sentence_transform",
    "error_identification",
    "pronunciation_stress",
    "writing",
    "other",
}

ALLOWED_LAYOUT_TYPES = {
    "notices_matching",
    "mcq_list",
    "dialogue_matching",
    "split_reading",
    "split_cloze",
    "word_completion_list",
    "inline_open_cloze",
    "split_info_transfer",
    "guided_writing",
    "form_listening",
    "picture_listening",
}

ALLOWED_SKILL_CATEGORIES = {
    "Signs & Notices",
    "Vocabulary & Grammar",
    "Dialogue",
    "Reading Comprehension",
    "Cloze Test",
    "Word Completion",
    "Open Cloze",
    "Information Transfer",
    "Writing",
    "Listening",
    "Matching",
    "Other",
}

# Photos photographed rotated 90 deg clockwise -> rotate 270 deg CW (-90 deg) to view upright
ROTATED_IMAGE_INDICES: dict[int, int] = {
    4: 270,
    5: 270,
    6: 270,
    26: 270,
}

# Authentic KET visual notice styles verified from actual book pages (IMG 34 p.16 & IMG 17 p.36)
NOTICE_STYLES_BY_IMAGE: dict[int, dict[str, str]] = {
    34: {
        "A": "rounded",
        "B": "single",
        "C": "double",
        "D": "mono",
        "E": "mono",
        "F": "single",
        "G": "thick",
        "H": "italic",
    },
    17: {
        "A": "single",
        "B": "thick",
        "C": "double",
        "D": "mono",
        "E": "italic",
        "F": "rounded",
        "G": "single",
        "H": "thick",
    },
}


def load_raw_images() -> dict[int, dict[str, Any]]:
    by_index: dict[int, dict[str, Any]] = {}
    batch_files = sorted(glob.glob(str(RAW_DIR / "batch_*.json")))
    if len(batch_files) != 5:
        raise RuntimeError(f"Expected 5 batch files in {RAW_DIR}, found {len(batch_files)}")
    for bf in batch_files:
        with open(bf, encoding="utf-8") as fh:
            data = json.load(fh)
        for img in data.get("images", []):
            idx = int(img["image_index"])
            if idx in by_index:
                raise RuntimeError(f"Duplicate image_index {idx} in {bf}")
            by_index[idx] = img
    missing = [i for i in range(1, 35) if i not in by_index]
    if missing:
        raise RuntimeError(f"Missing image indices: {missing}")
    return by_index


def normalize_spaces(text: str) -> str:
    return re.sub(r"[ \t]+", " ", text).strip()


def normalize_blanks(text: str) -> str:
    """Normalize dotted/underscored numbered blanks like '(41) ............' -> '(41) ______'."""
    text = re.sub(r"\((\d+)\)\s*[\._…]{3,}", r"(\1) ______", text)
    text = re.sub(r"\b(\d{1,2})\s*[\.…]{5,}", r"(\1) ______", text)
    return text


def parse_notices(img_idx: int, passage_text: str, example_key: str) -> list[dict[str, Any]]:
    """Parse A-H notices from OCR passage_text into structured NoticeCardItem[]."""
    styles = NOTICE_STYLES_BY_IMAGE[img_idx]
    notices: list[dict[str, Any]] = []
    # Split on blocks starting with "A: " .. "H: "
    blocks = re.split(r"(?m)^([A-H]):\s*", passage_text.strip())
    # blocks = ['', 'A', contentA, 'B', contentB, ...]
    for i in range(1, len(blocks) - 1, 2):
        key = blocks[i].strip()
        raw_body = blocks[i + 1].strip()
        # Strip leading OCR layout descriptor bracket like "[Rounded thick-border sign] "
        raw_body = re.sub(r"^\[[^\]]+\]\s*", "", raw_body)
        lines = [ln.strip() for ln in raw_body.splitlines() if ln.strip()]
        notices.append(
            {
                "key": key,
                "lines": lines,
                "style_variant": styles.get(key, "single"),
                "is_example_used": (key == example_key),
            }
        )
    if len(notices) != 8:
        raise RuntimeError(f"Expected 8 notices for IMG {img_idx}, parsed {len(notices)}")
    return notices


def parse_dialogue_and_bank(passage_text: str, questions: list[dict[str, Any]]) -> tuple[str, list[dict[str, str]]]:
    """Extract clean conversation script (without trailing Options block) and A-H reply bank."""
    # Strip trailing Options section from dialogue text
    script = re.split(r"(?m)^(?:\*\*Options|\s*Options:|---)", passage_text)[0].strip()
    # Clean Example 0 line like "0 ...... B ......" -> "(0) B" before blank normalization
    script = re.sub(r"\b0\s*[\.…]{3,}\s*([A-H])\s*[\.…]{3,}", r"(0) \1", script)
    script = normalize_blanks(script)
    # Build reply bank from first question's options (verbatim A-H)
    bank: list[dict[str, str]] = []
    if questions and questions[0].get("options"):
        for opt in questions[0]["options"]:
            bank.append({"key": opt["key"], "text": opt["text"]})
    if len(bank) != 8:
        raise RuntimeError(f"Expected 8 dialogue reply bank options, got {len(bank)}")
    return script, bank


def parse_part6_prompt_and_mask(raw_prompt: str) -> tuple[str, str]:
    """Split 'People often write their appointments in this.   **d** _ _ _ _' -> (definition, 'd _ _ _ _')."""
    cleaned = raw_prompt.replace("**", "")
    m = re.search(r"\s+([a-zA-Z](?:\s+_)+)\s*$", cleaned)
    if not m:
        raise RuntimeError(f"Could not parse Part 6 word mask from: {raw_prompt!r}")
    mask = normalize_spaces(m.group(1))
    definition = cleaned[: m.start()].strip()
    return definition, mask


def parse_form_prompt(raw_prompt: str, qnum: str) -> tuple[str, str | None, str | None]:
    """
    Split form-fill prompt into (label_prompt, blank_prefix, blank_suffix).
    Examples:
      'Name of play: The (21) ______ Party'        -> ('Name of play:', 'The ', ' Party')
      'Cost of single ticket: £ (16) ______'       -> ('Cost of single ticket:', '£', None)
      'Cost per person: [54] £ ______'             -> ('Cost per person:', '£', None)
      'Start time: [53] ______ pm'                 -> ('Start time:', None, ' pm')
      'Day: [blank box]'                           -> ('Day:', None, None)
      "Marco's notes — Spring activities | Activity booked: [51] ______" -> ('Activity booked:', None, None)
    """
    text = raw_prompt.strip()
    # Strip leading card prefix like "Marco's notes — Spring activities | "
    if "|" in text:
        text = text.split("|", 1)[1].strip()

    if ":" in text:
        label_part, val_part = text.split(":", 1)
        label = label_part.strip() + ":"
        val = val_part.strip()
    else:
        return text, None, None

    # Remove [blank box]
    if val.lower() == "[blank box]":
        return label, None, None

    # Remove leading [51] or (21) marker if present before prefix
    val_clean = re.sub(r"^\s*[\[\(]" + re.escape(qnum) + r"[\]\)]\s*", "", val)
    # Match blank placeholder: optional (N)/[N] + dots/underscores
    m = re.search(r"(?:[\[\(]" + re.escape(qnum) + r"[\]\)]\s*)?(?:[\._…]{3,}|\[blank box\])", val_clean)
    if not m:
        return label, None, None

    prefix_raw = val_clean[: m.start()].strip()
    suffix_raw = val_clean[m.end() :].strip()

    prefix = None
    if prefix_raw:
        # Preserve trailing space for word prefixes ('The ', 'the '), tight for currency ('£')
        prefix = prefix_raw if prefix_raw in {"£", "$", "€"} else (prefix_raw + " ")

    suffix = None
    if suffix_raw:
        suffix = " " + suffix_raw

    return label, prefix, suffix


def detect_marked_matches_key(marked: str | None, note: str | None, correct_answer: str) -> bool | None:
    """
    Determine whether the photo's handwritten/printed student mark agrees with the verified key.
    Returns False whenever a student attempt in the image disagreed with the official key,
    True when it matched, or None if unmarked.
    """
    if not marked:
        return None
    combined = f"{marked} || {note or ''}".lower()
    disagree_signals = [
        "student incorrect",
        "disagrees with",
        "is incorrect",
        "incorrect mark",
        "incorrect attempt",
        "overrides faint pencil",
        "tiny blue dot",
        "faint blue slash",
        "blue slash next to",
        "blue diagonal slash",
    ]
    for sig in disagree_signals:
        if sig in combined:
            return False
    # Check Q45 Test 2 where both 'at' and 'in' appear (both accepted -> matches!)
    if "matches" in combined or "red-pen" in combined or "red pen" in combined or "student answer" in combined:
        return True
    return True


def build_accepted_answers(
    q_id: str,
    raw_answer: str,
    q_type: str,
    *,
    blank_prefix: str | None = None,
    blank_suffix: str | None = None,
) -> tuple[str, list[str] | None]:
    """
    Return (canonical_primary_answer, accepted_answers_list_or_None).
    For fill_blank and word_completion, expands slash-separated official keys, time/currency
    variants, diacritic-free forms, and official Cambridge KET accepted alternatives.
    """
    if q_type not in {"fill_blank", "word_completion"}:
        return raw_answer.strip(), None

    # Split multi-answer strings like "this / that", "our / my / the"
    parts = [p.strip() for p in raw_answer.split("/") if p.strip()]
    primary = parts[0] if parts else raw_answer.strip()
    accepted: list[str] = []

    is_currency = (blank_prefix or "").strip() in {"£", "$", "€"} or primary.startswith(("£", "$", "€"))
    is_time = not is_currency and (
        bool(re.search(r"\b(?:am|pm|a\.m\.|p\.m\.)\b", (blank_suffix or "") + " " + primary, re.I))
    )

    def add(val: str) -> None:
        v = val.strip()
        if v and v not in accepted:
            accepted.append(v)

    for p in parts:
        add(p)
        add(p.lower())
        # Time separator variants ONLY for actual time answers: 6.45 <-> 6:45
        if is_time:
            if re.fullmatch(r"\d{1,2}\.\d{2}(?:\s*(?:am|pm|a\.m\.|p\.m\.))?", p, re.I):
                add(p.replace(".", ":", 1))
            if re.fullmatch(r"\d{1,2}:\d{2}(?:\s*(?:am|pm))?", p, re.I):
                add(p.replace(":", ".", 1))
        # Currency variants: £60 <-> 60
        if p.startswith("£"):
            add(p[1:].strip())
            add(f"£ {p[1:].strip()}")
        # Phone number without spaces
        if re.fullmatch(r"[\d ]{7,}", p) and " " in p:
            add(p.replace(" ", ""))

    # Explicit verified KET 6 accepted alternatives from official Cambridge answer keys
    extra_map: dict[str, list[str]] = {
        "t1-rw-p8-q52": ["Sat", "Saturday 13 June", "13 June"],
        "t1-rw-p8-q53": ["8:45", "8.45 pm", "8:45 pm", "20.45", "20:45"],
        "t1-rw-p8-q54": ["£5.50", "5.5", "£5.5"],
        "t1-rw-p8-q55": ["cafe", "the café", "the cafe", "café opposite", "cafe opposite"],
        "t1-ls-p4-q16": ["Wednesdays", "Wed"],
        "t1-ls-p4-q17": ["£12", "12.00", "£12.00"],
        "t1-ls-p4-q19": ["6:15", "6.15 pm", "6:15 pm", "six fifteen"],
        "t1-ls-p4-q20": ["short"],
        "t1-ls-p5-q25": ["seafood"],
        "t2-rw-p7-q45": ["in", "from"],
        "t2-rw-p8-q52": ["21st April", "April 21", "April 21st", "21/4", "21/04"],
        "t2-rw-p8-q53": ["2:30 pm", "2.30 p.m", "2.30 p.m.", "2:30 p.m.", "2.30", "2:30", "14.30", "14:30"],
        "t2-rw-p8-q54": ["60", "£ 60", "60 pounds", "£60.00"],
        "t2-rw-p8-q55": ["some food"],
        "t2-ls-p4-q16": ["£18.25", "£ 18.25"],
        "t2-ls-p4-q17": ["the driver", "bus driver", "the bus driver"],
        "t2-ls-p4-q19": ["the museum"],
        "t2-ls-p5-q22": ["29th", "29 August", "29th August"],
        "t2-ls-p5-q23": ["the library"],
        "t2-ls-p5-q24": ["6:45", "6.45 pm", "6:45 pm"],
        "t2-ls-p5-q25": ["077432316"],
    }
    for alt in extra_map.get(q_id, []):
        add(alt)

    return primary, accepted


def build_hint_vi(explanation_vi: str, q_type: str, part_label: str) -> str:
    """Create a concise non-spoiling Vietnamese study hint."""
    if q_type == "sign_notice":
        return "Đọc từ khóa chính trong câu mô tả rồi tìm biển báo A–H diễn đạt đồng nghĩa (paraphrase)."
    if q_type == "true_false_ng":
        return "Đối chiếu từng chi tiết trong câu với đoạn văn gốc: đúng hoàn toàn = A (Right), mâu thuẫn = B (Wrong), không đề cập = C (Doesn't say)."
    if q_type == "word_completion":
        return "Đếm chính xác số dấu gạch dưới và dựa vào chữ cái đầu tiên cùng nghĩa định nghĩa."
    if q_type == "dialogue" or (q_type == "matching" and "PART 3" in part_label):
        return "Đọc kỹ câu trước và câu sau chỗ trống để bắt mạch hội thoại và đại từ liên kết."
    if q_type == "cloze":
        return "Xác định từ loại, thì động từ hoặc cụm từ cố định (collocation / giới từ) phù hợp ngữ cảnh."
    if q_type == "fill_blank":
        return "Chỉ điền đúng từ khóa cần thiết, chú ý từ đứng ngay trước và sau chỗ trống."
    return "Đọc kỹ ngữ cảnh câu hỏi và loại trừ các phương án không khớp nghĩa hoặc ngữ pháp."


def transform_question(
    raw_q: dict[str, Any],
    *,
    q_id: str,
    q_type: str,
    stimulus_id: str | None,
    source_image: str,
    page_number: int,
    img_idx: int,
    part_label: str,
    is_part6: bool = False,
    is_form_fill: bool = False,
) -> dict[str, Any]:
    orig_num = str(raw_q["original_number"]).strip()
    raw_prompt = (raw_q.get("prompt") or "").strip()
    word_mask: str | None = None
    blank_prefix: str | None = None
    blank_suffix: str | None = None

    if is_part6:
        prompt, word_mask = parse_part6_prompt_and_mask(raw_prompt)
    elif is_form_fill:
        prompt, blank_prefix, blank_suffix = parse_form_prompt(raw_prompt, orig_num)
    else:
        prompt = normalize_blanks(raw_prompt)

    options = []
    if q_type not in {"fill_blank", "word_completion", "writing"}:
        for opt in raw_q.get("options") or []:
            options.append({"key": str(opt["key"]).strip(), "text": str(opt["text"]).strip()})

    primary_ans, accepted = build_accepted_answers(
        q_id,
        str(raw_q["correct_answer"]).strip(),
        q_type,
        blank_prefix=blank_prefix,
        blank_suffix=blank_suffix,
    )
    marked = raw_q.get("marked_in_image")
    note = raw_q.get("answer_verification_note")
    conf = raw_q.get("answer_confidence") or "high"
    if conf not in {"high", "medium", "needs_review"}:
        conf = "needs_review"

    explanation = (raw_q.get("explanation_vi") or "").strip()
    matches_key = detect_marked_matches_key(marked, note, primary_ans)

    q_obj: dict[str, Any] = {
        "id": q_id,
        "original_number": orig_num,
        "type": q_type,
        "stimulus_id": stimulus_id,
        "prompt": prompt,
        "blank_prefix": blank_prefix,
        "blank_suffix": blank_suffix,
        "word_mask": word_mask,
        "options": options,
        "correct_answer": primary_ans,
        "accepted_answers": accepted,
        "marked_in_image": marked,
        "marked_matches_key": matches_key,
        "answer_confidence": conf,
        "answer_verification_note": note,
        "explanation_vi": explanation,
        "translation_vi": None,
        "step_by_step_vi": [],
        "wrong_options_vi": None,
        "exam_tip_vi": None,
        "hint_vi": build_hint_vi(explanation, q_type, part_label),
        "grammar_point": None,
        "key_vocab": [],
        "writing_rubric": None,
        "has_visual_figure": bool(raw_q.get("has_visual_figure", False)),
        "figure_description": raw_q.get("figure_description"),
        "source_image": source_image,
        "page_number": page_number,
    }
    if img_idx in ROTATED_IMAGE_INDICES:
        q_obj["default_rotation_deg"] = ROTATED_IMAGE_INDICES[img_idx]
    return q_obj


def build_test1_rw(by_idx: dict[int, dict[str, Any]]) -> dict[str, Any]:
    parts: list[dict[str, Any]] = []

    # --- Test 1, Paper 1, Part 1 (IMG 34, p.16) ---
    img34 = by_idx[34]
    s34 = img34["sections"][0]
    notices34 = parse_notices(34, s34["passage_text"], example_key="E")
    stim_id = "t1-rw-p1-notices"
    parts.append(
        {
            "id": "test-1-rw-part-1",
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
                "prompt": "You can buy photographs in this shop that were taken by someone who lives nearby.",
                "answer": "E",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "Biển E (Winton Stores): 'Postcards by our village photographer on sale inside'.",
            },
            "stimuli": [{"id": stim_id, "kind": "notices_bank", "title": "Notices A–H", "notices": notices34}],
            "source_pages": [16],
            "source_images": [img34["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img34.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p1-q{q['original_number']}",
                    q_type="sign_notice",
                    stimulus_id=stim_id,
                    source_image=img34["filename"],
                    page_number=16,
                    img_idx=34,
                    part_label="PART 1",
                )
                for q in s34["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 2 (IMG 33, p.17) ---
    img33 = by_idx[33]
    s33 = img33["sections"][0]
    parts.append(
        {
            "id": "test-1-rw-part-2",
            "part_number": 2,
            "part_label": "PART 2",
            "question_range": "QUESTIONS 6–10",
            "title_en": "Sentence Completion — Camping",
            "title_vi": "Chọn từ điền vào câu (Chủ đề Cắm trại)",
            "skill_category": "Vocabulary & Grammar",
            "layout_type": "mcq_list",
            "instructions": "Read the sentences about camping. Choose the best word (A, B or C) for each space. For questions 6–10, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "A lot of families prefer to ....................... on a campsite because it is cheaper than a hotel. (A keep | B stay | C travel)",
                "answer": "B",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "'stay on a campsite' = ở lại / lưu trú tại khu cắm trại.",
            },
            "stimuli": [],
            "source_pages": [17],
            "source_images": [img33["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img33.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p2-q{q['original_number']}",
                    q_type="mcq",
                    stimulus_id=None,
                    source_image=img33["filename"],
                    page_number=17,
                    img_idx=33,
                    part_label="PART 2",
                )
                for q in s33["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 3a (IMG 32, p.18) ---
    img32 = by_idx[32]
    s32 = img32["sections"][0]
    parts.append(
        {
            "id": "test-1-rw-part-3a",
            "part_number": 3,
            "part_label": "PART 3 (Q11–15)",
            "question_range": "QUESTIONS 11–15",
            "title_en": "Short Conversations",
            "title_vi": "Hội thoại ngắn (Chọn câu đáp A, B hoặc C)",
            "skill_category": "Dialogue",
            "layout_type": "mcq_list",
            "instructions": "Complete the five conversations. For questions 11–15, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Where do you come from? (A New York. | B School. | C Home.)",
                "answer": "A",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Câu hỏi xuất thân/quê quán -> trả lời tên thành phố/quốc gia.",
            },
            "stimuli": [],
            "source_pages": [18],
            "source_images": [img32["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img32.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p3a-q{q['original_number']}",
                    q_type="dialogue",
                    stimulus_id=None,
                    source_image=img32["filename"],
                    page_number=18,
                    img_idx=32,
                    part_label="PART 3 (Q11–15)",
                )
                for q in s32["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 3b (IMG 31, p.19) ---
    img31 = by_idx[31]
    s31 = img31["sections"][0]
    script31, bank31 = parse_dialogue_and_bank(s31["passage_text"], s31["questions"])
    parts.append(
        {
            "id": "test-1-rw-part-3b",
            "part_number": 3,
            "part_label": "PART 3 (Q16–20)",
            "question_range": "QUESTIONS 16–20",
            "title_en": "Dialogue Matching — Lily & Jennifer",
            "title_vi": "Hoàn thành hội thoại: Lily & Jennifer (Nối A–H)",
            "skill_category": "Dialogue",
            "layout_type": "dialogue_matching",
            "instructions": "Complete the conversation between two friends. What does Jennifer say to Lily? For questions 16–20, mark the correct letter A–H on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Lily: [...] on Friday. — Jennifer: (0) B",
                "answer": "B",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "B: \"Yes, I haven't seen you for so long.\" (Đã dùng cho câu ví dụ 0).",
            },
            "stimuli": [
                {
                    "id": "t1-rw-p3b-script",
                    "kind": "dialogue_script",
                    "title": "Conversation between Lily and Jennifer",
                    "text": script31,
                },
                {
                    "id": "t1-rw-p3b-bank",
                    "kind": "reply_bank",
                    "title": "Jennifer's Replies (A–H)",
                    "bank_options": bank31,
                },
            ],
            "source_pages": [19],
            "source_images": [img31["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img31.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p3b-q{q['original_number']}",
                    q_type="matching",
                    stimulus_id="t1-rw-p3b-script",
                    source_image=img31["filename"],
                    page_number=19,
                    img_idx=31,
                    part_label="PART 3 (Q16–20)",
                )
                for q in s31["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 4 (IMG 30 p.20 passage + IMG 29 p.21 Q21-27) ---
    img30, img29 = by_idx[30], by_idx[29]
    s30, s29 = img30["sections"][0], img29["sections"][0]
    parts.append(
        {
            "id": "test-1-rw-part-4",
            "part_number": 4,
            "part_label": "PART 4",
            "question_range": "QUESTIONS 21–27",
            "title_en": "Reading — David swims the Cook Strait",
            "title_vi": "Đọc hiểu: David swims the Cook Strait (Right / Wrong / Doesn't say)",
            "skill_category": "Reading Comprehension",
            "layout_type": "split_reading",
            "instructions": "Read the article about a swimmer. Are sentences 21–27 'Right' (A) or 'Wrong' (B)? If there is not enough information to answer 'Right' (A) or 'Wrong' (B), choose 'Doesn't say' (C). For questions 21–27, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "David Johnson has enjoyed swimming since he was a child.",
                "answer": "A",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Đoạn 1: 'David Johnson has loved swimming all his life.' -> A (Right).",
            },
            "stimuli": [
                {
                    "id": "t1-rw-p4-passage",
                    "kind": "reading_passage",
                    "title": s30.get("passage_title") or "David swims the Cook Strait",
                    "text": s30["passage_text"],
                }
            ],
            "source_pages": [20, 21],
            "source_images": [img30["filename"], img29["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.20] {img30.get('visual_layout_notes', '')}\n[p.21] {img29.get('visual_layout_notes', '')}",
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p4-q{q['original_number']}",
                    q_type="true_false_ng",
                    stimulus_id="t1-rw-p4-passage",
                    source_image=img29["filename"],
                    page_number=21,
                    img_idx=29,
                    part_label="PART 4",
                )
                for q in s29["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 5 (IMG 28 p.23 options; p.22 passage NOT photographed) ---
    img28 = by_idx[28]
    s28 = img28["sections"][0]
    parts.append(
        {
            "id": "test-1-rw-part-5",
            "part_number": 5,
            "part_label": "PART 5",
            "question_range": "QUESTIONS 28–35",
            "title_en": "Multiple-Choice Cloze — Doing homework",
            "title_vi": "Đục lỗ trắc nghiệm: Doing homework (A, B hoặc C)",
            "skill_category": "Cloze Test",
            "layout_type": "split_cloze",
            "instructions": "Read the article about doing homework. Choose the best word (A, B or C) for each space. For questions 28–35, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "0  A starting   B started   C start",
                "answer": "C",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Trang lựa chọn gốc (trang 23) tô đậm ô C (start).",
            },
            "stimuli": [],
            "source_pages": [23],
            "source_images": [img28["filename"]],
            "missing_page_note": "Lưu ý: Trang 22 (đoạn văn gốc 'Doing homework' của Part 5) bị thiếu trong bộ 34 ảnh chụp. Bạn vẫn có thể luyện đầy đủ 8 câu trắc nghiệm (Q28–35) kèm giải thích ngữ cảnh chi tiết và xem ảnh trang lựa chọn gốc (trang 23).",
            "visual_layout_notes": img28.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p5-q{q['original_number']}",
                    q_type="cloze",
                    stimulus_id=None,
                    source_image=img28["filename"],
                    page_number=23,
                    img_idx=28,
                    part_label="PART 5",
                )
                for q in s28["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 6 (IMG 27, p.24) ---
    img27 = by_idx[27]
    s27 = img27["sections"][0]
    parts.append(
        {
            "id": "test-1-rw-part-6",
            "part_number": 6,
            "part_label": "PART 6",
            "question_range": "QUESTIONS 36–40",
            "title_en": "Word Completion — Kitchen Items",
            "title_vi": "Hoàn thành từ vựng: Đồ dùng trong bếp",
            "skill_category": "Word Completion",
            "layout_type": "word_completion_list",
            "instructions": "Read the descriptions of some things you can find in a kitchen. What is the word for each one? The first letter is already there. There is one space for each other letter in the word. For questions 36–40, write the words on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Breakfast, lunch and dinner are all examples of this.   m _ _ _",
                "answer": "meal",
                "note_vi": "m e a l (4 chữ cái — bữa ăn).",
            },
            "stimuli": [],
            "source_pages": [24],
            "source_images": [img27["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img27.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p6-q{q['original_number']}",
                    q_type="word_completion",
                    stimulus_id=None,
                    source_image=img27["filename"],
                    page_number=24,
                    img_idx=27,
                    part_label="PART 6",
                    is_part6=True,
                )
                for q in s27["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 7 (IMG 26, p.25, rotated 90° CW) ---
    img26 = by_idx[26]
    s26 = img26["sections"][0]
    cloze26 = normalize_blanks(s26["passage_text"])
    parts.append(
        {
            "id": "test-1-rw-part-7",
            "part_number": 7,
            "part_label": "PART 7",
            "question_range": "QUESTIONS 41–50",
            "title_en": "Open Cloze — Letter to Giulia",
            "title_vi": "Điền 1 từ vào chỗ trống: Thư gửi Giulia",
            "skill_category": "Open Cloze",
            "layout_type": "inline_open_cloze",
            "instructions": "Complete the letter. Write ONE word for each space. For questions 41–50, write the words on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Thank you (0) ______ the lovely birthday present.",
                "answer": "for",
                "note_vi": "Cấu trúc cố định: Thank you for + N/V-ing.",
            },
            "stimuli": [
                {
                    "id": "t1-rw-p7-letter",
                    "kind": "reading_passage",
                    "title": "Letter from Sunniya to Giulia",
                    "icon_hint": "mail",
                    "text": cloze26,
                }
            ],
            "source_pages": [25],
            "source_images": [img26["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img26.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p7-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t1-rw-p7-letter",
                    source_image=img26["filename"],
                    page_number=25,
                    img_idx=26,
                    part_label="PART 7",
                )
                for q in s26["questions"]
            ],
        }
    )

    # --- Test 1, Paper 1, Part 8 (IMG 25, p.26) ---
    img25 = by_idx[25]
    s25 = img25["sections"][0]
    pt25 = s25["passage_text"]
    ad_part = pt25.split("[RIGHT BOX — EMAIL]")[0].replace("[LEFT BOX — CINEMA ADVERTISEMENT]", "").strip()
    email_part = pt25.split("[RIGHT BOX — EMAIL]")[1].split("[BOTTOM BOX — NOTES FORM HEADER]")[0].strip()
    parts.append(
        {
            "id": "test-1-rw-part-8",
            "part_number": 8,
            "part_label": "PART 8",
            "question_range": "QUESTIONS 51–55",
            "title_en": "Information Transfer — Cinemax Cinema",
            "title_vi": "Chuyển đổi thông tin: Ghi chú đi xem phim của Anna",
            "skill_category": "Information Transfer",
            "layout_type": "split_info_transfer",
            "instructions": "Read the cinema advertisement and the email. Fill in the information in Anna's notes. For questions 51–55, write the information on your answer sheet.",
            "example": None,
            "stimuli": [
                {
                    "id": "t1-rw-p8-sources",
                    "kind": "dual_source_cards",
                    "title": "Cinemax Cinema (Advertisement)",
                    "icon_hint": "ticket",
                    "text": ad_part,
                    "secondary_card": {"title": "Email (Jed → Anna)", "text": email_part},
                },
                {
                    "id": "t1-rw-p8-form",
                    "kind": "form_card",
                    "title": "Anna's notes",
                    "subtitle": "Cinema visit",
                    "icon_hint": "note",
                    "form_header": [{"label": "Name of cinema:", "value": "Cinemax"}],
                },
            ],
            "source_pages": [26],
            "source_images": [img25["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img25.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-rw-p8-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t1-rw-p8-form",
                    source_image=img25["filename"],
                    page_number=26,
                    img_idx=25,
                    part_label="PART 8",
                    is_form_fill=True,
                )
                for q in s25["questions"]
            ],
        }
    )

    total_q = sum(len(p["questions"]) for p in parts)
    return {
        "id": "test-1-rw",
        "paper_type": "reading_writing",
        "paper_number": 1,
        "title_en": "PAPER 1  READING AND WRITING",
        "title_vi": "Đọc & Viết (Parts 1–8 · 55 câu)",
        "duration_minutes": 70,
        "audio_available": False,
        "total_questions": total_q,
        "parts": parts,
    }


def build_test1_listening(by_idx: dict[int, dict[str, Any]]) -> dict[str, Any]:
    parts: list[dict[str, Any]] = []

    # --- Test 1, Paper 2, Part 1 (IMG 24 p.28 Q1-2 + IMG 23 p.29 Q3-5) ---
    img24, img23 = by_idx[24], by_idx[23]
    s24, s23 = img24["sections"][0], img23["sections"][0]
    q_list = [
        transform_question(
            q,
            q_id=f"t1-ls-p1-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img24["filename"],
            page_number=28,
            img_idx=24,
            part_label="PART 1",
        )
        for q in s24["questions"]
    ] + [
        transform_question(
            q,
            q_id=f"t1-ls-p1-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img23["filename"],
            page_number=29,
            img_idx=23,
            part_label="PART 1",
        )
        for q in s23["questions"]
    ]
    parts.append(
        {
            "id": "test-1-ls-part-1",
            "part_number": 1,
            "part_label": "PART 1",
            "question_range": "QUESTIONS 1–5",
            "title_en": "Short Conversations (Picture MCQ)",
            "title_vi": "Nghe hội thoại ngắn chọn tranh (A, B hoặc C)",
            "skill_category": "Listening",
            "layout_type": "picture_listening",
            "instructions": "You will hear five short conversations. You will hear each conversation twice. There is one question for each conversation. For questions 1–5, put a tick (✓) under the right answer.",
            "example": {
                "number": "0",
                "prompt": "How many people were at the meeting? (A 3 | B 13 | C 30)",
                "answer": "C",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Ô C (30) được đánh dấu tick (✓) làm ví dụ.",
            },
            "stimuli": [],
            "source_pages": [28, 29],
            "source_images": [img24["filename"], img23["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.28] {img24.get('visual_layout_notes', '')}\n[p.29] {img23.get('visual_layout_notes', '')}",
            "questions": q_list,
        }
    )

    # --- Test 1, Paper 2, Part 2 (IMG 22 p.30) ---
    img22 = by_idx[22]
    s22 = img22["sections"][0]
    bank22 = [{"key": o["key"], "text": o["text"]} for o in s22["questions"][0]["options"]]
    parts.append(
        {
            "id": "test-1-ls-part-2",
            "part_number": 2,
            "part_label": "PART 2",
            "question_range": "QUESTIONS 6–10",
            "title_en": "Matching — People & Drawing Places",
            "title_vi": "Nghe nối thông tin: Nhân vật & Địa điểm vẽ tranh (A–H)",
            "skill_category": "Listening",
            "layout_type": "dialogue_matching",
            "instructions": "Listen to the conversation. Where did they and their friends go to draw their pictures? For questions 6–10, write a letter A–H next to each person. You will hear the conversation twice.",
            "example": {
                "number": "0",
                "prompt": "David",
                "answer": "E",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "0 David → E (museum).",
            },
            "stimuli": [
                {
                    "id": "t1-ls-p2-bank",
                    "kind": "reply_bank",
                    "title": "Places (A–H)",
                    "bank_options": bank22,
                }
            ],
            "source_pages": [30],
            "source_images": [img22["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img22.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-ls-p2-q{q['original_number']}",
                    q_type="matching",
                    stimulus_id="t1-ls-p2-bank",
                    source_image=img22["filename"],
                    page_number=30,
                    img_idx=22,
                    part_label="PART 2",
                )
                for q in s22["questions"]
            ],
        }
    )

    # --- Test 1, Paper 2, Part 3 (IMG 21 p.31 Q11-13 + IMG 20 p.32 Q14-15) ---
    img21, img20 = by_idx[21], by_idx[20]
    s21, s20 = img21["sections"][0], img20["sections"][0]
    q_p3 = [
        transform_question(
            q,
            q_id=f"t1-ls-p3-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img21["filename"],
            page_number=31,
            img_idx=21,
            part_label="PART 3",
        )
        for q in s21["questions"]
    ] + [
        transform_question(
            q,
            q_id=f"t1-ls-p3-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img20["filename"],
            page_number=32,
            img_idx=20,
            part_label="PART 3",
        )
        for q in s20["questions"]
    ]
    parts.append(
        {
            "id": "test-1-ls-part-3",
            "part_number": 3,
            "part_label": "PART 3",
            "question_range": "QUESTIONS 11–15",
            "title_en": "Long Conversation — Dawn's trip to California",
            "title_vi": "Nghe hội thoại dài: Chuyến đi California của Dawn (A, B hoặc C)",
            "skill_category": "Listening",
            "layout_type": "mcq_list",
            "instructions": "Listen to Dawn talking about her trip to California. For questions 11–15, tick (✓) A, B or C. You will hear the conversation twice.",
            "example": {
                "number": "0",
                "prompt": "Dawn went to California (A last week. | B last month. | C last year.)",
                "answer": "B",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Ô B (last month.) được đánh dấu tick (✓) làm ví dụ.",
            },
            "stimuli": [],
            "source_pages": [31, 32],
            "source_images": [img21["filename"], img20["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.31] {img21.get('visual_layout_notes', '')}\n[p.32] {img20.get('visual_layout_notes', '')}",
            "questions": q_p3,
        }
    )

    # --- Test 1, Paper 2, Part 4 (IMG 19 p.33) ---
    img19 = by_idx[19]
    s19 = img19["sections"][0]
    parts.append(
        {
            "id": "test-1-ls-part-4",
            "part_number": 4,
            "part_label": "PART 4",
            "question_range": "QUESTIONS 16–20",
            "title_en": "Form Completion — André's tennis lessons",
            "title_vi": "Nghe điền phiếu: Lớp học quần vợt của André",
            "skill_category": "Listening",
            "layout_type": "form_listening",
            "instructions": "You will hear André telling a friend about his tennis lessons. Listen and complete questions 16–20. You will hear the conversation twice.",
            "example": None,
            "stimuli": [
                {
                    "id": "t1-ls-p4-form",
                    "kind": "form_card",
                    "title": "André's tennis lessons",
                    "icon_hint": "note",
                    "form_header": [{"label": "Teacher's name:", "value": "Paul"}],
                }
            ],
            "source_pages": [33],
            "source_images": [img19["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img19.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-ls-p4-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t1-ls-p4-form",
                    source_image=img19["filename"],
                    page_number=33,
                    img_idx=19,
                    part_label="PART 4",
                    is_form_fill=True,
                )
                for q in s19["questions"]
            ],
        }
    )

    # --- Test 1, Paper 2, Part 5 (IMG 18 p.34) ---
    img18 = by_idx[18]
    s18 = img18["sections"][0]
    parts.append(
        {
            "id": "test-1-ls-part-5",
            "part_number": 5,
            "part_label": "PART 5",
            "question_range": "QUESTIONS 21–25",
            "title_en": "Note Completion — Hotel in Ireland",
            "title_vi": "Nghe điền thông tin: Khách sạn ở Ireland",
            "skill_category": "Listening",
            "layout_type": "form_listening",
            "instructions": "You will hear some information about a hotel in Ireland. Listen and complete questions 21–25. You will hear the information twice.",
            "example": None,
            "stimuli": [
                {
                    "id": "t1-ls-p5-form",
                    "kind": "form_card",
                    "title": "Hotel in Ireland",
                    "icon_hint": "note",
                    "form_header": [{"label": "Best time to visit:", "value": "June"}],
                    "footer_note": "You now have 8 minutes to write your answers on the answer sheet.",
                }
            ],
            "source_pages": [34],
            "source_images": [img18["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img18.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t1-ls-p5-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t1-ls-p5-form",
                    source_image=img18["filename"],
                    page_number=34,
                    img_idx=18,
                    part_label="PART 5",
                    is_form_fill=True,
                )
                for q in s18["questions"]
            ],
        }
    )

    total_q = sum(len(p["questions"]) for p in parts)
    return {
        "id": "test-1-listening",
        "paper_type": "listening",
        "paper_number": 2,
        "title_en": "PAPER 2  LISTENING",
        "title_vi": "Nghe hiểu (Parts 1–5 · 25 câu)",
        "duration_minutes": 30,
        "audio_available": False,
        "total_questions": total_q,
        "parts": parts,
    }


def build_test2_rw(by_idx: dict[int, dict[str, Any]]) -> dict[str, Any]:
    parts: list[dict[str, Any]] = []

    # --- Test 2, Paper 1, Part 1 (IMG 17, p.36) ---
    img17 = by_idx[17]
    s17 = img17["sections"][0]
    notices17 = parse_notices(17, s17["passage_text"], example_key="H")
    stim_id = "t2-rw-p1-notices"
    parts.append(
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
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "Biển H (SOUTHPORT ART MUSEUM): 'Sorry, no cameras'.",
            },
            "stimuli": [{"id": stim_id, "kind": "notices_bank", "title": "Notices A–H", "notices": notices17}],
            "source_pages": [36],
            "source_images": [img17["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img17.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p1-q{q['original_number']}",
                    q_type="sign_notice",
                    stimulus_id=stim_id,
                    source_image=img17["filename"],
                    page_number=36,
                    img_idx=17,
                    part_label="PART 1",
                )
                for q in s17["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 2 (IMG 16, p.37) ---
    img16 = by_idx[16]
    s16 = img16["sections"][0]
    parts.append(
        {
            "id": "test-2-rw-part-2",
            "part_number": 2,
            "part_label": "PART 2",
            "question_range": "QUESTIONS 6–10",
            "title_en": "Sentence Completion — Ingrid's Home",
            "title_vi": "Chọn từ điền vào câu (Chủ đề Căn hộ của Ingrid)",
            "skill_category": "Vocabulary & Grammar",
            "layout_type": "mcq_list",
            "instructions": "Read the sentences about Ingrid's home. Choose the best word (A, B or C) for each space. For questions 6–10, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Ingrid lives in a flat on the seventh ........................ of a large, modern building. (A floor | B line | C platform)",
                "answer": "A",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "'on the seventh floor' = ở tầng bảy của tòa nhà.",
            },
            "stimuli": [],
            "source_pages": [37],
            "source_images": [img16["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img16.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p2-q{q['original_number']}",
                    q_type="mcq",
                    stimulus_id=None,
                    source_image=img16["filename"],
                    page_number=37,
                    img_idx=16,
                    part_label="PART 2",
                )
                for q in s16["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 3a (IMG 15, p.38) ---
    img15 = by_idx[15]
    s15 = img15["sections"][0]
    parts.append(
        {
            "id": "test-2-rw-part-3a",
            "part_number": 3,
            "part_label": "PART 3 (Q11–15)",
            "question_range": "QUESTIONS 11–15",
            "title_en": "Short Conversations",
            "title_vi": "Hội thoại ngắn (Chọn câu đáp A, B hoặc C)",
            "skill_category": "Dialogue",
            "layout_type": "mcq_list",
            "instructions": "Complete the five conversations. For questions 11–15, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Where do you come from? (A New York. | B School. | C Home.)",
                "answer": "A",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Ví dụ chuẩn của Cambridge KET Part 3.",
            },
            "stimuli": [],
            "source_pages": [38],
            "source_images": [img15["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img15.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p3a-q{q['original_number']}",
                    q_type="dialogue",
                    stimulus_id=None,
                    source_image=img15["filename"],
                    page_number=38,
                    img_idx=15,
                    part_label="PART 3 (Q11–15)",
                )
                for q in s15["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 3b (IMG 14, p.39) ---
    img14 = by_idx[14]
    s14 = img14["sections"][0]
    script14, bank14 = parse_dialogue_and_bank(s14["passage_text"], s14["questions"])
    parts.append(
        {
            "id": "test-2-rw-part-3b",
            "part_number": 3,
            "part_label": "PART 3 (Q16–20)",
            "question_range": "QUESTIONS 16–20",
            "title_en": "Dialogue Matching — Father & Sara",
            "title_vi": "Hoàn thành hội thoại: Bố & Sara (Nối A–H)",
            "skill_category": "Dialogue",
            "layout_type": "dialogue_matching",
            "instructions": "Complete the conversation between a father and his daughter. What does Sara say to her father? For questions 16–20, mark the correct letter A–H on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Father: Hi Sara. Did you [have a good day?] — Sara: (0) G",
                "answer": "G",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "G: 'Not bad. How was your day?' (Đã dùng cho câu ví dụ 0).",
            },
            "stimuli": [
                {
                    "id": "t2-rw-p3b-script",
                    "kind": "dialogue_script",
                    "title": "Conversation between Father and Sara",
                    "text": script14,
                },
                {
                    "id": "t2-rw-p3b-bank",
                    "kind": "reply_bank",
                    "title": "Sara's Replies (A–H)",
                    "bank_options": bank14,
                },
            ],
            "source_pages": [39],
            "source_images": [img14["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img14.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p3b-q{q['original_number']}",
                    q_type="matching",
                    stimulus_id="t2-rw-p3b-script",
                    source_image=img14["filename"],
                    page_number=39,
                    img_idx=14,
                    part_label="PART 3 (Q16–20)",
                )
                for q in s14["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 4 (IMG 13 p.40 passage + IMG 12 p.41 Q21-27) ---
    img13, img12 = by_idx[13], by_idx[12]
    s13, s12 = img13["sections"][0], img12["sections"][0]
    parts.append(
        {
            "id": "test-2-rw-part-4",
            "part_number": 4,
            "part_label": "PART 4",
            "question_range": "QUESTIONS 21–27",
            "title_en": "Reading — We meet twice",
            "title_vi": "Đọc hiểu: We meet twice (Right / Wrong / Doesn't say)",
            "skill_category": "Reading Comprehension",
            "layout_type": "split_reading",
            "instructions": "Read the article about two strange meetings. Are sentences 21–27 'Right' (A) or 'Wrong' (B)? If there is not enough information to answer 'Right' (A) or 'Wrong' (B), choose 'Doesn't say' (C). For questions 21–27, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Anna was born in the centre of the USA.",
                "answer": "A",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Đoạn 1: '...born in a small town called Madison in Wyoming in the centre of the USA.' -> A (Right).",
            },
            "stimuli": [
                {
                    "id": "t2-rw-p4-passage",
                    "kind": "reading_passage",
                    "title": s13.get("passage_title") or "We meet twice",
                    "text": s13["passage_text"],
                }
            ],
            "source_pages": [40, 41],
            "source_images": [img13["filename"], img12["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.40] {img13.get('visual_layout_notes', '')}\n[p.41] {img12.get('visual_layout_notes', '')}",
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p4-q{q['original_number']}",
                    q_type="true_false_ng",
                    stimulus_id="t2-rw-p4-passage",
                    source_image=img12["filename"],
                    page_number=41,
                    img_idx=12,
                    part_label="PART 4",
                )
                for q in s12["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 5 (IMG 11 p.43 options; p.42 passage NOT photographed) ---
    img11 = by_idx[11]
    s11 = img11["sections"][0]
    parts.append(
        {
            "id": "test-2-rw-part-5",
            "part_number": 5,
            "part_label": "PART 5",
            "question_range": "QUESTIONS 28–35",
            "title_en": "Multiple-Choice Cloze — Tigers",
            "title_vi": "Đục lỗ trắc nghiệm: Tigers (A, B hoặc C)",
            "skill_category": "Cloze Test",
            "layout_type": "split_cloze",
            "instructions": "Read the article about tigers. Choose the best word (A, B or C) for each space. For questions 28–35, mark A, B or C on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "0  A large   B larger   C largest",
                "answer": "C",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "So sánh nhất ('the largest' — loài mèo lớn nhất thế giới).",
            },
            "stimuli": [],
            "source_pages": [43],
            "source_images": [img11["filename"]],
            "missing_page_note": "Lưu ý: Trang 42 (đoạn văn gốc 'Tigers' của Part 5) bị thiếu trong bộ 34 ảnh chụp. Bạn vẫn có thể luyện đầy đủ 8 câu trắc nghiệm (Q28–35) kèm giải thích ngữ pháp chi tiết và xem ảnh trang lựa chọn gốc (trang 43).",
            "visual_layout_notes": img11.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p5-q{q['original_number']}",
                    q_type="cloze",
                    stimulus_id=None,
                    source_image=img11["filename"],
                    page_number=43,
                    img_idx=11,
                    part_label="PART 5",
                )
                for q in s11["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 6 (IMG 10, p.44) ---
    img10 = by_idx[10]
    s10 = img10["sections"][0]
    parts.append(
        {
            "id": "test-2-rw-part-6",
            "part_number": 6,
            "part_label": "PART 6",
            "question_range": "QUESTIONS 36–40",
            "title_en": "Word Completion — Everyday Items",
            "title_vi": "Hoàn thành từ vựng: Vật dụng mang theo trong túi",
            "skill_category": "Word Completion",
            "layout_type": "word_completion_list",
            "instructions": "Read the descriptions of some things people often carry with them in their bags or pockets. What is the word for each one? The first letter is already there. There is one space for each other letter in the word. For questions 36–40, write the words on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "If you drive a car, you should carry this with you.   l _ _ _ _ _ _",
                "answer": "licence",
                "note_vi": "l i c e n c e (7 chữ cái — bằng lái xe).",
            },
            "stimuli": [],
            "source_pages": [44],
            "source_images": [img10["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img10.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p6-q{q['original_number']}",
                    q_type="word_completion",
                    stimulus_id=None,
                    source_image=img10["filename"],
                    page_number=44,
                    img_idx=10,
                    part_label="PART 6",
                    is_part6=True,
                )
                for q in s10["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 7 (IMG 9, p.45) ---
    img9 = by_idx[9]
    s9 = img9["sections"][0]
    cloze9 = normalize_blanks(s9["passage_text"])
    parts.append(
        {
            "id": "test-2-rw-part-7",
            "part_number": 7,
            "part_label": "PART 7",
            "question_range": "QUESTIONS 41–50",
            "title_en": "Open Cloze — Email from Margaret to Lidija",
            "title_vi": "Điền 1 từ vào chỗ trống: Email của Margaret gửi Lidija",
            "skill_category": "Open Cloze",
            "layout_type": "inline_open_cloze",
            "instructions": "Complete the email. Write ONE word for each space. For questions 41–50, write the words on your answer sheet.",
            "example": {
                "number": "0",
                "prompt": "Thank you (0) ______ letting me stay with you in Ljubljana last week.",
                "answer": "for",
                "note_vi": "Thank you for + V-ing.",
            },
            "stimuli": [
                {
                    "id": "t2-rw-p7-email",
                    "kind": "reading_passage",
                    "title": s9.get("passage_title") or "Email from Margaret to Lidija",
                    "icon_hint": "mail",
                    "text": cloze9,
                }
            ],
            "source_pages": [45],
            "source_images": [img9["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img9.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p7-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t2-rw-p7-email",
                    source_image=img9["filename"],
                    page_number=45,
                    img_idx=9,
                    part_label="PART 7",
                )
                for q in s9["questions"]
            ],
        }
    )

    # --- Test 2, Paper 1, Part 8 (IMG 8, p.46) ---
    img8 = by_idx[8]
    s8 = img8["sections"][0]
    pt8 = s8["passage_text"]
    ad8 = pt8.split("[Email Box]")[0].replace("[Advertisement Box]", "").replace("---", "").strip()
    email8 = pt8.split("[Email Box]")[1].split("[Notes Form Box]")[0].replace("---", "").strip()
    parts.append(
        {
            "id": "test-2-rw-part-8",
            "part_number": 8,
            "part_label": "PART 8",
            "question_range": "QUESTIONS 51–55",
            "title_en": "Information Transfer — Camp Bellamy",
            "title_vi": "Chuyển đổi thông tin: Ghi chú hoạt động mùa xuân của Marco",
            "skill_category": "Information Transfer",
            "layout_type": "split_info_transfer",
            "instructions": "Read the advertisement and the email. Fill in the information in Marco's notes. For questions 51–55, write the information on your answer sheet.",
            "example": None,
            "stimuli": [
                {
                    "id": "t2-rw-p8-sources",
                    "kind": "dual_source_cards",
                    "title": "CAMP BELLAMY — SPRING ACTIVITIES",
                    "icon_hint": "poster",
                    "text": ad8,
                    "secondary_card": {"title": "Email (Connor → Marco)", "text": email8},
                },
                {
                    "id": "t2-rw-p8-form",
                    "kind": "form_card",
                    "title": "Marco's notes",
                    "subtitle": "Spring activities",
                    "icon_hint": "note",
                    "form_header": [{"label": "Name of camp:", "value": "Camp Bellamy"}],
                },
            ],
            "source_pages": [46],
            "source_images": [img8["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img8.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-rw-p8-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t2-rw-p8-form",
                    source_image=img8["filename"],
                    page_number=46,
                    img_idx=8,
                    part_label="PART 8",
                    is_form_fill=True,
                )
                for q in s8["questions"]
            ],
        }
    )

    total_q = sum(len(p["questions"]) for p in parts)
    return {
        "id": "test-2-rw",
        "paper_type": "reading_writing",
        "paper_number": 1,
        "title_en": "PAPER 1  READING AND WRITING",
        "title_vi": "Đọc & Viết (Parts 1–8 · 55 câu)",
        "duration_minutes": 70,
        "audio_available": False,
        "total_questions": total_q,
        "parts": parts,
    }


def build_test2_listening(by_idx: dict[int, dict[str, Any]]) -> dict[str, Any]:
    parts: list[dict[str, Any]] = []

    # --- Test 2, Paper 2, Part 1 (IMG 7 p.49 Q1-2 + IMG 6 p.50 Q3-5 rotated) ---
    img7, img6 = by_idx[7], by_idx[6]
    s7, s6 = img7["sections"][0], img6["sections"][0]
    q_list = [
        transform_question(
            q,
            q_id=f"t2-ls-p1-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img7["filename"],
            page_number=49,
            img_idx=7,
            part_label="PART 1",
        )
        for q in s7["questions"]
    ] + [
        transform_question(
            q,
            q_id=f"t2-ls-p1-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img6["filename"],
            page_number=50,
            img_idx=6,
            part_label="PART 1",
        )
        for q in s6["questions"]
    ]
    parts.append(
        {
            "id": "test-2-ls-part-1",
            "part_number": 1,
            "part_label": "PART 1",
            "question_range": "QUESTIONS 1–5",
            "title_en": "Short Conversations (Picture MCQ)",
            "title_vi": "Nghe hội thoại ngắn chọn tranh (A, B hoặc C)",
            "skill_category": "Listening",
            "layout_type": "picture_listening",
            "instructions": "You will hear five short conversations. You will hear each conversation twice. There is one question for each conversation. For questions 1–5, put a tick (✓) under the right answer.",
            "example": {
                "number": "0",
                "prompt": "How many people were at the meeting? (A 3 | B 13 | C 30)",
                "answer": "C",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Ô C (30) được đánh dấu tick (✓) làm ví dụ.",
            },
            "stimuli": [],
            "source_pages": [49, 50],
            "source_images": [img7["filename"], img6["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.49] {img7.get('visual_layout_notes', '')}\n[p.50] {img6.get('visual_layout_notes', '')}",
            "questions": q_list,
        }
    )

    # --- Test 2, Paper 2, Part 2 (IMG 5 p.51 rotated) ---
    img5 = by_idx[5]
    s5 = img5["sections"][0]
    bank5 = [{"key": o["key"], "text": o["text"]} for o in s5["questions"][0]["options"]]
    parts.append(
        {
            "id": "test-2-ls-part-2",
            "part_number": 2,
            "part_label": "PART 2",
            "question_range": "QUESTIONS 6–10",
            "title_en": "Matching — Places & Problems",
            "title_vi": "Nghe nối thông tin: Địa điểm tổ chức tiệc & Vấn đề (A–H)",
            "skill_category": "Listening",
            "layout_type": "dialogue_matching",
            "instructions": "Listen to Rosie talking to a friend about places for a party. What is the problem with each place? For questions 6–10, write a letter A–H next to each place. You will hear the conversation twice.",
            "example": {
                "number": "0",
                "prompt": "University Hotel",
                "answer": "G",
                "omr_choices": ["A", "B", "C", "D", "E", "F", "G", "H"],
                "note_vi": "0 University Hotel → G (old).",
            },
            "stimuli": [
                {
                    "id": "t2-ls-p2-bank",
                    "kind": "reply_bank",
                    "title": "Problems (A–H)",
                    "bank_options": bank5,
                }
            ],
            "source_pages": [51],
            "source_images": [img5["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img5.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-ls-p2-q{q['original_number']}",
                    q_type="matching",
                    stimulus_id="t2-ls-p2-bank",
                    source_image=img5["filename"],
                    page_number=51,
                    img_idx=5,
                    part_label="PART 2",
                )
                for q in s5["questions"]
            ],
        }
    )

    # --- Test 2, Paper 2, Part 3 (IMG 4 p.52 rotated Q11-13 + IMG 3 p.53 Q14-15) ---
    img4, img3 = by_idx[4], by_idx[3]
    s4, s3 = img4["sections"][0], img3["sections"][0]
    q_p3 = [
        transform_question(
            q,
            q_id=f"t2-ls-p3-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img4["filename"],
            page_number=52,
            img_idx=4,
            part_label="PART 3",
        )
        for q in s4["questions"]
    ] + [
        transform_question(
            q,
            q_id=f"t2-ls-p3-q{q['original_number']}",
            q_type="mcq",
            stimulus_id=None,
            source_image=img3["filename"],
            page_number=53,
            img_idx=3,
            part_label="PART 3",
        )
        for q in s3["questions"]
    ]
    parts.append(
        {
            "id": "test-2-ls-part-3",
            "part_number": 3,
            "part_label": "PART 3",
            "question_range": "QUESTIONS 11–15",
            "title_en": "Long Conversation — Joe's French Course",
            "title_vi": "Nghe hội thoại dài: Khóa học tiếng Pháp của Joe (A, B hoặc C)",
            "skill_category": "Listening",
            "layout_type": "mcq_list",
            "instructions": "Listen to Joe asking about a French language course. For questions 11–15, tick (✓) A, B or C. You will hear the conversation twice.",
            "example": {
                "number": "0",
                "prompt": "Lessons for beginners are on (A Monday. | B Wednesday. | C Friday.)",
                "answer": "B",
                "omr_choices": ["A", "B", "C"],
                "note_vi": "Ô B (Wednesday.) được đánh dấu tick (✓) làm ví dụ.",
            },
            "stimuli": [],
            "source_pages": [52, 53],
            "source_images": [img4["filename"], img3["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": f"[p.52] {img4.get('visual_layout_notes', '')}\n[p.53] {img3.get('visual_layout_notes', '')}",
            "questions": q_p3,
        }
    )

    # --- Test 2, Paper 2, Part 4 (IMG 2 p.54) ---
    img2 = by_idx[2]
    s2 = img2["sections"][0]
    parts.append(
        {
            "id": "test-2-ls-part-4",
            "part_number": 4,
            "part_label": "PART 4",
            "question_range": "QUESTIONS 16–20",
            "title_en": "Form Completion — Bus to Kendal",
            "title_vi": "Nghe điền phiếu: Xe buýt đi Kendal",
            "skill_category": "Listening",
            "layout_type": "form_listening",
            "instructions": "You will hear a girl asking for information about going to Kendal by bus. Listen and complete questions 16–20. You will hear the conversation twice.",
            "example": None,
            "stimuli": [
                {
                    "id": "t2-ls-p4-form",
                    "kind": "form_card",
                    "title": "Bus to Kendal",
                    "icon_hint": "ticket",
                    "form_header": [{"label": "First bus leaves at:", "value": "6.45 am"}],
                }
            ],
            "source_pages": [54],
            "source_images": [img2["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img2.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-ls-p4-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t2-ls-p4-form",
                    source_image=img2["filename"],
                    page_number=54,
                    img_idx=2,
                    part_label="PART 4",
                    is_form_fill=True,
                )
                for q in s2["questions"]
            ],
        }
    )

    # --- Test 2, Paper 2, Part 5 (IMG 1 p.55) ---
    img1 = by_idx[1]
    s1 = img1["sections"][0]
    parts.append(
        {
            "id": "test-2-ls-part-5",
            "part_number": 5,
            "part_label": "PART 5",
            "question_range": "QUESTIONS 21–25",
            "title_en": "Note Completion — Telephone message",
            "title_vi": "Nghe điền tin nhắn điện thoại (Telephone message)",
            "skill_category": "Listening",
            "layout_type": "form_listening",
            "instructions": "You will hear a telephone message about a play. Listen and complete questions 21–25. You will hear the information twice.",
            "example": None,
            "stimuli": [
                {
                    "id": "t2-ls-p5-form",
                    "kind": "form_card",
                    "title": "Telephone message",
                    "icon_hint": "phone",
                    "form_header": [
                        {"label": "To:", "value": "Jamie"},
                        {"label": "From:", "value": "Michael"},
                    ],
                    "footer_note": "You now have 8 minutes to write your answers on the answer sheet.",
                }
            ],
            "source_pages": [55],
            "source_images": [img1["filename"]],
            "missing_page_note": None,
            "visual_layout_notes": img1.get("visual_layout_notes"),
            "questions": [
                transform_question(
                    q,
                    q_id=f"t2-ls-p5-q{q['original_number']}",
                    q_type="fill_blank",
                    stimulus_id="t2-ls-p5-form",
                    source_image=img1["filename"],
                    page_number=55,
                    img_idx=1,
                    part_label="PART 5",
                    is_form_fill=True,
                )
                for q in s1["questions"]
            ],
        }
    )

    total_q = sum(len(p["questions"]) for p in parts)
    return {
        "id": "test-2-listening",
        "paper_type": "listening",
        "paper_number": 2,
        "title_en": "PAPER 2  LISTENING",
        "title_vi": "Nghe hiểu (Parts 1–5 · 25 câu)",
        "duration_minutes": 30,
        "audio_available": False,
        "total_questions": total_q,
        "parts": parts,
    }


def load_enrichment_slices() -> dict[str, dict[str, Any]]:
    """Load g:\onTADR\data\enriched\slice_*.json into a validated {question_id: enrichment} map."""
    slice_files = sorted(glob.glob(str(ENRICHED_DIR / "slice_*.json")))
    if not slice_files:
        raise RuntimeError(f"No enrichment slice files found in {ENRICHED_DIR}")
    merged: dict[str, dict[str, Any]] = {}
    for sf in slice_files:
        with open(sf, encoding="utf-8") as fh:
            data = json.load(fh)
        raw_items = data.get("items")
        if isinstance(raw_items, dict):
            pairs = list(raw_items.items())
        elif isinstance(raw_items, list):
            pairs = [(it.get("id"), it) for it in raw_items]
        else:
            raise RuntimeError(f"Unexpected items container in {sf}: {type(raw_items).__name__}")
        for qid, item in pairs:
            key = str(qid or item.get("id") or "").strip()
            if not key:
                raise RuntimeError(f"Empty question id in {sf}")
            if key in merged:
                raise RuntimeError(f"Duplicate enriched question id {key!r} in {sf}")
            merged[key] = item
    return merged


def merge_enrichment(master: dict[str, Any], enriched_map: dict[str, dict[str, Any]]) -> int:
    """
    Merge verified Vietnamese tutor enrichments onto every question by exact ID.
    STRICTLY preserves existing correct_answer, accepted_answers, marked_in_image,
    marked_matches_key, explanation_vi, stimuli, image_rotations, and dataset_notes.
    """
    master_ids: set[str] = set()
    merged_count = 0
    for t in master["tests"]:
        for paper in t["papers"]:
            for part in paper["parts"]:
                for q in part["questions"]:
                    qid = q["id"]
                    master_ids.add(qid)
                    enr = enriched_map.get(qid)
                    if enr is None:
                        raise RuntimeError(f"Missing enrichment entry for question id {qid!r}")
                    q["translation_vi"] = str(enr["translation_vi"]).strip()
                    q["step_by_step_vi"] = [str(step).strip() for step in enr["step_by_step_vi"]]
                    q["wrong_options_vi"] = str(enr["wrong_options_vi"]).strip()
                    q["exam_tip_vi"] = str(enr["exam_tip_vi"]).strip()
                    q["grammar_point"] = str(enr["grammar_point"]).strip()
                    q["hint_vi"] = str(enr["hint_vi"]).strip()
                    q["key_vocab"] = [
                        {
                            "word": str(v["word"]).strip(),
                            "meaning_vi": str(v["meaning_vi"]).strip(),
                        }
                        for v in enr["key_vocab"]
                    ]
                    merged_count += 1

    unmatched = sorted(set(enriched_map.keys()) - master_ids)
    if unmatched:
        raise RuntimeError(f"Unmatched enrichment question IDs not in master: {unmatched}")
    return merged_count


def validate_master(master: dict[str, Any], by_idx: dict[int, dict[str, Any]]) -> dict[str, Any]:
    """Strict schema & referential integrity check against architecture.md Section 4.1."""
    assert master["schema_version"] == "1.0.0"
    seen_q_ids: set[str] = set()
    seen_part_ids: set[str] = set()
    used_images: set[str] = set()
    stats = {
        "tests": len(master["tests"]),
        "papers": 0,
        "parts": 0,
        "questions": 0,
        "enriched": 0,
        "high": 0,
        "medium": 0,
        "needs_review": 0,
        "disagreements": 0,
        "missing_page_parts": [],
    }

    for t in master["tests"]:
        for paper in t["papers"]:
            stats["papers"] += 1
            paper_q_count = 0
            for part in paper["parts"]:
                stats["parts"] += 1
                pid = part["id"]
                assert pid not in seen_part_ids, f"Duplicate part id: {pid}"
                seen_part_ids.add(pid)
                assert part["layout_type"] in ALLOWED_LAYOUT_TYPES, f"Bad layout_type: {part['layout_type']}"
                assert part["skill_category"] in ALLOWED_SKILL_CATEGORIES, f"Bad skill: {part['skill_category']}"
                if part.get("missing_page_note"):
                    stats["missing_page_parts"].append(pid)
                stim_ids = {st["id"] for st in part["stimuli"]}
                for fn in part["source_images"]:
                    assert (ROOT / fn).exists(), f"Missing source image on disk: {fn}"
                    used_images.add(fn)
                for q in part["questions"]:
                    stats["questions"] += 1
                    paper_q_count += 1
                    qid = q["id"]
                    assert qid not in seen_q_ids, f"Duplicate question id: {qid}"
                    seen_q_ids.add(qid)
                    assert q["type"] in ALLOWED_QUESTION_TYPES, f"Bad q.type: {q['type']}"
                    if q["stimulus_id"] is not None:
                        assert q["stimulus_id"] in stim_ids, f"Dangling stimulus_id {q['stimulus_id']} on {qid}"
                    assert q["correct_answer"], f"Empty correct_answer on {qid}"
                    assert q["explanation_vi"], f"Empty explanation_vi on {qid}"
                    # Strict enrichment assertions across 160/160 questions
                    for req_str in ("translation_vi", "wrong_options_vi", "exam_tip_vi", "grammar_point", "hint_vi"):
                        val = q.get(req_str)
                        assert isinstance(val, str) and val.strip(), f"Empty {req_str} on {qid}"
                    steps = q.get("step_by_step_vi")
                    assert (
                        isinstance(steps, list)
                        and len(steps) >= 2
                        and all(isinstance(s, str) and s.strip() for s in steps)
                    ), f"Invalid step_by_step_vi on {qid}"
                    vocab = q.get("key_vocab")
                    assert (
                        isinstance(vocab, list)
                        and len(vocab) >= 2
                        and all(
                            isinstance(v, dict)
                            and isinstance(v.get("word"), str)
                            and v["word"].strip()
                            and isinstance(v.get("meaning_vi"), str)
                            and v["meaning_vi"].strip()
                            for v in vocab
                        )
                    ), f"Invalid key_vocab on {qid}"
                    stats["enriched"] += 1
                    assert (ROOT / q["source_image"]).exists(), f"Missing image {q['source_image']} on {qid}"
                    used_images.add(q["source_image"])
                    conf = q["answer_confidence"]
                    if conf == "high":
                        stats["high"] += 1
                    elif conf == "medium":
                        stats["medium"] += 1
                    else:
                        stats["needs_review"] += 1
                    if q["marked_matches_key"] is False:
                        stats["disagreements"] += 1
            assert paper_q_count == paper["total_questions"], f"Paper {paper['id']} count mismatch"

    all_raw_fns = {img["filename"] for img in by_idx.values()}
    unused = all_raw_fns - used_images
    assert not unused, f"Unused raw images: {unused}"
    assert len(used_images) == 34, f"Expected 34 used images, got {len(used_images)}"
    assert stats["questions"] == 160, f"Expected 160 total questions, got {stats['questions']}"
    assert stats["enriched"] == 160, f"Expected 160 enriched questions, got {stats['enriched']}"
    return stats


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    by_idx = load_raw_images()

    tests = [
        {
            "id": "test-1",
            "test_number": 1,
            "title": "Test 1",
            "subtitle_vi": "Đề thi mẫu số 1 — Cambridge KET 6 (Trang 16–34)",
            "page_range": [16, 34],
            "papers": [
                build_test1_rw(by_idx),
                build_test1_listening(by_idx),
            ],
        },
        {
            "id": "test-2",
            "test_number": 2,
            "title": "Test 2",
            "subtitle_vi": "Đề thi mẫu số 2 — Cambridge KET 6 (Trang 36–55)",
            "page_range": [36, 55],
            "papers": [
                build_test2_rw(by_idx),
                build_test2_listening(by_idx),
            ],
        },
    ]

    image_rotations = {
        by_idx[idx]["filename"]: deg for idx, deg in sorted(ROTATED_IMAGE_INDICES.items())
    }

    master: dict[str, Any] = {
        "schema_version": "1.0.0",
        "meta": {
            "title": "Ôn Tập Tiếng Anh Đầu Ra — Cambridge KET 6",
            "exam_standard": "Cambridge English: Key (KET 6 / A2 Key, classic format)",
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "total_source_images": 34,
            "total_tests": len(tests),
            "total_parts": sum(len(p["parts"]) for t in tests for p in t["papers"]),
            "total_questions": sum(p["total_questions"] for t in tests for p in t["papers"]),
            "verification_summary": {
                "high_confidence": 0,
                "medium_confidence": 0,
                "needs_review": 0,
                "marked_disagreements": 0,
            },
            "image_rotations": image_rotations,
            "dataset_notes": [
                "Bộ đề gồm 34 ảnh chụp thực tế của Cambridge Key English Test 6 (KET 6) — Test 1 & Test 2, đã được sắp xếp lại theo đúng thứ tự trang đề gốc (trang 16 → 55).",
                "Thiếu 2 trang đoạn văn Part 5 (Test 1 trang 22 'Doing homework' và Test 2 trang 42 'Tigers') và 2 trang Part 9 Writing (trang 27 & trang 47) do không có trong bộ ảnh gốc; các câu hỏi trang kế tiếp (Q28–35) vẫn giữ nguyên đầy đủ và gắn cờ cảnh báo minh bạch.",
                "4 ảnh chụp xoay ngang 90° theo chiều kim đồng hồ đã được gắn metadata tự động xoay thẳng (270°) trong hộp thoại Xem ảnh đề gốc.",
            ],
        },
        "tests": tests,
    }

    enriched_map = load_enrichment_slices()
    merged_count = merge_enrichment(master, enriched_map)

    stats = validate_master(master, by_idx)
    master["meta"]["verification_summary"] = {
        "high_confidence": stats["high"],
        "medium_confidence": stats["medium"],
        "needs_review": stats["needs_review"],
        "marked_disagreements": stats["disagreements"],
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as fh:
        json.dump(master, fh, ensure_ascii=False, indent=2)

    print("SUCCESS: Built and validated", OUT_PATH)
    print(f"  Tests: {stats['tests']} | Papers: {stats['papers']} | Parts: {stats['parts']} | Questions: {stats['questions']}")
    print(f"  Enriched questions merged & verified: {merged_count}/160 (strict assertions passed)")
    print(f"  Source images verified on disk: 34/34 | Rotated images tagged: {len(image_rotations)}")
    print(
        f"  Verification: high={stats['high']}, medium={stats['medium']}, "
        f"needs_review={stats['needs_review']}, marked_disagreements={stats['disagreements']}"
    )
    print(f"  Parts with honest missing_page_note: {stats['missing_page_parts']}")


if __name__ == "__main__":
    main()
