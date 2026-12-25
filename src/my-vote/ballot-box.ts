/**
 * The white cardboard box a ballot is posted in, seen from slightly above, with a dark band two
 * thirds of the way down. Decoration only.
 */

/** Where the paper goes in, in the drawing's own units. */
const SLOT = { x: 120, y: 48, width: 78 } as const;

const DRAWING_WIDTH = 240;
const DRAWING = `<svg viewBox="0 0 240 220" width="100%" stroke-linejoin="round">
  <g stroke="#b9bdc3" stroke-width="1.5"><path d="M20 60L60 35H220L180 60Z" fill="#fff"/><path d="M20 60H180V210H20Z" fill="#fdfdfd"/><path d="M180 60L220 35V185L180 210Z" fill="#e9ebee"/></g>
  <path d="M20 152H180V168H20Z" fill="#4a4e55"/><path d="M180 152L220 127V143L180 168Z" fill="#3b3f45"/>
  <path d="M74 50L80 45H166L160 50Z" fill="#2b2d31"/>
</svg>`;

export interface BallotBox {
  readonly element: HTMLElement;
  /** How wide the slot is on screen, in pixels. */
  readonly slotWidth: number;
  /** How far down the slot is in whatever holds the box, in pixels. */
  readonly slotY: number;
}

/** A box `width` pixels wide, placed so that the middle of its slot lands on `slot`. */
export function ballotBox(width: number, slot: { readonly x: number; readonly y: number }): BallotBox {
  const unit = width / DRAWING_WIDTH;
  const element = document.createElement("div");
  element.className = "box";
  element.innerHTML = DRAWING;
  element.style.width = `${width}px`;
  element.style.left = `${slot.x - SLOT.x * unit}px`;
  element.style.top = `${slot.y - SLOT.y * unit}px`;
  return { element, slotWidth: SLOT.width * unit, slotY: slot.y };
}
