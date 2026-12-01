import React from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

function sanitizeHref(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const SUPERSCRIPT_CHAR_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
};

function toUnicodeSuperscript(exp: string): string {
  const cleaned = exp.trim();
  if (!cleaned) return '';
  if (/^[0-9+-]+$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((ch) => SUPERSCRIPT_CHAR_MAP[ch] ?? ch)
      .join('');
  }
  return `^(${cleaned})`;
}

export function formatLatexSnippetToUnicode(raw: string): string {
  let out = raw.trim();

  // Strip sizing helpers \left and \right before parsing fractions/roots
  out = out
    .replace(/\\left\s*([([{|])/g, '$1')
    .replace(/\\right\s*([)\]}|])/g, '$1')
    .replace(/\\left\.|\\right\./g, '');

  // Convert nested simple \frac / \dfrac / \tfrac{a}{b} -> a/b or (a)/(b)
  for (let pass = 0; pass < 4; pass++) {
    out = out.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num: string, den: string) => {
      const cleanNum = num.trim();
      const cleanDen = den.trim();
      const wrapNum = /[+\-×÷\s]/.test(cleanNum) ? `(${cleanNum})` : cleanNum;
      const wrapDen = /[+\-×÷\s]/.test(cleanDen) ? `(${cleanDen})` : cleanDen;
      return `${wrapNum}/${wrapDen}`;
    });
  }

  // Convert \sqrt[3]{...} and \sqrt{...}
  for (let pass = 0; pass < 3; pass++) {
    out = out.replace(/\\sqrt\[3\]\{([^{}]+)\}/g, '∛($1)');
    out = out.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
  }

  out = out
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\\overline\{([^{}]+)\}/g, '$1')
    .replace(/\{,\}/g, ',')
    .replace(/\\qquad/g, '   ')
    .replace(/\\quad/g, '  ')
    .replace(/\\ /g, ' ')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq?/g, '≤')
    .replace(/\\geq?/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\pm/g, '±')
    .replace(/\\circ|\\degree/g, '°')
    .replace(/\\angle/g, '∠')
    .replace(/\\triangle/g, '△')
    .replace(/\\pi/g, 'π')
    .replace(/\\ell/g, 'ℓ')
    .replace(/\\prime/g, '′')
    .replace(/\\rightarrow|\\to\b/g, '→')
    .replace(/\^\{([^{}]+)\}/g, (_, exp: string) => toUnicodeSuperscript(exp))
    .replace(/\^([0-9])/g, (_, d: string) => SUPERSCRIPT_CHAR_MAP[d] ?? `^${d}`)
    .replace(/_\{([^{}]+)\}/g, '_$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return out;
}

/**
 * Converts Markdown with $...$ / $$...$$ or \[...\] / \(...\) LaTeX into clean readable
 * plain text + Unicode math for safe copying ("Salin jawaban") and error fallback.
 */
export function formatMathToReadableUnicode(markdown: string): string {
  let text = markdown;

  // Replace display math $$...$$ or \[...\]
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) =>
    formatLatexSnippetToUnicode(inner)
  );
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) =>
    formatLatexSnippetToUnicode(inner)
  );

  // Replace inline math \(...\) or $...$
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner: string) =>
    formatLatexSnippetToUnicode(inner)
  );
  text = text.replace(/(?<!\\)\$([^$\n]+?)\$/g, (_, inner: string) =>
    formatLatexSnippetToUnicode(inner)
  );

  // Clean lightweight Markdown markers for plain text copy while keeping bullets readable
  text = text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');

  return text.trim();
}

function normalizeTextSegmentMath(segment: string): string {
  let normalized = segment
    // Support \( ... \) including expressions containing parentheses such as (r + \ell)
    .replace(/\\\(([^\n]*?)\\\)/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `$${trimmed}$` : '';
    })
    // Convert \[ ... \] display math to clean block $$ ... $$
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => {
      const trimmed = inner.trim();
      return trimmed ? `\n\n$$\n${trimmed}\n$$\n\n` : '';
    });

  // Process line-by-line for table safety and inline $$...$$ isolation
  const lines = normalized.split('\n');
  const processedLines = lines.map((line) => {
    const isTableRow = /^\s*\|/.test(line);
    if (isTableRow) {
      // Keep display math inside Markdown table cells inline so table structure stays intact
      return line.replace(/\$\$([^\n]+?)\$\$/g, (_, inner: string) => {
        const trimmed = inner.trim();
        return trimmed ? `$${trimmed}$` : '';
      });
    }
    return line;
  });
  normalized = processedLines.join('\n');

  // Ensure every $$...$$ display math block stands on isolated lines so remark-math@6 always parses it
  normalized = normalized.replace(/\$\$([\s\S]*?)\$\$/g, (match, inner: string, offset: number, full: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return match;
    const before = full.slice(0, offset);
    const currentLineStart = before.lastIndexOf('\n') + 1;
    const prefixOnLine = before.slice(currentLineStart);
    if (/^\s*\|/.test(prefixOnLine)) {
      return `$${trimmed}$`;
    }
    return `\n\n$$\n${trimmed}\n$$\n\n`;
  });

  // Trim accidental inner whitespace on single-line $ ... $ spans (e.g., "$ r^2 $" -> "$r^2$")
  normalized = normalized.replace(
    /(?<!\\|\$)\$(?:[ \t]+([^\n$]*?\S)|(\S[^\n$]*?)[ \t]+)\$(?!\$)/g,
    (full, leftSpaced: string | undefined, rightSpaced: string | undefined) => {
      const inner = (leftSpaced ?? rightSpaced ?? '').trim();
      if (!inner || inner.length > 140) return full;
      return `$${inner}$`;
    }
  );

  // Ensure ℓ inside math blocks uses \ell for reliable KaTeX glyph rendering
  normalized = normalized.replace(/(\$\$[\s\S]*?\$\$|(?<!\\)\$[^$\n]+(?<!\\)\$)/g, (expr) =>
    expr.replace(/ℓ/g, '\\ell ')
  );

  return normalized.replace(/\n{3,}/g, '\n\n');
}

