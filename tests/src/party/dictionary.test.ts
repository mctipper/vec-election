import { describe, expect, it } from "vitest";
import { createPartyDictionary } from "#src/party/dictionary.ts";
import { PartyDictionaryError, UnknownPartyError } from "#src/party/errors.ts";
import type { PartyGroup } from "#src/party/types.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { dictionaryFile } from "#tests/helpers/dictionary.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const dictionary = createPartyDictionary(dictionaryFile());

describe("party dictionary lookups", (): void => {
  it("resolves a VEC label to its party", (): void => {
    expect(dictionary.partyOf("Family First")).toMatchObject({ abbreviation: "FF", group: "OTH" });
  });

  it("lists the groups in file order", (): void => {
    expect(dictionary.groups).toEqual(["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND", "OTH"]);
  });

  it("tallies a minor party under OTH until OTH is expanded", (): void => {
    expect(dictionary.unitKey("Family First", false)).toBe("OTH");
    expect(dictionary.unitKey("Family First", true)).toBe("FF");
  });

  it("tallies a major party under its group either way", (): void => {
    expect(dictionary.unitKey("Liberal", false)).toBe("LIB");
    expect(dictionary.unitKey("Liberal", true)).toBe("LIB");
  });

  it("names a group from the group table and a minor party from its entry, in the OTH colour", (): void => {
    expect(dictionary.unitInfo("LIB")).toEqual({ name: "LIB group", colour: "#000001" });
    expect(dictionary.unitInfo("FF")).toEqual({ name: "Family First party", colour: "#000007" });
    expect(dictionary.groupColour("OTH")).toBe("#000007");
  });

  it.each(["Liberals", "liberal", "Liberal ", ""])("throws for the unlisted label %j rather than using OTH", (label: string): void => {
    const error = thrownBy((): unknown => dictionary.partyOf(label), UnknownPartyError);
    expect(error.message).toContain(`Unknown party label: "${label}"`);
    thrownBy((): unknown => dictionary.unitKey(label, false), UnknownPartyError);
  });

  it("throws for an unknown tally key", (): void => {
    const error = thrownBy((): unknown => dictionary.unitInfo("XYZ"), UnknownPartyError);
    expect(error.message).toContain('Unknown party key: "XYZ"');
  });

  it("throws for a group that does not exist", (): void => {
    // Only reachable by defeating the types, as parsing guarantees every real group.
    const bogus: string = "XYZ";
    const error = thrownBy((): unknown => dictionary.groupColour(bogus as PartyGroup), UnknownPartyError);
    expect(error.message).toContain('"XYZ"');
  });

  it("validates the file before building the lookups", (): void => {
    thrownBy((): unknown => createPartyDictionary({}), PartyDictionaryError);
  });
});

describe("the committed dictionary", (): void => {
  it.each([
    ["One Nation Victoria", "ON"],
    ["Australian Labor Party", "ALP"],
    ["Libertarian (formerly Liberal Democrats)", "OTH"],
    ["Independent", "IND"],
  ])("puts %s in %s", (label: string, group: string): void => {
    expect(PARTY_DICTIONARY.partyOf(label).group).toBe(group);
  });
});
