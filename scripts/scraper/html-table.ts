/** Just enough HTML reading for the VEC's results table, avoiding a parser dependency. */

/** Returns the inner HTML of every cell, grouped by row; rows without cells are dropped. */
export function parseHtmlRows(html: string): string[][] {
  const rows: string[][] = [];
  for (const row of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = Array.from(
      row[1].matchAll(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi),
      (cell: RegExpExecArray): string => cell[2],
    );
    if (cells.length > 0) rows.push(cells);
  }
  return rows;
}

/** Reduces cell markup to its readable text, with whitespace collapsed and entities decoded. */
export function cellText(html: string): string {
  const stripped = html.replace(/<[^>]*>/g, "");
  return unescapeHtml(stripped.trim().replace(/\s+/g, " "));
}

/** Reads a count written with thousands separators; `NaN` for non-numbers, which validation rejects. */
export function parseCount(text: string): number {
  const digits = text.replace(/,/g, "");
  // Not `parseInt` alone, which would read "12*" or "1.5" as a smaller count.
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/**
 * Decodes the HTML entities VEC uses in candidate and party names.
 *
 * `&amp;` is decoded first because VEC double-encodes some text (`&amp;#39;`);
 * decoding it last would leave a literal `&#39;` in the output.
 */
function unescapeHtml(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_match: string, code: string): string => String.fromCodePoint(parseInt(code, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}