/**
 * Normalizes legacy \[...\] and \(...\) math delimiters and inline $$...$$ blocks so
 * remark-math parses all equations consistently without mutating code blocks.
 */
export function normalizeMathDelimiters(markdown: string): string {
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => (index % 2 === 1 ? segment : normalizeTextSegmentMath(segment)))
    .join('');
}

interface MathErrorBoundaryState {
  hasError: boolean;
}

class MathErrorBoundary extends React.Component<
  { fallbackText: string; className: string; children: React.ReactNode },
  MathErrorBoundaryState
> {
  constructor(props: { fallbackText: string; className: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): MathErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className={`${this.props.className} whitespace-pre-wrap break-words`}>
          {formatMathToReadableUnicode(this.props.fallbackText)}
        </div>
      );
    }
    return this.props.children;
  }
}

export const MarkdownRenderer: React.FC<{
  content: string;
  readingSize?: 'normal' | 'large';
  compact?: boolean;
  forceUnicodeFallback?: boolean;
}> = ({
  content,
  readingSize = 'normal',
  compact = false,
  forceUnicodeFallback = false,
}) => {
  const textSizeClass = compact
    ? 'text-[15px] leading-[1.65]'
    : readingSize === 'large'
    ? 'text-[19px] sm:text-[20px] leading-[1.75]'
    : 'text-[17px] sm:text-[18px] leading-[1.7]';

  const containerClass = `${compact ? 'max-w-none font-sans' : 'max-w-[68ch] font-reading'} text-[var(--charcoal)]`;

  if (forceUnicodeFallback) {
    return (
      <div className={`${containerClass} ${textSizeClass} whitespace-pre-wrap break-words`}>
        {formatMathToReadableUnicode(content)}
      </div>
    );
  }

  const normalizedContent = normalizeMathDelimiters(content);

  return (
    <MathErrorBoundary
      key={normalizedContent}
      fallbackText={content}
      className={`${containerClass} ${textSizeClass}`}
    >
      <div className={containerClass}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }]]}
          components={{
            h1: ({ children }) => (
              <h2 className="mt-5 mb-2 font-sans text-[19px] font-bold text-[var(--charcoal)]">
                {children}
              </h2>
            ),
            h2: ({ children }) => (
              <h2 className="mt-5 mb-2 font-sans text-[18px] font-semibold text-[var(--charcoal)]">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="mt-4 mb-2 font-sans text-[16px] sm:text-[17px] font-semibold text-[var(--charcoal)]">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className={`my-2.5 text-[var(--charcoal)] break-words ${textSizeClass}`}>
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul
                className={`my-2.5 space-y-1.5 pl-5 list-disc marker:text-[var(--pandan)] ${textSizeClass}`}
              >
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol
                className={`my-2.5 space-y-1.5 pl-5 list-decimal marker:text-[var(--pandan-deep)] marker:font-semibold ${textSizeClass}`}
              >
                {children}
              </ol>
            ),
            li: ({ children }) => <li className="break-words">{children}</li>,
            strong: ({ children }) => (
              <strong className="font-semibold text-[var(--charcoal)]">{children}</strong>
            ),
            em: ({ children }) => <em className="italic">{children}</em>,
            blockquote: ({ children }) => (
              <blockquote className="my-3 border-l-2 border-[var(--pandan)] pl-3.5 text-[var(--muted)]">
                {children}
              </blockquote>
            ),
            hr: () => <hr className="my-4 border-[var(--line)]" />,
            table: ({ children }) => (
              <div className="my-4 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--milk)]">
                <table className="w-full min-w-[360px] border-collapse text-left font-sans text-[14px] sm:text-[15px] leading-relaxed">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="border-b border-[var(--line)] bg-[var(--cream)]">{children}</thead>
            ),
            th: ({ children }) => (
              <th className="px-3.5 py-2.5 font-semibold text-[var(--charcoal)]">{children}</th>
            ),
            td: ({ children }) => (
              <td className="border-t border-[var(--line)] px-3.5 py-2.5 text-[var(--charcoal)] tabular-nums">
                {children}
              </td>
            ),
            a: ({ href, children }) => {
              const safeUrl = sanitizeHref(href);
              if (!safeUrl) {
                return <span>{children}</span>;
              }
              return (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-[var(--sky-deep)] hover:opacity-80 break-words"
                >
                  {children}
                </a>
              );
            },
            code: ({ className, children }) => {
              const isBlock = typeof className === 'string' && className.includes('language-');
              if (isBlock) {
                return (
                  <code className="block font-mono text-[13px] leading-relaxed text-[var(--charcoal)]">
                    {children}
                  </code>
                );
              }
              return (
                <code className="rounded bg-[var(--cream)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--charcoal)]">
                  {children}
                </code>
              );
            },
            pre: ({ children }) => (
              <pre className="my-3 overflow-x-auto rounded-[8px] border border-[var(--line)] bg-[var(--cream)]/70 p-3 font-mono text-[13px]">
                {children}
              </pre>
            ),
          }}
        >
          {normalizedContent}
        </ReactMarkdown>
      </div>
    </MathErrorBoundary>
  );
};
