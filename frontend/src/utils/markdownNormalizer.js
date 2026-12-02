/**
 * Normalizes raw Markdown text from LLM outputs so that headings, section dividers,
 * bullet lists, numbered steps, and paragraphs are formatted with proper surrounding
 * newlines before rendering.
 */
export function normalizeMarkdownForRendering(text, isStreaming = false) {
  if (!text || typeof text !== "string") return "";

  let norm = text;

  // 1. Auto-close code blocks if unclosed during active streaming
  if (isStreaming) {
    const codeFenceCount = (norm.match(/^```/gm) || []).length;
    if (codeFenceCount % 2 !== 0) {
      norm += "\n```";
    }
  }

  // 2. Separate horizontal rules stuck to headings (e.g. "---### 1. Topic Structure" -> "\n\n---\n\n### 1. Topic Structure")
  norm = norm.replace(/---+\s*(#{1,6}\s+)/g, "\n\n---\n\n$1");

  // 3. Separate horizontal rules stuck to text ("text---" -> "text\n\n---\n\n")
  norm = norm.replace(/([^\n])\s*(---+|\*\*\*|___)\s*/g, "$1\n\n$2\n\n");

  // 4. Separate headings stuck to previous text without blank line ("text.### Heading" -> "text.\n\n### Heading")
  norm = norm.replace(/([^\n])\s*(#{1,6}\s+)/g, "$1\n\n$2");

  // 5. Separate consecutive headings ("### H1### H2" -> "### H1\n\n### H2")
  norm = norm.replace(/(#{1,6}\s+[^\n#]+)\s*(#{1,6}\s+)/g, "$1\n\n$2");

  // 6. Split inline list items stuck together in continuous text blocks
  // e.g., "format: - Recommended tools - Implementation steps" -> "format:\n\n- Recommended tools\n- Implementation steps"
  norm = norm.replace(/([^\n])\s+-\s+([A-Za-z0-9])/g, "$1\n- $2");

  // 7. Ensure lists have vertical space before them when following paragraphs
  norm = norm.replace(/([^\n])\n\s*([-*•])\s+/g, "$1\n\n$2 ");
  norm = norm.replace(/([^\n])\n\s*(\d+\.)\s+/g, "$1\n\n$2 ");

  return norm;
}
