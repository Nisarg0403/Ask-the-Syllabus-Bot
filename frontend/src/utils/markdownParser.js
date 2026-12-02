/**
 * Markdown Parser for AI Assistant Responses
 * Parses markdown string into a structured Abstract Syntax Tree (AST) of tokens.
 * Gracefully handles incomplete markdown during streaming, tables, fenced code blocks,
 * nested lists, callouts, blockquotes, inline formatting, and citations.
 */

// Simple HTML entity escaping for security
export function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Pre-processes text during active streaming to close open syntax blocks
 * so real-time token rendering never breaks the visual layout.
 */
function normalizeStreamingMarkdown(text) {
  if (!text) return "";
  let normalized = text;

  // 1. Auto-close fenced code blocks if unclosed
  const codeFenceMatches = normalized.match(/^```/gm);
  if (codeFenceMatches && codeFenceMatches.length % 2 !== 0) {
    normalized += "\n```";
  }

  // 2. Normalize section dividers stuck to headings (e.g. "---### Title" -> "\n\n---\n\n### Title")
  normalized = normalized.replace(/---+\s*(#{1,6})/g, "\n\n---\n\n$1");
  normalized = normalized.replace(/([^\n])\s*(#{1,6}\s+)/g, "$1\n\n$2");
  normalized = normalized.replace(/([^\n])\s*(---|Const\*\*\*)\s*/g, "$1\n\n$2\n\n");

  return normalized;
}

/**
 * Main parser: Converts raw markdown string into array of structured block tokens.
 */
export function parseMarkdown(text, options = { isStreaming: false }) {
  if (!text || typeof text !== "string") return [];

  const rawText = options.isStreaming ? normalizeStreamingMarkdown(text) : text;
  const lines = rawText.split("\n");
  const blocks = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Empty Line
    if (!trimmed) {
      i++;
      continue;
    }

    // 2. Fenced Code Block (```lang ... ```)
    if (trimmed.startsWith("```")) {
      const langMatch = trimmed.match(/^```\s*([\w#+-]*)/);
      const lang = langMatch ? langMatch[1].toLowerCase() : "";
      const codeLines = [];
      i++;

      while (i < lines.length) {
        if (lines[i].trim().startsWith("```")) {
          i++;
          break;
        }
        codeLines.push(lines[i]);
        i++;
      }

      blocks.push({
        type: "code",
        lang: lang || "code",
        code: codeLines.join("\n")
      });
      continue;
    }

    // 3. Horizontal Rule (---, ***, ___)
    if (/^(---|---+|\*\*\*|___)$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // 4. Headings (# H1, ## H2, ### H3, #### H4)
    const headingMatch = line.match(/^(\s*)(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[2].length;
      const headingText = headingMatch[3].trim();
      blocks.push({
        type: "heading",
        level,
        text: headingText
      });
      i++;
      continue;
    }

    // 5. Callouts & Blockquotes (> [!NOTE] or > quote)
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      let calloutKind = null;
      let calloutTitle = null;

      // Check first line for GitHub/AI callout syntax (> [!NOTE], > [!WARNING], > [!TIP], > [!IMPORTANT], > [!CAUTION])
      const calloutMatch = trimmed.match(/^>\s*\[\!(NOTE|WARNING|TIP|IMPORTANT|CAUTION|INFO|DANGER|SUCCESS)\]\s*(.*)$/i);
      if (calloutMatch) {
        calloutKind = calloutMatch[1].toLowerCase();
        calloutTitle = calloutMatch[2].trim() || calloutKind.toUpperCase();
        i++;
      }

      while (i < lines.length && lines[i].trim().startsWith(">")) {
        const qLine = lines[i].trim().replace(/^>\s?/, "");
        quoteLines.push(qLine);
        i++;
      }

      if (calloutKind) {
        blocks.push({
          type: "callout",
          kind: calloutKind,
          title: calloutTitle,
          text: quoteLines.join("\n")
        });
      } else {
        blocks.push({
          type: "blockquote",
          text: quoteLines.join("\n")
        });
      }
      continue;
    }

    // 6. Tables (| Col 1 | Col 2 |)
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const parseRow = (rowStr) =>
          rowStr
            .split("|")
            .slice(1, -1)
            .map((cell) => cell.trim());

        const headers = parseRow(tableLines[0]);
        let startRowIndex = 1;

        // Check if line 2 is divider (| --- | --- |)
        const isDivider = /^\|(\s*:?-+:?\s*\|)+$/.test(tableLines[1]);
        if (isDivider) {
          startRowIndex = 2;
        }

        const rows = tableLines.slice(startRowIndex).map(parseRow);
        blocks.push({
          type: "table",
          headers,
          rows
        });
        continue;
      }
    }

    // 7. Unordered Lists (- , * , • ) & Checkboxes (- [ ] , - [x])
    const bulletMatch = line.match(/^(\s*)([-*•])\s+(.+)$/);
    if (bulletMatch) {
      const listItems = [];
      while (i < lines.length) {
        const itemMatch = lines[i].match(/^(\s*)([-*•])\s+(.+)$/);
        if (!itemMatch) break;

        const indent = itemMatch[1].length;
        let itemText = itemMatch[3].trim();
        let isTask = false;
        let checked = false;

        const taskMatch = itemText.match(/^\[([ xX])\]\s+(.+)$/);
        if (taskMatch) {
          isTask = true;
          checked = taskMatch[1].toLowerCase() === "x";
          itemText = taskMatch[2];
        }

        listItems.push({
          text: itemText,
          depth: Math.floor(indent / 2),
          isTask,
          checked
        });
        i++;
      }

      blocks.push({
        type: "ul",
        items: listItems
      });
      continue;
    }

    // 8. Ordered Lists (1. , 2. )
    const numMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (numMatch) {
      const listItems = [];
      while (i < lines.length) {
        const itemMatch = lines[i].match(/^(\s*)(\d+)\.\s+(.+)$/);
        if (!itemMatch) break;

        const indent = itemMatch[1].length;
        const number = parseInt(itemMatch[2], 10);
        const itemText = itemMatch[3].trim();

        listItems.push({
          number,
          text: itemText,
          depth: Math.floor(indent / 2)
        });
        i++;
      }

      blocks.push({
        type: "ol",
        items: listItems
      });
      continue;
    }

    // 9. Standard Paragraph (accumulate consecutive non-empty non-special lines)
    const paraLines = [trimmed];
    i++;
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith("```") ||
        /^(---|---+|\*\*\*|___)$/.test(nextTrimmed) ||
        /^#{1,4}\s+/.test(nextTrimmed) ||
        nextTrimmed.startsWith(">") ||
        (nextTrimmed.startsWith("|") && nextTrimmed.endsWith("|")) ||
        /^[-*•]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed)
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i++;
    }

    blocks.push({
      type: "paragraph",
      text: paraLines.join(" ")
    });
  }

  return blocks;
}

