import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Match **bold**, *italic*, or `code`
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold text-[var(--charcoal)]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`c-${keyCounter++}`}
          className="rounded bg-[var(--cream)] px-1.5 py-0.5 font-mono text-[0.9em]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

interface TableBlock {
  headers: string[];
  alignments: ('left' | 'right' | 'center')[];
  rows: string[][];
}

function parseTableLines(lines: string[]): TableBlock | null {
  if (lines.length < 2) return null;
  const splitRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]);
  const separator = splitRow(lines[1]);
  if (separator.length !== headers.length) return null;
  const validSep = separator.every((cell) => /^:?-+:?$/.test(cell));
  if (!validSep) return null;

  const alignments = separator.map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
    if (cell.endsWith(':')) return 'right';
    return 'left';
  });

  const rows = lines.slice(2).map(splitRow);
  return { headers, alignments, rows };
}

export const MarkdownRenderer: React.FC<{
  content: string;
  readingSize?: 'normal' | 'large';
}> = ({ content, readingSize = 'normal' }) => {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  const textSizeClass =
    readingSize === 'large'
      ? 'text-[19px] sm:text-[20px] leading-[1.75]'
      : 'text-[17px] sm:text-[18px] leading-[1.7]';

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    // Table detection
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      const parsedTable = parseTableLines(tableLines);
      if (parsedTable) {
        blocks.push(
          <div
            key={`tbl-${blockKey++}`}
            className="my-5 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--milk)]"
          >
            <table className="w-full min-w-[440px] border-collapse text-left text-[15px] leading-relaxed">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--cream)]">
                  {parsedTable.headers.map((h, idx) => (
                    <th
                      key={idx}
                      className={`px-3.5 py-2.5 font-semibold text-[var(--charcoal)] ${
                        parsedTable.alignments[idx] === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsedTable.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b border-[var(--line)] last:border-b-0"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 text-[var(--charcoal)] tabular-nums ${
                          parsedTable.alignments[cIdx] === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${blockKey++}`}
          className={`my-4 space-y-2.5 pl-5 list-disc marker:text-[var(--pandan)] ${textSizeClass}`}
        >
          {items.map((item, idx) => (
            <li key={idx} className="break-words">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${blockKey++}`}
          className={`my-4 space-y-2.5 pl-5 list-decimal marker:text-[var(--pandan-deep)] marker:font-semibold ${textSizeClass}`}
        >
          {items.map((item, idx) => (
            <li key={idx} className="break-words">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Subheading ###
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${blockKey++}`}
          className="mt-6 mb-2 text-[18px] font-semibold text-[var(--charcoal)]"
        >
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    // Paragraph (combine consecutive non-empty plain lines, respecting trailing double-space hard breaks)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('### ')
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className={`my-3.5 text-[var(--charcoal)] break-words overflow-x-auto ${textSizeClass}`}
      >
        {paraLines.map((pLine, idx) => (
          <React.Fragment key={idx}>
            {renderInline(pLine.trimEnd())}
            {idx < paraLines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="max-w-[68ch] font-reading">{blocks}</div>;
};
