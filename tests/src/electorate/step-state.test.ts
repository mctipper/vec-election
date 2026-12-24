import { describe, expect, it } from "vitest";
import {
  electorateChanged, nextStep, previousStep, resetStep, StepStateError,
} from "#src/electorate/step-state.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

describe("step state", (): void => {
  it("opens on the overview", (): void => {
    expect(electorateChanged(5)).toEqual({ rounds: 5, step: 0 });
  });

  it("moves forwards and backwards one round", (): void => {
    const second = nextStep(nextStep(electorateChanged(5)));
    expect(second.step).toBe(2);
    expect(previousStep(second).step).toBe(1);
    expect(previousStep(previousStep(second)).step).toBe(0);
  });

  it("stays put at both ends", (): void => {
    expect(nextStep({ rounds: 2, step: 2 }).step).toBe(2);
    expect(previousStep({ rounds: 2, step: 0 }).step).toBe(0);
    expect(nextStep(electorateChanged(0)).step).toBe(0);
  });

  it("returns to the overview from anywhere", (): void => {
    expect(resetStep({ rounds: 5, step: 4 })).toEqual({ rounds: 5, step: 0 });
  });

  it.each([-1, 1.5, Number.NaN, Infinity])("throws for %s rounds", (rounds: number): void => {
    const error = thrownBy((): unknown => electorateChanged(rounds), StepStateError);
    expect(error.message).toContain(`Cannot step through ${rounds} rounds`);
  });
});
