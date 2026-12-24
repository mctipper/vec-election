/** Serialises an electorate to its data file. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ElectorateResult } from "#src/election/types.ts";

/**
 * Writes `<lower-case-hyphenated-name>.json` in `dataDir`, replacing any existing file.
 * Callers must validate first. Returns the path written.
 */
export function writeElectorate(result: ElectorateResult, dataDir: string): string {
  mkdirSync(dataDir, { recursive: true });
  const path = join(dataDir, `${result.electorate.replace(/ /g, "-").toLowerCase()}.json`);
  writeFileSync(path, JSON.stringify(result, null, 2));
  return path;
}
