import { describe, expect, it } from "vitest";
import { UnknownPartyError } from "#src/party/errors.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import {
  electorateStages, finalTwo, roundOutcome, StagesError, type Stage, type Standing,
} from "#src/vote-model/electorate-stages.ts";
import { ADAMS, BROWN, CHAN, DIAZ, makeElectorate, overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const electorate = overtaking();
const stages = electorateStages(electorate, PARTY_DICTIONARY);

/** The figures of one stage, in display order. */
const figures = (index: number): [string, number, number, number, number][] =>
  (stages[index]?.candidates ?? []).map(
    ({ name, primary, earlier, received, total }: Standing): [string, number, number, number, number] =>
      [name, primary, earlier, received, total],
  );

describe("electorateStages", (): void => {
  it("has a stage for the primary vote and one after each round", (): void => {
    expect(stages.map(({ round }: Stage): number | null => round?.order ?? null)).toEqual([1, 2, null]);
  });

  it("splits each total into primary, earlier and just received", (): void => {
    expect(figures(0)).toEqual([
      [ADAMS, 400, 0, 0, 400], [BROWN, 300, 0, 0, 300], [CHAN, 200, 0, 0, 200], [DIAZ, 100, 0, 0, 100],
    ]);
    expect(figures(1)).toEqual([[ADAMS, 400, 0, 60, 460], [BROWN, 300, 0, 10, 310], [CHAN, 200, 0, 30, 230]]);
    expect(figures(2)).toEqual([[BROWN, 300, 10, 200, 510], [ADAMS, 400, 60, 30, 490]]);
  });

  it("orders the candidate about to be excluded last, even when they do not have the fewest votes", (): void => {
    const odd = makeElectorate(
      [
        { name: ADAMS, party: "Liberal", primary: 10 },
        { name: BROWN, party: "The Greens", primary: 30 },
        { name: CHAN, party: "Independent", primary: 20 },
      ],
      [[BROWN, { [ADAMS]: 30 }]],
    );
    const [primary] = electorateStages(odd, PARTY_DICTIONARY);
    expect(primary?.candidates.map(({ name, excluded }: Standing): [string, boolean] => [name, excluded])).toEqual([
      [CHAN, false], [ADAMS, false], [BROWN, true],
    ]);
  });

  it("keeps ballot order for tied totals", (): void => {
    const tied = makeElectorate(
      [{ name: BROWN, party: "Liberal", primary: 5 }, { name: ADAMS, party: "The Greens", primary: 5 }],
      [],
    );
    const [only] = electorateStages(tied, PARTY_DICTIONARY);
    expect(only?.candidates.map(({ name }: Standing): string => name)).toEqual([BROWN, ADAMS]);
  });

  it("gives a minor party its own abbreviation and the OTH colour", (): void => {
    expect(stages[0]?.candidates.at(-1)).toMatchObject({ surname: "Diaz", abbreviation: "FF", colour: "#A3A6AA" });
  });

  it("throws for an unlisted party", (): void => {
    const bad = { ...electorate, candidates: [{ name: ADAMS, party: "Sunny Party" }] };
    thrownBy((): unknown => electorateStages(bad, PARTY_DICTIONARY), UnknownPartyError);
  });

  it("throws for a candidate with no first preference count", (): void => {
    const bad = { ...electorate, firstPreferences: [400, 300, 200] };
    const error = thrownBy((): unknown => electorateStages(bad, PARTY_DICTIONARY), StagesError);
    expect(error.message).toContain("Testville");
    expect(error.message).toContain(`"${DIAZ}" has no first preference count`);
  });
});

describe("finalTwo", (): void => {
  it("gives the winner first", (): void => {
    expect(finalTwo(electorate, stages).map(({ name }: Standing): string => name)).toEqual([BROWN, ADAMS]);
  });

  it("throws when fewer than two candidates are left", (): void => {
    const [primary] = stages;
    const alone = { candidates: primary!.candidates.slice(0, 1), round: null };
    for (const short of [[], [alone]]) {
      const error = thrownBy((): unknown => finalTwo(electorate, short), StagesError);
      expect(error.message).toContain("Testville: there is no final two");
    }
  });
});

describe("roundOutcome", (): void => {
  it("reports who went out, their parcel and where everyone stood afterwards", (): void => {
    const { excluded, ballotPapers, after } = roundOutcome(electorate, stages, 2);
    expect(excluded).toMatchObject({ name: CHAN, total: 230 });
    expect(ballotPapers).toBe(230);
    expect(after.map(({ name, total }: Standing): [string, number] => [name, total])).toEqual([[BROWN, 510], [ADAMS, 490]]);
  });

  it.each([0, -1, 3, 1.5])("throws for round %d, which the count did not have", (order: number): void => {
    const error = thrownBy((): unknown => roundOutcome(electorate, stages, order), StagesError);
    expect(error.message).toContain(`there is no round ${order}`);
  });
});
