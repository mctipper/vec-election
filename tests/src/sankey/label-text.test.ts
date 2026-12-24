import { describe, expect, it } from "vitest";
import { labelText } from "#src/sankey/label-text.ts";

describe("labelText", (): void => {
  it("swaps the characters ECharts reads as markup", (): void => {
    expect(labelText("{b|Cook}")).toBe("｛b｜Cook｝");
  });

  it("flattens line breaks", (): void => {
    expect(labelText("Cook\r\n\nLIB")).toBe("Cook LIB");
  });

  it("leaves ordinary names alone", (): void => {
    expect(labelText("O'Brien (LIB)")).toBe("O'Brien (LIB)");
  });
});
