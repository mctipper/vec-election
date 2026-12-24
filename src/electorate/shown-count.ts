/** Holds which electorate is on screen and the visitor's place in its count. No DOM. */
import type { Electorate } from "#src/election/types.ts";
import type { StepAction } from "#src/electorate/step-controls.ts";
import { electorateChanged, nextStep, previousStep, resetStep, type StepState } from "#src/electorate/step-state.ts";
import type { Stage } from "#src/vote-model/electorate-stages.ts";

/** The electorate on screen, with its stages kept so stepping does not recompute them. */
export interface Shown {
  readonly electorate: Electorate;
  readonly stages: readonly Stage[];
  readonly state: StepState;
}

const TRANSITIONS: Readonly<Record<StepAction, (state: StepState) => StepState>> = {
  next: nextStep,
  previous: previousStep,
  reset: resetStep,
};

/** The one thing about the electorate page that changes as it is used. */
export class ShownCount {
  #shown: Shown | null = null;

  /** Puts an electorate on screen at its overview, forgetting the last one. `stages` must be its own. */
  open(electorate: Electorate, stages: readonly Stage[]): Shown {
    this.#shown = { electorate, stages, state: electorateChanged(electorate.rounds.length) };
    return this.#shown;
  }

  /** Moves through the count as a button asks. Throws if no electorate has been opened. */
  press(action: StepAction): Shown {
    if (!this.#shown) throw new Error("No electorate to step through");
    this.#shown = { ...this.#shown, state: TRANSITIONS[action](this.#shown.state) };
    return this.#shown;
  }
}
