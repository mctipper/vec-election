/** Ballots as tests write them: the numbers that matter first, the rest in ballot paper order. */
import type { Candidate, ElectorateResult } from "#src/election/types.ts";

/**
 * The candidate whose surname, as published, is `published`.
 * Throws unless exactly one matches, so a typo or a shared surname cannot pick the wrong person.
 */
export function publishedName(electorate: ElectorateResult, published: string): string {
  const matches = electorate.candidates
    .map(({ name }: Candidate): string => name)
    .filter((name: string): boolean => name === published || name.startsWith(`${published},`));
  const [only] = matches;
  if (only === undefined || matches.length > 1) {
    throw new Error(`"${published}" matches ${matches.length} candidates in ${electorate.electorate}`);
  }
  return only;
}

/** A complete ballot numbering `leading` from 1, then everyone else down the paper. */
export function ballotLeading(electorate: ElectorateResult, ...leading: string[]): string[] {
  const first = leading.map((published: string): string => publishedName(electorate, published));
  const rest = electorate.candidates
    .map(({ name }: Candidate): string => name)
    .filter((name: string): boolean => !first.includes(name));
  return [...first, ...rest];
}
