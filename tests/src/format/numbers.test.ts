import { describe, expect, it } from "vitest";
import { fmt, pct1 } from "#src/format/numbers.ts";

describe("fmt", (): void => {
  it.each([[0, "0"], [999, "999"], [1000, "1 000"], [1_243_938, "1 243 938"]])("writes %d as %s", (votes: number, text: string): void => {
    expect(fmt(votes)).toBe(text);
  });
});

describe("pct1", (): void => {
  it("gives a share to one decimal place", (): void => {
    expect(pct1(1, 3)).toBe("33.3%");
    expect(pct1(2, 3)).toBe("66.7%");
    expect(pct1(5, 5)).toBe("100.0%");
  });

  it("reads a zero total as nothing", (): void => {
    expect(pct1(3, 0)).toBe("0.0%");
  });
});
