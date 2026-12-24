/** Checks the vote arithmetic of an electorate by replaying its count. */
import type {
  Candidate,
  CandidateVotes,
  DistributionRound,
  ElectorateResult,
  PreferenceFlow,
  ProgressiveTotal,
} from "#src/election/types.ts";
import { ElectorateValidationError, type ValidationRule } from "#src/election/validation-error.ts";

/** Raises the named rule for the electorate being checked. */
type Reject = (rule: ValidationRule, detail: string) => never;

/** Who is still in the count, and what each holds. */
type Tally = ReadonlyMap<string, number>;

/**
 * Requires the published figures to agree with each other. Expects names already checked by
 * `checkReferences`. Throws `ElectorateValidationError` for the first disagreement.
 */
export function checkCounts(result: ElectorateResult): void {
  /** Binds the electorate name to every failure below. */
  const reject: Reject = (rule: ValidationRule, detail: string): never => {
    throw new ElectorateValidationError(result.electorate, rule, detail);
  };

  checkFirstPreferences(result, reject);
  const tallies = replayRounds(result, reject);

  const remaining = result.candidates.length - result.rounds.length;
  if (remaining !== 2) reject("two-remaining", `${remaining} candidates remain after the last round`);

  checkProgressiveTotals(result, tallies, reject);
  checkFinalTotals(result, tallies[tallies.length - 1], reject);
}

/** First preferences, their published total and the grand total must be one figure. */
function checkFirstPreferences(result: ElectorateResult, reject: Reject): void {
  const added = sum(result.firstPreferences);
  if (added !== result.totalFirstPreferences || added !== result.grandTotal) {
    reject(
      "first-preferences-total",
      `first preferences add up to ${added}, total is ${result.totalFirstPreferences}, ` +
        `grand total is ${result.grandTotal}`,
    );
  }
}

/** Returns the tally before any round, then after each one. */
function replayRounds(result: ElectorateResult, reject: Reject): Tally[] {
  let tally: Tally = new Map(
    result.candidates.map((candidate: Candidate, index: number): [string, number] => [
      candidate.name,
      result.firstPreferences[index],
    ]),
  );
  const tallies = [tally];
  for (const round of result.rounds) {
    tally = applyRound(tally, round, reject);
    tallies.push(tally);
  }
  return tallies;
}

/**
 * Moves the excluded candidate's parcel to the recipients. The parcel must be everything the
 * candidate held, and nothing may go to or from a candidate already excluded.
 */
function applyRound(tally: Tally, round: DistributionRound, reject: Reject): Tally {
  const at = `round ${round.order}`;
  const held = tally.get(round.excluded);
  if (held === undefined) return reject("still-in-count", `${at} excludes "${round.excluded}" a second time`);

  const flowed = sum(round.flows.map((flow: PreferenceFlow): number => flow.votes));
  if (flowed !== round.ballotPapers || round.ballotPapers !== held) {
    reject(
      "round-total",
      `${at}: flows add up to ${flowed}, ballot papers are ${round.ballotPapers}, ` +
        `"${round.excluded}" held ${held}`,
    );
  }

  const next = new Map(tally);
  next.delete(round.excluded);
  for (const flow of round.flows) {
    const current = next.get(flow.to);
    if (current === undefined) return reject("still-in-count", `${at} gives votes to excluded "${flow.to}"`);
    next.set(flow.to, current + flow.votes);
  }
  return next;
}

/** There must be one row per round but the last, each matching the replay. */
function checkProgressiveTotals(result: ElectorateResult, tallies: readonly Tally[], reject: Reject): void {
  const expected = Math.max(result.rounds.length - 1, 0);
  if (result.progressiveTotals.length !== expected) {
    reject("progressive-totals", `expected ${expected} rows, found ${result.progressiveTotals.length}`);
  }
  result.progressiveTotals.forEach((row: ProgressiveTotal, index: number): void => {
    const round = index + 1;
    if (row.afterRound !== round) reject("progressive-totals", `row ${round} is labelled round ${row.afterRound}`);
    const difference = firstDifference(result, row.totals, tallies[round]);
    if (difference) reject("progressive-totals", `after round ${round}, ${difference}`);
  });
}

/** The final totals, and the two-candidate figures taken from them, must match the replay. */
function checkFinalTotals(result: ElectorateResult, last: Tally, reject: Reject): void {
  const difference = firstDifference(result, result.finalTotals, last);
  if (difference) reject("final-totals", difference);

  const finalists = result.twoCandidatePreferred;
  const distinct = new Set(finalists.map((entry: CandidateVotes): string => entry.candidate));
  if (
    distinct.size !== last.size ||
    finalists.some((entry: CandidateVotes): boolean => last.get(entry.candidate) !== entry.votes)
  ) {
    reject("final-totals", "two-candidate-preferred does not match the two remaining candidates");
  }
}

/** Describes the first candidate whose published total differs from the replayed one. */
function firstDifference(result: ElectorateResult, published: readonly number[], tally: Tally): string | undefined {
  for (const [index, candidate] of result.candidates.entries()) {
    const replayed = tally.get(candidate.name) ?? 0;
    if (published[index] !== replayed) {
      return `"${candidate.name}" is published as ${published[index]} but replays as ${replayed}`;
    }
  }
  return undefined;
}

/** Adds up vote counts. */
function sum(values: readonly number[]): number {
  return values.reduce((total: number, value: number): number => total + value, 0);
}
