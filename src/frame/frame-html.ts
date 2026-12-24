import { PAGES, STATEWIDE_PAGE, type Page } from "#src/frame/pages.ts";

const REPO_URL = "https://github.com/mctipper/vec-election";

/**
 * One page's entry in the header: a link, or plain text marked as current for the page being shown.
 *
 * The shared words have their own span so that narrow screens can hide them. The landing page is
 * linked as the bare base path, so visitors are not shown `index.html`.
 */
function renderPageEntry(target: Page, current: Page, basePath: string): string {
  const label = `${target.name}<span class="subheader-shared"> Preference Flow</span>`;
  if (target.id === current.id) return `<span aria-current="page">${label}</span>`;

  const href = target.id === STATEWIDE_PAGE.id ? basePath : `${basePath}${target.file}`;
  return `<a href="${href}">${label}</a>`;
}

/**
 * Markup of the header for one page, listing every page in the same order and wording, so that
 * nothing moves when going from one to another.
 *
 * `basePath` must end in a slash. Inputs are trusted constants and are not escaped.
 */
export function renderHeader(page: Page, basePath: string): string {
  const entries = PAGES.map((target: Page): string => renderPageEntry(target, page, basePath));
  return `<header>
    <div class="header-inner">
      <h1>2026 Victorian Election</h1>
      <nav class="subheader" aria-label="Pages">${entries.join(' <span aria-hidden="true">•</span> ')}</nav>
    </div>
  </header>`;
}

/** Markup of the footer shared by every page: the data source and the credit. */
export function renderFooter(): string {
  return `<footer>
    <span>Source: Victorian Electoral Commission (VEC)</span>
    <span class="footer-divider" aria-hidden="true">|</span>
    <span class="footer-credit">Slopped together by <a href="${REPO_URL}">mctipper</a></span>
  </footer>`;
}
