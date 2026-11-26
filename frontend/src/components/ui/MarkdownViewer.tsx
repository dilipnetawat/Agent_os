import React from "react";
import { ExternalLink } from "lucide-react";

interface MarkdownViewerProps {
  content: string;
  className?: string;
}

export function MarkdownViewer({ content, className = "" }: MarkdownViewerProps) {
  if (!content) {
    return <div className="text-xs text-text-muted italic py-4">No content available.</div>;
  }

  // Parse lines into blocks: headings, blockquotes, tables, lists, and paragraphs
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let inTable = false;

  const flushTable = (key: number) => {
    if (tableRows.length === 0) return null;
    const header = tableRows[0];
    const body = tableRows.slice(1);
    const tableEl = (
      <div key={`table-${key}`} className="my-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs text-text-secondary border-collapse">
          <thead>
            <tr className="bg-surface-elevated border-b border-border text-white font-semibold">
              {header.map((col, idx) => (
                <th key={idx} className="p-3 font-semibold text-text-primary">
                  <span dangerouslySetInnerHTML={{ __html: parseInline(col.trim()) }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {body.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-white/[0.02] transition-colors">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-3 text-text-primary">
                    <span dangerouslySetInnerHTML={{ __html: parseInline(cell.trim()) }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
    inTable = false;
    return tableEl;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Table row detection
    if (line.startsWith("|") && line.endsWith("|")) {
      // Check if separator line (| --- | --- |)
      if (line.replace(/[|\s-:]/g, "").length === 0) {
        continue;
      }
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      tableRows.push(cells);
      inTable = true;
      continue;
    } else if (inTable) {
      const table = flushTable(i);
      if (table) elements.push(table);
    }

    // Headings
    if (line.startsWith("# ")) {
      elements.push(
        <h1 key={i} className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-6 mb-3 border-b border-border-subtle pb-2">
          {line.slice(2)}
        </h1>
      );
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <h2 key={i} className="text-base sm:text-lg font-bold text-white tracking-tight mt-5 mb-2.5 flex items-center gap-2">
          <span className="w-1.5 h-4 rounded-full bg-accent inline-block" />
          <span>{line.slice(3)}</span>
        </h2>
      );
      continue;
    }
    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={i} className="text-sm font-bold text-text-accent mt-4 mb-2">
          {line.slice(4)}
        </h3>
      );
      continue;
    }

    // Blockquote / Notice
    if (line.startsWith("> ")) {
      elements.push(
        <blockquote
          key={i}
          className="my-3 p-3.5 rounded-xl bg-accent/10 border-l-4 border-accent text-xs text-text-primary leading-relaxed"
          dangerouslySetInnerHTML={{ __html: parseInline(line.slice(2)) }}
        />
      );
      continue;
    }

    // Unordered lists
    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(
        <li key={i} className="ml-5 list-disc text-xs sm:text-sm text-text-secondary leading-relaxed my-1">
          <span dangerouslySetInnerHTML={{ __html: parseInline(line.slice(2)) }} />
        </li>
      );
      continue;
    }

    // Numbered lists
    if (/^\d+\.\s/.test(line)) {
      elements.push(
        <li key={i} className="ml-5 list-decimal text-xs sm:text-sm text-text-secondary leading-relaxed my-1">
          <span dangerouslySetInnerHTML={{ __html: parseInline(line.replace(/^\d+\.\s/, "")) }} />
        </li>
      );
      continue;
    }

    // Blank line
    if (!line) {
      elements.push(<div key={i} className="h-2" />);
      continue;
    }

    // Normal paragraph
    elements.push(
      <p
        key={i}
        className="text-xs sm:text-sm text-text-secondary leading-relaxed my-1.5"
        dangerouslySetInnerHTML={{ __html: parseInline(line) }}
      />
    );
  }

  if (inTable) {
    const table = flushTable(lines.length);
    if (table) elements.push(table);
  }

  return <div className={`space-y-0.5 text-text-primary ${className}`}>{elements}</div>;
}

function parseInline(text: string): string {
  return text
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noreferrer" class="text-accent hover:underline font-medium inline-flex items-center gap-0.5">$1 ↗</a>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="text-text-primary">$1</em>')
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-surface-elevated text-accent font-mono text-xs">$1</code>');
}
