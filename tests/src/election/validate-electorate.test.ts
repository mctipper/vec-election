import { describe, expect, it } from "vitest";
import type { Candidate, ElectorateResult } from "#src/election/types.ts";
import { validateElectorate } from "#src/election/validate-electorate.ts";
import { ElectorateValidationError, type ValidationRule } from "#src/election/validation-error.ts";
import { UnknownPartyError } from "#src/party/errors.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { ADAMS, BROWN, CHAN, DIAZ, makeElectorate, overtaking } from "#tests/helpers/electorate.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

/** Validates, expecting one broken rule, and checks the error names it and the electorate. */
function rejected(raw: unknown, rule: ValidationRule, detail: string): ElectorateValidationError {
  const error = thrownBy((): unknown => validateElectorate(raw, PARTY_DICTIONARY, "source-name"), ElectorateValidationError);
  expect(error.rule).toBe(rule);
  expect(error.message).toContain(`failed rule "${rule}"`);
  expect(error.message).toContain(detail);
  return error;
}

const valid = overtaking();
const [first, second] = valid.rounds;

/** The valid electorate with some figures replaced. */
function changed(changes: Partial<ElectorateResult>): ElectorateResult {
  return { ...valid, ...changes };
}

describe("validateElectorate accepts", (): void => {
  it("a count whose figures agree", (): void => {
    expect(validateElectorate(valid, PARTY_DICTIONARY, "testville")).toEqual(valid);
  });

  it("two candidates and no rounds", (): void => {
    const straight = makeElectorate(
      [{ name: ADAMS, party: "Liberal", primary: 6 }, { name: BROWN, party: "The Greens", primary: 4 }],
      [],
    );
    expect(validateElectorate(straight, PARTY_DICTIONARY, "testville")).toEqual(straight);
  });

  it("extra properties, and drops them", (): void => {
    expect(validateElectorate({ ...valid, stray: 1 }, PARTY_DICTIONARY, "testville")).toEqual(valid);
  });
});

describe("rule: schema", (): void => {
  it("names the source when there is no electorate name to use", (): void => {
    const error = rejected(null, "schema", "the data must be an object");
    expect(error.electorate).toBe("source-name");
  });

  it("names the electorate once it has been read", (): void => {
    const error = rejected({ ...valid, scrapedAt: "" }, "schema", "scrapedAt must be a non-empty string");
    expect(error.electorate).toBe("Testville");
  });

  const candidates = valid.candidates;
  it.each<[string, unknown, string]>([
    ["an array as the file", [], "the data must be an object"],
    ["no electorate name", { ...valid, electorate: undefined }, "electorate must be a non-empty string"],
    ["candidates that are not a list", { ...valid, candidates: {} }, "candidates must be an array"],
    ["a candidate that is not an object", { ...valid, candidates: ["x"] }, "candidates[0] must be an object"],
    ["a blank name", { ...valid, candidates: [{ name: " ", party: "Liberal" }] }, "candidates[0].name"],
    ["a missing party", { ...valid, candidates: [{ name: ADAMS }] }, "candidates[0].party"],
    ["a negative count", { ...valid, firstPreferences: [-1, 1, 1, 1] }, "firstPreferences[0] must be a non-negative"],
    ["a fractional count", { ...valid, finalTotals: [1.5, 0, 0, 0] }, "finalTotals[0]"],
    ["a misread count", { ...valid, grandTotal: Number.NaN }, "grandTotal must be a non-negative whole number"],
    ["a count written as text", { ...valid, totalFirstPreferences: "1000" }, "totalFirstPreferences"],
    ["rounds that are not a list", { ...valid, rounds: null }, "rounds must be an array"],
    ["a round that is not an object", { ...valid, rounds: [1] }, "rounds[0] must be an object"],
    ["a round without ballot papers", { ...valid, rounds: [{ ...first, ballotPapers: undefined }] },
      "rounds[0].ballotPapers"],
    ["a flow without a recipient", { ...valid, rounds: [{ ...first, flows: [{ votes: 1 }] }] }, "rounds[0].flows[0].to"],
    ["a progressive row without a round", { ...valid, progressiveTotals: [{ totals: [] }] },
      "progressiveTotals[0].afterRound"],
    ["a finalist without votes", { ...valid, twoCandidatePreferred: [{ candidate: ADAMS }] },
      "twoCandidatePreferred[0].votes"],
    ["a repeated candidate name", { ...valid, candidates: [candidates[0], candidates[0], candidates[2], candidates[3]] },
      "candidate names must be unique"],
    ["too few first preferences", { ...valid, firstPreferences: [1000] },
      "one entry for each of the 4 candidates"],
    ["too many final totals", { ...valid, finalTotals: [1, 2, 3, 4, 5] }, "one entry for each of the 4 candidates"],
    ["a short progressive row", { ...valid, progressiveTotals: [{ afterRound: 1, totals: [1] }] },
      "one entry for each of the 4 candidates"],
    ["rounds out of order", { ...valid, rounds: [second, first] }, "rounds[0].order must be 1"],
    ["a recipient listed twice", { ...valid, rounds: [{ ...first, flows: [first?.flows[0], first?.flows[0]] }] },
      "round 1 lists a recipient more than once"],
  ])("rejects %s", (_case: string, raw: unknown, detail: string): void => {
    rejected(raw, "schema", detail);
  });
});

