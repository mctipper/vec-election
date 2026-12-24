/** Shapes of one electorate's distribution of preferences, matching the committed JSON schema. */

export interface Candidate {
  /** As published, "SURNAME, Given"; unique within an electorate and used to refer to the candidate. */
  readonly name: string;
  /** VEC party label, resolved through the party dictionary. */
  readonly party: string;
}

export interface PreferenceFlow {
  readonly to: string;
  readonly votes: number;
}

/** One exclusion: the excluded candidate's whole parcel, shared among those still in the count. */
export interface DistributionRound {
  /** 1-based position in the count. */
  readonly order: number;
  readonly excluded: string;
  readonly ballotPapers: number;
  readonly flows: readonly PreferenceFlow[];
}

/** Every candidate's total after a round, in candidate order; excluded candidates hold 0. */
export interface ProgressiveTotal {
  readonly afterRound: number;
  readonly totals: readonly number[];
}

export interface CandidateVotes {
  readonly candidate: string;
  readonly votes: number;
}

/** The file written by the scraper. Count arrays are indexed like `candidates`. */
export interface ElectorateResult {
  readonly electorate: string;
  readonly scrapedAt: string;
  readonly candidates: readonly Candidate[];
  readonly firstPreferences: readonly number[];
  readonly totalFirstPreferences: number;
  readonly rounds: readonly DistributionRound[];
  /** One per round except the last, whose outcome is `finalTotals`. */
  readonly progressiveTotals: readonly ProgressiveTotal[];
  readonly finalTotals: readonly number[];
  readonly grandTotal: number;
  readonly twoCandidatePreferred: readonly CandidateVotes[];
}

/** A validated electorate as the site uses it. */
export interface Electorate extends ElectorateResult {
  /** File name without extension; identifies the electorate in URLs. */
  readonly slug: string;
}
