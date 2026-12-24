import { describe, expect, it } from "vitest";
import type { CandidateVotes, Electorate } from "#src/election/types.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages, finalTwo, type Standing } from "#src/vote-model/electorate-stages.ts";
import { stateLedgers, type StateLedger } from "#src/vote-model/state-ledgers.ts";
import { realElectorates } from "#tests/helpers/real-data.ts";

const electorates = realElectorates();

/** The ledger figures that are plain counts. */
type Figure = "primary" | "received" | "given" | "givenOwnPrimary" | "kept" | "exclusions";

/** Adds up one figure over a list. */
const sum = <T>(items: Iterable<T>, figure: (item: T) => number): number =>
  [...items].reduce((total: number, item: T): number => total + figure(item), 0);

describe("the committed data", (): void => {
  it("holds all 88 electorates", (): void => {
    expect(electorates).toHaveLength(88);
  });
});

describe.each(electorates.map((electorate: Electorate): [string, Electorate] => [electorate.electorate, electorate]))(
  "stages of %s",
  (_name: string, electorate: Electorate): void => {
    const stages = electorateStages(electorate, PARTY_DICTIONARY);

    it("add up to the total votes at every stage", (): void => {
      for (const { candidates } of stages) {
        expect(sum(candidates, ({ total }: Standing): number => total)).toBe(electorate.grandTotal);
      }
    });

    it("split every total into primary, earlier and just received", (): void => {
      for (const { candidates } of stages) {
        for (const { primary, earlier, received, total } of candidates) expect(total).toBe(primary + earlier + received);
      }
    });

    it("put the next to be excluded last and the rest in order of votes", (): void => {
      for (const { candidates, round } of stages) {
        const staying = candidates.filter(({ excluded }: Standing): boolean => !excluded);
        expect(staying).toEqual([...staying].sort((a: Standing, b: Standing): number => b.total - a.total));
        expect(candidates.filter(({ excluded }: Standing): boolean => excluded)).toHaveLength(round ? 1 : 0);
        if (round) expect(candidates.at(-1)).toMatchObject({ name: round.excluded, excluded: true });
      }
    });

    it("end with the published final two", (): void => {
      const published = [...electorate.twoCandidatePreferred]
        .sort((a: CandidateVotes, b: CandidateVotes): number => b.votes - a.votes);
      expect(finalTwo(electorate, stages).map(
        ({ name, total }: Standing): CandidateVotes => ({ candidate: name, votes: total }),
      )).toEqual(published);
    });
  },
);

describe.each([["collapsed", false], ["expanded", true]])("state-wide ledgers with OTH %s", (
  _label: string,
  expandOther: boolean,
): void => {
  const ledgers = stateLedgers(electorates, PARTY_DICTIONARY, expandOther);

  it("balance for every key: primary + received = given + kept", (): void => {
    for (const [key, { primary, received, given, kept }] of ledgers) {
      expect(primary + received, key).toBe(given + kept);
    }
  });

  it("break received and given down completely", (): void => {
    for (const [key, { received, given, receivedFrom, givenTo }] of ledgers) {
      expect(sum(receivedFrom.values(), (votes: number): number => votes), key).toBe(received);
      expect(sum(givenTo.values(), (votes: number): number => votes), key).toBe(given);
    }
  });

  /** One figure added up over every key. */
  const stateTotal = (figure: Figure): number => sum(ledgers.values(), (ledger: StateLedger): number => ledger[figure]);

  it("lose no votes across the state", (): void => {
    const votes = sum(electorates, ({ grandTotal }: Electorate): number => grandTotal);
    const exclusions = sum(electorates, ({ rounds }: Electorate): number => rounds.length);
    expect(stateTotal("primary")).toBe(votes);
    expect(stateTotal("kept")).toBe(votes);
    expect(stateTotal("received")).toBe(stateTotal("given"));
    expect(stateTotal("exclusions")).toBe(exclusions);
  });

  it("never offer a recipient more than was given", (): void => {
    for (const { given, givenTo, eligible } of ledgers.values()) {
      for (const [to, votes] of givenTo) {
        expect(eligible.get(to)).toBeGreaterThanOrEqual(votes);
        expect(eligible.get(to)).toBeLessThanOrEqual(given);
      }
    }
  });
});

describe("expanding OTH", (): void => {
  const collapsed = stateLedgers(electorates, PARTY_DICTIONARY, false);
  const expanded = stateLedgers(electorates, PARTY_DICTIONARY, true);
  const minorKeys = [...expanded.keys()].filter((key: string): boolean => !collapsed.has(key));

  it.each(["primary", "received", "given", "givenOwnPrimary", "kept", "exclusions"] as const)(
    "splits OTH's %s between the minor parties without changing the sum",
    (figure: Figure): void => {
      const split = sum(minorKeys, (key: string): number => (expanded.get(key) as StateLedger)[figure]);
      expect(split).toBe(collapsed.get("OTH")?.[figure]);
    },
  );
});
