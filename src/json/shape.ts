/**
 * Narrowing readers for parsed JSON, shared by everything that accepts untrusted data.
 *
 * Each reader takes the caller's own `fail`, so a bad value surfaces as that domain's error.
 */

/** Raises the caller's error for a value of the wrong shape; never returns. */
export type Fail = (detail: string) => never;

/** A JSON object whose properties have not been checked yet. */
export type UnknownRecord = Readonly<Record<string, unknown>>;

/** Narrows to a plain object; arrays and null are rejected. `at` locates the value in errors. */
export function readRecord(value: unknown, at: string, fail: Fail): UnknownRecord {
  if (!isRecord(value)) return fail(`${at} must be an object`);
  return value;
}

/** Reads every item of an array through `readItem`, telling it where each one sits. */
export function readList<T>(value: unknown, at: string, fail: Fail, readItem: (item: unknown, at: string) => T): T[] {
  if (!isList(value)) return fail(`${at} must be an array`);
  return value.map((item: unknown, index: number): T => readItem(item, `${at}[${index}]`));
}

/** Reads a string with visible content, as no name or label in the data may be blank. */
export function readText(value: unknown, at: string, fail: Fail): string {
  if (typeof value !== "string" || value.trim() === "") return fail(`${at} must be a non-empty string`);
  return value;
}

/** Reads a vote count or ordinal: a whole number, never negative. Rejects `NaN` from a misread cell. */
export function readCount(value: unknown, at: string, fail: Fail): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(`${at} must be a non-negative whole number`);
  }
  return value;
}

/** Guards object access, so later property reads stay `unknown`. */
function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Used instead of `Array.isArray` alone, which would narrow `unknown` to `any[]`. */
function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}
