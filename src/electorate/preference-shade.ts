/** The lighter shade that marks votes which arrived as preferences, in bars and in the key. */
import { tintHex } from "#src/format/colour.ts";

/** Halfway to white: clearly different from the solid colour, and still recognisably the party's. */
export function preferenceShade(colour: string): string {
  return tintHex(colour, 0.5);
}
