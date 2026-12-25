/**
 * The result panel: who the vote counted for, the path that led there and the ways back to the
 * ballot. Works nothing out, showing only what the vote path's wording says.
 */
import { voteSummary, votePathRows, type VoteSummary } from "#src/my-vote/vote-path-text.ts";
import { drawVotePath } from "#src/my-vote/vote-path-view.ts";
import type { VotePath } from "#src/vote-model/vote-path.ts";

export interface ResultViewElements {
  readonly headline: HTMLElement;
  readonly firstChoice: HTMLElement;
  /** Hidden when the count reached every number. */
  readonly neverNeeded: HTMLElement;
  /** The list the vote path is drawn in. */
  readonly path: HTMLOListElement;
  readonly change: HTMLButtonElement;
  readonly startAgain: HTMLButtonElement;
}

export interface ResultActions {
  /** Back to the ballot as it was filled in. */
  readonly onChange: () => void;
  /** Back to a blank ballot for the same electorate. */
  readonly onStartAgain: () => void;
}

export interface ResultView {
  /**
   * Writes the result of one ballot. Showing the panel is left to the caller, and the path starts
   * drawing only then.
   */
  show(path: VotePath): void;
  /** Rubs out the last result, so that nothing of it is left in the page. */
  clear(): void;
}

/** Wires the panel's buttons. */
export function mountResultView(elements: ResultViewElements, actions: ResultActions): ResultView {
  const { headline, firstChoice, neverNeeded, path: list, change, startAgain } = elements;
  change.addEventListener("click", actions.onChange);
  startAgain.addEventListener("click", actions.onStartAgain);

  return {
    show(path: VotePath): void {
      const summary: VoteSummary = voteSummary(path);
      headline.textContent = summary.headline;
      firstChoice.textContent = summary.firstChoice;
      neverNeeded.textContent = summary.neverNeeded;
      neverNeeded.hidden = summary.neverNeeded === null;
      drawVotePath(list, votePathRows(path));
    },
    clear(): void {
      for (const line of [headline, firstChoice, neverNeeded]) line.textContent = "";
      list.replaceChildren();
    },
  };
}
