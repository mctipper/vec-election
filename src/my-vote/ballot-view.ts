/**
 * The paper: its candidates, their squares and the buttons at its foot, and what they tell keyboard
 * and screen reader users. Holds no numbers of its own: it shows what it is given.
 */
import type { Candidate, Electorate } from "#src/election/types.ts";
import { numberOf, isComplete, type BallotState } from "#src/my-vote/ballot-state.ts";
import { progressText, squareLabel } from "#src/my-vote/ballot-text.ts";
import { finishDrawing, pencilNumber } from "#src/my-vote/pencil-digits.ts";

export interface BallotViewElements {
  /** Stands in for the candidates while no electorate is chosen. */
  readonly prompt: HTMLElement;
  /** Everything that needs an electorate: the instruction, candidates and foot. Starts hidden. */
  readonly filled: HTMLElement;
  /** The highest number, in the instruction. */
  readonly total: HTMLElement;
  /** Starts empty. */
  readonly list: HTMLOListElement;
  /** A polite live region. */
  readonly status: HTMLElement;
  readonly undo: HTMLButtonElement;
  readonly reset: HTMLButtonElement;
  readonly vote: HTMLButtonElement;
}

/** What the visitor asks of the ballot. Each must call `show` for any change it makes. */
export interface BallotActions {
  readonly onPlace: (name: string) => void;
  readonly onUndo: () => void;
  readonly onReset: () => void;
  /** Only ever called with every square numbered. */
  readonly onVote: () => void;
}

export interface BallotView {
  /** Lays out an electorate's candidates with empty squares, replacing any others. */
  open(electorate: Electorate): void;
  /** Brings squares, status and buttons in line; only the square named `fresh` is drawn stroke by stroke. */
  show(state: BallotState, fresh?: string): void;
  /** Takes the candidates away, leaving the paper as before any electorate was chosen. */
  close(): void;
}

/** One candidate's row and what is needed to keep its square up to date. */
interface Row {
  readonly candidate: Candidate;
  readonly square: HTMLButtonElement;
}

/**
 * Wires the squares, the buttons and Backspace, which undoes while the ballot can be seen, except
 * when typing in a text box.
 *
 * Invariant: keyboard focus is never left on a button that has disabled itself; it moves to the
 * first square.
 */
export function mountBallotView(elements: BallotViewElements, actions: BallotActions): BallotView {
  const { prompt, filled, total, list, status, undo, reset, vote } = elements;
  let rows: readonly Row[] = [];

  /** A candidate as printed: the square, then the name over the party. */
  const rowItem = ({ candidate, square }: Row): HTMLLIElement => {
    const item = document.createElement("li");
    const who = document.createElement("span");
    const name = document.createElement("b");
    const party = document.createElement("small");
    name.textContent = candidate.name;
    party.textContent = candidate.party;
    who.append(name, party);
    item.append(square, who);
    return item;
  };

  /** An empty square. Pressing it asks for the next number. */
  const emptySquare = ({ name }: Candidate): HTMLButtonElement => {
    const square = document.createElement("button");
    square.type = "button";
    square.className = "square";
    square.addEventListener("click", (): void => actions.onPlace(name));
    return square;
  };

  /** Draws, redraws or rubs out one square. An unchanged number is left alone, mid-stroke or not. */
  const fill = ({ candidate, square }: Row, number: number | null, draw: boolean): void => {
    square.setAttribute("aria-label", squareLabel(candidate.name, candidate.party, number));
    // Only a numbered square has the attribute, which the style sheet relies on.
    const written = number === null ? undefined : String(number);
    if (square.dataset["number"] === written) return;
    if (written === undefined) delete square.dataset["number"];
    else square.dataset["number"] = written;
    square.replaceChildren(...(number === null ? [] : [pencilNumber(number, draw)]));
  };

  undo.addEventListener("click", actions.onUndo);
  reset.addEventListener("click", actions.onReset);
  vote.addEventListener("click", (): void => {
    // The paper is about to be hidden, and must come back as it was, with nothing redrawn.
    finishDrawing(list);
    actions.onVote();
  });
  document.addEventListener("keydown", (event: KeyboardEvent): void => {
    if (event.key !== "Backspace" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement || filled.closest("[hidden]")) return;
    event.preventDefault();
    actions.onUndo();
  });

  return {
    open(electorate: Electorate): void {
      rows = electorate.candidates.map((candidate: Candidate): Row => ({ candidate, square: emptySquare(candidate) }));
      list.replaceChildren(...rows.map(rowItem));
      total.textContent = String(rows.length);
      prompt.hidden = true;
      filled.hidden = false;
    },
    show(state: BallotState, fresh?: string): void {
      for (const row of rows) {
        fill(row, numberOf(state, row.candidate.name), row.candidate.name === fresh);
      }
      const progress = progressText(state.numbered.length, rows.length);
      // Only a change is written, so that nothing is announced twice.
      if (status.textContent !== progress) status.textContent = progress;

      // Noted before disabling anything, as a browser may drop focus as soon as it does.
      const held = [undo, reset, vote].find((button: HTMLButtonElement): boolean => button === document.activeElement);
      undo.disabled = reset.disabled = state.numbered.length === 0;
      vote.disabled = !isComplete(state);
      if (held?.disabled) rows[0]?.square.focus();
    },
    close(): void {
      rows = [];
      list.replaceChildren();
      total.textContent = "";
      status.textContent = "";
      filled.hidden = true;
      prompt.hidden = false;
    },
  };
}
