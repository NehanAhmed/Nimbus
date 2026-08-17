import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router";

interface MarkdownProps {
  /** Raw markdown source. Rendered safely — raw HTML is never emitted. */
  children: string;
  /** Compact variant for dense places (comment bodies); skips heading margins. */
  compact?: boolean;
}

/**
 * Lightweight markdown renderer for issue descriptions and comment bodies.
 * Uses `react-markdown` + `remark-gfm` (tables, strikethrough, task lists,
 * autolinks). Raw HTML in source is escaped, not rendered, so user content can
 * never inject markup. Styled to match the design system's document voice;
 * links open in a new tab for in-app safety.
 */
export function Markdown({ children, compact = false }: MarkdownProps) {
  const body = useMemo(() => children ?? "", [children]);

  return (
    <div
      className={`markdown-body text-sm leading-relaxed text-foreground ${
        compact ? "space-y-1.5" : "space-y-2.5"
      }`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren }) =>
            href ? (
              <Link
                to={href}
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-primary underline underline-offset-2 hover:text-primary-active"
              >
                {linkChildren}
              </Link>
            ) : (
              <span>{linkChildren}</span>
            ),
          h1: (props) => (
            <h1
              className="font-heading text-xl font-semibold tracking-tight"
              {...props}
            />
          ),
          h2: (props) => (
            <h2
              className="font-heading text-lg font-semibold tracking-tight"
              {...props}
            />
          ),
          h3: (props) => (
            <h3
              className="font-heading text-base font-semibold"
              {...props}
            />
          ),
          p: ({ children: paragraph }) => <p>{paragraph}</p>,
          ul: (props) => (
            <ul className="list-disc space-y-1 pl-5" {...props} />
          ),
          ol: (props) => (
            <ol className="list-decimal space-y-1 pl-5" {...props} />
          ),
          li: (props) => <li className="leading-relaxed" {...props} />,
          blockquote: (props) => (
            <blockquote
              className="border-l-2 border-primary/30 pl-3 text-muted-foreground"
              {...props}
            />
          ),
          code: ({ className, children: codeChildren, ...props }) => {
            const isBlock = /language-/.test(className ?? "");
            if (isBlock) {
              return (
                <pre className="my-2 overflow-x-auto rounded-md bg-muted px-3 py-2.5 text-xs">
                  <code className={className} {...props}>
                    {codeChildren}
                  </code>
                </pre>
              );
            }
            return (
              <code
                className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
                {...props}
              >
                {codeChildren}
              </code>
            );
          },
          pre: (props) => <pre {...props} />,
          table: (props) => (
            <div className="overflow-x-auto rounded-md border border-hairline">
              <table className="w-full text-sm" {...props} />
            </div>
          ),
          th: (props) => (
            <th
              className="border-b border-hairline bg-muted px-3 py-1.5 text-left font-medium"
              {...props}
            />
          ),
          td: (props) => (
            <td className="border-b border-hairline px-3 py-1.5" {...props} />
          ),
          input: (props) => (
            <input
              type="checkbox"
              disabled
              className="mr-1.5 inline-block align-middle accent-primary"
              {...props}
            />
          ),
          hr: (props) => <hr className="my-3 border-hairline" {...props} />,
          strong: (props) => <strong className="font-semibold" {...props} />,
        }}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}