/** Text stand-ins for the electorate chart, whose figures are otherwise only drawn. Pure. */
import type { ElectorateResult } from "#src/election/types.ts";
import { electorateSummary } from "#src/electorate/electorate-summary.ts";
import { eliminatedSuffix, roundGain, stepPosition } from "#src/electorate/step-text.ts";
import { fmt, pct1 } from "#src/format/numbers.ts";
import { finalTwo, roundOutcome, type Stage, type Standing } from "#src/vote-model/electorate-stages.ts";

/** The key point, then the final two with their totals and shares. `stages` must be those of `electorate`. */
export function electorateDescription(electorate: ElectorateResult, stages: readonly Stage[]): string {
  const result = ({ surname, abbreviation, total }: Standing): string =>
    `${surname} (${abbreviation}) ${fmt(total)} votes (${pct1(total, electorate.grandTotal)})`;
  const [winner, runnerUp] = finalTwo(electorate, stages);

  return [
    `Sankey diagram of every round of the count in ${electorate.electorate}.`,
    electorateSummary(electorate, stages),
    `Final two: ${result(winner)} and ${result(runnerUp)}.`,
  ].join(" ");
}

/**
 * One round: who went out, with how many votes, and each recipient's gain, largest first.
 * `stages` must be those of `electorate`, and `order` one of its rounds, or `StagesError` is thrown.
 */
export function roundDescription(electorate: ElectorateResult, stages: readonly Stage[], order: number): string {
  const { excluded, ballotPapers, after } = roundOutcome(electorate, stages, order);
  const gains = after
    .filter(({ received }: Standing): boolean => received > 0)
    .sort((a: Standing, b: Standing): number => b.received - a.received)
    .map((recipient: Standing): string =>
      `${recipient.surname} (${recipient.abbreviation}) ${roundGain(recipient, ballotPapers)}`);
  const position = stepPosition(order, stages.length - 1);

  return [
    `Sankey diagram of the count in ${electorate.electorate}.`,
    `${position}${eliminatedSuffix(excluded)} with ${fmt(excluded.total)} votes.`,
    gains.length > 0
      ? `Votes gained, with the share of those transferred: ${gains.join(", ")}.`
      : "No votes were transferred.",
  ].join(" ");
}
