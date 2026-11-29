/**
 * Small text helpers shared by public copy surfaces.
 *
 * AniList descriptions arrive as HTML and often end with a "(Source: ...)"
 * note. Trimming them with a raw `slice(160)` used to cut sentences in half on
 * the homepage hero (e.g. "they end up fast"), so this keeps whole words and,
 * where possible, whole sentences.
 */

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&nbsp;": " ",
  "&#39;": "'",
  "&#039;": "'",
};

export function cleanAnimeDescription(input: string | null | undefined, maxLength = 220): string {
  if (!input) return "";

  const text = input
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/(?:p|div|li)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#0?39);/gi, (entity) =>
      HTML_ENTITIES[entity.toLowerCase()] ?? entity
    )
    .replace(/\(source\s*:?[^)]*\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!text || text.length <= maxLength) return text;

  const window = text.slice(0, maxLength);
  const sentenceEnd = Math.max(
    window.lastIndexOf(". "),
    window.lastIndexOf("! "),
    window.lastIndexOf("? ")
  );
  if (sentenceEnd >= Math.floor(maxLength * 0.6)) {
    return text.slice(0, sentenceEnd + 1).trim();
  }

  const wordEnd = window.lastIndexOf(" ");
  return `${window.slice(0, wordEnd > 0 ? wordEnd : maxLength).trimEnd()}…`;
}
