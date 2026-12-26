/** The words the ballot changes as it is filled in. Pure, with no DOM. */

/** What a square is called, as its drawn number cannot be read aloud. */
export function squareLabel(name: string, party: string, number: number | null): string {
  return `${name}, ${party}: ${number === null ? "not numbered" : `number ${number}`}`;
}

/** How far the visitor has to go, shown at the foot of the paper. */
export function progressText(placed: number, total: number): string {
  return placed < total ? `Next: ${placed + 1} of ${total}` : "All numbered";
}
