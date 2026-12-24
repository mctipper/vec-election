/**
 * State-wide vote bookkeeping: who each party's preferences came from and went to.
 *
 * Pure, with no rendering, so every figure on the statewide page can be tested without a browser.
 */
import type { Candidate, ElectorateResult } from "#src/election/types.ts";
import type { Party, PartyDictionary, PartyGroup } from "#src/party/types.ts";

/**
 * Everything one tally key (a party group, or a minor party) did across the state.
 *
 * Invariant: primary + received = given + kept.
 * Preferences a party received and later passed on count as given: the VEC reports each
 * exclusion as one parcel, so those votes cannot be traced back to where they came from.
 */
export interface StateLedger {
  /** First preference votes. */
  readonly primary: number;
  /** Preferences received from excluded candidates. */
  readonly received: number;
  /** Votes held by excluded candidates when they were excluded. */
  readonly given: number;
  /**
   * The excluded candidates' own primary votes within `given`. The amount is exact, but where
   * those particular votes went is not knowable.
   */
  readonly givenOwnPrimary: number;
  /** Votes still held in the final two. */
  readonly kept: number;
  /** Times a candidate of this key was excluded. */
  readonly exclusions: number;
  /** `received`, broken down by the key that gave them. */
  readonly receivedFrom: ReadonlyMap<string, number>;
  /** `given`, broken down by the key that received them. */
  readonly givenTo: ReadonlyMap<string, number>;
  /** Per key, how many of this key's exclusions happened while that key was still in the count. */
  readonly available: ReadonlyMap<string, number>;
  /**
   * Per key, the votes given while that key was still in the count. The honest denominator for a
   * party that was often eliminated first.
   */
  readonly eligible: ReadonlyMap<string, number>;
}

/** A ledger while it is still being summed. */
interface Tally {
  primary: number;
  received: number;
  given: number;
  givenOwnPrimary: number;
  kept: number;
  exclusions: number;
  readonly receivedFrom: Map<string, number>;
  readonly givenTo: Map<string, number>;
  readonly available: Map<string, number>;
  readonly eligible: Map<string, number>;
}

/** Where one candidate's votes are tallied, and what they started with. */
interface Entrant {
  readonly tally: Tally;
  readonly key: string;
  readonly primary: number;
}

/** A candidate referred to by a count but not listed, which validation should have rejected. */
export class LedgerError extends Error {
  /** Names both the electorate and the candidate, so the bad file can be found. */
  constructor(electorate: string, candidate: string) {
    super(`Cannot tally ${electorate}: "${candidate}" is not a listed candidate`);
    this.name = "LedgerError";
  }
}

/**
 * Sums every transfer in the state by party group, or by minor party when `expandOther` is set.
 *
 * Every key is present even if it has no votes: groups in dictionary order, then (expanded) the
 * minor parties in place of OTH. Expects validated electorates. Throws `UnknownPartyError` for an
 * unlisted party and `LedgerError` for an unlisted candidate, rather than dropping votes.
 */
export function stateLedgers(
  electorates: readonly ElectorateResult[],
  dictionary: PartyDictionary,
  expandOther: boolean,
): ReadonlyMap<string, StateLedger> {
  const tallies = new Map(ledgerKeys(dictionary, expandOther).map((key: string): [string, Tally] => [key, emptyTally()]));
  for (const electorate of electorates) {
    addElectorate(tallies, electorate, dictionary, expandOther);
  }
  return tallies;
}

/** Every key votes can be tallied under for the given OTH setting. */
function ledgerKeys(dictionary: PartyDictionary, expandOther: boolean): string[] {
  if (!expandOther) return [...dictionary.groups];
  return [
    ...dictionary.groups.filter((group: PartyGroup): boolean => group !== "OTH"),
    ...dictionary.parties
      .filter((party: Party): boolean => party.group === "OTH")
      .map((party: Party): string => party.abbreviation),
  ];
}

/** Fresh tally with nothing counted. */
function emptyTally(): Tally {
  return {
    primary: 0,
    received: 0,
    given: 0,
    givenOwnPrimary: 0,
    kept: 0,
    exclusions: 0,
    receivedFrom: new Map(),
    givenTo: new Map(),
    available: new Map(),
    eligible: new Map(),
  };
}

/** Adds one electorate's primaries, transfers and final two to the tallies. Mutates them. */
function addElectorate(
  tallies: ReadonlyMap<string, Tally>,
  electorate: ElectorateResult,
  dictionary: PartyDictionary,
  expandOther: boolean,
): void {
  const entrants = new Map<string, Entrant>();

  // Phase 1: primary votes, and the final totals (excluded candidates hold 0).
  electorate.candidates.forEach((candidate: Candidate, index: number): void => {
    const key = dictionary.unitKey(candidate.party, expandOther);
    const tally = tallies.get(key);
    const primary = electorate.firstPreferences[index];
    const kept = electorate.finalTotals[index];
    if (!tally || primary === undefined || kept === undefined) {
      throw new LedgerError(electorate.electorate, candidate.name);
    }
    tally.primary += primary;
    tally.kept += kept;
    entrants.set(candidate.name, { tally, key, primary });
  });

  /** Resolves a name used by a round. */
  const entrantOf = (name: string): Entrant => {
    const entrant = entrants.get(name);
    if (!entrant) throw new LedgerError(electorate.electorate, name);
    return entrant;
  };

  // Phase 2: each exclusion moves one parcel from the excluded candidate to those remaining.
  // Tracked here because flows omit anyone who received no votes, though they were still in the count.
  const remaining = new Set<Entrant>(entrants.values());
  for (const round of electorate.rounds) {
    const from = entrantOf(round.excluded);
    from.tally.given += round.ballotPapers;
    from.tally.givenOwnPrimary += from.primary;
    from.tally.exclusions += 1;
    remaining.delete(from);

    for (const flow of round.flows) {
      const to = entrantOf(flow.to);
      add(from.tally.givenTo, to.key, flow.votes);
      add(to.tally.receivedFrom, from.key, flow.votes);
      to.tally.received += flow.votes;
    }
    // Once per key per round, as two candidates of one key must not count the parcel twice.
    const stillCounting = new Set<string>(Array.from(remaining, (entrant: Entrant): string => entrant.key));
    for (const key of stillCounting) {
      add(from.tally.available, key, 1);
      add(from.tally.eligible, key, round.ballotPapers);
    }
  }
}

/** Adds to a running total, starting it if needed. */
function add(totals: Map<string, number>, key: string, amount: number): void {
  totals.set(key, (totals.get(key) ?? 0) + amount);
}
