/** Shapes of the party dictionary, the only source of party names, abbreviations, groups and colours. */

/** Every state-wide party group, as keyed in the dictionary file. */
export const PARTY_GROUPS = ["ALP", "LIB", "NAT", "GRN", "ON", "VS", "IND", "OTH"] as const;

/** The unit of state-wide comparison. */
export type PartyGroup = (typeof PARTY_GROUPS)[number];

/** Name and display colour of anything votes are tallied under: a group, or a minor party. */
export interface UnitInfo {
  readonly name: string;
  readonly colour: string;
}

/** One party as the VEC labels it. */
export interface Party {
  /** Exact label on the VEC's results pages, and so in the electorate files. */
  readonly vecLabel: string;
  readonly name: string;
  readonly abbreviation: string;
  readonly group: PartyGroup;
}

/** Lookups over the dictionary. Every lookup throws for an unknown value rather than guessing OTH. */
export interface PartyDictionary {
  /** Groups in the order the dictionary file lists them. */
  readonly groups: readonly PartyGroup[];
  readonly parties: readonly Party[];
  /** Resolves a VEC label. */
  partyOf(vecLabel: string): Party;
  /** State-wide tally key: the group, or a minor party's abbreviation when OTH is expanded. */
  unitKey(vecLabel: string, expandOther: boolean): string;
  /** Name and colour of a tally key; minor parties keep the OTH colour. */
  unitInfo(key: string): UnitInfo;
  /** Display colour of a group. */
  groupColour(group: PartyGroup): string;
}
