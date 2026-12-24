/** One page of the site, as the shared frame and the build need to know it. */
export interface Page {
  /** Stable key naming the page's build entry. */
  readonly id: "statewide" | "electorate";
  /** HTML file at the repo root; also the page's path below the base path. */
  readonly file: string;
  /** The words that set this page apart in the header, which adds the ones every page shares. */
  readonly name: string;
}

export const STATEWIDE_PAGE: Page = {
  id: "statewide",
  file: "index.html", // the landing page, so it is served at the bare base path
  name: "Statewide",
};

export const ELECTORATE_PAGE: Page = {
  id: "electorate",
  file: "electorate.html",
  name: "Electorate",
};

/** Every page the build outputs, in the order the header lists them. */
export const PAGES: readonly Page[] = [STATEWIDE_PAGE, ELECTORATE_PAGE];
