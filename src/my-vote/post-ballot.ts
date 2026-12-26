/**
 * The movements of posting a ballot: the copy of the paper lifts to the middle of the window, folds
 * in half and drops into the box, and then both fade. Everything it moves is in the copy's layer.
 */
import { ballotBox } from "#src/my-vote/ballot-box.ts";
import type { FoldedCopy } from "#src/my-vote/folded-copy.ts";

// The steps follow one another; with the result's fade, about two and a half seconds in all.
const LIFT_MS = 250;
const FOLD_MS = 650;
const CARRY_MS = 450;
const DROP_MS = 400;
const FADE_MS = 300;
const FADE_DELAY_MS = 100;
const BOX_MS = 350;

/**
 * Resolves once nothing shows. `place` is where the paper stood in the window. The layer must be in
 * the document, as it is measured. Rejects if one of its animations is cancelled.
 */
export async function postBallot({ layer, clip, carry, flap }: FoldedCopy, place: DOMRect): Promise<void> {
  // The layer's size, not the window's, which would count a scrollbar.
  const { clientWidth: width, clientHeight: height } = layer;
  const { left, top, width: paperWidth, height: paperHeight } = place;

  // Narrow or short, the box still fits below the slot, which sits just under the middle.
  const box = ballotBox(Math.min(280, width * 0.62, height * 0.6), { x: width / 2, y: height * 0.56 });
  layer.prepend(box.element);
  clip.style.perspectiveOrigin = `${width / 2}px ${height / 2}px`;

  /** A position for the copy: its top left corner, then its size against the original. */
  const at = (x: number, y: number, scale: number): string => `translate(${x}px, ${y}px) scale(${scale})`;
  const fit = Math.min(1, (height * 0.82) / paperHeight);
  const lifted = at((width - paperWidth * fit) / 2, (height - paperHeight * fit) / 2, fit);
  const small = box.slotWidth / paperWidth;
  const smallX = (width - paperWidth * small) / 2;
  // Folded, only the lower half is left, so what shows starts half a sheet below the copy's top.
  const above = at(smallX, box.slotY - paperHeight * small - 14, small);
  const inside = at(smallX, box.slotY - (paperHeight / 2) * small + 2, small);

  await move(carry, [{ transform: at(left, top, 1) }, { transform: lifted }], LIFT_MS);
  // Not waited for: the box arrives behind the paper while it folds. Only teardown can cancel it.
  void move(box.element, [{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], BOX_MS, { delay: BOX_MS }).catch((): void => {});
  await move(flap, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }], FOLD_MS);
  await move(carry, [{ transform: lifted }, { transform: above }], CARRY_MS);
  // From here, whatever passes the slot is out of sight, as if inside.
  clip.style.height = `${box.slotY}px`;
  clip.classList.add("at-slot");
  await move(carry, [{ transform: above }, { transform: inside }], DROP_MS, { easing: "ease-in" });
  await move(layer, [{ opacity: 1 }, { opacity: 0 }], FADE_MS, { delay: FADE_DELAY_MS });
}

/** Animates one element, which stays as the last frame leaves it. */
function move(
  element: Element,
  frames: Keyframe[],
  duration: number,
  options: KeyframeAnimationOptions = {},
): Promise<unknown> {
  const animation = element.animate(frames, { duration, fill: "both", easing: "ease-in-out", ...options });
  return animation.finished;
}
