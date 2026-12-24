/** Turns the untrusted dictionary file into typed groups and parties. */
import { readList, readRecord, readText } from "#src/json/shape.ts";
import { PartyDictionaryError } from "#src/party/errors.ts";
import { PARTY_GROUPS, type Party, type PartyGroup, type UnitInfo } from "#src/party/types.ts";

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

/** Contents of a valid dictionary file. */
export interface DictionaryData {
  /** In file order, covering every group exactly once. */
  readonly groups: ReadonlyMap<PartyGroup, UnitInfo>;
  readonly parties: readonly Party[];
}

/**
 * Validates a parsed dictionary file.
 *
 * Guarantees every group is present, labels and abbreviations are unique, and no minor party's
 * abbreviation collides with a group key, so a tally key always names exactly one thing.
 * Throws `PartyDictionaryError`.
 */
export function parseDictionary(raw: unknown): DictionaryData {
  const file = readRecord(raw, "the file", fail);
  const groups = parseGroups(file["groups"]);
  const parties = readList(file["parties"], "parties", fail, parseParty);
  checkUnambiguous(parties);
  return { groups, parties };
}

/** Raises the dictionary's error type for the shared readers. */
function fail(detail: string): never {
  throw new PartyDictionaryError(detail);
}

/** Reads the group table, rejecting both unrecognised and missing groups. */
function parseGroups(raw: unknown): Map<PartyGroup, UnitInfo> {
  const groups = new Map<PartyGroup, UnitInfo>();
  for (const [key, value] of Object.entries(readRecord(raw, "groups", fail))) {
    const at = `groups.${key}`;
    const entry = readRecord(value, at, fail);
    const colour = readText(entry["colour"], `${at}.colour`, fail);
    if (!HEX_COLOUR.test(colour)) fail(`${at}.colour must be a #RRGGBB colour`);
    groups.set(readGroup(key, at), { name: readText(entry["name"], `${at}.name`, fail), colour });
  }

  const missing = PARTY_GROUPS.filter((group: PartyGroup): boolean => !groups.has(group));
  if (missing.length > 0) fail(`missing group(s) ${missing.join(", ")}`);
  return groups;
}

/** Reads one party entry. */
function parseParty(raw: unknown, at: string): Party {
  const entry = readRecord(raw, at, fail);
  return {
    vecLabel: readText(entry["vecLabel"], `${at}.vecLabel`, fail),
    name: readText(entry["name"], `${at}.name`, fail),
    abbreviation: readText(entry["abbreviation"], `${at}.abbreviation`, fail),
    group: readGroup(readText(entry["group"], `${at}.group`, fail), `${at}.group`),
  };
}

/** Narrows a string to a known group key. */
function readGroup(value: string, at: string): PartyGroup {
  return PARTY_GROUPS.find((group: PartyGroup): boolean => group === value) ?? fail(`${at} is not a known group: "${value}"`);
}

/** Rejects duplicates that would make a lookup silently pick one of two parties. */
function checkUnambiguous(parties: readonly Party[]): void {
  const labels = new Set<string>();
  const abbreviations = new Set<string>();
  for (const party of parties) {
    if (labels.has(party.vecLabel)) fail(`duplicate label "${party.vecLabel}"`);
    if (abbreviations.has(party.abbreviation)) fail(`duplicate abbreviation "${party.abbreviation}"`);
    if (party.group === "OTH" && PARTY_GROUPS.some((group: PartyGroup): boolean => group === party.abbreviation)) {
      fail(`minor party abbreviation "${party.abbreviation}" is also a group key`);
    }
    labels.add(party.vecLabel);
    abbreviations.add(party.abbreviation);
  }
}
