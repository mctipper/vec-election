/** The committed electorate files, loaded as the site loads them but without Vite's glob. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildElectorateList } from "#src/election/electorate-list.ts";
import type { Electorate } from "#src/election/types.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";

// Vitest runs from the repo root, as the scraper does.
const DATA_DIR = join(process.cwd(), "src", "data");

/** Every electorate, validated and sorted by name. Reads the disk on each call. */
export function realElectorates(): readonly Electorate[] {
  const files = Object.fromEntries(
    readdirSync(DATA_DIR)
      .filter((file: string): boolean => file.endsWith(".json"))
      .map((file: string): [string, unknown] => [file, JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"))]),
  );
  return buildElectorateList(files, PARTY_DICTIONARY);
}

/** One electorate by slug. Throws if there is no such file, so a typo cannot pass a test quietly. */
export function realElectorate(slug: string): Electorate {
  const found = realElectorates().find((electorate: Electorate): boolean => electorate.slug === slug);
  if (!found) throw new Error(`No electorate file "${slug}"`);
  return found;
}
