/** Reads the list of electorates that a full scrape works through. */
import { readFileSync } from "node:fs";
import { readList, readRecord, readText } from "#src/json/shape.ts";

export interface IndexEntry {
  /** As the VEC spells it in URLs, e.g. "Albert-Park". */
  readonly slug: string;
  readonly name: string;
}

/** Throws if the file is missing, is not JSON, or lacks a slug or name for any electorate. */
export function readElectorateIndex(path: string): IndexEntry[] {
  const raw: unknown = JSON.parse(readFileSync(path, "utf8"));

  /** Names the file, so a bad index is not mistaken for bad results. */
  const fail = (detail: string): never => {
    throw new Error(`Invalid electorate index ${path}: ${detail}`);
  };

  const file = readRecord(raw, "the file", fail);
  return readList(file["electorates"], "electorates", fail, (item: unknown, at: string): IndexEntry => {
    const entry = readRecord(item, at, fail);
    return {
      slug: readText(entry["slug"], `${at}.slug`, fail),
      name: readText(entry["name"], `${at}.name`, fail),
    };
  });
}
