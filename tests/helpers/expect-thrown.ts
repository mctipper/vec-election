/** Catches the error a test expects, so its type and its details can both be checked. */
import { expect } from "vitest";

/**
 * Runs `act` and returns what it threw, narrowed to `type`.
 * Fails the test if nothing was thrown or if it was of another type.
 */
export function thrownBy<T extends Error>(act: () => unknown, type: abstract new (...args: never[]) => T): T {
  try {
    act();
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(type);
    if (error instanceof type) return error;
  }
  return expect.fail(`expected ${type.name} to be thrown`);
}
