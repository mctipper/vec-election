/**
 * Turns an electorate's stages into the bars and flows of its sankey, one column per stage.
 * Each bar carries its stage and candidate, and each transfer its round and target bar, so a
 * round can be picked out of the drawn chart.
 */
import { preferenceShade } from "#src/electorate/preference-shade.ts";
import type { FinalistLabel } from "#src/electorate/finalist-label.ts";
import type { RoundLabel } from "#src/electorate/round-label.ts";
import type { StepLabel } from "#src/electorate/step-labels.ts";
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
  /** Column within the chart, which differs from `stage` when only some stages are drawn. */
  readonly depth: number;
  /** Which count the bar belongs to: 0 for primary votes, N for after round N. */
  readonly stage: number;
  readonly candidate: Standing;
  /** A view may override the fading. */
  readonly itemStyle: { readonly color: LinearGradient; readonly borderWidth: 0; opacity: number };
  /** Hidden unless the layout names this bar. */
  label: FinalistLabel | StepLabel | RoundLabel | { readonly show: false };
}

/** Votes moving from one column to the next: kept by a candidate, or transferred to them. */
export interface CandidateLink extends Tipped {
  readonly source: string;
  readonly target: string;
  readonly value: number;
  /** The round that transferred these votes; absent for votes a candidate kept. */
  readonly transferIn?: number;
  readonly lineStyle: { readonly color: string | LinearGradient; readonly opacity: number; readonly curveness: number };
}

export interface ElectorateGraph {
  /** One per stage, each in stage order. */
  readonly columns: readonly (readonly CandidateNode[])[];
  readonly links: readonly CandidateLink[];
}

/** Which part of the count to draw, and which of it to pick out. */
export interface GraphFocus {
  /** 0 shows everything at full strength; otherwise everything outside round N fades. */
  readonly activeRound: number;
  /** First and last stages drawn, inclusive. */
  readonly first: number;
  readonly last: number;
}

/**
 * Builds the bars and flows of the stages in `focus`. `totalVotes` is the electorate's, for the
 * shares in tooltips.
 */
export function electorateGraph(stages: readonly Stage[], totalVotes: number, focus: GraphFocus): ElectorateGraph {
  const { activeRound, first, last } = focus;
  const drawn = stages.slice(first, last + 1);
  const columns = drawn.map(({ candidates }: Stage, depth: number): CandidateNode[] => {
    const stage = first + depth;
    return candidates.map((candidate: Standing): CandidateNode => {
      // Lit: everyone after the active round, and whoever it is about to remove.
      const lit = !activeRound || stage === activeRound || (stage === activeRound - 1 && candidate.excluded);
      return candidateNode(candidate, stage, depth, lit);
    });
  });
  const links: CandidateLink[] = [];

  drawn.forEach(({ candidates, round }: Stage, depth: number): void => {
    const index = first + depth;
    const next = drawn[depth + 1];
    if (!round || !next) return;
    const excluded = candidates.find((candidate: Standing): boolean => candidate.excluded);
    const live = !activeRound || round.order === activeRound;

    // In the recipients' order, each one's kept votes first, so transfers stack below them.
    for (const recipient of next.candidates) {
      const carried = recipient.primary + recipient.earlier;
      if (carried > 0) links.push(carriedLink(index, round.order, recipient, carried, activeRound ? 0.07 : 0.16));
      if (excluded && recipient.received > 0) {
        const link = transferLink(index, round.order, excluded, recipient, round.ballotPapers, totalVotes);
        links.push(live ? link : { ...link, lineStyle: { ...link.lineStyle, opacity: 0.06 } });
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
function candidateNode(candidate: Standing, stage: number, depth: number, lit: boolean): CandidateNode {
  const { primary, earlier, received, total, colour } = candidate;
  const segments = [
    { votes: primary, colour },
    { votes: earlier + received, colour: preferenceShade(colour) },
  ];
  return {
    name: nodeName(stage, candidate),
    depth,
    stage,
    value: total,
    candidate,
    tip: candidateTip(candidate, stage),
    itemStyle: { color: segmented(segments, false), borderWidth: 0, opacity: lit ? 1 : 0.2 },
    label: { show: false },
  };
}

/** Tooltip for a candidate's bar, naming its point in the count and itemising the split there. */
function candidateTip({ name, abbreviation, primary, earlier, received, total }: Standing, stage: number): string {
  const preferences = earlier + received;
  // The last stage is numbered like any other, so a visitor can tell how many rounds the count took.
  const when = stage === 0 ? "Primary votes" : `After round ${stage}`;
  return `<strong>${when}</strong><br/>` +
    `<strong>${escapeHtml(name)}</strong> (${escapeHtml(abbreviation)})<br/>` +
    `Total: <strong>${fmt(total)}</strong><br/>` +
    `Primary: ${fmt(primary)}<br/>` +
    `Just received: ${fmt(received)}<br/>` +
    `Total preferences: ${fmt(preferences)}<br/>` +
    `% Pref of Total: ${pct1(preferences, total)}`;
}

/** A candidate's own votes moving on to the next column, kept faint so transfers stand out. */
function carriedLink(
  stage: number,
  order: number,
  candidate: Standing,
  votes: number,
  opacity: number,
): CandidateLink {
  return {
    source: nodeName(stage, candidate),
    target: nodeName(stage + 1, candidate),
    value: votes,
    tip: `<strong>Round ${order}</strong><br/>` +
      `${escapeHtml(candidate.surname)} (${escapeHtml(candidate.abbreviation)}) keeps ${fmt(votes)}`,
    lineStyle: { color: candidate.colour, opacity, curveness: 0.5 },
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
    transferIn: order,
    tip: `<strong>Round ${order}</strong><br/>${escapeHtml(from.surname)} (${escapeHtml(from.abbreviation)})` +
      ` → ${escapeHtml(to.surname)} (${escapeHtml(to.abbreviation)})<br/><strong>${fmt(to.received)}</strong> votes<br/>` +
      `${pct1(to.received, ballotPapers)} of votes transferred<br/>` +
      `${pct1(to.received, totalVotes)} of electorate`,
    lineStyle: { color: blend(from.colour, to.colour, false), opacity: 0.75, curveness: 0.5 },
  };
}
