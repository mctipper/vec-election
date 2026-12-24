/** Party lookups: label to party, party to group, group to colour. */
import { UnknownPartyError } from "#src/party/errors.ts";
import { parseDictionary } from "#src/party/parse-dictionary.ts";
import type { Party, PartyDictionary, PartyGroup, UnitInfo } from "#src/party/types.ts";

/**
 * Builds the lookups from a parsed dictionary file, validating it first.
 *
 * Takes the data as an argument, so it can be exercised with hand-made dictionaries.
 */
export function createPartyDictionary(raw: unknown): PartyDictionary {
  const { groups, parties } = parseDictionary(raw);
  const byLabel = new Map(parties.map((party: Party): [string, Party] => [party.vecLabel, party]));
  // Only minor parties have their own tally key; other parties are keyed by their group.
  const minorByKey = new Map(
    parties
      .filter((party: Party): boolean => party.group === "OTH")
      .map((party: Party): [string, Party] => [party.abbreviation, party]),
  );
  const groupByKey = new Map<string, UnitInfo>(groups);

  /** Throws for an unlisted label. */
  const partyOf = (vecLabel: string): Party => {
    const party = byLabel.get(vecLabel);
    if (!party) throw new UnknownPartyError("label", vecLabel);
    return party;
  };

  /** Parsing guarantees every group is present, so this only throws if that invariant is broken. */
  const groupColour = (group: PartyGroup): string => {
    const info = groups.get(group);
    if (!info) throw new UnknownPartyError("key", group);
    return info.colour;
  };

  return {
    groups: [...groups.keys()],
    parties,
    partyOf,
    groupColour,
    unitKey(vecLabel: string, expandOther: boolean): string {
      const party = partyOf(vecLabel);
      return expandOther && party.group === "OTH" ? party.abbreviation : party.group;
    },
    unitInfo(key: string): UnitInfo {
      const group = groupByKey.get(key);
      if (group) return group;
      const party = minorByKey.get(key);
      if (!party) throw new UnknownPartyError("key", key);
      return { name: party.name, colour: groupColour(party.group) };
    },
  };
}
