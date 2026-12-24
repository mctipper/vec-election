import { describe, expect, it } from "vitest";
import type { ElectorateResult } from "#src/election/types.ts";
import { electorateSummary } from "#src/electorate/electorate-summary.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages } from "#src/vote-model/electorate-stages.ts";
import { ADAMS, BROWN, CHAN, DIAZ, makeElectorate, overtaking } from "#tests/helpers/electorate.ts";
import { realElectorate } from "#tests/helpers/real-data.ts";

/** The key point of an electorate, from its own stages. */
const summaryOf = (electorate: ElectorateResult): string =>
  electorateSummary(electorate, electorateStages(electorate, PARTY_DICTIONARY));

/** Adams 500, Brown 300 and Chan 200, with Chan's votes split as given. */
const threeWay = (toAdams: number, toBrown: number): ElectorateResult =>
  makeElectorate(
    [
      { name: ADAMS, party: "Liberal", primary: 500 },
      { name: BROWN, party: "Australian Labor Party", primary: 300 },
      { name: CHAN, party: "The Greens", primary: 200 },
    ],
    [[CHAN, { [ADAMS]: toAdams, [BROWN]: toBrown }]],
  );

describe("key point cases", (): void => {
  it("winner led on primaries and gained more", (): void => {
    expect(summaryOf(threeWay(120, 80))).toBe(
      "Adams (LIB) won with 62.0% after preferences. " +
      "Adams was ahead of Brown (ALP) on primary votes and also gained more preferences, 120 to 80.",
    );
  });

  it("winner led on primaries, runner-up gained more but fell short", (): void => {
    expect(summaryOf(threeWay(40, 160))).toBe(
      "Adams (LIB) won with 54.0% after preferences. " +
      "Brown (ALP) gained more preferences, 160 to 40, but not enough to catch up.",
    );
  });

  it("final two gained equal preferences", (): void => {
    expect(summaryOf(threeWay(100, 100))).toBe(
      "Adams (LIB) won with 60.0% after preferences. " +
      "Adams was ahead of Brown (ALP) on primary votes and both gained 100 preferences.",
    );
  });

  // No electorate in the 2026 data has its final two level on primary votes; tested for completeness.
  it("final two were level on primaries", (): void => {
    const level = makeElectorate(
      [
        { name: ADAMS, party: "Liberal", primary: 400 },
        { name: BROWN, party: "Australian Labor Party", primary: 400 },
        { name: CHAN, party: "The Greens", primary: 200 },
      ],
      [[CHAN, { [ADAMS]: 120, [BROWN]: 80 }]],
    );
    expect(summaryOf(level)).toBe(
      "Adams (LIB) won with 52.0% after preferences. " +
      "Adams and Brown (ALP) were level on primary votes, but Adams gained more preferences, 120 to 80.",
    );
  });

  it("winner trailed on primaries and overtook", (): void => {
    expect(summaryOf(overtaking())).toBe(
      "Brown (ALP) won with 51.0% after preferences. " +
      "Adams (LIB) was ahead of Brown on primary votes, but Brown gained more preferences, 210 to 90, and overtook.",
    );
  });

  it("primary vote leader was eliminated before the final two", (): void => {
    // After Diaz: Adams 300, Brown 350, Chan 350. After Adams: Brown 450, Chan 550.
    const squeezed = makeElectorate(
      [
        { name: ADAMS, party: "Australian Labor Party", primary: 300 },
        { name: BROWN, party: "Liberal", primary: 280 },
        { name: CHAN, party: "The Greens", primary: 260 },
        { name: DIAZ, party: "Family First", primary: 160 },
      ],
      [
        [DIAZ, { [BROWN]: 70, [CHAN]: 90 }],
        [ADAMS, { [BROWN]: 100, [CHAN]: 200 }],
      ],
    );
    expect(summaryOf(squeezed)).toBe(
      "Chan (GRN) won with 55.0% after preferences. " +
      "Adams (ALP) had the most primary votes but was eliminated before the final two. " +
      "Brown (LIB) was ahead of Chan on primary votes, but Chan gained more preferences, 290 to 170, and overtook.",
    );
  });

  it("does not mention a third candidate who did not lead the primary vote", (): void => {
    expect(summaryOf(threeWay(120, 80))).not.toContain("eliminated");
  });
});

// Worded as the approved prototype, with figures worked from the committed files.
describe("the spec's example electorates", (): void => {
  it.each([
    ["bass",
      "Halstead (LIB) won with 62.5% after preferences. " +
      "Halstead was ahead of Schellekens (ON) on primary votes and also gained more preferences, 14 265 to 3 225."],
    ["albert-park",
      "Cook (LIB) won with 52.1% after preferences. " +
      "Semmens (GRN) gained more preferences, 10 607 to 6 141, but not enough to catch up."],
    ["benambra",
      "Martin (LIB) won with 50.1% after preferences. " +
      "Mckeeman (IND) was ahead of Martin on primary votes, " +
      "but Martin gained more preferences, 9 876 to 8 002, and overtook."],
    ["preston",
      "Sangarya (GRN) won with 61.3% after preferences. " +
      "Lambert (ALP) had the most primary votes but was eliminated before the final two. " +
      "Sangarya was ahead of Al Katranji (LIB) on primary votes " +
      "and also gained more preferences, 17 843 to 8 120."],
    ["broadmeadows",
      "Nasim (GRN) won with 55.5% after preferences. " +
      "Matthews-Ward (ALP) had the most primary votes but was eliminated before the final two. " +
      "Duzova (LIB) was ahead of Nasim on primary votes, " +
      "but Nasim gained more preferences, 14 972 to 9 980, and overtook."],
  ])("%s", (slug: string, sentence: string): void => {
    expect(summaryOf(realElectorate(slug))).toBe(sentence);
  });
});
