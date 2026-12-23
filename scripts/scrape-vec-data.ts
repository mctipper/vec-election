/**
 * Scrape Victorian election data from the VEC public website.
 *
 * Usage:
 *   node scripts/scrape-vec-data.ts Albert-Park     # single electorate
 *   node scripts/scrape-vec-data.ts                 # defaults to Albert-Park
 *   node scripts/scrape-vec-data.ts all             # all 2026 electorates from 2026-electorates.json
 *
 * This script scrapes ONE electorate at a time (or all via 'all') to avoid spamming VEC websites.
 * Re-runable: if the website changes you fix the parser in this one file and re-run.
 *
 * Output: structured JSON at src/data/<slug>.json
 */

import {
  writeFileSync,
  mkdirSync,
  existsSync,
  readFileSync,
} from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "src", "data");
const INDEX_PATH = join(process.cwd(), "2026-electorates.json");

// Default practice electorate (single run).
const DEFAULT_SLUG: string = process.argv[2] || "Albert-Park";

// ---------- Types ----------

interface Candidate {
  readonly name: string;
  readonly party: string;
}

interface PreferenceFlow {
  readonly to: string;
  readonly votes: number;
}

interface DistributionRound {
  readonly order: number;
  readonly excluded: string;
  readonly ballotPapers: number;
  readonly flows: readonly PreferenceFlow[];
}

interface ProgressiveTotal {
  readonly afterRound: number;
  readonly totals: readonly number[];
}

interface ElectorateResult {
  readonly electorate: string;
  readonly scrapedAt: string;
  readonly candidates: readonly Candidate[];
  readonly firstPreferences: readonly number[];
  readonly totalFirstPreferences: number;
  readonly rounds: readonly DistributionRound[];
  readonly progressiveTotals: readonly ProgressiveTotal[];
  readonly finalTotals: readonly number[];
  readonly grandTotal: number;
  readonly twoCandidatePreferred: readonly { readonly candidate: string; readonly votes: number }[];
}

// ---------- Helpers ----------

function trim(s: string): string {
  return s.replace(/^\s+|\s+$/g, "").replace(/\s+/g, " ");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

/**
 * Decode the HTML entities VEC uses in candidate and party names.
 *
 * `&amp;` is decoded first because VEC double-encodes some text (`&amp;#39;`);
 * decoding it last would leave a literal `&#39;` in the output.
 */
function unescapeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function parseNumber(s: string): number {
  return parseInt(s.replace(/,/g, ""), 10);
}

function parseHtmlRows(html: string): string[][] {
  const rows: string[][] = [];
  const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = trRegex.exec(html)) !== null) {
    const cellRegex = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
    const cells: string[] = [];
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRegex.exec(match[1])) !== null) {
      cells.push(cellMatch[2]);
    }
    if (cells.length > 0) rows.push(cells);
  }
  return rows;
}

/** Parse a header cell containing candidate name (inside <a>) and optional party (inside <div>). */
function parseCandidateCell(cellHtml: string): Candidate | null {
  const nameMatch = cellHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
  const partyMatch = cellHtml.match(/<div[^>]*>\s*([\s\S]*?)\s*<\/div>/i);

  const name = nameMatch ? unescapeHtml(trim(stripTags(nameMatch[1]))) : null;
  const party = partyMatch ? unescapeHtml(trim(stripTags(partyMatch[1]))) : null;

  if (!name || name.toLowerCase() === "total") return null;

  // Parties such as The Greens, Liberal, ALP etc. Candidates with no party on the ballot
  // paper count as Independents (no external affiliation-ID doc needed).
  const partyLabel = party && party.length > 0 ? party : "Independent";
  return { name, party: partyLabel };
}

// ---------- Core scrape for one electorate ----------

