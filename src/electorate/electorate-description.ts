/** Text stand-in for the electorate chart, whose result is otherwise only drawn. Pure. */
import type { ElectorateResult } from "#src/election/types.ts";
import { electorateSummary } from "#src/electorate/electorate-summary.ts";
import { fmt, pct1 } from "#src/format/numbers.ts";
import { finalTwo, type Stage, type Standing } from "#src/vote-model/electorate-stages.ts";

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
