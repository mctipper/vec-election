/** Fetches, parses, validates and writes one electorate. */
import { fetchResultsPage } from "#scripts/scraper/fetch-results-page.ts";
import { parseResultsPage } from "#scripts/scraper/parse-results-page.ts";
import { writeElectorate } from "#scripts/scraper/write-electorate.ts";
import type { ElectorateResult } from "#src/election/types.ts";
import { validateElectorate } from "#src/election/validate-electorate.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";

export interface ScrapeOutcome {
  readonly result: ElectorateResult;
  readonly path: string;
}

/**
 * Writes the electorate only once it has passed validation, so any failure throws with the
 * existing file untouched.
 */
export async function scrapeElectorate(slug: string, dataDir: string): Promise<ScrapeOutcome> {
  const html = await fetchResultsPage(slug);
  const parsed = parseResultsPage(html, slug.replace(/-/g, " "), new Date().toISOString());
  const result = validateElectorate(parsed, PARTY_DICTIONARY, slug);
  return { result, path: writeElectorate(result, dataDir) };
}
