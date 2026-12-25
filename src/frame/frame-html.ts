import { NAV_PAGES, type NavPage, type Page } from "#src/frame/pages.ts";

const REPO_URL = "https://github.com/mctipper/vec-election";

/**
 * One page's entry in the header: a link, or plain text marked as current for the page being shown.
 *
 * Any shared words have their own span so that narrow screens can hide them.
 */
function renderPageEntry(target: NavPage, current: Page, basePath: string): string {
  const suffix = target.sharedSuffix
    ? `<span class="subheader-shared"> ${target.sharedSuffix}</span>`
    : "";
  const label = `${target.name}${suffix}`;
  if (target.id === current.id) return `<span aria-current="page">${label}</span>`;

  return `<a href="${basePath}${target.path}">${label}</a>`;
}

/**
 * Markup of the header for one page: the site title, linking to the landing page, then every page
 * in the same order and wording, so that nothing moves when going from one to another. The landing
 * page is not among them, so none is marked as current there.
 *
 * `basePath` must end in a slash. Inputs are trusted constants and are not escaped.
 */
export function renderHeader(page: Page, basePath: string): string {
  const entries = NAV_PAGES.map((target: NavPage): string => renderPageEntry(target, page, basePath));
  return `<header>
    <div class="header-inner">
      <h1><a href="${basePath}">2026 Victorian Election</a></h1>
      <nav class="subheader" aria-label="Pages">${entries.join(' <span aria-hidden="true">•</span> ')}</nav>
    </div>
  </header>`;
}

/**
 * Markup of the footer shared by every page: the data source, that the site is not the VEC's, and
 * the credit.
 */
export function renderFooter(): string {
  return `<footer>
    <span>Source: Victorian Electoral Commission (VEC). This site is not connected to the VEC.</span>
    <span class="footer-divider" aria-hidden="true">|</span>
    <span class="footer-credit">Slopped together by <a href="${REPO_URL}">mctipper</a></span>
  </footer>`;
}
