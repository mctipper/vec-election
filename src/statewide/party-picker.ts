/** The party dropdown. A native select, so keyboard and touch behaviour come with it. */
import type { PartyDictionary } from "#src/party/types.ts";
import type { PartyChoices } from "#src/statewide/party-choices.ts";

/**
 * Replaces the options with the choices, minor parties under their own heading, and selects
 * `selected`, which must be one of them, or null to ask for a choice. Throws for a key the dictionary
 * does not list.
 */
export function fillPartyPicker(
  select: HTMLSelectElement,
  choices: PartyChoices,
  dictionary: PartyDictionary,
  selected: string | null,
): void {
  /** One entry, named in full with its code. */
  const option = (key: string): HTMLOptionElement => new Option(`${dictionary.unitInfo(key).name} (${key})`, key);

  select.replaceChildren(...choices.groups.map(option));
  if (choices.minors.length > 0) {
    const heading = document.createElement("optgroup");
    heading.label = "Other Parties (OTH)";
    heading.append(...choices.minors.map(option));
    select.append(heading);
  }
  if (selected === null) select.prepend(placeholder());
  select.value = selected ?? "";
}

/** Fills the closed dropdown until a party is chosen. Hidden from the list, and cannot be chosen again. */
function placeholder(): HTMLOptionElement {
  const option = new Option("Choose a party", "");
  option.disabled = true;
  option.hidden = true;
  return option;
}
