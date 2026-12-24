/** The phone's stepping view: only the active round, with room to name every candidate and figure. */
import { electorateGraph } from "#src/electorate/electorate-graph.ts";
import type { ElectorateView } from "#src/electorate/electorate-view.ts";
import { afterRoundLabel, beforeRoundLabel } from "#src/electorate/round-label.ts";
import { roundGain } from "#src/electorate/step-text.ts";
import { fmt } from "#src/format/numbers.ts";
import { baseSeries, chartOption, type SankeyChartOption } from "#src/sankey/chart-option.ts";
import type { ChartSize } from "#src/sankey/mount-chart.ts";
import { spreadColumns } from "#src/sankey/spread-columns.ts";
import { textGraphic } from "#src/sankey/text-graphic.ts";
import { NODE_WIDTH } from "#src/sankey/theme.ts";
import { roundOutcome } from "#src/vote-model/electorate-stages.ts";

// Labels sit on both sides, and the eliminated candidate is spelt out underneath.
const BOX = { left: 104, right: 128, top: 30, bottom: 34 } as const;
// Wider than the all-rounds gap, so two-line labels on neighbouring bars clear each other.
const GAP = 16;
// More recipients than this leave bars too thin for two-line labels.
const CROWDED_OVER = 6;

/** Builds the option for one round. `view.step` must be a round of the count, not the overview. */
export function roundOption({ electorate, stages, step, description }: ElectorateView, size: ChartSize): SankeyChartOption {
  const totalVotes = electorate.grandTotal;
  const { excluded, ballotPapers, after } = roundOutcome(electorate, stages, step);
  const graph = electorateGraph(stages, totalVotes, { activeRound: step, first: step - 1, last: step });
  spreadColumns(graph.columns, size.height - BOX.top - BOX.bottom, GAP, false);

  const wording = { crowded: after.length > CROWDED_OVER, named: step === stages.length - 1 };
  for (const node of graph.columns.flat()) {
    const { candidate, stage } = node;
    node.itemStyle.opacity = 1; // nothing to fade out when only one round is shown
    if (stage < step) {
      node.label = beforeRoundLabel(candidate, totalVotes);
    } else {
      node.label = afterRoundLabel(candidate, totalVotes, roundGain(candidate, ballotPapers), wording);
    }
  }

  // Names do not fit beside the bars on a phone, so the eliminated candidate is spelt out below.
  const eliminated = textGraphic(`${excluded.surname} ${excluded.abbreviation} out: ${fmt(excluded.total)} votes`,
    { x: size.width / 2, y: size.height - 12 });

  // Aligned outwards from the bars, as centred headings collide on a phone.
  const headings = [
    // Stronger than the column headings, as it is what the round is about.
    { ...eliminated, style: { ...eliminated.style, font: "italic 700 13px sans-serif" } },
    textGraphic(step === 1 ? "Primary" : `After round ${step - 1}`, { x: BOX.left + NODE_WIDTH, y: 12 }, "right"),
    textGraphic(`After round ${step}`, { x: size.width - BOX.right - NODE_WIDTH, y: 12 }, "left"),
  ];
  const series = baseSeries({ ...BOX, nodeGap: GAP, data: graph.columns.flat(), links: [...graph.links] });
  return chartOption(series, description, headings);
}
