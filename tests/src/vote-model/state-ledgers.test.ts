import { describe, expect, it } from "vitest";
import type { ElectorateResult } from "#src/election/types.ts";
import { UnknownPartyError } from "#src/party/errors.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { LedgerError, stateLedgers, type StateLedger } from "#src/vote-model/state-ledgers.ts";
import { ADAMS, BROWN, CHAN, DIAZ, EVANS, makeElectorate } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

// Two minor parties, the first of which passes some votes to the second.
const minors = makeElectorate(
  [
    { name: ADAMS, party: "Liberal", primary: 400 },
    { name: BROWN, party: "Australian Labor Party", primary: 300 },
    { name: EVANS, party: "Animal Justice Party", primary: 200 },
    { name: DIAZ, party: "Family First", primary: 100 },
  ],
  [
    [DIAZ, { [EVANS]: 40, [ADAMS]: 50, [BROWN]: 10 }],
    [EVANS, { [ADAMS]: 40, [BROWN]: 200 }],
  ],
);

/** One key's ledger, failing the test if the key is absent. */
function ledger(electorates: readonly ElectorateResult[], key: string, expandOther: boolean = false): StateLedger {
  const found = stateLedgers(electorates, PARTY_DICTIONARY, expandOther).get(key);
  return found ?? expect.fail(`no ledger for ${key}`);
}

describe("stateLedgers with OTH collapsed", (): void => {
  it("counts transfers between minor parties as both given and received by OTH", (): void => {
    expect(ledger([minors], "OTH")).toMatchObject({
      primary: 300, received: 40, given: 340, givenOwnPrimary: 300, kept: 0, exclusions: 2,
      receivedFrom: new Map([["OTH", 40]]),
      givenTo: new Map([["OTH", 40], ["LIB", 90], ["ALP", 210]]),
      // Round 1 is the only one with an OTH candidate left to receive.
      available: new Map([["OTH", 1], ["LIB", 2], ["ALP", 2]]),
      eligible: new Map([["OTH", 100], ["LIB", 340], ["ALP", 340]]),
    });
  });

  it("gives the finalists their preferences and kept votes", (): void => {
    expect(ledger([minors], "LIB")).toMatchObject({ primary: 400, received: 90, given: 0, kept: 490, exclusions: 0 });
    expect(ledger([minors], "ALP")).toMatchObject({ primary: 300, received: 210, given: 0, kept: 510 });
  });

  it("has every group, in dictionary order, even without votes", (): void => {
    const ledgers = stateLedgers([], PARTY_DICTIONARY, false);
    expect([...ledgers.keys()]).toEqual(["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND", "OTH"]);
    expect(ledgers.get("NAT")).toMatchObject({ primary: 0, received: 0, given: 0, kept: 0, exclusions: 0 });
  });
});

describe("stateLedgers with OTH expanded", (): void => {
  it("replaces OTH with each minor party", (): void => {
    const keys = [...stateLedgers([minors], PARTY_DICTIONARY, true).keys()];
    expect(keys).not.toContain("OTH");
    expect(keys.slice(0, 7)).toEqual(["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND"]);
    expect(keys).toEqual(expect.arrayContaining(["FF", "AJP", "SV"]));
  });

  it("keeps each minor party's own figures", (): void => {
    expect(ledger([minors], "FF", true)).toMatchObject({
      primary: 100, received: 0, given: 100, givenOwnPrimary: 100, exclusions: 1,
      givenTo: new Map([["AJP", 40], ["LIB", 50], ["ALP", 10]]),
    });
    expect(ledger([minors], "AJP", true)).toMatchObject({
      primary: 200, received: 40, given: 240, givenOwnPrimary: 200, exclusions: 1,
      receivedFrom: new Map([["FF", 40]]),
      givenTo: new Map([["LIB", 40], ["ALP", 200]]),
    });
    expect(ledger([minors], "LIB", true).receivedFrom).toEqual(new Map([["FF", 50], ["AJP", 40]]));
  });
});

