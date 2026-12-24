import { describe, expect, it } from "vitest";
import { escapeHtml } from "#src/format/escape-html.ts";

describe("escapeHtml", (): void => {
  it("neutralises everything that could open a tag, entity or attribute", (): void => {
    expect(escapeHtml(`<a href="x" id='y'>&amp;</a>`))
      .toBe("&lt;a href=&quot;x&quot; id=&#39;y&#39;&gt;&amp;amp;&lt;/a&gt;");
  });

  it("leaves ordinary names alone", (): void => {
    expect(escapeHtml("Safety Victoria – Violent Crime Prevention")).toBe("Safety Victoria – Violent Crime Prevention");
  });
});
