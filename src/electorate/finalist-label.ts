/** Labels naming the final two beside their bars, with a wording for each width. */
import { fmt, pct1 } from "#src/format/numbers.ts";
import { labelText } from "#src/sankey/label-text.ts";
import { INK, MUTED } from "#src/sankey/theme.ts";
import type { Standing } from "#src/vote-model/electorate-stages.ts";

// A thin line between a finalist's result and their preferences.
const RULE = { borderColor: MUTED, borderWidth: 0.5, width: "100%", height: 0, lineHeight: 7 } as const;
const BOLD = { fontWeight: 700, fontSize: 12, lineHeight: 17 } as const;

/** An ECharts rich-text node label. */
export interface FinalistLabel {
  readonly show: true;
  readonly position: "right";
  readonly color: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly formatter: string;
  readonly rich: { readonly b: typeof BOLD; readonly rule: typeof RULE };
}

/**
 * Name, then total and share, then a rule with a gain beneath it. The caller supplies the gain, as
 * it covers one round when stepping and the whole count otherwise; it must be free of markup.
 */
export function finalistLabel(candidate: Standing, totalVotes: number, gain: string): FinalistLabel {
  const { surname, abbreviation, total } = candidate;
  return label(
    `{b|${labelText(`${surname} ${abbreviation}`)}}\n{b|${fmt(total)} · ${pct1(total, totalVotes)}}` +
    `\n{rule|}\n${gain}`,
  );
}

/**
 * Shorter label for phones, where every round shares the width: party, share of the vote, then how
 * much of that total was preferences.
 */
export function narrowFinalistLabel(candidate: Standing, totalVotes: number): FinalistLabel {
  const { abbreviation, total, primary } = candidate;
  return label(
    `{b|${labelText(abbreviation)}}\n{b|${pct1(total, totalVotes)}}` +
    `\n{rule|}\n${pct1(total - primary, total)}\nprefs`,
  );
}

/** The styling both wordings share. */
function label(formatter: string): FinalistLabel {
  return {
    show: true,
    position: "right",
    color: INK,
    fontSize: 12,
    lineHeight: 17,
    formatter,
    rich: { b: BOLD, rule: RULE },
  };
}
