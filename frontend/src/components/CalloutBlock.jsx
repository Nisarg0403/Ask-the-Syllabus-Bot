import React from "react";
import { Info, AlertTriangle, Lightbulb, AlertOctagon, HelpCircle } from "lucide-react";
import InlineRenderer from "./InlineRenderer";

export function CalloutBlock({ kind, title, text, onCitationClick }) {
  const k = (kind || "note").toLowerCase();

  let icon = <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />;
  let containerStyles = "bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-200";
  let titleColor = "text-blue-700 dark:text-blue-300";

  if (k === "tip" || k === "success") {
    icon = <Lightbulb className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />;
    containerStyles = "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200";
    titleColor = "text-emerald-700 dark:text-emerald-300";
  } else if (k === "warning" || k === "important") {
    icon = <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />;
    containerStyles = "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200";
    titleColor = "text-amber-700 dark:text-amber-300";
  } else if (k === "caution" || k === "danger") {
    icon = <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />;
    containerStyles = "bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200";
    titleColor = "text-rose-700 dark:text-rose-300";
  }

  return (
    <div className={`my-4 p-4 rounded-xl border ${containerStyles} flex gap-3 text-sm leading-relaxed shadow-sm`}>
      {icon}
      <div className="flex-1 min-w-0">
        {title && (
          <div className={`font-semibold uppercase tracking-wider text-xs mb-1 ${titleColor}`}>
            {title}
          </div>
        )}
        <div className="font-sans text-[14px]">
          <InlineRenderer text={text} onCitationClick={onCitationClick} />
        </div>
      </div>
    </div>
  );
}

export function QuoteBlock({ text, onCitationClick }) {
  return (
    <blockquote className="my-4 border-l-4 border-primary/70 bg-surface-container/60 pl-4 pr-3 py-3 rounded-r-xl text-on-surface-variant font-serif italic leading-relaxed border-y border-r border-border/40 text-[14.5px]">
      <InlineRenderer text={text} onCitationClick={onCitationClick} />
    </blockquote>
  );
}
