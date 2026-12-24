/** Assembles the site's electorate list from parsed files, however they were obtained. */
import type { Electorate } from "#src/election/types.ts";
import { validateElectorate } from "#src/election/validate-electorate.ts";
import type { PartyDictionary } from "#src/party/types.ts";

/**
 * Validates every file, keyed by path, and returns the electorates sorted by name.
 *
 * Fails as a whole on the first bad file, so no page shows partial state-wide figures.
 */
export function buildElectorateList(
  files: Readonly<Record<string, unknown>>,
  dictionary: PartyDictionary,
): readonly Electorate[] {
  return Object.entries(files)
    .map(([path, raw]: [string, unknown]): Electorate => {
      const slug = slugFromPath(path);
      return { slug, ...validateElectorate(raw, dictionary, slug) };
    })
    .sort((a: Electorate, b: Electorate): number => a.electorate.localeCompare(b.electorate, "en-AU"));
}

/** The file name without its directory or `.json` extension. */
export function slugFromPath(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.json$/, "");
}
