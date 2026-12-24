import { resolve } from "node:path";
import { defineConfig } from "vite";
import { PAGES, type Page } from "#src/frame/pages.ts";
import { pageFrame } from "#vite/page-frame-plugin.ts";

export default defineConfig({
  // GitHub Pages serves the site under the repo name.
  base: "/vec-election/",
  // Separate pages, not a single-page app: an unknown path should be a 404, not the landing page.
  appType: "mpa",
  plugins: [pageFrame()],
  build: {
    rolldownOptions: {
      input: Object.fromEntries(
        PAGES.map((page: Page): [string, string] => [page.id, resolve(import.meta.dirname, page.file)]),
      ),
    },
  },
});
