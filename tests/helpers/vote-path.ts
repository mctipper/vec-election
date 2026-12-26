/** Vote paths as tests ask for them, always built from the electorate's own stages. */
import type { DistributionRound, ElectorateResult } from "#src/election/types.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { electorateStages } from "#src/vote-model/electorate-stages.ts";
import { votePath, type VotePath } from "#src/vote-model/vote-path.ts";
import { ballotLeading } from "#tests/helpers/ballot.ts";
import { realElectorate } from "#tests/helpers/real-data.ts";

/** The path of one complete ballot through an electorate. */
export function pathOf(electorate: ElectorateResult, ballot: readonly string[]): VotePath {
  return votePath(electorate, electorateStages(electorate, PARTY_DICTIONARY), ballot);
}

/** A committed electorate's path for a ballot that starts with the given surnames. */
export function realPath(slug: string, ...leading: string[]): VotePath {
  const electorate = realElectorate(slug);
  return pathOf(electorate, ballotLeading(electorate, ...leading));
}

/** Footscray's longest path: everyone in order of elimination, then the winner and the runner-up. */
export function longestPath(): VotePath {
  const electorate = realElectorate("footscray");
  const eliminated = electorate.rounds.map(({ excluded }: DistributionRound): string => excluded);
  return pathOf(electorate, [...eliminated, ...ballotLeading(electorate, "PEREYRA", "CHANG").slice(0, 2)]);
}
