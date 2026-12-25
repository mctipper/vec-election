/// <reference types="vitest/config" />
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { PAGES, pageFile, type Page } from "#src/frame/pages.ts";
import { pageFrame } from "#vite/page-frame-plugin.ts";

const REPO_ROOT = import.meta.dirname;
// Each page's HTML sits beside its code, so the source folder is what is served.
const SITE_ROOT = resolve(REPO_ROOT, "src");

export default defineConfig({
  root: SITE_ROOT,
  // GitHub Pages serves the site under the repo name.
  base: "/vec-election/",
  // Separate pages, not a single-page app: an unknown path should be a 404, not the landing page.
  appType: "mpa",
  // Absolute, as Vite would otherwise look for both folders under src/.
  publicDir: resolve(REPO_ROOT, "public"),
  plugins: [pageFrame()],
  // Without this Vitest takes the Vite root, src/, and finds no tests.
  test: { root: REPO_ROOT },
  build: {
    outDir: resolve(REPO_ROOT, "dist"),
    // Vite only empties a folder outside its root when told to.
    emptyOutDir: true,
    rolldownOptions: {
      input: Object.fromEntries(
        PAGES.map((page: Page): [string, string] => [page.id, resolve(SITE_ROOT, pageFile(page))]),
      ),
    },
  },
});
