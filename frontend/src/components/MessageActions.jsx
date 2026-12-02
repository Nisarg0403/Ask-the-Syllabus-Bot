import React, { useState } from "react";
import { Copy, Check, ThumbsUp, ThumbsDown, RotateCw, Zap } from "lucide-react";

export default function MessageActions({ msg, selectedModel, onRegenerate, onFeedback }) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null); // null | 'up' | 'down'

  const handleCopy = () => {
    if (!msg.text) return;
    navigator.clipboard.writeText(msg.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFeedback = (type) => {
    if (feedback === type) {
      setFeedback(null);
    } else {
      setFeedback(type);
      if (onFeedback) onFeedback(type);
    }
  };

  return (
    <div className="mt-4 pt-2 flex items-center justify-between border-t border-border/40 text-xs text-on-surface-variant select-none">
      
      {/* Left Action Buttons: Copy, Feedback, Regenerate */}
      <div className="flex items-center gap-1">
        
        {/* Copy Button */}
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-variant text-on-surface-variant hover:text-on-surface transition-colors"
          title="Copy response text"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span className="text-[11px]">Copy</span>
            </>
          )}
        </button>

        {/* Thumbs Up Button */}
        <button
          onClick={() => handleFeedback("up")}
          className={`p-1.5 rounded-lg hover:bg-surface-variant transition-colors ${
            feedback === "up" ? "text-emerald-500 bg-emerald-500/10" : "text-on-surface-variant hover:text-on-surface"
          }`}
          title="Helpful answer"
        >
          <ThumbsUp className="w-3.5 h-3.5" />
        </button>

        {/* Thumbs Down Button */}
        <button
          onClick={() => handleFeedback("down")}
          className={`p-1.5 rounded-lg hover:bg-surface-variant transition-colors ${
            feedback === "down" ? "text-rose-500 bg-rose-500/10" : "text-on-surface-variant hover:text-on-surface"
          }`}
          title="Unhelpful answer"
        >
          <ThumbsDown className="w-3.5 h-3.5" />
        </button>

        {/* Regenerate Button */}
        {onRegenerate && (
          <button
            onClick={onRegenerate}
            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-surface-variant text-on-surface-variant hover:text-on-surface transition-colors ml-1"
            title="Regenerate answer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="text-[11px]">Retry</span>
          </button>
        )}
      </div>

      {/* Right Metadata Pill: Timing & Model */}
      <div className="flex items-center gap-2 text-[11px] font-mono text-on-surface-variant/80">
        {msg.responseTime && (
          <span className="flex items-center gap-1 bg-surface-variant/60 px-2 py-0.5 rounded-md border border-border/50">
            <Zap className="w-3 h-3 text-amber-500" />
            <span>{msg.responseTime}</span>
          </span>
        )}
        {selectedModel && (
          <span className="hidden sm:inline-block bg-surface-variant/60 px-2 py-0.5 rounded-md border border-border/50 uppercase tracking-wider text-[10px]">
            {selectedModel}
          </span>
        )}
      </div>

    </div>
  );
}
