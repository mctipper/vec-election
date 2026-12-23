/** Works through many electorates, politely and without letting one failure end the run. */
import { setTimeout as sleep } from "node:timers/promises";
import type { IndexEntry } from "#scripts/scraper/electorate-index.ts";
import { scrapeElectorate } from "#scripts/scraper/scrape-electorate.ts";

/** Pause between requests, so the VEC's site is not hammered. */
const REQUEST_DELAY_MS = 400;

export interface ScrapeFailure {
  readonly slug: string;
  readonly reason: string;
}

/** Scrapes each entry in turn and returns those that failed; their files are left as they were. */
export async function scrapeAll(entries: readonly IndexEntry[], dataDir: string): Promise<ScrapeFailure[]> {
  const failures: ScrapeFailure[] = [];
  for (const { slug, name } of entries) {
    console.log(`Starting: ${slug} (${name})`);
    try {
      const { path } = await scrapeElectorate(slug, dataDir);
      console.log(`Done: ${slug} - ${path}`);
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Failed: ${slug} - ${reason}`);
      failures.push({ slug, reason });
    }
    // Also after a failure, as the request was still made.
    await sleep(REQUEST_DELAY_MS);
  }
  return failures;
}
