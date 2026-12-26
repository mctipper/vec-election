/** A panel that shows nothing but its dropdown and a prompt until something is chosen. */

export interface ChoicePanelElements {
  /** Starts with the class "unchosen", which hides everything inside marked "chosen". */
  readonly panel: HTMLElement;
  /** Asks for a choice. Starts hidden, so it does not flash up on a link that names one. */
  readonly prompt: HTMLElement;
}

/**
 * Shows the prompt, or what goes with a choice. Call before measuring or drawing anything inside,
 * as hidden elements have no size.
 */
export function showChosen({ panel, prompt }: ChoicePanelElements, chosen: boolean): void {
  panel.classList.toggle("unchosen", !chosen);
  prompt.hidden = chosen;
}
