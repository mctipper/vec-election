/**
 * Where a visitor is in an electorate's count. Pure, with no DOM.
 *
 * Invariant: `rounds` is a whole number of at least 0, and 0 <= `step` <= `rounds`.
 * Step 0 is the overview of every round; step N shows round N.
 */
export interface StepState {
  readonly rounds: number;
  readonly step: number;
}

/** A count that cannot be stepped through. */
export class StepStateError extends Error {
  /** Carries the rejected count, so the source of it can be traced. */
  constructor(rounds: number) {
    super(`Cannot step through ${rounds} rounds`);
    this.name = "StepStateError";
  }
}

/**
 * The starting state for an electorate, used on opening the page and on changing electorate.
 * Throws `StepStateError` unless `rounds` is a whole number of at least 0.
 */
export function electorateChanged(rounds: number): StepState {
  if (!Number.isInteger(rounds) || rounds < 0) throw new StepStateError(rounds);
  return { rounds, step: 0 };
}

/** One round on, which from the overview is the first round. Stays put on the last. */
export function nextStep({ rounds, step }: StepState): StepState {
  return { rounds, step: Math.min(rounds, step + 1) };
}

/** One round back, which from the first round is the overview. Stays put there. */
export function previousStep({ rounds, step }: StepState): StepState {
  return { rounds, step: Math.max(0, step - 1) };
}

/** Back to the overview from anywhere. */
export function resetStep({ rounds }: StepState): StepState {
  return { rounds, step: 0 };
}
