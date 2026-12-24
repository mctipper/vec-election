import { describe, expect, it } from "vitest";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { chartDescription, exclusionsNote, preferenceRatio } from "#src/statewide/statewide-text.ts";
import type { StateLedger } from "#src/vote-model/state-ledgers.ts";

/** A ledger with nothing counted but what a test sets. */
function ledger(figures: Partial<StateLedger>): StateLedger {
  return {
    primary: 0, received: 0, given: 0, givenOwnPrimary: 0, kept: 0, exclusions: 0,
    receivedFrom: new Map(), givenTo: new Map(), available: new Map(), eligible: new Map(), ...figures,
  };
}

const CAVEAT = "Independents are not a party, so this is not evidence of party behaviour.";

describe("exclusionsNote", (): void => {
  const excluded = ledger({ exclusions: 54, given: 442_770, givenOwnPrimary: 332_078 });
  const wording = "GRN candidates were excluded 54 times, passing on 442 770 votes. " +
    "75.0% were their own primary votes; " +
    "the rest came from candidates excluded earlier, and the two cannot be told apart once passed on.";

  it("says how often and how much was their own primary vote", (): void => {
    expect(exclusionsNote("GRN", excluded)).toBe(wording);
  });

  it("warns that Independents are not a party", (): void => {
    expect(exclusionsNote("IND", excluded)).toContain(CAVEAT);
    expect(exclusionsNote("IND", ledger({}))).toContain(CAVEAT);
    expect(exclusionsNote("GRN", excluded)).not.toContain(CAVEAT);
  });

  it("says once for a single exclusion", (): void => {
    expect(exclusionsNote("NAT", ledger({ exclusions: 1, given: 10 }))).toContain("excluded once,");
  });

  it("gives no share when never excluded", (): void => {
    const note = exclusionsNote("LIB", ledger({}));
    expect(note).toContain("never excluded");
    expect(note).not.toContain("%");
  });
});

describe("preferenceRatio", (): void => {
  it("divides given by received", (): void => {
    expect(preferenceRatio(ledger({ given: 3, received: 2 }))).toBe("Preference ratio (given / received): 1.50");
  });

  it("does not divide by nothing", (): void => {
    expect(preferenceRatio(ledger({ given: 3 })))
      .toBe("Preference ratio (given / received): none, as no preferences were received");
  });
});

describe("chartDescription", (): void => {
  const greens = ledger({
    primary: 1000, kept: 700, received: 200, given: 500, exclusions: 2,
    receivedFrom: new Map([["VS", 50], ["ALP", 150]]),
    givenTo: new Map([["ALP", 400], ["LIB", 100]]),
  });

  it("reads out both sides largest first, then the notes", (): void => {
    const text = chartDescription("GRN", greens, PARTY_DICTIONARY, false);
    expect(text).toContain("The Greens across the state");
    expect(text).toContain(
      "Received from, 200 in all: Australian Labor Party 150 (75.0%), Victorian Socialists 50 (25.0%).",
    );
    expect(text).toContain("Given to, 500 in all: Australian Labor Party 400 (80.0%), Liberal 100 (20.0%).");
    expect(text).toContain("excluded 2 times");
    expect(text).toContain("Preference ratio (given / received): 2.50");
    expect(text).not.toContain("primary votes, and");
  });

  it("adds primary and kept votes when the chart draws them", (): void => {
    expect(chartDescription("GRN", greens, PARTY_DICTIONARY, true))
      .toContain("Also shown: 1 000 primary votes, and 700 votes kept to the final two.");
  });

  it("says when a side is empty", (): void => {
    const text = chartDescription("NAT", ledger({}), PARTY_DICTIONARY, false);
    expect(text).toContain("Received from: none.");
    expect(text).toContain("Given to: none.");
  });
});
