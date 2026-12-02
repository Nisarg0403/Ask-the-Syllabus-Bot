import React, { useState } from "react";
import { Check, Copy, Code2, Terminal } from "lucide-react";

/**
 * Syntax highlighter tokenizers for common programming languages
 */
function highlightCode(code, lang) {
  if (!code) return code;

  // Escape HTML characters first
  let escaped = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const l = (lang || "").toLowerCase();

  // Python / JS / TS / SQL / Bash / JSON keywords
  const keywords = {
    python: /\b(def|class|return|import|from|as|if|elif|else|for|while|try|except|finally|with|lambda|yield|async|await|pass|raise|in|is|not|and|or|True|False|None)\b/g,
    javascript: /\b(const|let|var|function|return|import|export|from|default|if|else|for|while|switch|case|break|continue|try|catch|finally|async|await|class|extends|super|this|new|typeof|instanceof|void|null|undefined|true|false)\b/g,
    sql: /\b(SELECT|FROM|WHERE|INSERT|INTO|UPDATE|DELETE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|HAVING|LIMIT|CREATE|TABLE|ALTER|DROP|INDEX|PRIMARY|KEY|FOREIGN|REFERENCES|AND|OR|NOT|NULL|IS|AS|IN|EXISTS)\b/gi,
    bash: /\b(echo|cd|ls|mkdir|rm|cp|mv|cat|grep|find|chmod|chown|sudo|curl|wget|git|npm|python|python3|pip|uvicorn|pytest)\b/g
  };

  const kwPattern = keywords[l] || keywords.javascript;

  // Token replacement order:
  // 1. Comments (green/slate-500)
  // 2. Strings (emerald-400)
  // 3. Numbers (amber-400)
  // 4. Keywords (indigo-400)

  // Double and single quoted strings
  escaped = escaped.replace(/(["'])(?:(?=(\\?))\2[\s\S])*?\1/g, '<span class="text-emerald-400 font-medium">$&</span>');

  // Single-line comments (# or //)
  escaped = escaped.replace(/(#|\/\/).*$/gm, '<span class="text-slate-500 italic">$&</span>');

  // Keywords
  escaped = escaped.replace(kwPattern, '<span class="text-indigo-400 font-semibold">$&</span>');

  // Numbers
  escaped = escaped.replace(/\b\d+(\.\d+)?\b/g, '<span class="text-amber-400">$&</span>');

  return escaped;
}

export default function CodeBlock({ code, lang }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayLang = (lang || "CODE").toUpperCase();
  const isTerminal = ["bash", "sh", "shell", "terminal", "zsh", "cmd", "powershell"].includes((lang || "").toLowerCase());

  return (
    <div className="my-4 rounded-xl border border-slate-700/80 bg-[#0f172a] text-slate-200 overflow-hidden shadow-md font-mono text-xs">
      
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800/90 border-b border-slate-700/70 select-none">
        <div className="flex items-center gap-2 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
          {isTerminal ? (
            <Terminal className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Code2 className="w-3.5 h-3.5 text-indigo-400" />
          )}
          <span>{displayLang}</span>
        </div>

        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-600/50"
          title="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-400" />
              <span className="text-green-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content Container */}
      <div className="p-4 overflow-x-auto custom-scrollbar leading-relaxed">
        <pre className="m-0 font-mono text-[13px]">
          <code dangerouslySetInnerHTML={{ __html: highlightCode(code, lang) }} />
        </pre>
      </div>
    </div>
  );
}
