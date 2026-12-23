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

export interface SankeyMount {
  /**
   * Draws a view from scratch and remembers it for resizes. Call after any text around the chart
   * has been updated, as its line count decides how much height is left.
   */
  show(build: OptionBuilder): void;
}

/**
 * Starts a chart in `element`, redrawing whenever the element changes size.
 *
 * Animation is left out when the device asks for reduced motion.
 */
export function mountSankey(element: HTMLElement): SankeyMount {
  const chart = init(element);
  let current: OptionBuilder | null = null;

  /** Fits the canvas to the box before laying out, as the labels and bars are placed in pixels. */
  const draw = (): void => {
    if (!current) return;
    chart.resize();
    const size = { width: chart.getWidth(), height: chart.getHeight(), narrow: matchMedia(PHONE_QUERY).matches };
    const option = current(size);
    chart.setOption(matchMedia(STILL_QUERY).matches ? { ...option, animation: false } : option, { notMerge: true });
  };

  // The observer also reports the size it starts with, and changes `show` has already drawn.
  new ResizeObserver(() => {
    if (element.clientWidth !== chart.getWidth() || element.clientHeight !== chart.getHeight()) draw();
  }).observe(element);

  return {
    show(build) {
      current = build;
      draw();
    },
  };
}
