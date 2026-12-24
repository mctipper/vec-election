/** The key point: the plain-English result under the electorate sankey. Pure. */
import type { ElectorateResult } from "#src/election/types.ts";
import { fmt, pct1 } from "#src/format/numbers.ts";
import { finalTwo, type Stage, type Standing } from "#src/vote-model/electorate-stages.ts";

/**
 * Says who won and what preferences had to do with it.
 *
 * The final two are compared with each other; a third candidate is only mentioned if they led the
 * primary vote and were still eliminated, as preferences then decided who was left. `stages` must
 * be those of `electorate`.
 */
export function electorateSummary(electorate: ElectorateResult, stages: readonly Stage[]): string {
  const [winner, runnerUp] = finalTwo(electorate, stages);
  const leader = (stages[0]?.candidates ?? []).reduce(
    (best: Standing, candidate: Standing): Standing => (candidate.primary > best.primary ? candidate : best),
    winner,
  );
  const preferences = `${fmt(Math.max(gained(winner), gained(runnerUp)))} to ` +
    fmt(Math.min(gained(winner), gained(runnerUp)));
  const sentences = [
    `${named(winner)} won with ${pct1(winner.total, electorate.grandTotal)} after preferences.`,
  ];

  if (leader.name !== winner.name && leader.name !== runnerUp.name) {
    sentences.push(`${named(leader)} had the most primary votes but was eliminated before the final two.`);
  }
  if (winner.primary < runnerUp.primary) {
    sentences.push(`${named(runnerUp)} was ahead of ${winner.surname} on primary votes, ` +
      `but ${winner.surname} gained more preferences, ${preferences}, and overtook.`);
  } else if (winner.primary === runnerUp.primary && gained(winner) > gained(runnerUp)) {
    // No electorate in the 2026 data has its final two level on primary votes; here for completeness.
    sentences.push(`${winner.surname} and ${named(runnerUp)} were level on primary votes, ` +
      `but ${winner.surname} gained more preferences, ${preferences}.`);
  } else if (gained(winner) === gained(runnerUp)) {
    sentences.push(`${winner.surname} was ahead of ${named(runnerUp)} on primary votes ` +
      `and both gained ${fmt(gained(winner))} preferences.`);
  } else if (gained(winner) > gained(runnerUp)) {
    sentences.push(`${winner.surname} was ahead of ${named(runnerUp)} on primary votes ` +
      `and also gained more preferences, ${preferences}.`);
  } else {
    sentences.push(`${named(runnerUp)} gained more preferences, ${preferences}, but not enough to catch up.`);
  }
  return sentences.join(" ");
}

/** A candidate as sentences introduce them. */
function named({ surname, abbreviation }: Standing): string {
  return `${surname} (${abbreviation})`;
}

/** Votes gained through preferences since the primary count. */
function gained({ total, primary }: Standing): number {
  return total - primary;
}
