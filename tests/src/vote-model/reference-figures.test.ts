import { describe, expect, it } from "vitest";
import { pct1 } from "#src/format/numbers.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { preferenceRatio } from "#src/statewide/statewide-text.ts";
import { stateLedgers } from "#src/vote-model/state-ledgers.ts";
import { realElectorates } from "#tests/helpers/real-data.ts";

const ledgers = stateLedgers(realElectorates(), PARTY_DICTIONARY, false);

// The reference table in the spec. A re-scrape that picks up corrections updates both together.
describe("state-wide figures", (): void => {
  it.each<[string, number, number, number, number, number, string]>([
    ["ALP", 728_069, 355_493, 456_504, 627_058, 56, "1.28"],
    ["LIB", 1_243_938, 757_757, 46_408, 1_955_287, 4, "0.06"],
    ["NAT", 188_582, 107_383, 4_169, 291_796, 1, "0.04"],
    ["GRN", 610_418, 536_589, 442_770, 704_237, 54, "0.83"],
    ["ON", 830_990, 138_136, 562_228, 406_898, 66, "4.07"],
    ["VS", 163_651, 28_754, 175_833, 16_572, 87, "6.12"],
    ["IND", 137_694, 45_187, 124_460, 58_421, 88, "2.75"],
    ["OTH", 156_927, 25_547, 182_474, 0, 202, "7.14"],
  ])("match the spec for %s", (
    key: string,
    primary: number,
    received: number,
    given: number,
    kept: number,
    exclusions: number,
    ratio: string,
  ): void => {
    const ledger = ledgers.get(key) ?? expect.fail(`no ledger for ${key}`);
    expect(ledger).toMatchObject({ primary, received, given, kept, exclusions });
    expect(preferenceRatio(ledger)).toBe(`Preference ratio (given / received): ${ratio}`);
  });

  it("put Greens to Labor at 53.3% of all given, and 72.8% where Labor was still in the count", (): void => {
    const greens = ledgers.get("GRN") ?? expect.fail("no Greens ledger");
    const toLabor = greens.givenTo.get("ALP") ?? 0;
    expect(pct1(toLabor, greens.given)).toBe("53.3%");
    expect(pct1(toLabor, greens.eligible.get("ALP") ?? 0)).toBe("72.8%");
  });
});
