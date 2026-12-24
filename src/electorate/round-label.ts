/** The labels of the one-round view on phones, where every bar in the round can be named. */
import { fmt, pct1 } from "#src/format/numbers.ts";
import { labelText } from "#src/sankey/label-text.ts";
import { INK } from "#src/sankey/theme.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

const BOLD = { fontWeight: 700 } as const;
const GAIN = { fontWeight: 700, color: INK } as const;

/** A label's size and slant, which its bold fragments must be given too. */
interface Lettering {
  readonly fontSize: number;
  readonly fontStyle?: "italic";
}

// The eliminated candidate is what the round is about, so before the round their label is set large
// and slanted, and everyone else's small. After the round all candidates are set alike.
const ELIMINATED: Lettering = { fontSize: 14, fontStyle: "italic" };
const CONTINUING: Lettering = { fontSize: 10 };
const AFTER: Lettering = { fontSize: 12 };

/** An ECharts rich-text node label. */
export interface RoundLabel extends Lettering {
  readonly show: true;
  readonly position: "left" | "right";
  readonly color: string;
  readonly formatter: string;
  readonly rich: { readonly b: typeof BOLD & Lettering; readonly g: typeof GAIN };
}

/** Before the round: party and share of the vote, or the eliminated candidate's total. Sits left of the bar. */
export function beforeRoundLabel(candidate: Standing, totalVotes: number): RoundLabel {
  const { abbreviation, total, excluded } = candidate;
  const figure = excluded ? fmt(total) : pct1(total, totalVotes);
  return label("left", `{b|${labelText(abbreviation)}} ${figure}`, excluded ? ELIMINATED : CONTINUING);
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
  const text = `${heading}{b|${labelText(abbreviation)}} ${share}{g|${received > 0 ? gain : "+0"}}`;
  return label("right", text, AFTER);
}

/** The styling both sides share. */
function label(position: RoundLabel["position"], formatter: string, lettering: Lettering): RoundLabel {
  // ECharts does not pass the label's size or slant on to rich text fragments, so they are repeated.
  return { show: true, position, color: INK, ...lettering, formatter, rich: { b: { ...BOLD, ...lettering }, g: GAIN } };
}
