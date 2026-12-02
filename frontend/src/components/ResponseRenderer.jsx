import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ExternalLink, FileText, CheckSquare, Square } from "lucide-react";
import { normalizeMarkdownForRendering } from "../utils/markdownNormalizer";
import CodeBlock from "./CodeBlock";

/**
 * Text node parser to render interactive inline citation badges [Doc X, Page Y] or [1]
 */
function renderTextWithCitations(text, onCitationClick) {
  if (typeof text !== "string") return text;

  const citationPattern = /(\[(?:Doc\s*\d+,?\s*)?(?:Page\s*\d+|[A-Za-z0-9_\-\.\s]{3,30}|[0-9]{1,3})\])/g;
  const parts = text.split(citationPattern);

  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (citationPattern.test(part)) {
      const label = part.slice(1, -1);
      return (
        <button
          key={idx}
          onClick={() => onCitationClick && onCitationClick(label)}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold rounded border border-primary/20 transition-all select-none align-baseline cursor-pointer"
          title={`View citation details for ${label}`}
        >
          <FileText className="w-3 h-3 text-primary shrink-0" />
          <span>{label}</span>
        </button>
      );
    }
    return part;
  });
}

export default function ResponseRenderer({ text, isStreaming = false, onCitationClick }) {
  if (!text) return null;

  const normalizedMarkdown = normalizeMarkdownForRendering(text, isStreaming);

  return (
    <div className="response-content font-serif text-[15px] text-on-surface leading-relaxed w-full">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // H1 Heading
          h1: ({ children }) => (
            <h1 className="mt-6 mb-3 font-sans font-bold text-2xl text-on-surface border-b border-border/70 pb-2 leading-tight block">
              {children}
            </h1>
          ),
          // H2 Heading
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2.5 font-sans font-semibold text-xl text-on-surface border-b border-border/50 pb-1.5 leading-snug block">
              {children}
            </h2>
          ),
          // H3 Heading
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 font-sans font-semibold text-base text-primary leading-snug block">
              {children}
            </h3>
          ),
          // H4 Heading
          h4: ({ children }) => (
            <h4 className="mt-5 mb-2 font-sans font-semibold text-sm text-on-surface-variant uppercase tracking-wider">
              {children}
            </h4>
          ),
          // Paragraph
          p: ({ children }) => {
            return (
              <p className="mb-4 font-serif text-[15px] leading-relaxed text-on-surface">
                {React.Children.map(children, (child) =>
                  typeof child === "string" ? renderTextWithCitations(child, onCitationClick) : child
                )}
              </p>
            );
          },
          // Unordered List (ul)
          ul: ({ children }) => (
            <ul className="my-4 space-y-2 font-sans pl-1">{children}</ul>
          ),
          // Ordered List (ol)
          ol: ({ children }) => (
            <ol className="my-4 space-y-2.5 font-sans pl-1">{children}</ol>
          ),
          // List Item (li)
          li: ({ children, checked, ...props }) => {
            if (typeof checked === "boolean") {
              return (
                <li className="flex items-start gap-2 text-on-surface text-[14.5px] leading-relaxed my-1 font-sans">
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                  ) : (
                    <Square className="w-4 h-4 text-on-surface-variant shrink-0 mt-1" />
                  )}
                  <div>{children}</div>
                </li>
              );
            }
            return (
              <li className="flex items-start gap-2.5 text-on-surface text-[14.5px] leading-relaxed my-1 font-sans">
                <span className="h-1.5 w-1.5 rounded-full bg-primary/80 shrink-0 mt-2.5"></span>
                <div className="flex-1">{children}</div>
              </li>
            );
          },
          // Code Block / Inline Code
          code: ({ node, inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");
            const codeString = String(children).replace(/\n$/, "");

            if (!inline && (match || codeString.includes("\n"))) {
              return <CodeBlock code={codeString} lang={match ? match[1] : "code"} />;
            }
            return (
              <code className="px-1.5 py-0.5 rounded font-mono text-[12.5px] text-primary bg-surface-variant border border-border/60">
                {children}
              </code>
            );
          },
          // Pre wrapper
          pre: ({ children }) => <>{children}</>,
          // Tables
          table: ({ children }) => (
            <div className="my-5 w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse text-sm min-w-[500px]">
                  {children}
                </table>
              </div>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-surface-container text-on-surface border-b border-border">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-surface border-r last:border-r-0 border-border/60">
              {children}
            </th>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-border/40">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="even:bg-surface-container/30 hover:bg-surface-variant/40 transition-colors">
              {children}
            </tr>
          ),
          td: ({ children }) => (
            <td className="px-4 py-3 text-[14px] text-on-surface font-sans border-r last:border-r-0 border-border/40 leading-relaxed">
              {children}
            </td>
          ),
          // Blockquote
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-4 border-primary/70 bg-surface-container/60 pl-4 pr-3 py-3 rounded-r-xl text-on-surface-variant font-serif italic leading-relaxed border-y border-r border-border/40 text-[14.5px]">
              {children}
            </blockquote>
          ),
          // Horizontal Rule (hr)
          hr: () => <hr className="my-6 border-t border-border/70" />,
          // Links
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:text-primary-hover font-medium inline-flex items-center gap-0.5 transition-colors"
            >
              <span>{children}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
            </a>
          )
        }}
      >
        {normalizedMarkdown}
      </ReactMarkdown>
    </div>
  );
}
