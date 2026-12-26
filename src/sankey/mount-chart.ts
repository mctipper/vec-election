/** Puts a sankey on the page and keeps it fitted to its box. The only place ECharts is started. */
import { SankeyChart } from "echarts/charts";
import { AriaComponent, GraphicComponent, TooltipComponent } from "echarts/components";
import { init, use, type ECharts } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import type { SankeyChartOption } from "#src/sankey/chart-option.ts";
import { drawnSankey, type DrawnBar } from "#src/sankey/drawn-sankey.ts";

// Only these parts are bundled; anything else the charts come to need must be added here.
use([SankeyChart, TooltipComponent, GraphicComponent, AriaComponent, CanvasRenderer]);

// Matches the width at which the style sheet switches to its phone rules.
const PHONE_QUERY = "(max-width: 609px)";
const STILL_QUERY = "(prefers-reduced-motion: reduce)";

/** What an option builder needs to know to lay a chart out. */
export interface ChartSize {
  /** True when this drawing sweeps in, so anything outside the sankey itself can be timed to it. */
  readonly sweeping: boolean;
  /** Pixels available to the chart. */
  readonly width: number;
  readonly height: number;
  /** True below a page width of 610px. */
  readonly narrow: boolean;
}

/** Lays out one view for the current size. Must be safe to call again on every resize. */
export type OptionBuilder = (size: ChartSize) => SankeyChartOption;

/**
 * Plays something over a freshly drawn chart. `chart` is the ECharts instance, left untyped so
 * callers need not know ECharts. Returns a way to stop early, or calls `done` on finishing. Either
 * way the chart is redrawn, so a playback need not undo its changes. Throw only before changing
 * anything.
 */
export type Playback = (chart: unknown, done: () => void) => () => void;

/** How a drawing arrives. Left out, it simply replaces the last one. */
export interface Arrival {
  /** True when the drawing is a new choice, which sweeps in from the left as the first one does. */
  readonly sweep?: boolean;
  /**
   * Runs once over this drawing, unless the device asks for reduced motion. Any later drawing,
   * including a resize, ends it first. The chart ignores the pointer while it runs.
   */
  readonly play?: Playback | undefined;
}

export interface SankeyMount {
  /**
   * Draws a view from scratch and remembers it for resizes. Call after any text around the chart
   * has been updated, as its line count decides how much height is left.
   *
   * `arrival` applies to this drawing only, so redrawing on a resize never repeats it.
   */
  show(build: OptionBuilder, arrival?: Arrival): void;
}

/**
 * Shows the labels of the first column whole from the start of a sweep. They sit left of where it
 * begins, so it would cut them off until it ended. On failure they stay cut off, which is harmless.
 */
function freeFirstLabels(chart: unknown): void {
  try {
    const { bars } = drawnSankey(chart);
    const first = Math.min(...bars.map((bar: DrawnBar): number => bar.left));
    for (const bar of bars) if (bar.left === first) bar.label?.ignoreSweep();
  } catch (error) {
    console.warn("Labels left of the chart will be cut off while it sweeps in", error);
  }
}

/**
 * Prepares a chart in `element`, redrawing whenever the element changes size. The element may be
 * hidden until the first `show`.
 *
 * Animation is left out when the device asks for reduced motion.
 */
export function mountSankey(element: HTMLElement): SankeyMount {
  // Started by the first drawing, as until then the box may be hidden and so have no size.
  let started: ECharts | null = null;
  let current: OptionBuilder | null = null;
  let stopPlaying: (() => void) | null = null;

  /** Ends any playback and gives the pointer back. Leaves the chart as the playback had it. */
  const halt = (): void => {
    element.style.pointerEvents = "";
    stopPlaying?.();
    stopPlaying = null;
  };

  /** Fits the canvas to the box before laying out, as the labels and bars are placed in pixels. */
  const draw = (sweep: boolean = false): void => {
    if (!current) return;
    halt();
    const first = started === null;
    const chart = (started ??= init(element));
    chart.resize();
    const still = matchMedia(STILL_QUERY).matches;
    const size: ChartSize = {
      width: chart.getWidth(),
      height: chart.getHeight(),
      narrow: matchMedia(PHONE_QUERY).matches,
      sweeping: !still && (sweep || first), // the first drawing always sweeps
    };
    const option = current(size);
    // ECharts plays a sankey's entrance only for a view it has not drawn before, so a sweep needs the
    // old one dropped. So does a drawing without an entrance, or an unfinished sweep would cover it.
    if (sweep || option.animation === false) chart.clear();
    chart.setOption(still ? { ...option, animation: false } : option, { notMerge: true });
    if (size.sweeping) freeFirstLabels(chart);
  };

  /** Runs `playback` over `chart`, just drawn, keeping the finished picture if it cannot start. */
  const start = (chart: ECharts, playback: Playback): void => {
    // Hovering would fight the playback over opacity.
    element.style.pointerEvents = "none";
    try {
      // Wrapped, so nothing a playback passes to `done` can be taken for `sweep`.
      stopPlaying = playback(chart, (): void => draw());
    } catch (error) {
      console.warn("Showing the chart without animation", error);
      draw();
    }
  };

  // The observer also reports the size it starts with, and changes `show` has already drawn.
  new ResizeObserver((): void => {
    if (!started) return;
    if (element.clientWidth !== started.getWidth() || element.clientHeight !== started.getHeight()) draw();
  }).observe(element);

  return {
    show(build: OptionBuilder, { sweep = false, play }: Arrival = {}): void {
      current = build;
      draw(sweep);
      // Asked at each call, as the setting can change while the page is open.
      if (started && play && !matchMedia(STILL_QUERY).matches) start(started, play);
    },
  };
}
