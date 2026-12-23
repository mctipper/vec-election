/**
 * The electorate sankey: every round left to right, from primary votes to the final two.
 * Only the final two are named; everyone else is identified by tooltip.
 */
import { electorateGraph } from "#src/electorate/electorate-graph.ts";
import { finalistLabel, narrowFinalistLabel } from "#src/electorate/finalist-label.ts";
import { baseSeries, chartOption, type SankeyChartOption } from "#src/sankey/chart-option.ts";
import type { ChartSize } from "#src/sankey/mount-chart.ts";
import { spreadColumns } from "#src/sankey/spread-columns.ts";
import { MIN_GAP, NODE_WIDTH } from "#src/sankey/theme.ts";
import type { Stage } from "#src/vote-model/electorate-stages.ts";

/** What the electorate chart is showing. */
export interface ElectorateView {
  readonly stages: readonly Stage[];
  /** The electorate's total votes. */
  readonly totalVotes: number;
  /** Text description of the chart for screen readers. */
  readonly description: string;
}

// Room for the finalist labels on the right. The wider desktop left margin and the top margin
// leave room for round-by-round labels, so the plot keeps its place when those are shown.
const WIDE_BOX = { left: 104, right: 136, top: 30, bottom: 14 } as const;
const NARROW_BOX = { left: 8, right: 58, top: 30, bottom: 14 } as const;

/** Builds the option for one electorate at one chart size. */
export function electorateOption(view: ElectorateView, size: ChartSize): SankeyChartOption {
  const { stages, totalVotes } = view;
  const box = size.narrow ? NARROW_BOX : WIDE_BOX;
  const graph = electorateGraph(stages, totalVotes);
  spreadColumns(graph.columns, size.height - box.top - box.bottom, MIN_GAP, false);

  // Thinner bars when many rounds share little width, so the flows between them stay visible.
  const perRound = (size.width - box.left - box.right) / Math.max(1, stages.length - 1);
  const nodeWidth = Math.min(NODE_WIDTH, Math.max(3, Math.floor(perRound * 0.35)));

  const label = size.narrow ? narrowFinalistLabel : finalistLabel;
  for (const node of graph.columns.at(-1) ?? []) node.label = label(node.candidate, totalVotes);

  const series = baseSeries({
    ...box,
    nodeWidth,
    nodeGap: MIN_GAP,
    data: graph.columns.flat(),
    links: [...graph.links],
  });
  return chartOption(series, view.description);
}
