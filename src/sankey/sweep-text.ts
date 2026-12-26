/** Times free-standing text to a sankey's entrance, which by itself covers only the bars and flows. */
import type { TextGraphic } from "#src/sankey/text-graphic.ts";
import { SWEEP_DURATION } from "#src/sankey/theme.ts";

// ECharts starts its sweep this far left of the plot, and ends it as far right.
const SWEEP_MARGIN = 10;
const FADE_DURATION = 120; // long enough not to pop, short enough to keep up with the sweep

/** The left and right edges of a sankey's bars, in chart pixels. */
export interface PlotEdges {
  readonly left: number;
  readonly right: number;
}

/**
 * Hides text until the sweep has passed `edge`, the right-hand edge of what it is drawn over.
 * Only for a drawing that sweeps in: on any other, the text would vanish and come back.
 */
export function enterWithSweep(item: TextGraphic, edge: number, plot: PlotEdges): TextGraphic {
  const start = plot.left - SWEEP_MARGIN;
  const progress = (edge - start) / (plot.right + SWEEP_MARGIN - start);
  const delay = Math.min(Math.max(progress, 0), 1) * SWEEP_DURATION;
  return { ...item, enterFrom: { style: { opacity: 0 } }, enterAnimation: { delay, duration: FADE_DURATION } };
}
