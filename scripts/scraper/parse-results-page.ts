/** Turns a VEC "results distribution" page into an electorate result. No network or disk. */
import { cellText, parseCount, parseHtmlRows } from "#scripts/scraper/html-table.ts";
import type {
  Candidate,
  CandidateVotes,
  DistributionRound,
  ElectorateResult,
  PreferenceFlow,
  ProgressiveTotal,
} from "#src/election/types.ts";

const ROUND_LABEL = /^([\d,]+) ballot papers transferred from (\d+)\w{2} excluded candidate, (.+)$/;

/** The page does not look like a results table at all, so nothing can be read from it. */
export class PageParseError extends Error {
  /** Names the electorate, as a full run reports many failures together. */
  constructor(electorate: string, detail: string) {
    super(`${electorate} page could not be parsed: ${detail}`);
    this.name = "PageParseError";
  }
}

/**
 * Reads the table: a header of candidates, first preferences, then rounds and totals.
 *
 * The result is NOT validated; a misread or incomplete table surfaces when it is.
 * Throws `PageParseError` when there is no table to read.
 */
export function parseResultsPage(html: string, electorate: string, scrapedAt: string): ElectorateResult {
  const rows = parseHtmlRows(html);
  if (rows.length < 2) {
    throw new PageParseError(electorate, "expected at least a header row and a first-preferences row");
  }
  const [headerRow, firstPreferenceRow, ...countRows] = rows;

  const candidates = headerRow
    .map(parseCandidateCell)
    .filter((entry: Candidate | null): entry is Candidate => entry !== null);
  if (candidates.length === 0) throw new PageParseError(electorate, "no candidates in the header row");

  // Every data row is a label, one cell per candidate, then a total.
  const rounds: DistributionRound[] = [];
  const progressiveTotals: ProgressiveTotal[] = [];
  let finalTotals: number[] = [];
  let grandTotal = 0;

  for (const row of countRows.map((cells: string[]): string[] => cells.map(cellText))) {
    const label = row[0];
    const values = row.slice(1, -1);
    const roundMatch = label.match(ROUND_LABEL);
    if (roundMatch) {
      rounds.push({
        order: parseInt(roundMatch[2], 10),
        excluded: roundMatch[3],
        ballotPapers: parseCount(roundMatch[1]),
        flows: parseFlows(values, candidates),
      });
    } else if (label === "Progressive total") {
      progressiveTotals.push({ afterRound: rounds.length, totals: values.map(parseTotal) });
    } else if (label === "Final Total") {
      finalTotals = values.map(parseTotal);
      grandTotal = parseCount(row[row.length - 1]);
    }
  }

  return {
    electorate,
    scrapedAt,
    candidates,
    firstPreferences: firstPreferenceRow.slice(1, -1).map((cell: string): number => parseCount(cellText(cell))),
    totalFirstPreferences: parseCount(cellText(firstPreferenceRow[firstPreferenceRow.length - 1])),
    rounds,
    progressiveTotals,
    finalTotals,
    grandTotal,
    twoCandidatePreferred: finalists(candidates, finalTotals),
  };
}

/**
 * Reads a header cell: the name inside `<a>`, the party inside `<div>`.
 * Returns `null` for the label and total columns.
 */
function parseCandidateCell(cellHtml: string): Candidate | null {
  const nameMatch = cellHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
  const name = nameMatch ? cellText(nameMatch[1]) : "";
  if (!name || name.toLowerCase() === "total") return null;

  // Candidates with no party on the ballot paper count as Independents.
  const partyMatch = cellHtml.match(/<div[^>]*>([\s\S]*?)<\/div>/i);
  const party = partyMatch ? cellText(partyMatch[1]) : "";
  return { name, party: party || "Independent" };
}

/** Blank and "Excluded" cells are candidates who received nothing from this round. */
function parseFlows(values: readonly string[], candidates: readonly Candidate[]): PreferenceFlow[] {
  return values.flatMap((cell: string, index: number): PreferenceFlow[] =>
    cell === "" || cell === "Excluded" ? [] : [{ to: candidates[index]?.name ?? "", votes: parseCount(cell) }],
  );
}

/** A totals cell; excluded candidates hold nothing. */
function parseTotal(cell: string): number {
  return cell === "" || cell === "Excluded" ? 0 : parseCount(cell);
}

/** The candidates holding votes at the end, in candidate order. */
function finalists(candidates: readonly Candidate[], finalTotals: readonly number[]): CandidateVotes[] {
  return candidates
    .map((entry: Candidate, index: number): CandidateVotes => (
      { candidate: entry.name, votes: finalTotals[index] ?? 0 }
    ))
    .filter((entry: CandidateVotes): boolean => entry.votes > 0);
}
