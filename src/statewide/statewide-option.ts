/**
 * The statewide sankey: preferences received on the left, given on the right of one party.
 *
 * With `includeOwn`, primary votes and votes kept to the final two are added, and votes in equal
 * votes out. Without it the two sides differ, so the party's bar takes the larger.
 *
 * Bars stay one solid colour. Splitting them into own and received votes would line each segment
 * up with particular outgoing flows, implying a trace the data lacks.
 */
import { inkOn } from "#src/format/colour.ts";
import { escapeHtml } from "#src/format/escape-html.ts";
import { fmt, pct1 } from "#src/format/numbers.ts";
import type { PartyDictionary } from "#src/party/types.ts";
import { baseSeries, chartOption, type SankeyChartOption, type Tipped } from "#src/sankey/chart-option.ts";
import { blend, type LinearGradient } from "#src/sankey/gradients.ts";
import { textWidth, widestText } from "#src/sankey/measure-text.ts";
import type { ChartSize } from "#src/sankey/mount-chart.ts";
import { spreadColumns, type Placeable } from "#src/sankey/spread-columns.ts";
import { enterWithSweep } from "#src/sankey/sweep-text.ts";
import { textGraphic, type TextGraphic } from "#src/sankey/text-graphic.ts";
import { INK } from "#src/sankey/theme.ts";
import { ranked } from "#src/vote-model/ranked.ts";
import type { StateLedger } from "#src/vote-model/state-ledgers.ts";

/** What the statewide chart is showing. */
export interface StatewideView {
  /** Tally key of the selected party. */
  readonly partyKey: string;
  /** That key's ledger, built with the same `expanded` setting. */
  readonly ledger: StateLedger;
  readonly dictionary: PartyDictionary;
  /** Adds primary votes and votes kept to the final two. */
  readonly includeOwn: boolean;
  /** Whether minor parties are keys of their own. */
  readonly expanded: boolean;
  /** Text description of the chart for screen readers. */
  readonly description: string;
}

/** A bar. The party's own bar has no label; the outer ones carry a % or a word. */
interface StateNode extends Placeable, Tipped {
  readonly name: string;
  /** Column: 0 received, 1 the party, 2 given. */
  readonly depth: 0 | 1 | 2;
  /** Party code drawn inside the bar. */
  readonly code: string;
  readonly colour: string;
  readonly itemStyle: { readonly color: string; readonly borderWidth: 0 };
  readonly label: {
    readonly show: boolean;
    readonly position: "left" | "right" | "inside";
    readonly color: string;
    fontSize: number;
    formatter: string;
  };
}

interface StateLink extends Tipped {
  readonly source: string;
  readonly target: string;
  readonly value: number;
  readonly lineStyle: { readonly color: string | LinearGradient; readonly opacity: number; readonly curveness: number };
}

/** The bars of one outer column and the flows joining them to the party. */
interface Side {
  readonly nodes: StateNode[];
  readonly links: StateLink[];
}

const PARTY_NODE = "party";
const GAP = 15; // one label line, so slivers stay readable
const MAX_SPACING = 28;

