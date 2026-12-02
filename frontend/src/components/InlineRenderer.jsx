import React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { parseInlineTokens } from "../utils/markdownParser";

export default function InlineRenderer({ text, onCitationClick }) {
  if (!text) return null;

  const tokens = parseInlineTokens(text);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === "text") {
          return <span key={idx}>{token.content}</span>;
        }

        if (token.type === "bold") {
          return (
            <strong key={idx} className="font-semibold text-on-surface">
              <InlineRenderer text={token.content} onCitationClick={onCitationClick} />
            </strong>
          );
        }

        if (token.type === "italic") {
          return (
            <em key={idx} className="italic text-on-surface-variant">
              <InlineRenderer text={token.content} onCitationClick={onCitationClick} />
            </em>
          );
        }

        if (token.type === "code") {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded font-mono text-[12.5px] text-primary bg-surface-variant border border-border/60"
            >
              {token.content}
            </code>
          );
        }

        if (token.type === "link") {
          return (
            <a
              key={idx}
              href={token.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:text-primary-hover font-medium inline-flex items-center gap-0.5 transition-colors"
            >
              <span>{token.text}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
            </a>
          );
        }

        if (token.type === "citation") {
          return (
            <button
              key={idx}
              onClick={() => onCitationClick && onCitationClick(token.label)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold rounded border border-primary/20 transition-all select-none align-baseline cursor-pointer"
              title={`View citation details for ${token.label}`}
            >
              <FileText className="w-3 h-3 text-primary shrink-0" />
              <span>{token.label}</span>
            </button>
          );
        }

        return null;
      })}
    </>
  );
}
