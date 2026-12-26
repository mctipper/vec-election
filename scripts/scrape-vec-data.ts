/**
 * Scrape Victorian election data from the VEC public website.
 *
 * Usage:
 *   node scripts/scrape-vec-data.ts Albert-Park     # single electorate
 *   node scripts/scrape-vec-data.ts                 # defaults to Albert-Park
 *   node scripts/scrape-vec-data.ts all             # all 2026 electorates from scripts/scraper/2026-electorates.json
 *
 * Requests are made one at a time, to avoid spamming VEC websites.
 * Re-runnable: if the website changes, fix `scripts/scraper/parse-results-page.ts` and re-run.
 *
 * Output: structured, validated JSON at src/data/<slug>.json, relative to the working directory.
 */
import { join } from "node:path";
import { readElectorateIndex } from "#scripts/scraper/electorate-index.ts";
import { scrapeAll } from "#scripts/scraper/scrape-all.ts";
import { scrapeElectorate } from "#scripts/scraper/scrape-electorate.ts";

const DATA_DIR = join(process.cwd(), "src", "data");
const INDEX_PATH = join(process.cwd(), "scripts", "scraper", "2026-electorates.json");
const DEFAULT_SLUG = "Albert-Park";

/** Scrapes the whole index, then lists any failures and marks the process as failed. */
async function runAll(): Promise<void> {
  const entries = readElectorateIndex(INDEX_PATH);
  console.log(`Found ${entries.length} electorates in ${INDEX_PATH}`);

  const failures = await scrapeAll(entries, DATA_DIR);
  if (failures.length === 0) {
    console.log("All electorates scraped.");
    return;
  }
  console.error(`\n${failures.length} of ${entries.length} electorates failed:`);
  for (const { slug, reason } of failures) console.error(`  ${slug}: ${reason}`);
  // Not process.exit, which could cut off the list above when output is piped.
  process.exitCode = 1;
}

/** Scrapes one electorate and prints a summary for checking by eye. */
async function runSingle(slug: string): Promise<void> {
  console.log(`Electorate: ${slug}`);
  const { result, path } = await scrapeElectorate(slug, DATA_DIR);
  console.log(`\nData written to: ${path}`);
  console.log(`\n=== ${result.electorate} ===`);
  console.log(`Candidates: ${result.candidates.length}`);
  console.log(`Rounds: ${result.rounds.length}`);
  console.log(`2CP:`, result.twoCandidatePreferred);
  console.log(`Grand total: ${result.grandTotal}`);
}

/** Chooses the run from the first argument. */
async function main(): Promise<void> {
  const argument = process.argv[2] ?? DEFAULT_SLUG;
  await (argument === "all" ? runAll() : runSingle(argument));
}

main().catch((error: unknown): void => {
  console.error("Fatal error:", error);
  process.exitCode = 1;
});
