/** Ordering of vote tallies, shared by the charts and the text that describes them. */

/** A tally key and its votes. */
export type RankedEntry = readonly [key: string, votes: number];

/** The non-zero entries, largest first. Ties keep the order in which they were first counted. */
export function ranked(totals: ReadonlyMap<string, number>): RankedEntry[] {
  return [...totals]
    .filter(([, votes]: RankedEntry): boolean => votes > 0)
    .sort((a: RankedEntry, b: RankedEntry): number => b[1] - a[1]);
}
