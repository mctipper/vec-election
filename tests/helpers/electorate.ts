/** Small hand-made electorates, so that a test shows only the votes its rule turns on. */
import type {
  Candidate,
  CandidateVotes,
  DistributionRound,
  ElectorateResult,
  PreferenceFlow,
  ProgressiveTotal,
} from "#src/election/types.ts";

/** One candidate as a test writes them. */
export interface Entry {
  readonly name: string;
  /** VEC label. */
  readonly party: string;
  readonly primary: number;
}

/** One exclusion as a test writes it: who went out, and how many votes each recipient got. */
export type Exclusion = readonly [excluded: string, flows: Readonly<Record<string, number>>];

/**
 * Builds a full result from the primaries and the exclusions, filling in every derived figure.
 *
 * The derived figures agree by construction, so a test of a broken rule overrides one of them.
 * Does not check that each exclusion's flows add up to what the candidate held.
 */
export function makeElectorate(entries: readonly Entry[], exclusions: readonly Exclusion[]): ElectorateResult {
  const held = new Map(entries.map(({ name, primary }: Entry): [string, number] => [name, primary]));
  /** Every candidate's current total, in ballot order; 0 once excluded. */
  const totals = (): number[] => entries.map(({ name }: Entry): number => held.get(name) ?? 0);
  const rounds: DistributionRound[] = [];
  const progressiveTotals: ProgressiveTotal[] = [];

  exclusions.forEach(([excluded, flows]: Exclusion, index: number): void => {
    const ballotPapers = held.get(excluded) ?? 0;
    held.delete(excluded);
    for (const [to, votes] of Object.entries(flows)) held.set(to, (held.get(to) ?? 0) + votes);
    rounds.push({
      order: index + 1,
      excluded,
      ballotPapers,
      flows: Object.entries(flows).map(([to, votes]: [string, number]): PreferenceFlow => ({ to, votes })),
    });
    // The last round's outcome is published as the final totals instead.
    if (index < exclusions.length - 1) progressiveTotals.push({ afterRound: index + 1, totals: totals() });
  });

  const total = entries.reduce((sum: number, { primary }: Entry): number => sum + primary, 0);
  return {
    electorate: "Testville",
    scrapedAt: "2026-12-01T00:00:00.000Z",
    candidates: entries.map(({ name, party }: Entry): Candidate => ({ name, party })),
    firstPreferences: entries.map(({ primary }: Entry): number => primary),
    totalFirstPreferences: total,
    rounds,
    progressiveTotals,
    finalTotals: totals(),
    grandTotal: total,
    twoCandidatePreferred: [...held].map(([candidate, votes]: [string, number]): CandidateVotes => ({ candidate, votes })),
  };
}

export const ADAMS = "ADAMS, Al";
export const BROWN = "BROWN, Bo";
export const CHAN = "CHAN, Cy";
export const DIAZ = "DIAZ, Di";
export const EVANS = "EVANS, Ed";

/**
 * Four candidates and two rounds, in which the primary leader is overtaken.
 *
 * Primary: Adams (LIB) 400, Brown (ALP) 300, Chan (GRN) 200, Diaz (FF) 100.
 * After round 1: Adams 460, Brown 310, Chan 230.
 * After round 2: Brown 510, Adams 490.
 */
export function overtaking(): ElectorateResult {
  return makeElectorate(
    [
      { name: ADAMS, party: "Liberal", primary: 400 },
      { name: BROWN, party: "Australian Labor Party", primary: 300 },
      { name: CHAN, party: "The Greens", primary: 200 },
      { name: DIAZ, party: "Family First", primary: 100 },
    ],
    [
      [DIAZ, { [ADAMS]: 60, [BROWN]: 10, [CHAN]: 30 }],
      [CHAN, { [ADAMS]: 30, [BROWN]: 200 }],
    ],
  );
}
