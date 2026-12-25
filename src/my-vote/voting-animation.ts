/**
 * What stands between pressing Vote! and the result: the paper is posted in a box, then the result
 * fades in. It is decoration, so whatever goes wrong with it, the result is still shown and nothing
 * of it is left behind. Only abandoning it, as the visitor leaves, shows no result.
 * Styled by `voting-animation.css`.
 */
import { foldedCopy, type FoldedCopy } from "#src/my-vote/folded-copy.ts";
import { blockInput, type InputBlock } from "#src/my-vote/input-block.ts";
import { watchForInterruption, type Interruption } from "#src/my-vote/interruption.ts";
import { postBallot } from "#src/my-vote/post-ballot.ts";

export interface VotingAnimationElements {
  /** Everything the ballot shows, hidden from sight while the copy of its paper is posted. */
  readonly ballot: HTMLElement;
  /** The part that is folded and posted. */
  readonly paper: HTMLElement;
  /** What `reveal` shows. Its vote path is held back until it has faded in. */
  readonly result: HTMLElement;
}

export interface VotingAnimation {
  /**
   * Posts the ballot, calls `reveal` exactly once unless abandoned first, then fades the result in.
   * With reduced motion, or in a tab that cannot be seen, `reveal` is called at once.
   *
   * Clicks and keys are ignored until it has finished, and so is another call.
   */
  play(reveal: () => void): void;
  /**
   * Ends any performance before returning: nothing of it is left, clicks and keys are heard again
   * and its `reveal` is never called. Does nothing when none is playing.
   */
  abandon(): void;
}

// Well over the length of the animation: past this, something has stalled.
const LIMIT_MS = 5000;
const ARRIVAL_MS = 400;
const HELD_CLASS = "held";
const ARRIVING_CLASS = "arriving";

/** Readies the animation. Touches nothing until it is played. */
export function mountVotingAnimation(elements: VotingAnimationElements): VotingAnimation {
  // Set only while a performance is under way.
  let playing: AbortController | null = null;

  return {
    play(reveal: () => void): void {
      if (playing) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) {
        reveal();
        return;
      }
      const current = new AbortController();
      playing = current;
      void perform(elements, reveal, current.signal).finally((): void => {
        // An abandoned one finishes late, when another may have taken its place.
        if (playing === current) playing = null;
      });
    },
    abandon(): void {
      playing?.abort();
      playing = null;
    },
  };
}

/** One performance, from the lifting of the paper to the result standing still. */
async function perform(
  { ballot, paper, result }: VotingAnimationElements,
  reveal: () => void,
  abandoned: AbortSignal,
): Promise<void> {
  let interruption: Interruption | null = null;
  let block: InputBlock | null = null;
  let copy: FoldedCopy | null = null;
  let arrival: Animation | null = null;

  /** Takes away everything the performance has put in place. Safe to repeat. */
  const tearDown = (): void => {
    copy?.layer.remove();
    ballot.classList.remove(HELD_CLASS);
    arrival?.cancel();
    result.classList.remove(ARRIVING_CLASS);
    block?.releasePage();
    block?.lift();
    interruption?.stop();
  };
  // At once, not when the awaits below return: the page may be frozen as it stands before then.
  abandoned.addEventListener("abort", (): void => {
    interruption?.interrupt();
    tearDown();
  });

  try {
    try {
      interruption = watchForInterruption(LIMIT_MS);
      // Measured before anything else can move it.
      const place = paper.getBoundingClientRect();
      copy = foldedCopy(paper, place);
      block = blockInput([...document.body.children].filter((part: Element): part is HTMLElement => part instanceof HTMLElement));
      document.body.append(copy.layer);
      ballot.classList.add(HELD_CLASS);
      await Promise.race([postBallot(copy, place), interruption.happened]);
    } catch (failure) {
      // Reported, not thrown: the visitor is still owed the result.
      console.warn("The voting animation failed", failure);
    }

    // The visitor has left, taking the ballot with them: there is no result to show.
    if (abandoned.aborted) return;

    // Cleared away first, as nothing inert can take the focus that `reveal` moves.
    copy?.layer.remove();
    ballot.classList.remove(HELD_CLASS);
    block?.releasePage();
    const fading = interruption !== null && !interruption.occurred;
    if (fading) result.classList.add(ARRIVING_CLASS);
    reveal();

    if (interruption && fading) {
      try {
        arrival = result.animate(
          [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }],
          { duration: ARRIVAL_MS, easing: "ease-out", fill: "backwards" },
        );
        await Promise.race([arrival.finished, interruption.happened]);
      } catch (failure) {
        console.warn("The result could not be faded in", failure);
      }
    }
  } finally {
    // Again, in case `reveal` or something before it threw.
    tearDown();
  }
}
