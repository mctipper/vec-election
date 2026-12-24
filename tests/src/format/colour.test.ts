import { describe, expect, it } from "vitest";
import { inkOn, tintHex } from "#src/format/colour.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

describe("tintHex", (): void => {
  it.each([
    ["#000000", 0.5, "#808080"],
    ["#1E64B7", 0.5, "#8fb2db"],
    ["#1E64B7", 0, "#1e64b7"],
    ["#1E64B7", 1, "#ffffff"],
  ])("mixes %s with white at %d", (hex: string, ratio: number, result: string): void => {
    expect(tintHex(hex, ratio)).toBe(result);
  });
});

describe("inkOn", (): void => {
  it.each([
    ["#000000", "#ffffff"],
    ["#ffffff", "#000000"],
    ["#D22730", "#ffffff"],
    ["#FF8800", "#000000"],
  ])("writes on %s in %s", (hex: string, ink: string): void => {
    expect(inkOn(hex)).toBe(ink);
  });
});

describe("colour format", (): void => {
  it.each(["#fff", "1E64B7", "red", "#GG0000", "#1234567", ""])("is required to be #RRGGBB, not %j", (hex: string): void => {
    for (const act of [(): string => tintHex(hex, 0.5), (): string => inkOn(hex)]) {
      expect(thrownBy(act, Error).message).toBe(`Not a #RRGGBB colour: "${hex}"`);
    }
  });
});
