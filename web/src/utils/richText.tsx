import React from 'react';

interface InlineToken {
  type: 'text' | 'underline' | 'bold' | 'italic' | 'blank';
  content: string;
  blankNumber?: string;
}

const INLINE_PATTERN =
  /(<u>[\s\S]*?<\/u>|\*\*[^*]+?\*\*|\*[^*\n]+?\*|\(\d+\)\s*_{2,}|\[\d+\]\s*_{2,})/g;

function tokenizeInline(line: string, parseBlanks: boolean): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  INLINE_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_PATTERN.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', content: line.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('<u>') && raw.endsWith('</u>')) {
      tokens.push({ type: 'underline', content: raw.slice(3, -4) });
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', content: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', content: raw.slice(1, -1) });
    } else if (parseBlanks) {
      const numMatch = raw.match(/\d+/);
      tokens.push({
        type: 'blank',
        content: raw,
        blankNumber: numMatch ? numMatch[0] : undefined,
      });
    } else {
      tokens.push({ type: 'text', content: raw });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', content: line.slice(lastIndex) });
  }
  return tokens;
}

export interface RichTextOptions {
  renderBlank?: (blankNumber: string, rawMatch: string, key: string) => React.ReactNode;
}

/**
 * Safely renders Cambridge KET formatted text (`<u>`, `**`, `*`, `(N) ______`)
 * into pure React elements — ZERO `dangerouslySetInnerHTML`.
 */
export function renderInlineRichText(
  text: string,
  options?: RichTextOptions
): React.ReactNode {
  if (!text) return null;
  const parseBlanks = Boolean(options?.renderBlank);
  const lines = text.split('\n');

  return lines.map((line, lineIdx) => {
    const tokens = tokenizeInline(line, parseBlanks);
    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {tokens.map((tok, tokIdx) => {
          const key = `l${lineIdx}-t${tokIdx}`;
          switch (tok.type) {
            case 'underline':
              return (
                <u key={key} className="underline decoration-2 underline-offset-2">
                  {tok.content}
                </u>
              );
            case 'bold':
              return (
                <strong key={key} className="font-bold">
                  {tok.content}
                </strong>
              );
            case 'italic':
              return (
                <em key={key} className="italic">
                  {tok.content}
                </em>
              );
            case 'blank':
              if (options?.renderBlank && tok.blankNumber) {
                return (
                  <React.Fragment key={key}>
                    {options.renderBlank(tok.blankNumber, tok.content, key)}
                  </React.Fragment>
                );
              }
              return <React.Fragment key={key}>{tok.content}</React.Fragment>;
            default:
              return <React.Fragment key={key}>{tok.content}</React.Fragment>;
          }
        })}
        {lineIdx < lines.length - 1 ? <br /> : null}
      </React.Fragment>
    );
  });
}

export function renderParagraphsRichText(
  text: string,
  options?: RichTextOptions
): React.ReactNode {
  if (!text) return null;
  const paragraphs = text.split(/\n{2,}/);
  return paragraphs.map((para, idx) => (
    <p key={`para-${idx}`} className="mb-4 last:mb-0">
      {renderInlineRichText(para, options)}
    </p>
  ));
}
