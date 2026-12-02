/**
 * Formats markdown strings into sanitized HTML markup for chatbot responses.
 * Supports headings, horizontal rules, nested bullet lists, numbered lists, bold/italic, and code blocks.
 * @param {string} text
 * @returns {string} HTML string
 */
export function renderMarkdown(text) {
  if (!text) return "";

  // 1. Escape basic HTML entities to prevent injection
  let raw = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // 2. Pre-process section dividers stuck to headings (e.g., "---###" -> "\n\n---\n\n###")
  raw = raw.replace(/---+\s*(#{1,6})/g, "\n\n---\n\n$1");
  raw = raw.replace(/([^\n])\s*(#{1,6}\s+)/g, "$1\n\n$2");
  raw = raw.replace(/([^\n])\s*(---|Const\*\*\*)\s*/g, "$1\n\n$2\n\n");

  // 3. Fenced Code Blocks (```lang ... ```)
  raw = raw.replace(/```([\s\S]*?)```/g, (match, p1) => {
    return `<pre class="bg-surface-variant p-4 rounded-xl border border-border font-mono text-xs overflow-x-auto my-4 text-on-surface"><code>${p1.trim()}</code></pre>`;
  });

  // 4. Inline code (`code`)
  raw = raw.replace(/`(.*?)`/g, '<code class="bg-surface-variant px-1.5 py-0.5 rounded font-mono text-xs text-primary">$1</code>');

  // 5. Bold (**text**) & Italic (*text*)
  raw = raw.replace(/\*\*(.*?)\*\*/g, '<strong class="text-on-surface font-semibold">$1</strong>');
  raw = raw.replace(/\*(.*?)\*/g, '<em class="italic text-on-surface-variant">$1</em>');

  // 6. Split into blocks by lines
  const lines = raw.split("\n");
  let html = "";
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }

    // Horizontal Rule
    if (/^(---|---+|\*\*\*)$/.test(trimmed)) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += '<hr class="my-6 border-t border-border" />';
      continue;
    }

    // Headings (H1, H2, H3, H4)
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      const level = hMatch[1].length;
      const content = hMatch[2];
      if (level === 1) {
        html += `<h1 class="text-2xl font-serif font-bold text-on-surface mt-6 mb-3 leading-tight">${content}</h1>`;
      } else if (level === 2) {
        html += `<h2 class="text-xl font-serif font-semibold text-on-surface mt-6 mb-3 leading-tight border-b border-border/50 pb-2">${content}</h2>`;
      } else if (level === 3) {
        html += `<h3 class="text-lg font-serif font-semibold text-primary mt-5 mb-2 leading-snug">${content}</h3>`;
      } else {
        html += `<h4 class="text-base font-serif font-semibold text-on-surface mt-4 mb-2">${content}</h4>`;
      }
      continue;
    }

    // Unordered List Items (- or * or •)
    const bulletMatch = line.match(/^(\s*)([-*•])\s+(.+)$/);
    if (bulletMatch) {
      const indent = bulletMatch[1].length;
      const content = bulletMatch[3];
      if (!inList) {
        html += '<ul class="my-3 space-y-1.5">';
        inList = true;
      }
      const marginClass = indent >= 4 ? "ml-8" : indent >= 2 ? "ml-5" : "ml-2";
      html += `<li class="${marginClass} list-disc text-on-surface-variant text-[14.5px] leading-relaxed">${content}</li>`;
      continue;
    }

    // Ordered Numbered List Items (1. , 2. )
    const numMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (numMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      const content = numMatch[3];
      html += `<div class="flex items-start gap-2.5 my-2 text-on-surface-variant text-[14.5px] leading-relaxed"><span class="font-bold text-primary shrink-0">${numMatch[2]}.</span><div>${content}</div></div>`;
      continue;
    }

    // Standard Paragraph
    if (inList) {
      html += "</ul>";
      inList = false;
    }
    html += `<p class="mb-3 leading-relaxed text-[15px] text-on-surface font-serif">${trimmed}</p>`;
  }

  if (inList) {
    html += "</ul>";
  }

  return html;
}