/**
 * Tokenizes inline text formatting:
 * - Bold: **text**
 * - Italic: *text*
 * - Inline code: `code`
 * - Links: [label](url)
 * - Citation badges: [Doc X, Page Y], [Page X], [Source: ...], [1]
 */
export function parseInlineTokens(text) {
  if (!text) return [];

  const tokens = [];
  let remaining = text;

  // Regex patterns for inline elements
  // Note: order matters for parsing priority
  const pattern = /(\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[(?:Doc\s*\d+,?\s*)?(?:Page\s*\d+|[A-Za-z0-9_\-\.\s]{3,30}|[0-9]{1,3})\])/g;

  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    // Push preceding plain text
    if (match.index > lastIndex) {
      tokens.push({
        type: "text",
        content: text.slice(lastIndex, match.index)
      });
    }

    if (match[1]) {
      // Link [text](url)
      tokens.push({
        type: "link",
        text: match[2],
        url: match[3]
      });
    } else if (match[4]) {
      // Bold **text**
      tokens.push({
        type: "bold",
        content: match[5]
      });
    } else if (match[6]) {
      // Italic *text*
      tokens.push({
        type: "italic",
        content: match[7]
      });
    } else if (match[8]) {
      // Inline Code `code`
      tokens.push({
        type: "code",
        content: match[9]
      });
    } else if (match[10]) {
      // Citation Badge [Doc 1, Page 2] or [Page 2] or [1]
      tokens.push({
        type: "citation",
        raw: match[10],
        label: match[10].slice(1, -1)
      });
    }

    lastIndex = pattern.lastIndex;
  }

  // Push remaining plain text
  if (lastIndex < text.length) {
    tokens.push({
      type: "text",
      content: text.slice(lastIndex)
    });
  }

  return tokens;
}
