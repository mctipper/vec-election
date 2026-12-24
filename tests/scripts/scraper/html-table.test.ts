import { describe, expect, it } from "vitest";
import { cellText, parseCount, parseHtmlRows } from "#scripts/scraper/html-table.ts";

describe("parseHtmlRows", (): void => {
  it("returns the inner HTML of header and data cells, row by row", (): void => {
    const html = `<table><tr class="x"><th scope="col">A</th><th><b>B</b></th></tr>\n<TR>\n<TD>1</TD></TR></table>`;
    expect(parseHtmlRows(html)).toEqual([["A", "<b>B</b>"], ["1"]]);
  });

  it("drops rows without cells and finds nothing outside a table", (): void => {
    expect(parseHtmlRows("<tr></tr><p>none</p>")).toEqual([]);
  });
});

describe("cellText", (): void => {
  it("strips markup and collapses whitespace", (): void => {
    expect(cellText("\n <span>Animal  Justice</span>\n\tParty ")).toBe("Animal Justice Party");
  });

  it.each([
    ["O&#39;BRIEN", "O'BRIEN"],
    ["O&amp;#39;BRIEN", "O'BRIEN"],
    ["Shooters &amp; Fishers", "Shooters & Fishers"],
    ["&quot;Al&quot; &apos;Bo&apos;", "\"Al\" 'Bo'"],
    ["Victoria &#8211; Crime", "Victoria – Crime"],
  ])("decodes %s", (html: string, text: string): void => {
    expect(cellText(html)).toBe(text);
  });
});

describe("parseCount", (): void => {
  it.each([["0", 0], ["987", 987], ["1,234,567", 1_234_567]])("reads %s", (text: string, count: number): void => {
    expect(parseCount(text)).toBe(count);
  });

  it.each(["", "Excluded", "12abc", "1.5", "1 234"])("gives NaN for %j, which validation rejects", (text: string): void => {
    expect(parseCount(text)).toBeNaN();
  });
});
