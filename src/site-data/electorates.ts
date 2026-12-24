/**
 * Bundles the committed electorate files into the site.
 *
 * Kept on its own because `import.meta.glob` exists only under Vite: Node code must not import it.
 */
import { buildElectorateList } from "#src/election/electorate-list.ts";
import type { Electorate } from "#src/election/types.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";

const FILES = import.meta.glob<unknown>("#src/data/*.json", { eager: true, import: "default" });

/** Every electorate, validated and sorted by name. Throws if any file is bad or none were bundled. */
export function loadElectorates(): readonly Electorate[] {
  const electorates = buildElectorateList(FILES, PARTY_DICTIONARY);
  // An unmatched glob is silently empty, which would draw a blank site.
  if (electorates.length === 0) throw new Error("No electorate files were bundled");
  return electorates;
}