async function scrapeElectorate(slug: string): Promise<ElectorateResult> {
  const url =
    `https://vec.vic.gov.au/results/2026-results/district-election-page/results-by-district/${slug}-District-results/${slug}-results-distribution`;

  console.log(`  Starting scrape: ${slug}`);
  console.log(`  URL: ${url}`);

  const resp = await fetch(url);
  if (!resp.ok) {
    console.error(`HTTP ${resp.status} ${resp.statusText} for ${slug}`);
    process.exit(1);
  }
  const html = await resp.text();

  const rows = parseHtmlRows(html);
  console.log(`  Parsed ${rows.length} table rows for ${slug}`);

  if (rows.length < 2) {
    console.error(`Expected at least header + first-preferences rows for ${slug}.`);
    process.exit(1);
  }

  // ---- Header row: candidates ----
  const headerRow = rows[0];
  const candidates: Candidate[] = [];
  for (const cell of headerRow) {
    const cand = parseCandidateCell(cell);
    if (cand) candidates.push(cand);
  }
  const candidateNames = candidates.map((c: Candidate): string => c.name);
  console.log(`  Candidates (${candidates.length}):`, candidateNames);

  // ---- First preferences row ----
  const firstPrefRow = rows[1];
  const firstPreferences: number[] = [];
  for (let i = 1; i < firstPrefRow.length - 1; i++) {
    firstPreferences.push(parseNumber(trim(firstPrefRow[i])));
  }
  const totalFirstPreferences = parseNumber(trim(firstPrefRow[firstPrefRow.length - 1]));
  console.log(`  First preferences total: ${totalFirstPreferences}`);

  // ---- Distribution rounds / progressive totals / final ----
  const rounds: DistributionRound[] = [];
  const progressiveTotals: ProgressiveTotal[] = [];
  let finalTotals: number[] = [];
  let grandTotal = 0;
  let twoCandidatePreferred: { candidate: string; votes: number }[] = [];

  const roundRegex = /^([\d,]+) ballot papers transferred from (\d+)\w{2} excluded candidate, (.+)$/;

  for (let r = 2; r < rows.length; r++) {
    // Decode here too, so an excluded candidate's name matches its entry in `candidates`.
    const row = rows[r].map((c: string): string => unescapeHtml(trim(stripTags(c))));
    const label = row[0];

    const roundMatch = label.match(roundRegex);
    if (roundMatch) {
      const ballotPapers = parseNumber(roundMatch[1]);
      const order = parseInt(roundMatch[2], 10);
      const excluded = roundMatch[3];

      const flows: PreferenceFlow[] = [];
      for (let i = 1; i < row.length - 1; i++) {
        const cell = row[i];
        if (cell === "" || cell === "Excluded") continue;
        flows.push({ to: candidateNames[i - 1], votes: parseNumber(cell) });
      }
      rounds.push({ order, excluded, ballotPapers, flows });
      continue;
    }

    if (label === "Progressive total" || label === "Final Total") {
      const totals: number[] = [];
      for (let i = 1; i < row.length - 1; i++) {
        const cell = row[i];
        totals.push(cell === "" || cell === "Excluded" ? 0 : parseNumber(cell));
      }
      if (label === "Progressive total") {
        progressiveTotals.push({ afterRound: rounds.length, totals });
      } else {
        finalTotals = totals;
        grandTotal = parseNumber(row[row.length - 1]);
        twoCandidatePreferred = candidates
          .map(
            (c: Candidate, i: number): { candidate: string; votes: number } => ({
              candidate: c.name,
              votes: totals[i],
            }),
          )
          .filter((t: { candidate: string; votes: number }): boolean => t.votes > 0);
      }
      continue;
    }
  }

  return {
    electorate: slug.replace(/-/g, " "),
    scrapedAt: new Date().toISOString(),
    candidates,
    firstPreferences,
    totalFirstPreferences,
    rounds,
    progressiveTotals,
    finalTotals,
    grandTotal,
    twoCandidatePreferred,
  };
}

function slugFileName(slug: string): string {
  return slug.toLowerCase();
}

function writeJson(result: ElectorateResult): string {
  mkdirSync(DATA_DIR, { recursive: true });
  const outPath = join(DATA_DIR, `${slugFileName(result.electorate.replace(/ /g, "-"))}.json`);
  writeFileSync(outPath, JSON.stringify(result, null, 2));
  return outPath;
}

// ---------- CLI ----------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runAll(): Promise<void> {
  if (!existsSync(INDEX_PATH)) {
    console.error(`Index file not found: ${INDEX_PATH}`);
    process.exit(1);
  }
  const index = JSON.parse(readFileSync(INDEX_PATH, "utf8"));
  const electorates = index.electorates;
  console.log(`Found ${electorates.length} electorates in 2026-electorates.json`);

  for (const entry of electorates) {
    const slug: string = entry.slug;
    const name: string = entry.name;
    console.log(`Starting: ${slug} (${name})`);
    try {
      const result = await scrapeElectorate(slug);
      const outPath = writeJson(result);
      console.log(`Done: ${slug} - ${outPath}`);
    } catch (err: unknown) {
      console.error(`Failed: ${slug} - ${err}`);
    }
    // Polite delay so we don't hammer VEC between districts.
    await sleep(400);
  }
  console.log("All electorates scraped.");
}

async function runSingle(slug: string): Promise<void> {
  console.log(`Electorate: ${slug}`);
  const result = await scrapeElectorate(slug);
  const outPath = writeJson(result);
  console.log(`\nData written to: ${outPath}`);
  console.log(`\n=== ${result.electorate} ===`);
  console.log(`Candidates: ${result.candidates.length}`);
  console.log(`Rounds: ${result.rounds.length}`);
  console.log(`2CP:`, result.twoCandidatePreferred);
  console.log(`Grand total: ${result.grandTotal}`);
}

async function main(): Promise<void> {
  const arg: string | undefined = process.argv[2];

  if (arg === "all") {
    await runAll();
  } else {
    await runSingle(arg ?? DEFAULT_SLUG);
  }
}

main().catch((err: unknown) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
