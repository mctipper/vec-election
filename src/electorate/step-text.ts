/** The wording for stepping, shared by the controls, chart labels and description so they agree. Pure. */
import { fmt, pct1 } from "#src/format/numbers.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

/** Says where the visitor is: the overview for step 0, otherwise the round. */
export function stepPosition(step: number, rounds: number): string {
  return step === 0 ? `All ${rounds} rounds` : `Round ${step} of ${rounds}`;
}

/** The tail of the status line naming who went out. Plain text, unsafe in markup or formatters. */
export function eliminatedSuffix({ surname, abbreviation }: Standing): string {
  return `: ${surname} (${abbreviation}) eliminated`;
}

/** What a recipient picked up in a round, with its share of the `ballotPapers` transferred. */
export function roundGain({ received }: Standing, ballotPapers: number): string {
  return `+${fmt(received)} · ${pct1(received, ballotPapers)}`;
}
