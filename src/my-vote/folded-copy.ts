/**
 * A copy of the paper made to fold across its middle: a lower half that stays, and an upper half on
 * a flap with a blank back. Hidden from assistive technology and takes no input.
 */

export interface FoldedCopy {
  /** Covers the window. Holds everything else, and is all that has to be removed. */
  readonly layer: HTMLElement;
  /** Gives the fold its depth, and can be cut off at the slot. */
  readonly clip: HTMLElement;
  /** Moves and sizes the whole copy. */
  readonly carry: HTMLElement;
  /** The upper half, hinged along its foot. */
  readonly flap: HTMLElement;
}

/** Builds a copy the size of `paper`, without changing the original. The layer is not yet shown. */
export function foldedCopy(paper: HTMLElement, { width, height }: DOMRect): FoldedCopy {
  const half = height / 2;

  const upper = face("upper", paperCopy(paper, "upper", width, height, 0));
  const flap = block("flap", upper, face("back"));
  flap.style.width = `${width}px`;
  flap.style.height = `${half}px`;

  const lower = face("lower", paperCopy(paper, "lower", width, height, -half));
  lower.style.top = `${half}px`;
  lower.style.height = `${half}px`;

  const carry = block("carry", lower, flap);
  carry.style.width = `${width}px`;
  carry.style.height = `${height}px`;

  const clip = block("clip", carry);
  // The class gives the copy the colours and spacing the original has from the page.
  const layer = block("casting my-vote", clip);
  // Not the layer itself, which must still be hit by a finger for `touch-action` to hold the page.
  clip.inert = true;
  layer.setAttribute("aria-hidden", "true");
  return { layer, clip, carry, flap };
}

/**
 * The whole paper at its present size, raised or lowered by `top`. It is left with no id the page
 * also has: scripts find elements by id, and the original must stay the only one found.
 */
function paperCopy(paper: HTMLElement, suffix: string, width: number, height: number, top: number): HTMLElement {
  const copy = paper.cloneNode(true) as HTMLElement;
  // The diagonal text is a pattern referred to by id, so it is renamed rather than stripped.
  for (const pattern of copy.querySelectorAll("pattern[id]")) {
    const users = copy.querySelectorAll(`[fill="url(#${pattern.id})"]`);
    pattern.id = `${pattern.id}-${suffix}`;
    for (const user of users) user.setAttribute("fill", `url(#${pattern.id})`);
  }
  copy.removeAttribute("id");
  for (const element of copy.querySelectorAll("[id]:not(pattern)")) element.removeAttribute("id");
  copy.style.width = `${width}px`;
  copy.style.height = `${height}px`;
  copy.style.top = `${top}px`;
  return copy;
}

/** One side of a half sheet. */
function face(kind: "upper" | "lower" | "back", ...children: readonly Node[]): HTMLDivElement {
  return block(`face ${kind}`, ...children);
}

/** A new division with its classes and content. */
function block(classes: string, ...children: readonly Node[]): HTMLDivElement {
  const element = document.createElement("div");
  element.className = classes;
  element.append(...children);
  return element;
}
