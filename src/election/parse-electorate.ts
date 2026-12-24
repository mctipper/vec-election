/** Checks the shape of untrusted electorate data. The vote arithmetic is checked separately. */
import type {
  Candidate,
  CandidateVotes,
  DistributionRound,
  ElectorateResult,
  PreferenceFlow,
  ProgressiveTotal,
} from "#src/election/types.ts";
import { ElectorateValidationError } from "#src/election/validation-error.ts";
import { readCount, readList, readRecord, readText, type Fail } from "#src/json/shape.ts";

/**
 * Converts parsed JSON into a typed result, dropping properties outside the schema.
 *
 * `source` identifies the data in errors until its own electorate name has been read.
 * Throws `ElectorateValidationError` with the `schema` rule.
 */
export function parseElectorate(raw: unknown, source: string): ElectorateResult {
  let label = source;

  /** Raises the schema error under the best name known so far. */
  const fail: Fail = (detail: string): never => {
    throw new ElectorateValidationError(label, "schema", detail);
  };

  /** Reads an array of vote counts. */
  const counts = (value: unknown, at: string): number[] =>
    readList(value, at, fail, (item: unknown, itemAt: string): number => readCount(item, itemAt, fail));

  /** Reads one candidate. */
  const candidate = (value: unknown, at: string): Candidate => {
    const entry = readRecord(value, at, fail);
    return {
      name: readText(entry["name"], `${at}.name`, fail),
      party: readText(entry["party"], `${at}.party`, fail),
    };
  };

  /** Reads one recipient's share of a parcel. */
  const flow = (value: unknown, at: string): PreferenceFlow => {
    const entry = readRecord(value, at, fail);
    return {
      to: readText(entry["to"], `${at}.to`, fail),
      votes: readCount(entry["votes"], `${at}.votes`, fail),
    };
  };

  /** Reads one exclusion. */
  const round = (value: unknown, at: string): DistributionRound => {
    const entry = readRecord(value, at, fail);
    return {
      order: readCount(entry["order"], `${at}.order`, fail),
      excluded: readText(entry["excluded"], `${at}.excluded`, fail),
      ballotPapers: readCount(entry["ballotPapers"], `${at}.ballotPapers`, fail),
      flows: readList(entry["flows"], `${at}.flows`, fail, flow),
    };
  };

  /** Reads one row of running totals. */
  const progressiveTotal = (value: unknown, at: string): ProgressiveTotal => {
    const entry = readRecord(value, at, fail);
    return {
      afterRound: readCount(entry["afterRound"], `${at}.afterRound`, fail),
      totals: counts(entry["totals"], `${at}.totals`),
    };
  };

  /** Reads one finalist's published total. */
  const candidateVotes = (value: unknown, at: string): CandidateVotes => {
    const entry = readRecord(value, at, fail);
    return {
      candidate: readText(entry["candidate"], `${at}.candidate`, fail),
      votes: readCount(entry["votes"], `${at}.votes`, fail),
    };
  };

  const file = readRecord(raw, "the data", fail);
  label = readText(file["electorate"], "electorate", fail);

  // Property order is the committed file's order, as the scraper serialises this object.
  const result: ElectorateResult = {
    electorate: label,
    scrapedAt: readText(file["scrapedAt"], "scrapedAt", fail),
    candidates: readList(file["candidates"], "candidates", fail, candidate),
    firstPreferences: counts(file["firstPreferences"], "firstPreferences"),
    totalFirstPreferences: readCount(file["totalFirstPreferences"], "totalFirstPreferences", fail),
    rounds: readList(file["rounds"], "rounds", fail, round),
    progressiveTotals: readList(file["progressiveTotals"], "progressiveTotals", fail, progressiveTotal),
    finalTotals: counts(file["finalTotals"], "finalTotals"),
    grandTotal: readCount(file["grandTotal"], "grandTotal", fail),
    twoCandidatePreferred: readList(file["twoCandidatePreferred"], "twoCandidatePreferred", fail, candidateVotes),
  };
  checkConsistentShape(result, fail);
  return result;
}

/**
 * Rejects shapes that type checks alone allow and that would make the arithmetic meaningless:
 * repeated names, misaligned count arrays and rounds out of order.
 */
function checkConsistentShape(result: ElectorateResult, fail: Fail): void {
  const size = result.candidates.length;
  if (new Set(result.candidates.map((entry: Candidate): string => entry.name)).size !== size) {
    fail("candidate names must be unique");
  }

  const aligned = [
    result.firstPreferences,
    result.finalTotals,
    ...result.progressiveTotals.map((row: ProgressiveTotal): readonly number[] => row.totals),
  ];
  if (aligned.some((totals: readonly number[]): boolean => totals.length !== size)) {
    fail(`every list of totals must have one entry for each of the ${size} candidates`);
  }

  result.rounds.forEach((round: DistributionRound, index: number): void => {
    if (round.order !== index + 1) fail(`rounds[${index}].order must be ${index + 1}`);
    if (new Set(round.flows.map((flow: PreferenceFlow): string => flow.to)).size !== round.flows.length) {
      fail(`round ${round.order} lists a recipient more than once`);
    }
  });
}
