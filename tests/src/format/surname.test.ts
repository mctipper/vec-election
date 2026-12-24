import { describe, expect, it } from "vitest";
import { surname } from "#src/format/surname.ts";

describe("surname", (): void => {
  it.each([
    ["COOK, Andrew", "Cook"],
    ["MATTHEWS-WARD, Kathleen", "Matthews-Ward"],
    ["O'BRIEN, Sam", "O'Brien"],
    ["O’BRIEN, Sam", "O’Brien"],
    ["AL KATRANJI, Hamza", "Al Katranji"],
    ["ÉLAN, Zoé", "Élan"],
    ["McKEEMAN, Lachie", "Mckeeman"], // accepted by the spec, as the VEC publishes capitals
    ["PRINCE", "Prince"],
  ])("shortens %s to %s", (name: string, short: string): void => {
    expect(surname(name)).toBe(short);
  });
});
