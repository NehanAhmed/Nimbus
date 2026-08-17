interface Marker {
  prefix: string;
  suffix: string;
  /** Inserts a block-level marker instead of inline wrapping. */
  block?: boolean;
  /** Sample text used when there is no selection. */
  placeholder?: string;
  /** Line prefix for multi-line block markers (lists, quote). */
  linePrefix?: string;
}

interface MarkdownResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

const MARKERS = {
  bold: { prefix: "**", suffix: "**", placeholder: "bold text" },
  italic: { prefix: "_", suffix: "_", placeholder: "italic text" },
  strike: { prefix: "~~", suffix: "~~", placeholder: "strikethrough" },
  inlineCode: { prefix: "`", suffix: "`", placeholder: "code" },
  link: {
    prefix: "[",
    suffix: "](https://example.com)",
    placeholder: "link text",
  },
  codeBlock: {
    block: true,
    prefix: "```\n",
    suffix: "\n```",
    placeholder: "code block",
  },
  heading: { block: true, prefix: "## ", suffix: "", placeholder: "Heading" },
  quote: { block: true, prefix: "> ", suffix: "", placeholder: "Quote" },
  bulletList: {
    block: true,
    prefix: "",
    suffix: "",
    placeholder: "List item",
    linePrefix: "- ",
  },
  numberedList: {
    block: true,
    prefix: "",
    suffix: "",
    placeholder: "List item",
    linePrefix: "1. ",
  },
} as const satisfies Record<string, Marker>;

/**
 * Pure transform for the markdown toolbar. Given the current controlled value
 * and the textarea selection, returns the next value plus the selection to
 * restore. The caller owns state, so no DOM mutation is needed.
 */
export function applyMarkdown(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  marker: Marker,
): MarkdownResult {
  const selected = value.slice(selectionStart, selectionEnd);
  const sample = selected || marker.placeholder || "";

  if (marker.linePrefix) {
    const lines = sample.split("\n");
    const block = lines
      .map((line) => `${marker.linePrefix}${line}`)
      .join("\n");
    const nextValue = `${value.slice(0, selectionStart)}${block}\n${value.slice(selectionEnd)}`;
    return {
      value: nextValue,
      selectionStart,
      selectionEnd: selectionStart + block.length,
    };
  }

  const nextValue = `${value.slice(0, selectionStart)}${marker.prefix}${sample}${marker.suffix}${value.slice(selectionEnd)}`;
  const cursorStart = selectionStart + marker.prefix.length;
  const cursorEnd = cursorStart + sample.length;
  return { value: nextValue, selectionStart: cursorStart, selectionEnd: cursorEnd };
}

export type { Marker };
export const MARKDOWN_MARKERS = MARKERS;