import { describe, expect, it } from "vitest";
import { PageParseError, parseResultsPage } from "#scripts/scraper/parse-results-page.ts";
import { ElectorateValidationError } from "#src/election/validation-error.ts";
import { validateElectorate } from "#src/election/validate-electorate.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

const SCRAPED = "2026-12-01T00:00:00.000Z";

/** A header cell as the VEC writes one; no `party` leaves out its element. */
const candidate = (name: string, party?: string): string =>
  `<th><a href="#">${name}</a>${party === undefined ? "" : `<div>${party}</div>`}</th>`;

/** A table row of plain cells. */
const row = (...cells: string[]): string => `<tr>${cells.map((cell: string): string => `<td>${cell}</td>`).join("")}</tr>`;

const HEADER = `<tr><th>Candidate</th>${candidate("ADAMS, Al", "Liberal")}${candidate("O&#39;BROWN, Bo", "The Greens")}` +
  `${candidate("CHAN, Cy")}${candidate("DIAZ, Di", "Family First")}<th><a>Total</a></th></tr>`;

/** Two rounds, using both ways the page shows that a candidate got nothing. */
const page = (...rows: string[]): string => `<table>${HEADER}${rows.join("")}</table>`;

const FIRST = row("First preference votes", "4,000", "3,000", "2,000", "1,000", "10,000");
const COUNT = [
  row("1,000 ballot papers transferred from 1st excluded candidate, DIAZ, Di", "600", "", "400", "Excluded", "1,000"),
  row("Progressive total", "4,600", "3,000", "2,400", "Excluded", "10,000"),
  row("2,400 ballot papers transferred from 2nd excluded candidate, CHAN, Cy", "300", "2,100", "Excluded", "", "2,400"),
  row("Final Total", "4,900", "5,100", "Excluded", "", "10,000"),
];

describe("parseResultsPage", (): void => {
  const result = parseResultsPage(page(FIRST, ...COUNT), "Testville", SCRAPED);

  it("reads every figure of a results page", (): void => {
    expect(result).toEqual({
      electorate: "Testville",
      scrapedAt: SCRAPED,
      candidates: [
        { name: "ADAMS, Al", party: "Liberal" },
        { name: "O'BROWN, Bo", party: "The Greens" },
        { name: "CHAN, Cy", party: "Independent" },
        { name: "DIAZ, Di", party: "Family First" },
      ],
      firstPreferences: [4000, 3000, 2000, 1000],
      totalFirstPreferences: 10000,
      rounds: [
        { order: 1, excluded: "DIAZ, Di", ballotPapers: 1000,
          flows: [{ to: "ADAMS, Al", votes: 600 }, { to: "CHAN, Cy", votes: 400 }] },
        { order: 2, excluded: "CHAN, Cy", ballotPapers: 2400,
          flows: [{ to: "ADAMS, Al", votes: 300 }, { to: "O'BROWN, Bo", votes: 2100 }] },
      ],
      progressiveTotals: [{ afterRound: 1, totals: [4600, 3000, 2400, 0] }],
      finalTotals: [4900, 5100, 0, 0],
      grandTotal: 10000,
      twoCandidatePreferred: [{ candidate: "ADAMS, Al", votes: 4900 }, { candidate: "O'BROWN, Bo", votes: 5100 }],
    });
  });

  it("produces a result that passes validation", (): void => {
    expect(validateElectorate(result, PARTY_DICTIONARY, "testville")).toEqual(result);
  });

  it("leaves an incomplete table for validation to reject", (): void => {
    const partial = parseResultsPage(page(FIRST), "Testville", SCRAPED);
    expect(partial.finalTotals).toEqual([]);
    thrownBy((): unknown => validateElectorate(partial, PARTY_DICTIONARY, "testville"), ElectorateValidationError);
  });

  it.each(["<p>Results are not yet available</p>", page()])("throws for a page without a table of counts: %s", (html: string): void => {
    const error = thrownBy((): unknown => parseResultsPage(html, "Testville", SCRAPED), PageParseError);
    expect(error.message).toBe(
      "Testville page could not be parsed: expected at least a header row and a first-preferences row",
    );
  });

  it("throws for a table with no candidates in its header", (): void => {
    const html = `<table>${row("Candidate", "Total")}${FIRST}</table>`;
    const error = thrownBy((): unknown => parseResultsPage(html, "Testville", SCRAPED), PageParseError);
    expect(error.message).toContain("no candidates in the header row");
  });
});
