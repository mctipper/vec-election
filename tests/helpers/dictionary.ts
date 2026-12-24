/** A small dictionary file, for the lookup and parsing rules. */

/** A party entry as the file holds it. */
export interface PartyEntry {
  readonly vecLabel: string;
  readonly name: string;
  readonly abbreviation: string;
  readonly group: string;
}

const NAMES = ["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND", "OTH"] as const;

/** Every group, each with a name and colour of its own. */
export function groups(): Record<string, { name: string; colour: string }> {
  return Object.fromEntries(
    NAMES.map((key: string, index: number): [string, { name: string; colour: string }] => [
      key,
      { name: `${key} group`, colour: `#00000${index}` },
    ]),
  );
}

/** A well-formed entry. */
export function party(vecLabel: string, abbreviation: string, group: string): PartyEntry {
  return { vecLabel, abbreviation, group, name: `${vecLabel} party` };
}

/** A valid file holding one major and two minor parties, plus any `extra` entries. */
export function dictionaryFile(...extra: PartyEntry[]): { groups: unknown; parties: PartyEntry[] } {
  return {
    groups: groups(),
    parties: [party("Liberal", "LIB", "LIB"), party("Family First", "FF", "OTH"), party("Cats", "CAT", "OTH"), ...extra],
  };
}