describe("rule: known-party", (): void => {
  it("rejects a label the dictionary does not list, keeping the cause", (): void => {
    const candidates = valid.candidates.map(
      (entry: Candidate, index: number): Candidate => (index === 3 ? { ...entry, party: "Sunny Party" } : entry),
    );
    const error = rejected(changed({ candidates }), "known-party", '"Sunny Party"');
    expect(error.cause).toBeInstanceOf(UnknownPartyError);
  });
});

describe("rule: listed-candidate", (): void => {
  it.each<[string, Partial<ElectorateResult>]>([
    ["an excluded candidate", { rounds: [{ order: 1, excluded: "NOBODY, No", ballotPapers: 0, flows: [] }] }],
    ["a recipient", { rounds: [{ order: 1, excluded: DIAZ, ballotPapers: 1, flows: [{ to: "NOBODY, No", votes: 1 }] }] }],
    ["a finalist", { twoCandidatePreferred: [{ candidate: "NOBODY, No", votes: 1 }] }],
  ])("rejects %s who is not listed", (_case: string, changes: Partial<ElectorateResult>): void => {
    rejected(changed(changes), "listed-candidate", '"NOBODY, No" is not a candidate');
  });
});

describe("rule: first-preferences-total", (): void => {
  it("rejects a published total that differs from the sum", (): void => {
    rejected(changed({ totalFirstPreferences: 999 }), "first-preferences-total", "add up to 1000, total is 999");
  });

  it("rejects a grand total that differs from the sum", (): void => {
    rejected(changed({ grandTotal: 1001 }), "first-preferences-total", "grand total is 1001");
  });
});

describe("rule: still-in-count", (): void => {
  it("rejects excluding the same candidate twice", (): void => {
    const rounds = [{ ...first!, order: 1 }, { ...first!, order: 2 }];
    rejected(changed({ rounds }), "still-in-count", `round 2 excludes "${DIAZ}" a second time`);
  });

  it("rejects votes going to an excluded candidate", (): void => {
    const rounds = [first!, { ...second!, flows: [{ to: DIAZ, votes: 230 }] }];
    rejected(changed({ rounds }), "still-in-count", `round 2 gives votes to excluded "${DIAZ}"`);
  });
});

describe("rule: round-total", (): void => {
  it("rejects flows that do not add up to the ballot papers", (): void => {
    const rounds = [{ ...first!, flows: [{ to: ADAMS, votes: 99 }] }, second!];
    rejected(changed({ rounds }), "round-total", "round 1: flows add up to 99, ballot papers are 100");
  });

  it("rejects ballot papers that differ from what the candidate held", (): void => {
    const rounds = [{ ...first!, ballotPapers: 90, flows: [{ to: ADAMS, votes: 90 }] }, second!];
    rejected(changed({ rounds }), "round-total", `ballot papers are 90, "${DIAZ}" held 100`);
  });
});

describe("rule: two-remaining", (): void => {
  it("rejects a count that stops with three candidates", (): void => {
    const unfinished = makeElectorate(
      [
        { name: ADAMS, party: "Liberal", primary: 5 },
        { name: BROWN, party: "The Greens", primary: 4 },
        { name: CHAN, party: "Independent", primary: 3 },
      ],
      [],
    );
    rejected(unfinished, "two-remaining", "3 candidates remain");
  });
});

describe("rule: progressive-totals", (): void => {
  const [row] = valid.progressiveTotals;

  it("rejects a missing row", (): void => {
    rejected(changed({ progressiveTotals: [] }), "progressive-totals", "expected 1 rows, found 0");
  });

  it("rejects a row labelled with the wrong round", (): void => {
    const progressiveTotals = [{ ...row!, afterRound: 2 }];
    rejected(changed({ progressiveTotals }), "progressive-totals", "row 1 is labelled round 2");
  });

  it("rejects a total that differs from the replayed count", (): void => {
    const progressiveTotals = [{ afterRound: 1, totals: [461, 310, 230, 0] }];
    rejected(changed({ progressiveTotals }), "progressive-totals",
      `after round 1, "${ADAMS}" is published as 461 but replays as 460`);
  });
});

describe("rule: final-totals", (): void => {
  it("rejects a final total that differs from the replayed count", (): void => {
    rejected(changed({ finalTotals: [490, 511, 0, 0] }), "final-totals",
      `"${BROWN}" is published as 511 but replays as 510`);
  });

  it.each<[string, ElectorateResult["twoCandidatePreferred"]]>([
    ["wrong votes", [{ candidate: BROWN, votes: 509 }, { candidate: ADAMS, votes: 490 }]],
    ["one finalist only", [{ candidate: BROWN, votes: 510 }]],
    ["one finalist twice", [{ candidate: BROWN, votes: 510 }, { candidate: BROWN, votes: 510 }]],
    ["an excluded candidate", [{ candidate: BROWN, votes: 510 }, { candidate: CHAN, votes: 490 }]],
  ])("rejects a two-candidate-preferred result with %s", (
    _case: string,
    twoCandidatePreferred: ElectorateResult["twoCandidatePreferred"],
  ): void => {
    rejected(changed({ twoCandidatePreferred }), "final-totals", "does not match the two remaining candidates");
  });
});
