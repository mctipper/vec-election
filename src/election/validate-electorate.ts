/** The single gate for electorate data, used by both the scraper and the site. */
import { checkCounts } from "#src/election/check-counts.ts";
import { checkReferences } from "#src/election/check-references.ts";
import { parseElectorate } from "#src/election/parse-electorate.ts";
import type { ElectorateResult } from "#src/election/types.ts";
import type { PartyDictionary } from "#src/party/types.ts";

/**
 * Returns the data typed only if it passes every rule.
 *
 * `source` names the data in errors when it has no readable electorate name.
 * Throws `ElectorateValidationError`.
 */
export function validateElectorate(raw: unknown, dictionary: PartyDictionary, source: string): ElectorateResult {
  const result = parseElectorate(raw, source);
  checkReferences(result, dictionary);
  checkCounts(result);
  return result;
}
