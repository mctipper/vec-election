/**
 * One electorate's count, stage by stage: who held what, and where it had come from.
 *
 * Pure, with no rendering, so every figure on the electorate page can be tested without a browser.
 */
import type { Candidate, DistributionRound, ElectorateResult, PreferenceFlow } from "#src/election/types.ts";
import { surname } from "#src/format/surname.ts";
import type { PartyDictionary } from "#src/party/types.ts";

/**
 * A candidate's position at one stage.
 *
 * Invariant: total = primary + earlier + received.
 */
export interface Standing {
  /** As published, which is how rounds refer to the candidate. */
  readonly name: string;
  readonly surname: string;
  /** The party's own abbreviation, so minor parties are not lost in OTH. */
  readonly abbreviation: string;
  /** The party group's colour. */
  readonly colour: string;
  /** First preference votes. */
  readonly primary: number;
  /** Preferences received before the latest round. */
  readonly earlier: number;
  /** Preferences received in the round that led to this stage. */
  readonly received: number;
  readonly total: number;
  /** Whether the round following this stage excludes the candidate. */
  readonly excluded: boolean;
}

/** The position before `round`, or the final position when `round` is null. */
export interface Stage {
  /** Those still in the count: most votes first, except that whoever is about to be excluded is last. */
  readonly candidates: readonly Standing[];
  readonly round: DistributionRound | null;
}

/** A count that cannot be replayed, which validation should have rejected. */
export class StagesError extends Error {
  /** Names the electorate, so the bad file can be found. */
  constructor(electorate: string, problem: string) {
    super(`Cannot replay the count in ${electorate}: ${problem}`);
    this.name = "StagesError";
  }
}

/**
 * Builds one stage per count: stage 0 is the primary vote, stage N is after round N.
 *
 * Every stage adds up to the electorate's total votes, which is what lets column heights stay
 * constant. Expects a validated electorate. Throws `UnknownPartyError` for an unlisted party and
 * `StagesError` for a candidate without a first preference count.
 */
export function electorateStages(electorate: ElectorateResult, dictionary: PartyDictionary): readonly Stage[] {
  let standing = entrants(electorate, dictionary);
  const stages: Stage[] = [];

  for (const round of electorate.rounds) {
    stages.push({ candidates: ordered(standing, round.excluded), round });
    standing = afterRound(standing, round);
  }
  stages.push({ candidates: ordered(standing, null), round: null });
  return stages;
}

/**
 * The winner and the runner-up: the two left in the last stage, leader first.
 * Throws `StagesError` if the count did not end with at least two candidates.
 */
export function finalTwo(electorate: ElectorateResult, stages: readonly Stage[]): readonly [Standing, Standing] {
  const [winner, runnerUp] = stages.at(-1)?.candidates ?? [];
  if (!winner || !runnerUp) throw new StagesError(electorate.electorate, "there is no final two");
  return [winner, runnerUp];
}

/** What one round did: who went out, the parcel they held, and where everyone stood afterwards. */
export interface RoundOutcome {
  readonly excluded: Standing;
  /** The votes shared out, which is the denominator for every gain in the round. */
  readonly ballotPapers: number;
  /** The stage the round led to, in display order. */
  readonly after: readonly Standing[];
}

/**
 * Looks up round `order`, counting from 1, in the stages of `electorate`.
 * Throws `StagesError` for a round the count did not have.
 */
export function roundOutcome(electorate: ElectorateResult, stages: readonly Stage[], order: number): RoundOutcome {
  const before = stages[order - 1];
  const after = stages[order];
  const excluded = before?.candidates.find((candidate: Standing): boolean => candidate.excluded);
  if (!before?.round || !after || !excluded) {
    throw new StagesError(electorate.electorate, `there is no round ${order}`);
  }
  return { excluded, ballotPapers: before.round.ballotPapers, after: after.candidates };
}

/** Everyone on the ballot with their first preferences, in ballot order. */
function entrants(electorate: ElectorateResult, dictionary: PartyDictionary): Standing[] {
  return electorate.candidates.map((candidate: Candidate, index: number): Standing => {
    const party = dictionary.partyOf(candidate.party);
    const primary = electorate.firstPreferences[index];
    if (primary === undefined) {
      throw new StagesError(electorate.electorate, `"${candidate.name}" has no first preference count`);
    }
    return {
      name: candidate.name,
      surname: surname(candidate.name),
      abbreviation: party.abbreviation,
      colour: dictionary.groupColour(party.group),
      primary,
      earlier: 0,
      received: 0,
      total: primary,
      excluded: false,
    };
  });
}

/**
 * Orders one stage for display. The candidate about to be excluded sits last, so their transfers
 * always land on the bottom edge of each receiving bar, lining up with its "received" segment.
 * Ties keep ballot order. Returns copies, leaving `standing` in ballot order.
 */
function ordered(standing: readonly Standing[], excluded: string | null): Standing[] {
  return standing
    .map((candidate: Standing): Standing => ({ ...candidate, excluded: candidate.name === excluded }))
    .sort((a: Standing, b: Standing): number => Number(a.excluded) - Number(b.excluded) || b.total - a.total);
}

/** Those left once the round's parcel has been shared out. */
function afterRound(standing: readonly Standing[], round: DistributionRound): Standing[] {
  const votesTo = new Map(round.flows.map((flow: PreferenceFlow): [string, number] => [flow.to, flow.votes]));
  return standing
    .filter((candidate: Standing): boolean => candidate.name !== round.excluded)
    .map((candidate: Standing): Standing => {
      const received = votesTo.get(candidate.name) ?? 0;
      return {
        ...candidate,
        earlier: candidate.earlier + candidate.received,
        received,
        total: candidate.total + received,
      };
    });
}
