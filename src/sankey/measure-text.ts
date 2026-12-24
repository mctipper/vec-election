/** Text measuring, so the flows get all the width the labels do not need. */

/** Rendered width of one line of text in a CSS font, in pixels. Throws without canvas support. */
export function textWidth(text: string, font: string): number {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) throw new Error("Cannot measure text: no 2D canvas context");
  context.font = font;
  return context.measureText(text).width;
}

/** Width of the widest of some single-line labels; 0 when there are none. */
export function widestText(texts: readonly string[], font: string): number {
  return Math.max(0, ...texts.map((text: string): number => textWidth(text, font)));
}
