import React, { useEffect, useState } from 'react';
import { Headphones, Pause, Play, Square, Volume2 } from 'lucide-react';
import type { ExamPaper, ExamPart } from '../../types/exam';

interface ListeningNoticeBarProps {
  paper: ExamPaper;
  part: ExamPart;
}

function buildReadableText(part: ExamPart): string {
  const chunks: string[] = [];
  if (part.instructions) chunks.push(part.instructions);
  for (const s of part.stimuli) {
    if (s.title) chunks.push(s.title);
    if (s.text) chunks.push(s.text.replace(/<[^>]+>/g, ' ').replace(/\*\*/g, ''));
  }
  for (const q of part.questions) {
    const cleanPrompt = q.prompt.replace(/<[^>]+>/g, ' ').replace(/\*\*/g, '');
    chunks.push(`Question ${q.original_number}. ${cleanPrompt}`);
    if (q.options.length > 0) {
      const optStr = q.options.map((o) => `${o.key}: ${o.text}`).join('. ');
      chunks.push(optStr);
    }
  }
  return chunks.join('. ');
}

export const ListeningNoticeBar: React.FC<ListeningNoticeBarProps> = ({
  paper,
  part,
}) => {
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState<number>(0.9);
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [part.id, ttsSupported]);

  if (paper.paper_type !== 'listening' || paper.audio_available) {
    return null;
  }

  const handlePlay = () => {
    if (!ttsSupported) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      setSpeaking(true);
      return;
    }
    window.speechSynthesis.cancel();
    const text = buildReadableText(part);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const gbVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (gbVoice) utterance.voice = gbVoice;
    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };
    setSpeaking(true);
    setPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setSpeaking(false);
  };

  const handleStop = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <div
      role="region"
      aria-label="Thông báo chế độ đề nghe giấy"
      className="mb-4 flex flex-col gap-2.5 rounded-xl px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
      style={{
        backgroundColor: 'var(--color-info-surface)',
        color: 'var(--color-info-ink)',
      }}
    >
      <div className="flex items-center gap-2.5 text-xs sm:text-sm">
        <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-bold">Đề giấy không kèm audio (.mp3)</strong> — Luyện biểu mẫu chuẩn kèm đáp án kiểm chứng hoặc bật giọng đọc máy <code style={{ fontFamily: 'var(--font-mono)' }}>en-GB</code>.
        </span>
      </div>

      {ttsSupported ? (
        <div className="flex shrink-0 items-center gap-1.5">
          {!speaking ? (
            <button
              type="button"
              onClick={handlePlay}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{paused ? 'Đọc tiếp' : 'Đọc đề (en-GB)'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
              }}
            >
              <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tạm dừng</span>
            </button>
          )}

          {speaking || paused ? (
            <button
              type="button"
              onClick={handleStop}
              aria-label="Dừng đọc đề"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'var(--color-card)',
                color: 'var(--color-foreground)',
              }}
            >
              <Square className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setRate((r) => (r === 0.9 ? 1.05 : 0.9))}
            aria-label="Đổi tốc độ đọc"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-card)',
              color: 'var(--color-foreground)',
            }}
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{rate === 0.9 ? '0.9x' : '1.05x'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
