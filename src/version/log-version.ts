import { version } from "#package.json";

/**
 * Writes the site's version to the browser console, so a deployed page can be matched to its release.
 *
 * The version is fixed at build time from `package.json`, the only place it is recorded.
 */
export function logVersion(): void {
  console.log(`vec-election v${version}`);
}
