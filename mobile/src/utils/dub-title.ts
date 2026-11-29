/**
 * Scraped dub titles are sometimes truncated ("Doraemon the", "Shinchan the")
 * even though the source slug still contains the full title. Recover that real
 * title from the record itself so AniList lookups can find a stable cover.
 * Nothing here invents artwork or metadata — it only cleans data we already
 * received from the dub catalogue.
 */

const NOISE_WORDS =
  /\b(?:download|watch|online|free|sub|dub|dubbed|hindi|tamil|telugu|kannada|malayalam|bengali|marathi|english|japanese|multi|audio|dual|web|dl|webrip|hdrip|bluray|hdtv|hevc|x264|1080p|720p|480p|com|from|animedubhindi|desidubanime|\d{4})\b/gi;

const TRUNCATED_TAIL =
  /\b(?:the|a|an|in|of|to|and|new|movie|film|the movie|download)\b$/i;

export interface DubTitleRow {
  title?: string | null;
  slug?: string | null;
  sourceUrl?: string | null;
  kind?: string | null;
}

function collapse(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function fromSlug(raw?: string | null): string {
  if (!raw) return '';
  let value = raw;
  try {
    value = decodeURIComponent(value);
  } catch {
    // Keep the raw slug when it is not percent-encoded.
  }
  return collapse(
    value
      .split(/[/?#]/)[0]
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]+/g, ' ')
      .replace(/\b(?:anime|movie|movies|download|watch| hindi| multi audio| dual audio)\b/gi, ' ') || ''
  )
    .replace(NOISE_WORDS, ' ')
    .replace(/\b(?:the)\b\s*$/i, '')
    .trim();
}

function cleanTitle(value?: string | null): string {
  return collapse(String(value || ''))
    .replace(NOISE_WORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * One normalizer for every AniList lookup and comparison. Previously the Dub
 * screen, cover repair and title search each stripped different words, so the
 * same row could be found by one path and reported "no anime" by another.
 */
export function dubTitleKey(value?: string | null): string {
  return cleanTitle(value)
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\b(?:season\s*\d+|s\s*\d+)\b/gi, ' ')
    .replace(NOISE_WORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** AniList format filter for a Dub Hub row. Series stay unfiltered on purpose. */
export function dubFormat(kind?: string | null): 'MOVIE' | undefined {
  return String(kind || '').toLowerCase() === 'movie' ? 'MOVIE' : undefined;
}

/**
 * Best available search title for a dub row. The visible row title is kept
 * unless it is clearly truncated and the slug carries a much longer, real
 * title.
 */
export function dubSearchTitle(row: DubTitleRow): string {
  const title = cleanTitle(row.title);
  const slug = fromSlug(row.slug || row.sourceUrl);
  if (!title) return slug;
  if (!slug) return title;

  const looksTruncated = TRUNCATED_TAIL.test(collapse(row.title || '')) || title.length < 12;
  if (looksTruncated && slug.length > title.length + 5) return slug;
  return title;
}
