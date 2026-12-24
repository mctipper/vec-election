/**
 * Which parties the dropdown offers, and which one to show. Pure, so the selection rules can be
 * tested without a page.
 */
import type { PartyDictionary } from "#src/party/types.ts";
import type { StateLedger } from "#src/vote-model/state-ledgers.ts";

/** The parties on offer for one OTH setting. */
export interface PartyChoices {
  /** Group keys, in dictionary order. Includes OTH only while it is collapsed. */
  readonly groups: readonly string[];
  /** Minor party keys, most preferences given first. Empty while OTH is collapsed. */
  readonly minors: readonly string[];
}

const OTHER_GROUP = "OTH";

/**
 * Splits the ledgers' keys into what the dropdown offers.
 *
 * A minor party without primary votes stood nowhere, so it has nothing to chart and is left out.
 */
export function partyChoices(
  ledgers: ReadonlyMap<string, StateLedger>,
  dictionary: PartyDictionary,
): PartyChoices {
  const groupKeys: readonly string[] = dictionary.groups;
  const minors = [...ledgers]
    .filter(([key, ledger]: [string, StateLedger]): boolean => !groupKeys.includes(key) && ledger.primary > 0)
    .sort(([, a]: [string, StateLedger], [, b]: [string, StateLedger]): number => b.given - a.given)
    .map(([key]: [string, StateLedger]): string => key);
  return { groups: groupKeys.filter((key: string): boolean => ledgers.has(key)), minors };
}

/**
 * The party to show, given the one `wanted`: the current selection, or the one the URL names.
 *
 * A wanted party that is on offer is kept. OTH, once expanded, becomes the minor party that gave
 * the most preferences; a minor party, once OTH is collapsed, becomes OTH. `everyMinor` lists the
 * minor parties whether or not they are on offer, which tells a hidden one from an unknown value.
 * Anything unknown gives `fallback`.
 */
export function selectedParty(
  wanted: string | null,
  offered: PartyChoices,
  everyMinor: readonly string[],
  fallback: string,
): string {
  if (wanted === null) return fallback;
  if (offered.groups.includes(wanted) || offered.minors.includes(wanted)) return wanted;
  if (wanted === OTHER_GROUP) return offered.minors[0] ?? fallback;
  return everyMinor.includes(wanted) ? OTHER_GROUP : fallback;
}
