/** The labels of the one-round view on phones, where every bar in the round can be named. */
import { fmt, pct1 } from "#src/format/numbers.ts";
import { labelText } from "#src/sankey/label-text.ts";
import { INK } from "#src/sankey/theme.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

const BOLD = { fontWeight: 700 } as const;
const GAIN = { fontWeight: 700, color: INK } as const;

/** An ECharts rich-text node label. */
export interface RoundLabel {
  readonly show: true;
  readonly position: "left" | "right";
  readonly color: string;
  readonly fontSize: number;
  readonly formatter: string;
  readonly rich: { readonly b: typeof BOLD; readonly g: typeof GAIN };
}

/** Before the round: party and share of the vote, or the total going out. Sits left of the bar. */
export function beforeRoundLabel(candidate: Standing, totalVotes: number): RoundLabel {
  const { abbreviation, total, excluded } = candidate;
  const figure = excluded ? `out · ${fmt(total)}` : pct1(total, totalVotes);
  return label("left", `{b|${labelText(abbreviation)}} ${figure}`);
}

/**
 * After the round: party, share and gain, right of the bar. Two-line labels collide once bars thin
 * out, so `crowded` rounds keep only the gain. `gain` must be free of markup. `named` puts the
 * surname on a line above, for the last step, where the candidates are the final two.
 */
export function afterRoundLabel(
  candidate: Standing,
  totalVotes: number,
  gain: string,
  { crowded, named }: { readonly crowded: boolean; readonly named: boolean },
): RoundLabel {
  const { surname, abbreviation, total, received } = candidate;
  const heading = named ? `{b|${labelText(surname)}}\n` : "";
  const share = crowded ? "  " : `${pct1(total, totalVotes)}\n`;
  return label("right", `${heading}{b|${labelText(abbreviation)}} ${share}{g|${received > 0 ? gain : "+0"}}`);
}

/** The styling both sides share. */
function label(position: RoundLabel["position"], formatter: string): RoundLabel {
  return { show: true, position, color: INK, fontSize: 12, formatter, rich: { b: BOLD, g: GAIN } };
}