/** Builds the option for one party at one chart size. */
export function statewideOption(view: StatewideView, size: ChartSize): SankeyChartOption {
  const { ledger, partyKey, dictionary, includeOwn, expanded } = view;
  const { colour, name } = dictionary.unitInfo(partyKey);
  const { narrow } = size;

  // Phase 1: bars and flows.
  const left = receivedSide(view);
  const right = givenSide(view);
  const sum = (nodes: readonly StateNode[]): number =>
    nodes.reduce((total: number, node: StateNode): number => total + node.value, 0);
  const middle = stateNode(PARTY_NODE, 1, Math.max(sum(left.nodes), sum(right.nodes)), partyKey, colour, "inside", "",
    `<strong>${escapeHtml(name)}</strong><br/>Preferences received: ${fmt(ledger.received)}` +
    `<br/>Preferences given: ${fmt(ledger.given)}`);
  const columns = [left.nodes, [middle], right.nodes].filter((nodes: StateNode[]): boolean => nodes.length > 0);

  // Phase 2: placement.
  const nodeWidth = narrow ? 28 : 34; // wide enough for a three-letter party code
  const labelRoom = narrow ? 6 : 24;
  const fontSize = narrow ? 11 : 12;
  // On a phone the dropdown sits right above the chart, so the party name is not repeated.
  const top = narrow ? 8 : 30;
  const bottom = 12;
  const extent = size.height - top - bottom;
  const scale = spreadColumns(columns, extent, GAP, false, MAX_SPACING);

  // Phase 3: party codes inside the bars.
  const codeSize = fontSize - 1;
  const codeFont = `700 ${codeSize}px sans-serif`;
  /** Whether a bar is big enough to hold its party code. */
  const holdsCode = (node: StateNode): boolean =>
    node.value * scale >= codeSize + 2 && textWidth(node.code, codeFont) <= nodeWidth - 2;
  // Expanding OTH is for telling minor parties apart, so there a code that misses out moves beside the %.
  if (expanded) {
    for (const node of [...left.nodes, ...right.nodes]) {
      if (!holdsCode(node)) node.label.formatter = `${node.code} ${node.label.formatter}`;
    }
  }

  // Measured last, once every label has its final text.
  const labelRoomFor = (nodes: readonly StateNode[]): number =>
    widestText(nodes.map((node: StateNode): string => node.label.formatter), `${fontSize}px sans-serif`) + labelRoom;
  const box = { left: labelRoomFor(left.nodes), right: labelRoomFor(right.nodes), top, bottom };
  const data = columns.flat();
  for (const node of data) node.label.fontSize = fontSize;

  const plot = { left: box.left, right: size.width - box.right };
  const centre = (plot.left + plot.right) / 2;

  /** Keeps text drawn over the bars or flows from showing before they do. `edge` is its right-hand edge. */
  const arriving = (item: TextGraphic, edge: number): TextGraphic =>
    size.sweeping ? enterWithSweep(item, edge, plot) : item;

  /**
   * Party codes inside one side's bars, skipping any bar too small to hold its text.
   * Drawn as graphics because a sankey node has only one label, which the % already uses.
   */
  const partyCodes = (nodes: readonly StateNode[], x: number): TextGraphic[] =>
    nodes.filter(holdsCode).map((node: StateNode): TextGraphic => {
      const y = box.top + (node.localY ?? 0) * extent + (node.value * scale) / 2;
      const item = textGraphic(node.code, { x, y });
      const code = { ...item, z: 10, style: { ...item.style, fill: inkOn(node.colour), font: codeFont } };
      return arriving(code, x + nodeWidth / 2);
    });

  /** Heading style shared by the party name and the two totals. */
  const heading = (item: TextGraphic): TextGraphic => ({
    ...item,
    style: { ...item.style, fill: INK, font: `700 ${narrow ? 11 : 14}px sans-serif`, lineHeight: narrow ? 15 : 18 },
  });

  /**
   * Total placed against the party bar, level with the middle of that side's flows where they meet it.
   * Own votes are skipped: the totals cover preferences only, whether or not own votes are drawn.
   */
  const flowTotal = (title: string, votes: number, ownVotes: number, direction: -1 | 1): TextGraphic[] => {
    if (votes === 0) return [];
    const flowMiddle = (middle.localY ?? 0) * extent + (ownVotes + votes / 2) * scale;
    const position = { x: centre + direction * (nodeWidth / 2 + (narrow ? 2 : 4)), y: box.top + flowMiddle };
    const item = heading(textGraphic(`${title}\n${fmt(votes)}`, position, direction < 0 ? "right" : "left"));
    const edge = direction < 0 ? position.x : position.x + widestText([title, fmt(votes)], item.style.font);
    const total = {
      ...item,
      z: 10, // above the flows, which otherwise paint over it
      style: { ...item.style, backgroundColor: "rgba(255,255,255,0.85)", padding: narrow ? 3 : [5, 9], borderRadius: 6 },
    };
    return [arriving(total, edge)];
  };

  const graphic = [
    ...(narrow ? [] : [heading(textGraphic(`${name} (${partyKey})`, { x: centre, y: 12 }))]),
    ...flowTotal("Received", ledger.received, includeOwn ? ledger.primary : 0, -1),
    ...flowTotal("Given", ledger.given, includeOwn ? ledger.kept : 0, 1),
    ...partyCodes(left.nodes, plot.left + nodeWidth / 2),
    ...partyCodes(right.nodes, plot.right - nodeWidth / 2),
  ];
  const series = baseSeries({ ...box, nodeWidth, nodeGap: GAP, data, links: [...left.links, ...right.links] });
  return chartOption(series, view.description, graphic);
}

