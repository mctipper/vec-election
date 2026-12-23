/** What the electorate chart is asked to show, shared by its layouts. */
import type { ElectorateResult } from "#src/election/types.ts";
import type { Stage } from "#src/vote-model/electorate-stages.ts";

export interface ElectorateView {
  readonly electorate: ElectorateResult;
  /** Must be those of `electorate`. */
  readonly stages: readonly Stage[];
  /** 0 for every round, N to show round N. */
  readonly step: number;
  /** Text description of this view for screen readers. */
  readonly description: string;
}
