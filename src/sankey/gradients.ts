/** Canvas gradients for bars and flows, built by hand in ECharts' plain-object form. */

export interface ColourStop {
  readonly offset: number;
  readonly color: string;
}

/** A linear gradient relative to the shape it fills. */
export interface LinearGradient {
  readonly type: "linear";
  readonly x: number;
  readonly y: number;
  readonly x2: number;
  readonly y2: number;
  // Mutable only because ECharts' own type asks for a mutable array.
  readonly colorStops: ColourStop[];
}

/** One stacked part of a bar. */
export interface Segment {
  readonly votes: number;
  readonly colour: string;
}

/**
 * Hard-edged gradient that paints one bar as stacked segments, in order, skipping empty ones.
 * Why: ECharts sankey nodes take a single fill, so this is how a bar gets split.
 * `vertical` is the chart's orientation, not the direction of the stripes.
 */
export function segmented(segments: readonly Segment[], vertical: boolean): LinearGradient {
  const total = segments.reduce((sum: number, segment: Segment): number => sum + segment.votes, 0) || 1;
  const colorStops: ColourStop[] = [];
  let offset = 0;
  for (const { votes, colour } of segments) {
    if (votes <= 0) continue;
    colorStops.push({ offset, color: colour });
    offset = Math.min(1, offset + votes / total);
    colorStops.push({ offset, color: colour });
  }
  return { type: "linear", x: 0, y: 0, x2: vertical ? 1 : 0, y2: vertical ? 0 : 1, colorStops };
}

/**
 * Source-to-recipient blend along a flow.
 * Built by hand as ECharts' own "gradient" line colour needs plain-colour nodes.
 */
export function blend(from: string, to: string, vertical: boolean): LinearGradient {
  return {
    type: "linear",
    x: 0,
    y: 0,
    x2: vertical ? 0 : 1,
    y2: vertical ? 1 : 0,
    colorStops: [{ offset: 0, color: from }, { offset: 1, color: to }],
  };
}
