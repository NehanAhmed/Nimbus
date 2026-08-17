import { useLayoutEffect, useRef, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  BoldIcon,
  CodeIcon,
  HeadingIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  SquareCodeIcon,
  StrikethroughIcon,
} from "lucide-react";
import { applyMarkdown, MARKDOWN_MARKERS, type Marker } from "../../lib/markdown-toolbar";

interface MarkdownToolbarProps {
  value: string;
  onChange: (nextValue: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

const TOOLS: { key: string; icon: typeof BoldIcon; label: string; marker: Marker }[] = [
  { key: "bold", icon: BoldIcon, label: "Bold", marker: MARKDOWN_MARKERS.bold },
  { key: "italic", icon: ItalicIcon, label: "Italic", marker: MARKDOWN_MARKERS.italic },
  { key: "strike", icon: StrikethroughIcon, label: "Strikethrough", marker: MARKDOWN_MARKERS.strike },
  { key: "inlineCode", icon: CodeIcon, label: "Inline code", marker: MARKDOWN_MARKERS.inlineCode },
  { key: "link", icon: LinkIcon, label: "Link", marker: MARKDOWN_MARKERS.link },
  { key: "heading", icon: HeadingIcon, label: "Heading", marker: MARKDOWN_MARKERS.heading },
  { key: "quote", icon: QuoteIcon, label: "Quote", marker: MARKDOWN_MARKERS.quote },
  { key: "bulletList", icon: ListIcon, label: "Bullet list", marker: MARKDOWN_MARKERS.bulletList },
  { key: "numberedList", icon: ListOrderedIcon, label: "Numbered list", marker: MARKDOWN_MARKERS.numberedList },
  { key: "codeBlock", icon: SquareCodeIcon, label: "Code block", marker: MARKDOWN_MARKERS.codeBlock },
];

/**
 * Minimal markdown formatting toolbar. Each tool wraps the current textarea
 * selection with the corresponding marker; with no selection a placeholder is
 * inserted and left selected. Selection is restored after React re-renders.
 */
export function MarkdownToolbar({
  value,
  onChange,
  textareaRef,
}: MarkdownToolbarProps) {
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);

  function handleTool(marker: Marker) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { value: nextValue, selectionStart, selectionEnd } = applyMarkdown(
      value,
      textarea.selectionStart,
      textarea.selectionEnd,
      marker,
    );
    pendingSelection.current = { start: selectionStart, end: selectionEnd };
    onChange(nextValue);
  }

  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    if (!pending) return;
    pendingSelection.current = null;

    const textarea = textareaRef.current;
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(pending.start, pending.end);
    }
  });

  return (
    <div
      className="flex flex-wrap items-center gap-0.5"
      role="toolbar"
      aria-label="Formatting"
    >
      {TOOLS.map((tool) => (
        <Button
          key={tool.key}
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground [&_svg]:size-3.5"
          aria-label={tool.label}
          title={tool.label}
          onClick={() => handleTool(tool.marker)}
        >
          <tool.icon aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}