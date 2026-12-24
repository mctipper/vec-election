/**
 * The buttons and status line for stepping through a count, and what they tell keyboard and
 * screen reader users. Holds no step of its own: it shows what it is given.
 */
import type { StepState } from "#src/electorate/step-state.ts";
import { eliminatedSuffix, stepPosition } from "#src/electorate/step-text.ts";
import { textWidth } from "#src/sankey/measure-text.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

/** What a button asks for. Start and Next both ask for "next". */
export type StepAction = "next" | "previous" | "reset";

export interface StepControlElements {
  /** Holds the buttons and status; its "overview" class drives which of them are displayed. */
  readonly container: HTMLElement;
  readonly previous: HTMLButtonElement;
  readonly start: HTMLButtonElement;
  readonly next: HTMLButtonElement;
  readonly reset: HTMLButtonElement;
  /** The status line: the position, then who went out. */
  readonly status: HTMLElement;
  readonly position: HTMLElement;
  readonly eliminated: HTMLElement;
  /** A polite live region that is never visible. */
  readonly announcement: HTMLElement;
}

export interface StepControls {
  /**
   * Reserves room for the widest status line of an electorate, so nothing after it moves, and
   * silences the last announcement. `excluded` holds who went out in each round, in order.
   */
  prepare(excluded: readonly Standing[]): void;
  /**
   * Sets the buttons and status for a state; `excluded` is who went out in its round, or null in
   * the overview. Call before sizing the chart, as the line can wrap and change the height left.
   */
  show(state: StepState, excluded: Standing | null): void;
}

// Matches the width at which the style sheet swaps the buttons shown.
const PHONE_QUERY = "(max-width: 609px)";

/**
 * Wires the step buttons. `onPress` must call `show` before returning.
 *
 * Invariants: keyboard focus never stays on a button that is hidden or disabled, and each press
 * is announced once. Nothing is announced otherwise, so loading and resizing are silent.
 */
export function mountStepControls(elements: StepControlElements, onPress: (action: StepAction) => void): StepControls {
  const { container, previous, start, next, reset, status, position, eliminated, announcement } = elements;
  const buttons = [previous, start, next, reset];

  /** Whether a button can hold focus: enabled, and not hidden by the style sheet. */
  const usable = (button: HTMLButtonElement): boolean => !button.disabled && button.getClientRects().length > 0;

  /** Moves focus off a button that can no longer hold it, to the next useful one. */
  const keepFocus = (button: HTMLButtonElement): void => {
    if (!usable(button)) [reset.classList.contains("primary") ? reset : start, next].find(usable)?.focus();
  };

  /** Binds one button to its action, then tidies up after the page has redrawn. */
  const bind = (button: HTMLButtonElement, action: StepAction): void => {
    button.addEventListener("click", (): void => {
      onPress(action);
      keepFocus(button);
      announcement.textContent = `${position.textContent}${eliminated.textContent}`;
    });
  };

  bind(previous, "previous");
  bind(start, "next");
  bind(next, "next");
  bind(reset, "reset");

  // The button that last held focus. It is remembered through being hidden, as the browser may drop
  // its focus before or after reporting that the breakpoint has been crossed.
  let held: HTMLButtonElement | null = null;
  container.addEventListener("focusin", ({ target }: FocusEvent): void => {
    held = buttons.find((button: HTMLButtonElement): boolean => button === target) ?? null;
  });
  container.addEventListener("focusout", (): void => {
    // Still usable means the visitor moved on, so there is nothing to restore.
    if (held && usable(held)) held = null;
  });
  matchMedia(PHONE_QUERY).addEventListener("change", (): void => {
    const dropped = document.activeElement === held || document.activeElement === document.body;
    if (held && dropped) keepFocus(held);
  });

  return {
    prepare(excluded: readonly Standing[]): void {
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(status);
      const font = `${fontWeight} ${fontSize} ${fontFamily}`;
      // Measured off-screen, as the line itself is hidden until stepping starts.
      const widths = excluded.map((candidate: Standing, index: number): number =>
        textWidth(`${stepPosition(index + 1, excluded.length)}${eliminatedSuffix(candidate)}`, font));
      status.style.setProperty("--status-width", `${Math.ceil(Math.max(0, ...widths)) + 1}px`);
      announcement.textContent = "";
    },
    show({ step, rounds }: StepState, excluded: Standing | null): void {
      const finished = step >= rounds;
      container.classList.toggle("overview", step === 0);
      previous.disabled = step === 0;
      start.disabled = rounds === 0;
      next.disabled = finished;
      reset.disabled = step === 0;
      // The blue button is always the next useful thing to press.
      next.classList.toggle("primary", !finished);
      reset.classList.toggle("primary", finished);
      position.textContent = stepPosition(step, rounds);
      eliminated.textContent = excluded ? eliminatedSuffix(excluded) : "";
    },
  };
}
