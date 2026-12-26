import { describe, expect, it } from "vitest";
import { blankBallot, numberOf, isComplete, placeNumber, resetBallot, undoNumber, BallotStateError } from "#src/my-vote/ballot-state.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

// Two share a surname, as in Euroa, so only the published name tells them apart.
const PAPER = ["ROSS, Alex", "NGUYEN, Kim", "ROSS, Sam"];

describe("placing numbers", (): void => {
  it("numbers candidates in the order their squares are pressed", (): void => {
    const state = placeNumber(placeNumber(blankBallot(PAPER), "ROSS, Sam"), "ROSS, Alex");
    expect(state.numbered).toEqual(["ROSS, Sam", "ROSS, Alex"]);
    expect(numberOf(state, "ROSS, Sam")).toBe(1);
    expect(numberOf(state, "ROSS, Alex")).toBe(2);
    expect(numberOf(state, "NGUYEN, Kim")).toBeNull();
  });

  it("does nothing on a square that already has a number", (): void => {
    const once = placeNumber(blankBallot(PAPER), "NGUYEN, Kim");
    expect(placeNumber(once, "NGUYEN, Kim")).toBe(once);
  });

  it("throws for a name that is not on the paper", (): void => {
    const error = thrownBy((): unknown => placeNumber(blankBallot(PAPER), "ROSS"), BallotStateError);
    expect(error.message).toBe('"ROSS" is not on this ballot');
  });
});

describe("undo and reset", (): void => {
  const two = placeNumber(placeNumber(blankBallot(PAPER), "ROSS, Sam"), "NGUYEN, Kim");

  it("undoes the latest number only", (): void => {
    expect(undoNumber(two).numbered).toEqual(["ROSS, Sam"]);
  });

  it("clears every number on reset, keeping the paper", (): void => {
    expect(resetBallot(two)).toEqual(blankBallot(PAPER));
  });

  it("leaves a blank ballot blank", (): void => {
    expect(undoNumber(blankBallot(PAPER))).toEqual(blankBallot(PAPER));
    expect(resetBallot(blankBallot(PAPER))).toEqual(blankBallot(PAPER));
  });
});

describe("completeness", (): void => {
  it("is complete only once every square is numbered, the last included", (): void => {
    const two = placeNumber(placeNumber(blankBallot(PAPER), "ROSS, Sam"), "NGUYEN, Kim");
    expect(isComplete(blankBallot(PAPER))).toBe(false);
    expect(isComplete(two)).toBe(false);
    expect(isComplete(placeNumber(two, "ROSS, Alex"))).toBe(true);
    expect(isComplete(undoNumber(placeNumber(two, "ROSS, Alex")))).toBe(false);
  });
});
