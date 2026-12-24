import { describe, expect, it } from "vitest";
import { PartyDictionaryError } from "#src/party/errors.ts";
import { parseDictionary } from "#src/party/parse-dictionary.ts";
import type { Party } from "#src/party/types.ts";
import { dictionaryFile, groups, party } from "#tests/helpers/dictionary.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

/** The group table with one entry replaced or added. */
const withGroup = (key: string, value: unknown): unknown => ({ ...dictionaryFile(), groups: { ...groups(), [key]: value } });

describe("parseDictionary", (): void => {
  it("returns every group and party of a valid file", (): void => {
    const { groups: parsed, parties } = parseDictionary(dictionaryFile());
    expect(parsed.size).toBe(8);
    expect(parties.map(({ abbreviation }: Party): string => abbreviation)).toEqual(["LIB", "FF", "CAT"]);
  });

  it("allows a major party to share its group's key", (): void => {
    expect((): unknown => parseDictionary(dictionaryFile(party("The Greens", "GRN", "GRN")))).not.toThrow();
  });

  const withoutOther = Object.fromEntries(Object.entries(groups()).filter(([key]: [string, unknown]): boolean => key !== "OTH" && key !== "VS"));
  it.each<[string, unknown, string]>([
    ["a file that is not an object", null, "the file must be an object"],
    ["no group table", { parties: [] }, "groups must be an object"],
    ["no party list", { groups: groups() }, "parties must be an array"],
    ["a group that is not an object", withGroup("ALP", "red"), "groups.ALP must be an object"],
    ["a group without a name", withGroup("ALP", { colour: "#000000" }), "groups.ALP.name"],
    ["a group without a colour", withGroup("ALP", { name: "Labor" }), "groups.ALP.colour must be a non-empty string"],
    ["a short colour", withGroup("ALP", { name: "Labor", colour: "#fff" }), "groups.ALP.colour must be a #RRGGBB colour"],
    ["an unrecognised group", withGroup("ZZZ", { name: "Z", colour: "#000000" }), 'groups.ZZZ is not a known group: "ZZZ"'],
    ["missing groups", { ...dictionaryFile(), groups: withoutOther }, "missing group(s) VS, OTH"],
    ["a party that is not an object", { groups: groups(), parties: [1] }, "parties[0] must be an object"],
    ["a party without a label", { groups: groups(), parties: [{}] }, "parties[0].vecLabel"],
    ["a party in an unknown group", dictionaryFile(party("Dogs", "DOG", "PETS")),
      'parties[3].group is not a known group: "PETS"'],
    ["a repeated label", dictionaryFile(party("Cats", "CT2", "OTH")), 'duplicate label "Cats"'],
    ["a repeated abbreviation", dictionaryFile(party("Kittens", "CAT", "OTH")), 'duplicate abbreviation "CAT"'],
    ["a minor party abbreviated like a group", dictionaryFile(party("Vintage", "VS", "OTH")),
      'minor party abbreviation "VS" is also a group key'],
  ])("rejects %s", (_case: string, raw: unknown, detail: string): void => {
    const error = thrownBy((): unknown => parseDictionary(raw), PartyDictionaryError);
    expect(error.message).toContain("Invalid party dictionary");
    expect(error.message).toContain(detail);
  });
});
