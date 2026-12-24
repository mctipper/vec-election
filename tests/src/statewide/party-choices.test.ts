import { describe, expect, it } from "vitest";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { partyChoices, selectedParty, type PartyChoices } from "#src/statewide/party-choices.ts";
import { stateLedgers } from "#src/vote-model/state-ledgers.ts";
import { ADAMS, BROWN, CHAN, DIAZ, makeElectorate } from "#tests/helpers/electorate.ts";

// Family First passes on 100 votes and Animal Justice 240, against the order of the dictionary.
const electorate = makeElectorate(
  [
    { name: ADAMS, party: "Liberal", primary: 400 },
    { name: BROWN, party: "Australian Labor Party", primary: 300 },
    { name: CHAN, party: "Animal Justice Party", primary: 200 },
    { name: DIAZ, party: "Family First", primary: 100 },
  ],
  [[DIAZ, { [CHAN]: 40, [ADAMS]: 60 }], [CHAN, { [BROWN]: 240 }]],
);
const collapsed = partyChoices(stateLedgers([electorate], PARTY_DICTIONARY, false), PARTY_DICTIONARY);
const expanded = partyChoices(stateLedgers([electorate], PARTY_DICTIONARY, true), PARTY_DICTIONARY);

describe("partyChoices", (): void => {
  it("offers every group and no minor parties while OTH is collapsed", (): void => {
    expect(collapsed).toEqual({ groups: ["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND", "OTH"], minors: [] });
  });

  it("replaces OTH with the minor parties that stood, most preferences given first", (): void => {
    expect(expanded.groups).toEqual(["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND"]);
    expect(expanded.minors).toEqual(["AJP", "FF"]);
  });
});

describe("selectedParty", (): void => {
  const everyMinor = expanded.minors;

  it.each<[string, string | null, PartyChoices, string]>([
    ["nothing wanted gives the fallback", null, collapsed, "ON"],
    ["a group on offer is kept", "GRN", collapsed, "GRN"],
    ["a group is kept when expanding", "GRN", expanded, "GRN"],
    ["a minor party on offer is kept", "FF", expanded, "FF"],
    ["expanded OTH becomes the biggest giver", "OTH", expanded, "AJP"],
    ["a collapsed minor party becomes OTH", "FF", collapsed, "OTH"],
    ["an unknown value gives the fallback", "XYZ", collapsed, "ON"],
    ["an unknown value gives the fallback when expanded", "XYZ", expanded, "ON"],
  ])("%s", (_case: string, wanted: string | null, offered: PartyChoices, selected: string): void => {
    expect(selectedParty(wanted, offered, everyMinor, "ON")).toBe(selected);
  });

  it("gives the fallback for OTH when no minor party stood", (): void => {
    expect(selectedParty("OTH", { groups: ["ON"], minors: [] }, [], "ON")).toBe("ON");
  });
});
