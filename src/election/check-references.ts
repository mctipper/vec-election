/** Checks that every name an electorate refers to exists. */
import type { ElectorateResult } from "#src/election/types.ts";
import { ElectorateValidationError } from "#src/election/validation-error.ts";
import { UnknownPartyError } from "#src/party/errors.ts";
import type { PartyDictionary } from "#src/party/types.ts";

/**
 * Requires every party label to be in the dictionary (`known-party`), and every excluded
 * candidate, recipient and finalist to be a listed candidate (`listed-candidate`).
 */
export function checkReferences(result: ElectorateResult, dictionary: PartyDictionary): void {
  for (const candidate of result.candidates) {
    try {
      dictionary.partyOf(candidate.party);
    } catch (error: unknown) {
      if (!(error instanceof UnknownPartyError)) throw error;
      throw new ElectorateValidationError(result.electorate, "known-party", error.message, { cause: error });
    }
  }

  const listed = new Set(result.candidates.map((candidate) => candidate.name));
  const referenced = [
    ...result.rounds.flatMap((round) => [round.excluded, ...round.flows.map((flow) => flow.to)]),
    ...result.twoCandidatePreferred.map((entry) => entry.candidate),
  ];
  const unlisted = referenced.find((name) => !listed.has(name));
  if (unlisted !== undefined) {
    throw new ElectorateValidationError(result.electorate, "listed-candidate", `"${unlisted}" is not a candidate`);
  }
}
