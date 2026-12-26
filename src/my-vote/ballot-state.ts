/**
 * The numbers placed on one ballot so far. Pure, with no DOM, and held nowhere but in memory.
 *
 * Invariant: `numbered` holds candidates of the paper by published name, none twice, number 1
 * first. Every change returns a new state.
 */
export interface BallotState {
  /** Published names in ballot paper order. */
  readonly candidates: readonly string[];
  /** Published names in the order they were numbered. */
  readonly numbered: readonly string[];
}

/** A press the paper cannot have made, so it means a bug. */
export class BallotStateError extends Error {
  /** Carries the unknown name, so the source of it can be traced. */
  constructor(name: string) {
    super(`"${name}" is not on this ballot`);
    this.name = "BallotStateError";
  }
}

/** A ballot with every square empty, used on choosing an electorate and on starting again. */
export function blankBallot(candidates: readonly string[]): BallotState {
  return { candidates, numbered: [] };
}

/**
 * Gives the candidate the next number. A square that has one is left alone, so a slip does not
 * disturb the ballot, and the same state is returned. Throws `BallotStateError` for a stranger.
 */
export function placeNumber(state: BallotState, name: string): BallotState {
  const { candidates, numbered } = state;
  if (!candidates.includes(name)) throw new BallotStateError(name);
  if (numbered.includes(name)) return state;
  return { candidates, numbered: [...numbered, name] };
}

/** The number in a candidate's square, or null while it is empty. */
export function numberOf({ numbered }: BallotState, name: string): number | null {
  const index = numbered.indexOf(name);
  return index < 0 ? null : index + 1;
}

/** Takes back the latest number only. A blank ballot stays blank. */
export function undoNumber({ candidates, numbered }: BallotState): BallotState {
  return { candidates, numbered: numbered.slice(0, -1) };
}

/** Takes back every number. */
export function resetBallot({ candidates }: BallotState): BallotState {
  return blankBallot(candidates);
}

/** Whether every square is numbered, which is when the ballot can be cast. */
export function isComplete({ candidates, numbered }: BallotState): boolean {
  return numbered.length === candidates.length;
}
