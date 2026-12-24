/** How counts and percentages are written everywhere on the site. */

/** A vote count with spaces between thousands, which no reader can mistake for a decimal point. */
export function fmt(votes: number): string {
  return votes.toLocaleString("en-AU").replace(/,/g, " ");
}

/** A share to one decimal place. A zero total reads as 0.0% rather than dividing by it. */
export function pct1(part: number, total: number): string {
  if (!total) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}
