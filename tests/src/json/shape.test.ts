import { describe, expect, it } from "vitest";
import { readCount, readList, readRecord, readText } from "#src/json/shape.ts";
import { thrownBy } from "#tests/helpers/expect-thrown.ts";

/** Stands in for a caller's own error. */
class ShapeFailure extends Error {}

/** The caller's `fail`, raising the stand-in error. */
const fail = (detail: string): never => {
  throw new ShapeFailure(detail);
};

/** The message the reader raised through the caller's `fail`. */
const reasonFor = (act: () => unknown): string => thrownBy(act, ShapeFailure).message;

describe("readRecord", (): void => {
  it("returns a plain object", (): void => {
    expect(readRecord({ a: 1 }, "x", fail)).toEqual({ a: 1 });
  });

  it.each([null, [], "text", 3, undefined])("rejects %j", (value: unknown): void => {
    expect(reasonFor((): unknown => readRecord(value, "x", fail))).toBe("x must be an object");
  });
});

describe("readList", (): void => {
  it("reads each item, telling the reader where it sits", (): void => {
    expect(readList(["a", "b"], "x", fail, (item: unknown, at: string): string => `${at}=${String(item)}`)).toEqual(["x[0]=a", "x[1]=b"]);
  });

  it.each([null, {}, "ab"])("rejects %j", (value: unknown): void => {
    expect(reasonFor((): unknown => readList(value, "x", fail, (item: unknown): unknown => item))).toBe("x must be an array");
  });
});

describe("readText", (): void => {
  it("returns the text unaltered", (): void => {
    expect(readText(" Liberal ", "x", fail)).toBe(" Liberal ");
  });

  it.each(["", "   ", 1, null])("rejects %j", (value: unknown): void => {
    expect(reasonFor((): unknown => readText(value, "x", fail))).toBe("x must be a non-empty string");
  });
});

describe("readCount", (): void => {
  it.each([0, 1, 52_004])("accepts %d", (value: number): void => {
    expect(readCount(value, "x", fail)).toBe(value);
  });

  it.each([-1, 0.5, Number.NaN, Infinity, 2 ** 53, "1", null])("rejects %s", (value: unknown): void => {
    expect(reasonFor((): unknown => readCount(value, "x", fail))).toBe("x must be a non-negative whole number");
  });
});
