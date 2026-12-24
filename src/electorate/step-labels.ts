/** The labels the all-rounds view adds to one round's bars while stepping across it. */
import { labelText } from "#src/sankey/label-text.ts";
import { HALO, INK } from "#src/sankey/theme.ts";
import { fmt } from "#src/format/numbers.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

/** A plain-text node label placed at a point relative to its bar's top left corner, in pixels. */
export interface StepLabel {
  readonly show: true;
  // Mutable only because ECharts' own type asks for a mutable array.
  readonly position: [number, number];
  readonly align?: "right";
  readonly verticalAlign: "middle" | "bottom";
  readonly color: string;
  readonly fontSize: number;
  readonly lineHeight?: number;
  readonly fontWeight: 700;
  readonly textBorderColor: string;
  readonly textBorderWidth: number;
  readonly formatter: string;
}

/**
 * A recipient's gain, anchored to the received segment at the foot of the bar, not to the bar's
 * centre. `scale` is pixels per vote; `gain` must be free of markup. `named` puts the surname on a
 * line above, for the last step, where the candidates are the final two.
 */
export function gainLabel(
  candidate: Standing,
  gain: string,
  nodeWidth: number,
  scale: number,
  named: boolean,
): StepLabel {
  const { surname, abbreviation, total, received } = candidate;
  return {
    show: true,
    position: [nodeWidth + 4, (total - received / 2) * scale],
    verticalAlign: "middle",
    color: INK,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: 700,
    ...HALO,
    formatter: `${named ? `${labelText(surname)}\n` : ""}${labelText(abbreviation)} ${gain}`,
  };
}

/**
 * Who is being eliminated, to the left of their bar: surname, then abbreviation and votes.
 * Bottom-anchored, as the eliminated bar sits on the chart's lower edge.
 */
export function eliminatedLabel({ surname, abbreviation, total }: Standing, scale: number): StepLabel {
  // The name has a line to itself so it fits the fixed left margin. A very long surname may still
  // be cut off, which is accepted rather than widening the margin.
  return {
    show: true,
    position: [-6, total * scale + 4],
    align: "right",
    verticalAlign: "bottom",
    color: INK,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: 700,
    ...HALO,
    formatter: `${labelText(surname)}\n${labelText(abbreviation)} ${fmt(total)} votes`,
  };
}
