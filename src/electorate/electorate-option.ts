/**
 * The electorate sankey. The overview and desktop stepping run every round left to right; phones
 * step through one round at a time. The overview names only the final two; everyone else is
 * identified by tooltip.
 */
import { electorateGraph } from "#src/electorate/electorate-graph.ts";
import type { ElectorateView } from "#src/electorate/electorate-view.ts";
import { finalistLabel, narrowFinalistLabel } from "#src/electorate/finalist-label.ts";
import { roundOption } from "#src/electorate/round-option.ts";
import { eliminatedLabel, gainLabel } from "#src/electorate/step-labels.ts";
import { roundGain } from "#src/electorate/step-text.ts";
import { fmt } from "#src/format/numbers.ts";
import { baseSeries, chartOption, type SankeyChartOption } from "#src/sankey/chart-option.ts";
import type { ChartSize } from "#src/sankey/mount-chart.ts";
import { spreadColumns } from "#src/sankey/spread-columns.ts";
import { textGraphic, type TextGraphic } from "#src/sankey/text-graphic.ts";
import { MIN_GAP, NODE_WIDTH } from "#src/sankey/theme.ts";
import { roundOutcome, type Stage } from "#src/vote-model/electorate-stages.ts";

// Room for the finalist labels on the right. The wider desktop left margin and the top margin
// leave room for round-by-round labels, so the plot keeps its place when those are shown.
const WIDE_BOX = { left: 104, right: 136, top: 30, bottom: 14 } as const;
const NARROW_BOX = { left: 8, right: 58, top: 30, bottom: 14 } as const;

/** Builds the option for one view of an electorate at one chart size. */
export function electorateOption(view: ElectorateView, size: ChartSize): SankeyChartOption {
  if (view.step === 0) return acrossOption(view, size);
  // Per-round labels do not fit across every round at once on a phone.
  const option = size.narrow ? roundOption(view, size) : acrossOption(view, size);
  // ECharts' own entrance would play over the top of the round.
  return { ...option, animation: false };
}

/** Every round left to right, with the active one (if any) picked out and labelled. */
function acrossOption({ electorate, stages, step, description }: ElectorateView, size: ChartSize): SankeyChartOption {
  const totalVotes = electorate.grandTotal;
  const box = size.narrow ? NARROW_BOX : WIDE_BOX;
  const last = stages.length - 1;
  const graph = electorateGraph(stages, totalVotes, { activeRound: step, first: 0, last });
  const scale = spreadColumns(graph.columns, size.height - box.top - box.bottom, MIN_GAP, false);

  // Thinner bars when many rounds share little width, so the flows between them stay visible.
  const width = size.width - box.left - box.right;
  const nodeWidth = Math.min(NODE_WIDTH, Math.max(3, Math.floor((width / Math.max(1, last)) * 0.35)));

  const active = step ? roundOutcome(electorate, stages, step) : null;
  for (const node of graph.columns.flat()) {
    const { candidate, stage } = node;
    if (stage === last && (!active || step === last)) {
      if (active) {
        node.label = finalistLabel(candidate, totalVotes, roundGain(candidate, active.ballotPapers));
      } else if (size.narrow) {
        node.label = narrowFinalistLabel(candidate, totalVotes);
      } else {
        node.label = finalistLabel(candidate, totalVotes, `+${fmt(candidate.total - candidate.primary)} prefs`);
      }
    } else if (active && stage === step && candidate.received > 0) {
      node.label = gainLabel(candidate, roundGain(candidate, active.ballotPapers), nodeWidth, scale);
    } else if (stage === step - 1 && candidate.excluded) {
      node.label = eliminatedLabel(candidate, scale);
    }
  }

  // Column headings, only while stepping, when there is one round to find.
  const columnStep = (width - nodeWidth) / Math.max(1, last);
  const headings: TextGraphic[] = step
    ? stages.map((_: Stage, stage: number): TextGraphic => textGraphic(
      stage === 0 ? "Primary" : stage === last ? "Final" : `Rd ${stage}`,
      { x: box.left + stage * columnStep + nodeWidth / 2, y: 12 },
    ))
    : [];

  const series = baseSeries({
    ...box,
    nodeWidth,
    nodeGap: MIN_GAP,
    data: graph.columns.flat(),
    links: [...graph.links],
  });
  return chartOption(series, description, headings);
}
