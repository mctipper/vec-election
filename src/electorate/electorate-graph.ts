/** Turns an electorate's stages into the bars and flows of its sankey, one column per stage. */
import { preferenceShade } from "#src/electorate/preference-shade.ts";
import type { FinalistLabel } from "#src/electorate/finalist-label.ts";
import { escapeHtml } from "#src/format/escape-html.ts";
import { fmt, pct1 } from "#src/format/numbers.ts";
import type { Tipped } from "#src/sankey/chart-option.ts";
import { blend, segmented, type LinearGradient } from "#src/sankey/gradients.ts";
import type { Placeable } from "#src/sankey/spread-columns.ts";
import type { Stage, Standing } from "#src/vote-model/electorate-stages.ts";

/** One candidate's bar at one stage. */
export interface CandidateNode extends Placeable, Tipped {
  /** Unique across the chart, as a candidate has a bar in every column they reach. */
  readonly name: string;
  readonly depth: number;
  readonly candidate: Standing;
  readonly itemStyle: { readonly color: LinearGradient; readonly borderWidth: 0 };
  /** Hidden unless the layout names this bar. */
  label: FinalistLabel | { readonly show: false };
}

/** Votes moving from one column to the next: kept by a candidate, or transferred to them. */
export interface CandidateLink extends Tipped {
  readonly source: string;
  readonly target: string;
  readonly value: number;
  readonly lineStyle: { readonly color: string | LinearGradient; readonly opacity: number; readonly curveness: number };
}

export interface ElectorateGraph {
  /** One per stage, each in stage order. */
  readonly columns: readonly (readonly CandidateNode[])[];
  readonly links: readonly CandidateLink[];
}

/** Every round at full strength. `totalVotes` is the electorate's, for the shares in tooltips. */
export function electorateGraph(stages: readonly Stage[], totalVotes: number): ElectorateGraph {
  const columns = stages.map(({ candidates }, index) => candidates.map((candidate) => candidateNode(candidate, index)));
  const links: CandidateLink[] = [];

  stages.forEach(({ candidates, round }, index) => {
    const next = stages[index + 1];
    if (!round || !next) return;
    const excluded = candidates.find((candidate) => candidate.excluded);

    // In the recipients' order, each one's kept votes first, so transfers stack below them.
    for (const recipient of next.candidates) {
      const carried = recipient.primary + recipient.earlier;
      if (carried > 0) links.push(carriedLink(index, recipient, carried));
      if (excluded && recipient.received > 0) {
        links.push(transferLink(index, round.order, excluded, recipient, round.ballotPapers, totalVotes));
      }
    }
  });
  return { columns, links };
}

/** Identifies a candidate's bar in one column. */
function nodeName(stage: number, { name }: Standing): string {
  return `${stage}|${name}`;
}

/** A bar split into primary votes (solid) and preferences (lighter). */
function candidateNode(candidate: Standing, stage: number): CandidateNode {
  const { primary, earlier, received, total, colour } = candidate;
  const segments = [
    { votes: primary, colour },
    { votes: earlier + received, colour: preferenceShade(colour) },
  ];
  return {
    name: nodeName(stage, candidate),
    depth: stage,
    value: total,
    candidate,
    tip: candidateTip(candidate),
    itemStyle: { color: segmented(segments, false), borderWidth: 0 },
    label: { show: false },
  };
}

/** Tooltip for a candidate's bar, itemising the split at that point in the count. */
function candidateTip({ name, abbreviation, primary, earlier, received, total }: Standing): string {
  const preferences = earlier + received;
  return `<strong>${escapeHtml(name)}</strong> (${escapeHtml(abbreviation)})<br/>` +
    `Total: <strong>${fmt(total)}</strong><br/>` +
    `Primary: ${fmt(primary)}<br/>` +
    `Just received: ${fmt(received)}<br/>` +
    `Total preferences: ${fmt(preferences)}<br/>` +
    `% Pref of Total: ${pct1(preferences, total)}`;
}

/** A candidate's own votes moving on to the next column, kept faint so transfers stand out. */
function carriedLink(stage: number, candidate: Standing, votes: number): CandidateLink {
  return {
    source: nodeName(stage, candidate),
    target: nodeName(stage + 1, candidate),
    value: votes,
    tip: `${escapeHtml(candidate.surname)} (${escapeHtml(candidate.abbreviation)}) keeps ${fmt(votes)}`,
    lineStyle: { color: candidate.colour, opacity: 0.16, curveness: 0.5 },
  };
}

/** Preferences moving from the excluded candidate, blended into the recipient's colour. */
function transferLink(
  stage: number,
  order: number,
  from: Standing,
  to: Standing,
  ballotPapers: number,
  totalVotes: number,
): CandidateLink {
  return {
    source: nodeName(stage, from),
    target: nodeName(stage + 1, to),
    value: to.received,
    tip: `<strong>Round ${order}</strong><br/>${escapeHtml(from.surname)} (${escapeHtml(from.abbreviation)})` +
      ` → ${escapeHtml(to.surname)} (${escapeHtml(to.abbreviation)})<br/><strong>${fmt(to.received)}</strong> votes<br/>` +
      `${pct1(to.received, ballotPapers)} of votes transferred<br/>` +
      `${pct1(to.received, totalVotes)} of electorate`,
    lineStyle: { color: blend(from.colour, to.colour, false), opacity: 0.75, curveness: 0.5 },
  };
}
