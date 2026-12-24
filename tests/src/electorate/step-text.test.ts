import { describe, expect, it } from "vitest";
import { eliminatedSuffix, roundGain, stepPosition } from "#src/electorate/step-text.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

const dragwidge: Standing = {
  name: "DRAGWIDGE, Jo", surname: "Dragwidge", abbreviation: "IND", colour: "#3F8F8F",
  primary: 2000, earlier: 0, received: 1445, total: 3445, excluded: true,
};

describe("stepping wording", (): void => {
  it("says where the visitor is", (): void => {
    expect(stepPosition(0, 5)).toBe("All 5 rounds");
    expect(stepPosition(3, 5)).toBe("Round 3 of 5");
  });

  it("names who was eliminated", (): void => {
    expect(eliminatedSuffix(dragwidge)).toBe(": Dragwidge (IND) eliminated");
  });

  it("gives a gain with its share of the votes transferred", (): void => {
    expect(roundGain(dragwidge, 2812)).toBe("+1 445 · 51.4%");
  });
});
