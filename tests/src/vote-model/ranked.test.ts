import { describe, expect, it } from "vitest";
import { ranked } from "#src/vote-model/ranked.ts";

describe("ranked", (): void => {
  it("puts the largest first, keeps counting order for ties and drops zeroes", (): void => {
    const totals = new Map([["a", 1], ["b", 0], ["c", 5], ["d", 1]]);
    expect(ranked(totals)).toEqual([["c", 5], ["a", 1], ["d", 1]]);
  });

  it("is empty when nothing was counted", (): void => {
    expect(ranked(new Map())).toEqual([]);
  });
});
