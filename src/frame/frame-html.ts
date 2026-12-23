import { ELECTORATE_PAGE, STATEWIDE_PAGE, type Page } from "#src/frame/pages.ts";

const REPO_URL = "https://github.com/mctipper/vec-election";

/**
 * Markup of the header for one page, including the link to the other page.
 *
 * `basePath` must end in a slash. The landing page is linked as the bare base path,
 * so visitors are not shown `index.html`. Inputs are trusted constants and are not escaped.
 */
export function renderHeader(page: Page, basePath: string): string {
  const other = page.id === STATEWIDE_PAGE.id ? ELECTORATE_PAGE : STATEWIDE_PAGE;
  const href = other.id === STATEWIDE_PAGE.id ? basePath : `${basePath}${other.file}`;
  return `<header>
    <div class="header-inner">
      <h1>2026 Victorian Election</h1>
      <p class="subheader">${page.name} <span aria-hidden="true">•</span> <a href="${href}">${other.linkLabel}</a></p>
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
