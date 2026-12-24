/** The only contact with the VEC website. */

const RESULTS_ROOT =
  "https://vec.vic.gov.au/results/2026-results/district-election-page/results-by-district";

/** Downloads one electorate's distribution page. Throws on a network failure or non-2xx status. */
export async function fetchResultsPage(slug: string): Promise<string> {
  const url = `${RESULTS_ROOT}/${slug}-District-results/${slug}-results-distribution`;
  console.log(`  URL: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText} for ${slug}`);
  }
  return response.text();
}
