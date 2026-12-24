import { describe, expect, it } from "vitest";
import type { ElectorateResult } from "#src/election/types.ts";
import { electorateDescription, roundDescription } from "#src/electorate/electorate-description.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages, StagesError } from "#src/vote-model/electorate-stages.ts";
import { ADAMS, BROWN, CHAN, makeElectorate, overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const electorate = overtaking();
const stages = electorateStages(electorate, PARTY_DICTIONARY);

/** Adams 5 and Brown 4, with Chan excluded holding `held` votes. */
function threeWith(held: number, flows: Readonly<Record<string, number>>): ElectorateResult {
  return makeElectorate(
    [
      { name: ADAMS, party: "Liberal", primary: 5 },
      { name: BROWN, party: "The Greens", primary: 4 },
      { name: CHAN, party: "Independent", primary: held },
    ],
    [[CHAN, flows]],
  );
}

const oneSided = threeWith(1, { [ADAMS]: 1 });

describe("electorateDescription", (): void => {
  it("gives the key point and the final two with their totals and shares", (): void => {
    const description = electorateDescription(electorate, stages);
    expect(description).toContain("every round of the count in Testville");
    expect(description).toContain("Brown (ALP) won with 51.0% after preferences.");
    expect(description).toContain("Final two: Brown (ALP) 510 votes (51.0%) and Adams (LIB) 490 votes (49.0%).");
  });
});

describe("roundDescription", (): void => {
  it("names who went out and each recipient's gain, largest first", (): void => {
    const description = roundDescription(electorate, stages, 1);
    expect(description).toContain("Round 1 of 2: Diaz (FF) eliminated with 100 votes.");
    expect(description).toContain("Adams (LIB) +60 · 60.0%, Chan (GRN) +30 · 30.0%, Brown (ALP) +10 · 10.0%.");
  });

  it("leaves out anyone who gained nothing", (): void => {
    const description = roundDescription(oneSided, electorateStages(oneSided, PARTY_DICTIONARY), 1);
    expect(description).toContain("Adams (LIB) +1 · 100.0%.");
    expect(description).not.toContain("Brown");
  });

  it("says so when no votes moved", (): void => {
    const nobody = threeWith(0, {});
    const description = roundDescription(nobody, electorateStages(nobody, PARTY_DICTIONARY), 1);
    expect(description).toContain("No votes were transferred.");
  });

  it("throws for a round the count did not have", (): void => {
    thrownBy((): unknown => roundDescription(electorate, stages, 3), StagesError);
  });
});
