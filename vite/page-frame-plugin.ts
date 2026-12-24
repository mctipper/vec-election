import { basename } from "node:path";
import type { IndexHtmlTransformContext, Plugin, ResolvedConfig } from "vite";
import { renderFooter, renderHeader } from "#src/frame/frame-html.ts";
import { PAGES, type Page } from "#src/frame/pages.ts";

const HEADER_SLOT = "<!-- frame:header -->";
const FOOTER_SLOT = "<!-- frame:footer -->";

/**
 * Writes the shared header and footer into each page, in development and in the build.
 *
 * Done at build time so the frame is in the served HTML: no layout shift, and no script needed
 * to navigate. Throws for an unlisted page or a missing slot, rather than publishing a bare page.
 */
export function pageFrame(): Plugin {
  let basePath = "/";
  return {
    name: "vec-election:page-frame",
    configResolved(config: ResolvedConfig): void {
      basePath = config.base;
    },
    transformIndexHtml: {
      // After Vite's own URL rewriting, so the base path is not applied to the links twice.
      order: "post",
      handler(html: string, context: IndexHtmlTransformContext): string {
        const file = basename(context.filename);
        const page = PAGES.find((candidate: Page): boolean => candidate.file === file);
        if (!page) {
          throw new Error(`Page frame: ${file} is not listed in PAGES`);
        }
        for (const slot of [HEADER_SLOT, FOOTER_SLOT]) {
          if (!html.includes(slot)) {
            throw new Error(`Page frame: ${file} has no ${slot} slot`);
          }
        }
        return html
          .replace(HEADER_SLOT, renderHeader(page, basePath))
          .replace(FOOTER_SLOT, renderFooter());
      },
    },
  };
}
