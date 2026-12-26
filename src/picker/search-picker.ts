/**
 * A dropdown that can be searched, following the combobox pattern.
 * Hand-built as browsers' own datalists behave differently on phones.
 */

export interface PickerOption {
  readonly value: string;
  /** Shown in the list and the input, and searched. */
  readonly label: string;
}

export interface SearchPickerSettings {
  /** Has `role="combobox"` and controls `list`. */
  readonly input: HTMLInputElement;
  /** Has `role="listbox"`, an id, and starts hidden. */
  readonly list: HTMLUListElement;
  readonly options: readonly PickerOption[];
  /** The initial choice, which must be the value of one of the options, or null for none. */
  readonly value: string | null;
  /** Runs only when the choice changes. */
  readonly onPick: (value: string) => void;
}

export interface SearchPicker {
  /** Goes back to nothing chosen, as before the first choice. `onPick` does not run. */
  clear(): void;
}

/**
 * Turns an input and an empty list into a searchable dropdown. Search matches any part of a label.
 *
 * Invariant: when closed, the input shows the current choice, or nothing (leaving any placeholder)
 * until there is one; an unfinished search is dropped.
 * Side effects: fills the list, sets the input's text and listens on both elements.
 * Throws if `value` is neither null nor one of the options.
 */
export function mountSearchPicker({ input, list, options, value, onPick }: SearchPickerSettings): SearchPicker {
  const initial = options.find((option: PickerOption): boolean => option.value === value);
  if (value !== null && !initial) throw new Error(`Search picker: "${value}" is not one of the options`);
  let current: PickerOption | null = initial ?? null;
  let shown: readonly PickerOption[] = [];
  let active = -1;

  /** Highlights one result and keeps it in view; an index with no result highlights nothing. */
  const highlight = (index: number): void => {
    active = index;
    const target = shown[index] ? list.children[index] : undefined;
    for (const item of list.children) item.setAttribute("aria-selected", String(item === target));
    if (target) {
      input.setAttribute("aria-activedescendant", target.id);
      target.scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  };

  /** One row of the list. */
  const row = (text: string, index: number): HTMLLIElement => {
    const item = document.createElement("li");
    item.id = `${list.id}-${index}`;
    item.role = "option";
    item.textContent = text;
    return item;
  };

  /** The row standing in for an empty result, which cannot be chosen. */
  const noMatches = (): HTMLLIElement => {
    const item = row("No matches", 0);
    item.className = "empty";
    item.setAttribute("aria-disabled", "true");
    return item;
  };

  /** Shows the options containing the search text anywhere in their label. */
  const open = (query: string): void => {
    const text = query.trim().toLowerCase();
    shown = options.filter((option: PickerOption): boolean => option.label.toLowerCase().includes(text));
    list.replaceChildren(
      ...(shown.length > 0
        ? shown.map((option: PickerOption, i: number): HTMLLIElement => row(option.label, i))
        : [noMatches()]),
    );
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    // A search starts at its first result; browsing starts at the current choice.
    // With no choice yet, browsing highlights nothing, so Enter cannot choose by accident.
    highlight(text ? 0 : shown.findIndex((option: PickerOption): boolean => option === current));
  };

  /** Hides the list and drops any unfinished search. */
  const close = (): void => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    input.value = current?.label ?? "";
  };

  /** Opens the whole list. Selecting the text means typing replaces the current name straight away. */
  const browse = (): void => {
    open("");
    input.select();
  };

  /** Closes on `option`, or on the current choice when there is none. */
  const pick = (option: PickerOption | undefined): void => {
    const changed = option !== undefined && option !== current;
    if (option) current = option;
    close();
    input.blur(); // also puts a phone's keyboard away
    if (changed) onPick(option.value);
  };

  input.addEventListener("focus", browse);
  input.addEventListener("click", (): void => {
    if (list.hidden) browse();
  });
  input.addEventListener("input", (): void => open(input.value));
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      close();
      input.blur();
      return;
    }
    if (event.key === "Enter") {
      if (!list.hidden) pick(shown[active]);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault(); // the arrows would otherwise move the text cursor
    if (list.hidden) {
      open("");
    } else if (shown.length > 0) {
      const step = event.key === "ArrowDown" ? 1 : -1;
      highlight(Math.min(shown.length - 1, Math.max(0, active + step)));
    }
  });
  // Without this, pressing an option blurs the input and closes the list before the click lands.
  list.addEventListener("mousedown", (event: MouseEvent): void => event.preventDefault());
  list.addEventListener("click", (event: MouseEvent): void => {
    const item = event.target instanceof Element ? event.target.closest("li") : null;
    const option = item ? shown[[...list.children].indexOf(item)] : undefined;
    if (option) pick(option);
  });
  close();

  return {
    clear(): void {
      current = null;
      // Emptied too, so that nothing of the last search is left in the page.
      shown = [];
      active = -1;
      list.replaceChildren();
      close();
    },
  };
}
