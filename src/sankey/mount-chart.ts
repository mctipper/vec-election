/** Puts a sankey on the page and keeps it fitted to its box. The only place ECharts is started. */
import { SankeyChart } from "echarts/charts";
import { AriaComponent, GraphicComponent, TooltipComponent } from "echarts/components";
import { init, use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import type { SankeyChartOption } from "#src/sankey/chart-option.ts";

// Only these parts are bundled; anything else the charts come to need must be added here.
use([SankeyChart, TooltipComponent, GraphicComponent, AriaComponent, CanvasRenderer]);

// Matches the width at which the style sheet switches to its phone rules.
const PHONE_QUERY = "(max-width: 609px)";
const STILL_QUERY = "(prefers-reduced-motion: reduce)";

/** What an option builder needs to know to lay a chart out. */
export interface ChartSize {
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

export interface SankeyMount {
  /**
   * Draws a view from scratch and remembers it for resizes. Call after any text around the chart
   * has been updated, as its line count decides how much height is left.
   *
   * `play` runs once over this drawing, unless the device asks for reduced motion. Any later
   * drawing, including a resize, ends it first. The chart ignores the pointer while it runs.
   */
  show(build: OptionBuilder, play?: Playback): void;
}

/**
 * Starts a chart in `element`, redrawing whenever the element changes size.
 *
 * Animation is left out when the device asks for reduced motion.
 */
export function mountSankey(element: HTMLElement): SankeyMount {
  const chart = init(element);
  let current: OptionBuilder | null = null;
  let stopPlaying: (() => void) | null = null;

  /** Ends any playback and gives the pointer back. Leaves the chart as the playback had it. */
  const halt = (): void => {
    element.style.pointerEvents = "";
    stopPlaying?.();
    stopPlaying = null;
  };

  /** Fits the canvas to the box before laying out, as the labels and bars are placed in pixels. */
  const draw = (): void => {
    if (!current) return;
    halt();
    chart.resize();
    const size = { width: chart.getWidth(), height: chart.getHeight(), narrow: matchMedia(PHONE_QUERY).matches };
    const option = current(size);
    chart.setOption(matchMedia(STILL_QUERY).matches ? { ...option, animation: false } : option, { notMerge: true });
  };

  /** Runs `playback` over the chart just drawn, keeping the finished picture if it cannot start. */
  const start = (playback: Playback): void => {
    // Hovering would fight the playback over opacity.
    element.style.pointerEvents = "none";
    try {
      stopPlaying = playback(chart, draw);
    } catch (error) {
      console.warn("Showing the chart without animation", error);
      draw();
    }
  };

  // The observer also reports the size it starts with, and changes `show` has already drawn.
  new ResizeObserver((): void => {
    if (element.clientWidth !== chart.getWidth() || element.clientHeight !== chart.getHeight()) draw();
  }).observe(element);

  return {
    show(build: OptionBuilder, play?: Playback): void {
      current = build;
      draw();
      // Asked at each call, as the setting can change while the page is open.
      if (play && !matchMedia(STILL_QUERY).matches) start(play);
    },
  };
}
