/** Holds which electorate's ballot is on screen and the numbers on it. No DOM. */
import type { Candidate, Electorate } from "#src/election/types.ts";
import { blankBallot, placeNumber, resetBallot, undoNumber, type BallotState } from "#src/my-vote/ballot-state.ts";

/** The electorate on screen, with its ballot as filled in so far. */
export interface Filling {
  readonly electorate: Electorate;
  readonly state: BallotState;
}

/** The one thing about the My Vote page that changes as it is used. Lives only in memory. */
export class ShownBallot {
  #shown: Filling | null = null;

  /** Puts an electorate's blank ballot on screen, forgetting the last one. */
  open(electorate: Electorate): Filling {
    const names = electorate.candidates.map(({ name }: Candidate): string => name);
    this.#shown = { electorate, state: blankBallot(names) };
    return this.#shown;
  }

  /** Forgets the electorate and every number on it, as if neither had been chosen. */
  clear(): void {
    this.#shown = null;
  }

  /** Numbers a candidate's square. */
  place(name: string): Filling {
    return this.#change((state: BallotState): BallotState => placeNumber(state, name));
  }

  /** Takes back the latest number. */
  undo(): Filling {
    return this.#change(undoNumber);
  }

  /** Empties every square. */
  reset(): Filling {
    return this.#change(resetBallot);
  }

  /** The ballot as it stands. Throws if no electorate has been opened. */
  get current(): Filling {
    if (!this.#shown) throw new Error("No ballot to fill in");
    return this.#shown;
  }

  /** Applies one change to the ballot on screen. */
  #change(change: (state: BallotState) => BallotState): Filling {
    const { electorate, state } = this.current;
    this.#shown = { electorate, state: change(state) };
    return this.#shown;
  }
}