/**
 * The left column: primary votes (when included), then each source of preferences.
 * Labels show only the %; full names and counts live in the tooltips. Primary votes are not
 * preferences, so they have no % and get a word instead.
 */
function receivedSide({ ledger, partyKey, dictionary, includeOwn }: StatewideView): Side {
  const { colour, name } = dictionary.unitInfo(partyKey);
  const nodes: StateNode[] = [];
  const links: StateLink[] = [];

  if (includeOwn && ledger.primary > 0) {
    const tip = `${fmt(ledger.primary)} primary votes for ${escapeHtml(name)}`;
    nodes.push(stateNode("primary", 0, ledger.primary, partyKey, colour, "left", "Primary", tip));
    links.push({ source: "primary", target: PARTY_NODE, value: ledger.primary, lineStyle: ownFlow(colour), tip });
  }
  for (const [from, votes] of ranked(ledger.receivedFrom)) {
    const source = dictionary.unitInfo(from);
    const share = pct1(votes, ledger.received);
    const tip = `<strong>${escapeHtml(source.name)} → ${escapeHtml(name)}</strong><br/>${fmt(votes)} votes<br/>` +
      `${share} of all preferences received`;
    nodes.push(stateNode(`from|${from}`, 0, votes, from, source.colour, "left", share, tip));
    links.push({ source: `from|${from}`, target: PARTY_NODE, value: votes, tip,
      lineStyle: preferenceFlow(source.colour, colour) });
  }
  return { nodes, links };
}

/** The right column: votes kept (when included), then each recipient of preferences. */
function givenSide({ ledger, partyKey, dictionary, includeOwn }: StatewideView): Side {
  const { colour, name } = dictionary.unitInfo(partyKey);
  const nodes: StateNode[] = [];
  const links: StateLink[] = [];

  if (includeOwn && ledger.kept > 0) {
    const tip = `${fmt(ledger.kept)} votes stayed with ${escapeHtml(name)} candidates in the final two`;
    nodes.push(stateNode("kept", 2, ledger.kept, partyKey, colour, "right", "Kept", tip));
    links.push({ source: PARTY_NODE, target: "kept", value: ledger.kept, lineStyle: ownFlow(colour), tip });
  }
  for (const [to, votes] of ranked(ledger.givenTo)) {
    const target = dictionary.unitInfo(to);
    const share = pct1(votes, ledger.given);
    const tip = `<strong>${escapeHtml(name)} → ${escapeHtml(target.name)}</strong><br/>${fmt(votes)} votes<br/>` +
      `${share} of all preferences given<br/>` +
      `${pct1(votes, ledger.eligible.get(to) ?? 0)} where ${escapeHtml(to)} was still in the count ` +
      `(${ledger.available.get(to) ?? 0} of ${ledger.exclusions} exclusions)`;
    nodes.push(stateNode(`to|${to}`, 2, votes, to, target.colour, "right", share, tip));
    links.push({ source: PARTY_NODE, target: `to|${to}`, value: votes, tip,
      lineStyle: preferenceFlow(colour, target.colour) });
  }
  return { nodes, links };
}

/** One bar with its label beside it. */
function stateNode(
  name: string,
  depth: StateNode["depth"],
  value: number,
  code: string,
  colour: string,
  position: StateNode["label"]["position"],
  text: string,
  tip: string,
): StateNode {
  return {
    name,
    depth,
    value,
    code,
    colour,
    tip,
    itemStyle: { color: colour, borderWidth: 0 },
    label: { show: true, position, color: INK, fontSize: 12, formatter: text },
  };
}

/** Flow of preferences, blended from the giver to the recipient. */
function preferenceFlow(from: string, to: string): StateLink["lineStyle"] {
  return { color: blend(from, to, false), opacity: 0.6, curveness: 0.5 };
}

/** Fainter flow for the party's own primary and kept votes, which are not preferences. */
function ownFlow(colour: string): StateLink["lineStyle"] {
  return { color: colour, opacity: 0.35, curveness: 0.5 };
}