describe("stateLedgers across electorates and candidates", (): void => {
  it("adds electorates together", (): void => {
    expect(ledger([minors, minors], "OTH")).toMatchObject({ primary: 600, given: 680, exclusions: 4 });
    expect(ledger([minors, minors], "LIB").receivedFrom).toEqual(new Map([["OTH", 180]]));
  });

  it("counts a parcel once when two candidates of one key receive from it", (): void => {
    const twins = makeElectorate(
      [
        { name: ADAMS, party: "Independent", primary: 40 },
        { name: BROWN, party: "Independent", primary: 30 },
        { name: CHAN, party: "The Greens", primary: 10 },
      ],
      [[CHAN, { [ADAMS]: 6, [BROWN]: 4 }]],
    );
    const green = ledger([twins], "GRN");
    expect(green.givenTo).toEqual(new Map([["IND", 10]]));
    expect(green.available).toEqual(new Map([["IND", 1]]));
    expect(green.eligible).toEqual(new Map([["IND", 10]]));
  });

  it("counts a remaining candidate who receives no votes as still in the count", (): void => {
    const shutOut = makeElectorate(
      [
        { name: ADAMS, party: "Liberal", primary: 40 },
        { name: BROWN, party: "Australian Labor Party", primary: 30 },
        { name: CHAN, party: "The Greens", primary: 10 },
      ],
      [[CHAN, { [ADAMS]: 10 }]],
    );
    const green = ledger([shutOut], "GRN");
    expect(green.givenTo).toEqual(new Map([["LIB", 10]]));
    expect(green.available).toEqual(new Map([["LIB", 1], ["ALP", 1]]));
    expect(green.eligible).toEqual(new Map([["LIB", 10], ["ALP", 10]]));
  });

  it("does not count a candidate excluded in an earlier round", (): void => {
    const twoExclusions = makeElectorate(
      [
        { name: ADAMS, party: "Liberal", primary: 40 },
        { name: BROWN, party: "Australian Labor Party", primary: 30 },
        { name: CHAN, party: "The Greens", primary: 20 },
        { name: DIAZ, party: "Family First", primary: 10 },
      ],
      [
        [DIAZ, { [ADAMS]: 10 }],
        [CHAN, { [BROWN]: 20 }],
      ],
    );
    const green = ledger([twoExclusions], "GRN", true);
    expect(green.available).toEqual(new Map([["LIB", 1], ["ALP", 1]]));
    expect(green.eligible).toEqual(new Map([["LIB", 20], ["ALP", 20]]));
  });
});

describe("stateLedgers errors", (): void => {
  it("throws for an unlisted party", (): void => {
    const bad = { ...minors, candidates: [{ name: ADAMS, party: "Sunny Party" }] };
    thrownBy((): unknown => stateLedgers([bad], PARTY_DICTIONARY, false), UnknownPartyError);
  });

  const [first] = minors.rounds;
  it.each<[string, Partial<ElectorateResult>, string]>([
    ["an unlisted excluded candidate", { rounds: [{ ...first!, excluded: "NOBODY, No" }] }, "NOBODY, No"],
    ["an unlisted recipient", { rounds: [{ ...first!, flows: [{ to: "NOBODY, No", votes: 1 }] }] }, "NOBODY, No"],
    ["a missing first preference count", { firstPreferences: [400, 300, 200] }, DIAZ],
    ["a missing final total", { finalTotals: [490, 510, 0] }, DIAZ],
  ])("throws for %s rather than dropping votes", (_case: string, changes: Partial<ElectorateResult>, name: string): void => {
    const error = thrownBy((): unknown => stateLedgers([{ ...minors, ...changes }], PARTY_DICTIONARY, false), LedgerError);
    expect(error.message).toContain(`Testville: "${name}" is not a listed candidate`);
  });
});
