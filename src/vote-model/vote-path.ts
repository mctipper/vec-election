/**
 * One ballot's journey through an electorate's count: who held it, round by round.
 *
 * Pure arithmetic with no wording. Nothing is recounted and the ballot changes no figure: every
 * number here is read from the stages of the real count.
 */
import type { Candidate, DistributionRound, ElectorateResult } from "#src/election/types.ts";
import { finalTwo, roundOutcome, StagesError, type Stage, type Standing } from "#src/vote-model/electorate-stages.ts";

/** A candidate as this ballot numbers them. */
export interface Numbered {
  /** As published, which is how the ballot and the count refer to the candidate. */
  readonly name: string;
  readonly surname: string;
  readonly abbreviation: string;
  /** The party group's colour. */
  readonly colour: string;
  /** The preference the ballot gives them, from 1. */
  readonly number: number;
}

/** A preference passed over because its candidate had already gone. */
export interface Skipped extends Numbered {
  readonly eliminatedIn: number;
}

/** A round the holder came through. `votes + gained` is what they held going into the next one. */
export interface Survived {
  readonly round: number;
  /** Held going into the round. */
  readonly votes: number;
  /** Received from the round's elimination. */
  readonly gained: number;
}

/** The end of a candidate's count. */
export interface Elimination {
  readonly round: number;
  /** Held going into the round, which is the parcel then shared out. */
  readonly votes: number;
}

/** The share of the previous holder's parcel that went the same way as this ballot. */
export interface Move {
  /** What the new holder received; 0 when no actual vote made this move. */
  readonly votes: number;
  /** Every vote the eliminated candidate held. */
  readonly of: number;
}

/** One candidate's time holding the ballot. */
export interface Stop extends Numbered {
  /** Numbers passed over to reach this candidate, in ballot order. */
  readonly skipped: readonly Skipped[];
  /** How the ballot arrived; null for number 1, which started here. */
  readonly move: Move | null;
  /** Rounds survived after the one the ballot arrived in. */
  readonly survived: readonly Survived[];
  /** Null for the last stop, whose candidate is in the final two. */
  readonly eliminated: Elimination | null;
}

/** One of the final two, with their final total. */
export interface Finalist {
  readonly name: string;
  readonly surname: string;
  readonly abbreviation: string;
  readonly colour: string;
  readonly votes: number;
  /** Whether the ballot ends with this candidate. */
  readonly held: boolean;
}

export interface VotePath {
  /** Never empty: the first is number 1 and the last is in the final two. */
  readonly stops: readonly Stop[];
  /** Winner first. Exactly one is `held`. */
  readonly finalTwo: readonly [Finalist, Finalist];
  /** Numbers after the last stop's, which the count never reached. */
  readonly neverNeeded: readonly number[];
}

/**
 * A ballot that is not a numbering of exactly the electorate's candidates. The page cannot make
 * one, so it means a bug, and no path must be invented for it.
 */
export class BallotError extends Error {
  /** Names the electorate and the first fault found. */
  constructor(electorate: string, problem: string) {
    super(`Invalid ballot for ${electorate}: it ${problem}`);
    this.name = "BallotError";
  }
}

/**
 * Walks `ballot`, the published names in the order numbered, through the count.
 *
 * `stages` must be those of `electorate`, which must be validated. Throws `BallotError` for an
 * invalid ballot and `StagesError` for stages that do not match the electorate.
 */
