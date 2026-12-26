/** Makes the page deaf to clicks and keys for a while, without stopping the browser's own shortcuts. */

export interface InputBlock {
  /** Lets the page be focused and read again, while clicks and keys stay ignored. Safe to repeat. */
  releasePage(): void;
  /** Lets clicks and keys through again. */
  lift(): void;
}

// `mousedown` too, as pressing on a link or button takes the focus before any click; `auxclick` opens links.
const EVENTS = ["mousedown", "click", "auxclick", "keydown", "keypress", "keyup"] as const;
// Function keys, such as the one that reloads the page.
const BROWSER_KEY = /^F\d+$/;

/**
 * Makes `parts` inert and swallows every click and key before anything on the page hears it.
 * The block stays until `lift` is called.
 */
export function blockInput(parts: readonly HTMLElement[]): InputBlock {
  // Only what was not already inert is given back.
  let held = parts.filter((part: HTMLElement): boolean => !part.inert);
  for (const part of held) part.inert = true;

  /** Stops an event dead, unless it is a shortcut the browser should still get. */
  const swallow = (event: Event): void => {
    if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey || event.altKey || BROWSER_KEY.test(event.key))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  // Capturing on the window, so as to come before every other listener.
  for (const type of EVENTS) window.addEventListener(type, swallow, true);

  return {
    releasePage(): void {
      for (const part of held) part.inert = false;
      held = [];
    },
    lift(): void {
      for (const type of EVENTS) window.removeEventListener(type, swallow, true);
    },
  };
}
