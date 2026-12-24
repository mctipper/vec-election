/** The sentences about the selected party: the notes under the chart and its description. */
import { fmt, pct1 } from "#src/format/numbers.ts";
import type { PartyDictionary } from "#src/party/types.ts";
import { ranked, type RankedEntry } from "#src/vote-model/ranked.ts";
import type { StateLedger } from "#src/vote-model/state-ledgers.ts";

/** How often the party was excluded, and how much of what it passed on can be traced. */
export function exclusionsNote(partyKey: string, ledger: StateLedger): string {
  // With nothing passed on there is no share or tracing to speak of.
  if (ledger.exclusions === 0) {
    return withCaveat(partyKey, `${partyKey} candidates were never excluded, so passed on no preferences.`);
  }
  const times = ledger.exclusions === 1 ? "once" : `${ledger.exclusions} times`;
  const note = `${partyKey} candidates were excluded ${times}, passing on ${fmt(ledger.given)} votes. ` +
    `${pct1(ledger.givenOwnPrimary, ledger.given)} were their own primary votes; ` +
    `the rest came from candidates excluded earlier, and the two cannot be told apart once passed on.`;
  return withCaveat(partyKey, note);
}

/** Warns against reading the Independents' combined figures as a party's. */
function withCaveat(partyKey: string, note: string): string {
  return partyKey === "IND"
    ? `${note} Independents are not a party, so this is not evidence of party behaviour.`
    : note;
}

/** Above 1 the party mostly feeds others; below 1 it is mostly fed by them. */
export function preferenceRatio(ledger: StateLedger): string {
  const ratio = ledger.received > 0
    ? (ledger.given / ledger.received).toFixed(2)
    : "none, as no preferences were received";
  return `Preference ratio (given / received): ${ratio}`;
}

/**
 * Text stand-in for the chart: both sides' flows, which are otherwise only drawn, then the notes.
 * The side totals cover preferences only, like the totals on the chart; `includeOwn` states the
 * primary and kept votes separately, as the chart then draws them too.
 */
export function chartDescription(
  partyKey: string,
  ledger: StateLedger,
  dictionary: PartyDictionary,
  includeOwn: boolean,
): string {
  /** One side of the chart as a sentence. */
  const side = (title: string, totals: ReadonlyMap<string, number>, total: number): string => {
    const parts = ranked(totals).map(([key, votes]: RankedEntry): string =>
      `${dictionary.unitInfo(key).name} ${fmt(votes)} (${pct1(votes, total)})`);
    return parts.length > 0 ? `${title}, ${fmt(total)} in all: ${parts.join(", ")}.` : `${title}: none.`;
  };

  return [
    `Sankey diagram of the preferences received and given by ${dictionary.unitInfo(partyKey).name} across the state.`,
    side("Received from", ledger.receivedFrom, ledger.received),
    side("Given to", ledger.givenTo, ledger.given),
    ...(includeOwn
      ? [`Also shown: ${fmt(ledger.primary)} primary votes, and ${fmt(ledger.kept)} votes kept to the final two.`]
      : []),
    exclusionsNote(partyKey, ledger),
    preferenceRatio(ledger),
  ].join(" ");
}