export function votePath(electorate: ElectorateResult, stages: readonly Stage[], ballot: readonly string[]): VotePath {
  checkBallot(electorate, ballot);
  const eliminations = new Map(
    electorate.rounds.map(({ excluded, order }: DistributionRound): [string, number] => [excluded, order]),
  );
  const stops: Stop[] = [];
  let skipped: Skipped[] = [];
  // The round that sent the ballot on; 0 while it is still with number 1.
  let arrivedIn = 0;

  for (const [index, name] of ballot.entries()) {
    const candidate = numbered(electorate, stages, name, index + 1);
    const eliminatedIn = eliminations.get(name);
    if (eliminatedIn !== undefined && eliminatedIn <= arrivedIn) {
      skipped.push({ ...candidate, eliminatedIn });
      continue;
    }
    stops.push({
      ...candidate,
      skipped,
      move: arrivedIn === 0 ? null : moveTo(electorate, stages, name, arrivedIn),
      survived: survivedRounds(electorate, stages, name, arrivedIn + 1, eliminatedIn ?? electorate.rounds.length + 1),
      eliminated: eliminatedIn === undefined
        ? null
        : { round: eliminatedIn, votes: standingIn(electorate, stages[eliminatedIn - 1], name).total },
    });
    // Never eliminated, so the ballot stays here.
    if (eliminatedIn === undefined) break;
    skipped = [];
    arrivedIn = eliminatedIn;
  }

  const last = stops[stops.length - 1];
  return {
    stops,
    finalTwo: finalists(electorate, stages, last.name),
    neverNeeded: ballot.slice(last.number).map((_name: string, index: number): number => last.number + index + 1),
  };
}

/** Requires every candidate exactly once, and nobody else. */
function checkBallot(electorate: ElectorateResult, ballot: readonly string[]): void {
  const listed = new Set(electorate.candidates.map(({ name }: Candidate): string => name));
  const seen = new Set<string>();
  /** Binds the electorate to the failures below. */
  const reject = (problem: string): never => {
    throw new BallotError(electorate.electorate, problem);
  };

  for (const name of ballot) {
    if (!listed.has(name)) reject(`names "${name}", who is not a candidate`);
    if (seen.has(name)) reject(`repeats "${name}"`);
    seen.add(name);
  }
  const missing = [...listed].find((name: string): boolean => !seen.has(name));
  if (missing !== undefined) reject(`leaves out "${missing}"`);
}

/** One candidate's position at a stage. Throws rather than let a gap become a made-up figure. */
function standingIn(electorate: ElectorateResult, stage: Stage | undefined, name: string): Standing {
  const standing = stage?.candidates.find((candidate: Standing): boolean => candidate.name === name);
  if (!standing) throw new StagesError(electorate.electorate, `"${name}" is missing from a stage`);
  return standing;
}

/** Who a number refers to, described as at the primary count, where everyone still stands. */
function numbered(
  electorate: ElectorateResult,
  stages: readonly Stage[],
  name: string,
  number: number,
): Numbered {
  const { surname, abbreviation, colour } = standingIn(electorate, stages[0], name);
  return { name, surname, abbreviation, colour, number };
}

/** What the new holder received from round `order`, out of everything shared out in it. */
function moveTo(electorate: ElectorateResult, stages: readonly Stage[], name: string, order: number): Move {
  const { ballotPapers, after } = roundOutcome(electorate, stages, order);
  // A flow missing from the data is already 0 in the stage.
  return { votes: standingIn(electorate, { candidates: after, round: null }, name).received, of: ballotPapers };
}

/** The rounds from `first` up to, but not including, `end`. */
function survivedRounds(
  electorate: ElectorateResult,
  stages: readonly Stage[],
  name: string,
  first: number,
  end: number,
): Survived[] {
  return Array.from({ length: end - first }, (_unused: unknown, index: number): Survived => {
    const round = first + index;
    return {
      round,
      votes: standingIn(electorate, stages[round - 1], name).total,
      gained: standingIn(electorate, stages[round], name).received,
    };
  });
}

/** The final two as they finished, marking the one holding the ballot. */
function finalists(
  electorate: ElectorateResult,
  stages: readonly Stage[],
  holder: string,
): readonly [Finalist, Finalist] {
  /** Trims a standing to what the comparison shows. */
  const finalist = ({ name, surname, abbreviation, colour, total }: Standing): Finalist =>
    ({ name, surname, abbreviation, colour, votes: total, held: name === holder });
  const [winner, runnerUp] = finalTwo(electorate, stages);
  return [finalist(winner), finalist(runnerUp)];
}
