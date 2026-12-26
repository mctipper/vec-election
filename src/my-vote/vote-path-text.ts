/**
 * The wording of a vote path: the summary and every row of the result, ready to be drawn.
 *
 * Pure. The view places these strings and marks without working anything out, and the rows read in
 * order make sense without the marks or colours.
 */
import { fmt } from "#src/format/numbers.ts";
import type { Elimination, Finalist, Move, Skipped, Stop, Survived, VotePath } from "#src/vote-model/vote-path.ts";

/** The answer in up to three lines, the first being the headline. */
export interface VoteSummary {
  readonly headline: string;
  readonly firstChoice: string;
  /** Null when the count reached every number. */
  readonly neverNeeded: string | null;
}

/** What the pencilled square shows, and how it is read aloud. */
interface PencilledRow {
  readonly number: number;
  readonly numberLabel: string;
}

/** A candidate who held the ballot. */
export interface CandidateRow extends PencilledRow {
  readonly kind: "candidate";
  readonly name: string;
  readonly colour: string;
  /** How the ballot got here. */
  readonly move: string;
  readonly noActualVote: boolean;
  /** Whether this is who the vote counted for. */
  readonly last: boolean;
}

export interface SurvivedRow {
  readonly kind: "survived";
  readonly colour: string;
  readonly text: string;
  /** The second, quieter line. */
  readonly gain: string;
}

export interface EliminatedRow {
  readonly kind: "eliminated";
  readonly text: string;
}

export interface SkippedRow extends PencilledRow {
  readonly kind: "skipped";
  readonly text: string;
}

/** One finalist's bar. */
export interface FinalBar {
  readonly label: string;
  readonly colour: string;
  readonly votes: string;
  /** Length against the winner's bar, from 0 to 1. */
  readonly share: number;
  /** Whether this candidate holds the ballot. */
  readonly held: boolean;
}

export interface FinalRow {
  readonly kind: "final";
  /** The holder's colour. */
  readonly colour: string;
  readonly text: string;
  /** Winner first. */
  readonly bars: readonly [FinalBar, FinalBar];
}

export type PathRow = CandidateRow | SurvivedRow | EliminatedRow | SkippedRow | FinalRow;

/** Says who the vote counted for, what became of number 1 and which numbers went unused. */
export function voteSummary({ stops, finalTwo, neverNeeded }: VotePath): VoteSummary {
  const first = stops[0];
  const last = stops[stops.length - 1];
  const fate = first.eliminated
    ? `was eliminated in round ${first.eliminated.round}`
    : finalTwo[0].held ? "won" : "finished second";
  return {
    headline: `Your vote counted for ${named(last)}, your number ${last.number}.`,
    firstChoice: `${named(first)}, your number 1, ${fate}.`,
    neverNeeded: unusedNumbers(neverNeeded),
  };
}

/** Every row of the path from top to bottom. */
export function votePathRows({ stops, finalTwo }: VotePath): readonly PathRow[] {
  return stops.flatMap((stop: Stop): PathRow[] => [
    ...stop.skipped.map(skippedRow),
    candidateRow(stop),
    ...stop.survived.map((survived: Survived): SurvivedRow => survivedRow(survived, stop.colour)),
    stop.eliminated ? eliminatedRow(stop.eliminated) : finalRow(stop.colour, finalTwo),
  ]);
}

/** A candidate as sentences introduce them. */
function named({ surname, abbreviation }: { readonly surname: string; readonly abbreviation: string }): string {
  return `${surname} (${abbreviation})`;
}

/** A count of votes with its noun. */
function votes(count: number): string {
  return `${fmt(count)} vote${count === 1 ? "" : "s"}`;
}

/** The third line of the summary. The unused numbers always run to the end of the ballot. */
function unusedNumbers(numbers: readonly number[]): string | null {
  const [from] = numbers;
  const to = numbers[numbers.length - 1];
  if (from === undefined) return null;
  if (from === to) return `Your number ${from} was never needed.`;
  return `Your numbers ${from} ${to - from === 1 ? "and" : "to"} ${to} were never needed.`;
}

/** The pencilled number and its spoken form. */
function pencilled(number: number): PencilledRow {
  return { number, numberLabel: `Number ${number}` };
}

/** A number passed over, with why. */
function skippedRow(skipped: Skipped): SkippedRow {
  return {
    kind: "skipped",
    ...pencilled(skipped.number),
    text: `${named(skipped)}: skipped, already eliminated in round ${skipped.eliminatedIn}`,
  };
}

/** A holder's arrival. A stop with no move is number 1, where the ballot started. */
function candidateRow(stop: Stop): CandidateRow {
  return {
    kind: "candidate",
    ...pencilled(stop.number),
    name: named(stop),
    colour: stop.colour,
    move: stop.move ? moveWording(stop.move) : "Your number 1",
    noActualVote: stop.move?.votes === 0,
    last: stop.eliminated === null,
  };
}

/** How many real votes went the same way. A zero is explained, so it does not look like an error. */
function moveWording({ votes: came, of }: Move): string {
  if (came === 0) {
    const parcel = of === 1 ? "that" : "those";
    return `None of ${parcel} ${votes(of)} came here. No actual vote made this move, but yours would have.`;
  }
  return `${fmt(came)} preference${came === 1 ? "" : "s"} of ${votes(of)} came here`;
}

/** A round the holder came through, and what its elimination gave them. */
function survivedRow({ round, votes: held, gained }: Survived, colour: string): SurvivedRow {
  const amount = gained === 0 ? "no" : fmt(gained);
  return {
    kind: "survived",
    colour,
    text: `Survived round ${round} with ${votes(held)}`,
    gain: `gained ${amount} preference vote${gained === 1 ? "" : "s"}`,
  };
}

/** Where a holder's count ended. */
function eliminatedRow({ round, votes: held }: Elimination): EliminatedRow {
  return { kind: "eliminated", text: `Eliminated in round ${round} with ${votes(held)}` };
}

/** How the holder finished, with both totals to compare. */
function finalRow(colour: string, [winner, runnerUp]: readonly [Finalist, Finalist]): FinalRow {
  /** Bars are drawn against the winner's, which is never the shorter. */
  const bar = (finalist: Finalist): FinalBar => ({
    label: `${named(finalist)}${finalist.held ? ", with your vote" : ""}`,
    colour: finalist.colour,
    votes: fmt(finalist.votes),
    share: finalist.votes / winner.votes,
    held: finalist.held,
  });
  return {
    kind: "final",
    colour,
    text: `${winner.held ? "Won" : "Finished second"} in the final two`,
    bars: [bar(winner), bar(runnerUp)],
  };
}
