/** The URL's query string, which makes what a page shows shareable. */

/** The parameter's value, or null when the URL does not have it. */
export function readParam(name: string): string | null {
  return new URLSearchParams(location.search).get(name);
}

/**
 * Sets one parameter in the address bar, keeping the others and the fragment.
 *
 * Replaces the history entry, so Back leaves the page rather than stepping through selections.
 */
export function replaceParam(name: string, value: string): void {
  const url = new URL(location.href);
  url.searchParams.set(name, value);
  history.replaceState(history.state, "", url);
}
