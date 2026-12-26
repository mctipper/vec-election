/** The settings every sankey shares, and the option type the charts are built from. */
import type { SankeySeriesOption } from "echarts/charts";
import type { AriaComponentOption, GraphicComponentOption, TooltipComponentOption } from "echarts/components";
import type { ComposeOption } from "echarts/core";
import type { TextGraphic } from "#src/sankey/text-graphic.ts";
import { NODE_WIDTH, SWEEP_DURATION } from "#src/sankey/theme.ts";

/** Limited to the parts the site registers, so using an unregistered one fails the type check. */
export type SankeyChartOption = ComposeOption<
  SankeySeriesOption | TooltipComponentOption | GraphicComponentOption | AriaComponentOption
>;

/** A node or link carries its own tooltip. The HTML must already have data text escaped. */
export interface Tipped {
  readonly tip: string;
}

/** Series settings shared by every chart; `extra` wins over them. */
export function baseSeries(extra: SankeySeriesOption): SankeySeriesOption {
  return {
    type: "sankey",
    nodeWidth: NODE_WIDTH,
    layoutIterations: 0, // keep the model's ordering
    draggable: false,
    // ECharts' own defaults, stated because text timed to the sweep relies on them.
    animationDuration: SWEEP_DURATION,
    animationEasing: "linear",
    emphasis: { focus: "adjacency" },
    ...extra,
  };
}

/**
 * Wraps a series with its tooltip, free text and text description.
 *
 * `description` is plain text that replaces the one ECharts would generate from the series,
 * which reads out internal node names.
 */
export function chartOption(
  series: SankeySeriesOption,
  description: string,
  graphic: readonly TextGraphic[] = [],
): SankeyChartOption {
  return {
    animationDuration: 320,
    aria: { enabled: true, label: { description } },
    tooltip: { trigger: "item", confine: true, formatter: (params: unknown): string => tipOf(params) },
    graphic: [...graphic],
    series: [series],
  };
}

/** The tooltip HTML of whatever is under the pointer; empty for anything without one. */
function tipOf(params: unknown): string {
  if (typeof params !== "object" || params === null || !("data" in params)) return "";
  const { data } = params;
  if (typeof data !== "object" || data === null || !("tip" in data)) return "";
  return typeof data.tip === "string" ? data.tip : "";
}
