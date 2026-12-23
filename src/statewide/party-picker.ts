/** The party dropdown. A native select, so keyboard and touch behaviour come with it. */
import type { PartyDictionary } from "#src/party/types.ts";

/**
 * Replaces the options with one per key, in order, and selects `wanted` where it is offered,
 * otherwise `fallback`. Returns the key selected. Throws for a key the dictionary does not list.
 */
export function fillPartyPicker(
  select: HTMLSelectElement,
  keys: readonly string[],
  dictionary: PartyDictionary,
  wanted: string | null,
  fallback: string,
): string {
  select.replaceChildren(...keys.map((key) => new Option(`${dictionary.unitInfo(key).name} (${key})`, key)));
  const selected = wanted !== null && keys.includes(wanted) ? wanted : fallback;
  select.value = selected;
  return selected;
}
