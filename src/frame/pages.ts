/** One page of the site, as the shared frame and the build need to know it. */
export interface Page {
  /** Stable key naming the page's build entry. */
  readonly id: "landing" | "statewide" | "electorate" | "my-vote";
  /**
   * The page's address below the base path, which is also its folder below `src/`. Empty for the
   * landing page, and otherwise ends in a slash, so no link relies on the host adding one.
   */
  readonly path: string;
}

/** A page the header lists. */
export interface NavPage extends Page {
  /** The words that set this page apart in the header. */
  readonly name: string;
  /** Words following the name on wide screens only, for pages that share a kind. */
  readonly sharedSuffix?: string;
}

const FLOW_SUFFIX = "Preference Flow";

/** Listed apart from the header's pages, as the site title is what leads to it. */
export const LANDING_PAGE: Page = {
  id: "landing",
  path: "",
};

export const STATEWIDE_PAGE: NavPage = {
  id: "statewide",
  path: "statewide/",
  name: "Statewide",
  sharedSuffix: FLOW_SUFFIX,
};

export const ELECTORATE_PAGE: NavPage = {
  id: "electorate",
  path: "electorate/",
  name: "Electorate",
  sharedSuffix: FLOW_SUFFIX,
};

export const MY_VOTE_PAGE: NavPage = {
  id: "my-vote",
  path: "my-vote/",
  name: "My Vote",
};

/** The pages the header links to, in the order it lists them. */
export const NAV_PAGES: readonly NavPage[] = [STATEWIDE_PAGE, ELECTORATE_PAGE, MY_VOTE_PAGE];

/** Every page the build outputs. */
export const PAGES: readonly Page[] = [LANDING_PAGE, ...NAV_PAGES];

/** The page's HTML file, relative to `src/`. Every page is an `index.html` in its own folder. */
export function pageFile(page: Page): string {
  return `${page.path}index.html`;
}
