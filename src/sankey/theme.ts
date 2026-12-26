/** Visual constants shared by every sankey, so the two pages look alike. */

export const INK = "#1c2430";
export const MUTED = "#5c6675";
/** Default bar thickness, in pixels. */
export const NODE_WIDTH = 16;
/** Default space between bars in a column, in pixels. */
export const MIN_GAP = 10;
/** Milliseconds a sankey takes to sweep in, at a steady pace from left to right. */
export const SWEEP_DURATION = 1000;
/** White outline that keeps a label readable where it crosses a flow. */
export const HALO = { textBorderColor: "#fff", textBorderWidth: 3 } as const;
