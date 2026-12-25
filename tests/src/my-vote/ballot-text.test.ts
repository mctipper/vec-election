import { describe, expect, it } from "vitest";
import { progressText, squareLabel } from "#src/my-vote/ballot-text.ts";

describe("ballot wording", (): void => {
  it("names a square by its candidate, party and number", (): void => {
    expect(squareLabel("COOK, Andrew", "Liberal", 3)).toBe("COOK, Andrew, Liberal: number 3");
    expect(squareLabel("COOK, Andrew", "Liberal", null)).toBe("COOK, Andrew, Liberal: not numbered");
  });

  it("says which number is next, until all are placed", (): void => {
    expect(progressText(0, 7)).toBe("Next: 1 of 7");
    expect(progressText(4, 7)).toBe("Next: 5 of 7");
    expect(progressText(7, 7)).toBe("All numbered");
  });
});
