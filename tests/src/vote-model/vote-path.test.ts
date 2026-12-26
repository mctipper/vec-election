import { describe, expect, it } from "vitest";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages, StagesError } from "#src/vote-model/electorate-stages.ts";
import {
  BallotError, votePath, type Finalist, type Skipped, type Stop, type VotePath,
} from "#src/vote-model/vote-path.ts";
import { ballotLeading } from "#tests/helpers/ballot.ts";
import { ADAMS, BROWN, CHAN, DIAZ, EVANS, makeElectorate, overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";
import { realElectorate, realElectorates } from "#tests/helpers/real-data.ts";
import { longestPath, pathOf, realPath } from "#tests/helpers/vote-path.ts";

/** Who held the ballot, by surname and number. */
const holders = ({ stops }: VotePath): [string, number][] =>
  stops.map(({ surname, number }: Stop): [string, number] => [surname, number]);

/** The finalists' surnames, votes and whether each holds the ballot, winner first. */
const finalists = (path: VotePath): [string, number, boolean][] =>
  path.finalTwo.map(({ surname, votes, held }: Finalist): [string, number, boolean] => [surname, votes, held]);

/** The numbers passed over on the way to each stop. */
const skippedNumbers = ({ stops }: VotePath): number[][] =>
  stops.map(({ skipped }: Stop): number[] => skipped.map(({ number }: Skipped): number => number));

describe("the agreed sketch", (): void => {
  const path = realPath("albert-park", "BOLGER", "KING", "LINDRUM", "TAYLOR", "SEMMENS", "DRAGWIDGE", "COOK");
  const [bolger, lindrum, taylor, semmens] = path.stops;

  it("is held by four candidates in turn", (): void => {
    expect(holders(path)).toEqual([["Bolger", 1], ["Lindrum", 3], ["Taylor", 4], ["Semmens", 5]]);
  });

  it("follows number 1 to its elimination", (): void => {
    expect(bolger).toMatchObject({
      name: "BOLGER, Colleen",
      abbreviation: "VS",
      skipped: [],
      move: null,
      survived: [{ round: 1, votes: 1796, gained: 31 }],
      eliminated: { round: 2, votes: 1827 },
    });
  });

  it("skips number 2 on the way to number 3", (): void => {
    expect(lindrum).toMatchObject({
      abbreviation: "ON",
      skipped: [{ surname: "King", abbreviation: "IND", number: 2, eliminatedIn: 1 }],
      move: { votes: 37, of: 1827 },
      survived: [{ round: 3, votes: 4423, gained: 172 }],
      eliminated: { round: 4, votes: 4595 },
    });
  });

  it("moves to number 4, who survives no round after the one it arrived in", (): void => {
    expect(taylor).toMatchObject({
      abbreviation: "ALP",
      skipped: [],
      move: { votes: 252, of: 4595 },
      survived: [],
      eliminated: { round: 5, votes: 8484 },
    });
  });

  it("ends with number 5, second in the final two", (): void => {
    expect(semmens).toMatchObject({
      abbreviation: "GRN", move: { votes: 7036, of: 8484 }, survived: [], eliminated: null,
    });
    expect(finalists(path)).toEqual([["Cook", 22191, false], ["Semmens", 20418, true]]);
    expect(path.finalTwo.map(({ abbreviation }: Finalist): string => abbreviation)).toEqual(["LIB", "GRN"]);
  });

  it("never needs numbers 6 and 7", (): void => {
    expect(path.neverNeeded).toEqual([6, 7]);
  });
});

describe("the other reference cases", (): void => {
  it.each([
    ["COOK", [["Cook", 22191, true], ["Semmens", 20418, false]]],
    ["SEMMENS", [["Cook", 22191, false], ["Semmens", 20418, true]]],
  ])("number 1 %s is in the final two, surviving every round", (leader: string, expected): void => {
    const path = realPath("albert-park", leader);
    expect(path.stops).toHaveLength(1);
    expect(path.stops[0]?.survived).toHaveLength(5);
    expect(finalists(path)).toEqual(expected);
    expect(path.neverNeeded).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it("makes a move no actual vote made", (): void => {
    const path = realPath("footscray", "CALDER", "IBRAHIM", "PEREYRA");
    expect(path.stops.map(({ move }: Stop): Stop["move"] => move)).toEqual([
      null, { votes: 0, of: 86 }, { votes: 7, of: 87 },
    ]);
    expect(finalists(path)).toEqual([["Pereyra", 27608, true], ["Chang", 14495, false]]);
    expect(path.neverNeeded).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it("skips six numbers in a row", (): void => {
    const path = realPath(
      "footscray",
      "FLORES", "CALDER", "IBRAHIM", "FELATE", "LEWIS", "HESS", "CUMMING", "PEREYRA", "CHANG",
    );
    expect(holders(path)).toEqual([["Flores", 1], ["Pereyra", 8]]);
    expect(path.stops[0]?.eliminated).toEqual({ round: 7, votes: 460 });
    expect(skippedNumbers(path)).toEqual([[], [2, 3, 4, 5, 6, 7]]);
    expect(path.stops[1]?.move).toEqual({ votes: 58, of: 460 });
    expect(path.neverNeeded).toEqual([9, 10, 11, 12, 13, 14, 15]);
  });

  it("takes the longest path, stopping at everyone but the last", (): void => {
    const path = longestPath();
    expect(path.stops).toHaveLength(14);
    expect(skippedNumbers(path).flat()).toEqual([]);
    expect(path.stops.at(-1)?.move).toEqual({ votes: 8842, of: 10971 });
    expect(path.neverNeeded).toEqual([15]);
  });
});

describe("matching candidates", (): void => {
  const electorate = realElectorate("euroa");

  // Euroa has two candidates called Kelly: one goes out in round 3, the other in round 5.
  it.each([
    ["KELLY, Karina", "AJP", 3],
    ["KELLY, Julian", "ALP", 5],
  ])("follows %s and not their namesake", (name: string, abbreviation: string, round: number): void => {
    const [first] = pathOf(electorate, ballotLeading(electorate, name)).stops;
    expect(first).toMatchObject({ name, surname: "Kelly", abbreviation, number: 1, eliminated: { round } });
  });
});

describe("every electorate", (): void => {
  it("adds up from row to row and ends with one of the final two", (): void => {
    const electorates = realElectorates();
    expect(electorates).toHaveLength(88);
    for (const electorate of electorates) {
      for (const { name } of electorate.candidates) {
        const { stops, finalTwo: two, neverNeeded } = pathOf(electorate, ballotLeading(electorate, name));
        const last = stops.at(-1);
        expect(stops[0]?.name).toBe(name);
        expect(last?.eliminated).toBeNull();
        expect(two.filter(({ held }: Finalist): boolean => held).map((finalist: Finalist): string => finalist.name))
          .toEqual([last?.name]);
        expect((last?.number ?? 0) + neverNeeded.length).toBe(electorate.candidates.length);

        for (const stop of stops) {
          // What follows the last round survived: the elimination figure, or the final total.
          const closing = stop.eliminated?.votes ?? two.find(({ held }: Finalist): boolean => held)?.votes;
          stop.survived.forEach(({ votes, gained }, index: number): void => {
            expect(votes + gained).toBe(stop.survived[index + 1]?.votes ?? closing);
          });
        }
      }
    }
  });
});

describe("an invalid ballot", (): void => {
  const electorate = overtaking();

  it.each([
    ["leaves out a candidate", [ADAMS, BROWN, CHAN], `leaves out "${DIAZ}"`],
    ["is empty", [], `leaves out "${ADAMS}"`],
    ["repeats a candidate", [ADAMS, BROWN, CHAN, DIAZ, ADAMS], `repeats "${ADAMS}"`],
    ["repeats one in place of another", [ADAMS, ADAMS, BROWN, CHAN], `repeats "${ADAMS}"`],
    ["names a stranger", [ADAMS, BROWN, CHAN, DIAZ, EVANS], `names "${EVANS}", who is not a candidate`],
  ])("throws when it %s", (_case: string, ballot: string[], problem: string): void => {
    const error = thrownBy((): unknown => pathOf(electorate, ballot), BallotError);
    expect(error.message).toBe(`Invalid ballot for Testville: it ${problem}`);
    expect(error.name).toBe("BallotError");
  });

  it("throws for stages that are not the electorate's own", (): void => {
    const other = makeElectorate(
      [{ name: EVANS, party: "Liberal", primary: 2 }, { name: CHAN, party: "The Greens", primary: 1 }],
      [],
    );
    const stages = electorateStages(other, PARTY_DICTIONARY);
    const error = thrownBy((): unknown => votePath(electorate, stages, [ADAMS, BROWN, CHAN, DIAZ]), StagesError);
    expect(error.message).toContain(`Testville: "${ADAMS}" is missing from a stage`);
  });
});
