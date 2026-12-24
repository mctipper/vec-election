/** Vertical (or horizontal) placement of sankey bars, which ECharts alone does badly. */

/** A node that can be positioned: its size in votes and ECharts' position overrides. */
export interface Placeable {
  readonly value: number;
  localX?: number;
  localY?: number;
}

/**
 * Places each column's nodes so all columns fill the same extent.
 *
 * ECharts sizes bars from its fullest column and then packs with a fixed gap, so sparser
 * columns come up short; localX/localY override only the position. `maxSpacing` stops sparse
 * columns being stretched too far; they are centred instead. Columns must not be empty.
 * Side effect: mutates the nodes. Returns pixels per vote, matching the scale ECharts will use.
 */
export function spreadColumns(
  columns: readonly (readonly Placeable[])[],
  extent: number,
  gap: number,
  vertical: boolean,
  maxSpacing: number = Infinity,
): number {
  const measured = columns.map((nodes: readonly Placeable[]): { nodes: readonly Placeable[]; total: number } => ({
    nodes,
    total: nodes.reduce((sum: number, node: Placeable): number => sum + node.value, 0),
  }));
  const scale = Math.min(...measured.map(
    ({ nodes, total }: (typeof measured)[number]): number => (extent - (nodes.length - 1) * gap) / total,
  ));
  for (const { nodes, total } of measured) {
    const spare = extent - total * scale;
    const spacing = gap === 0 || nodes.length < 2 ? 0 : Math.min(maxSpacing, spare / (nodes.length - 1));
    let position = (spare - spacing * (nodes.length - 1)) / 2;
    for (const node of nodes) {
      node[vertical ? "localX" : "localY"] = position / extent;
      position += node.value * scale + spacing;
    }
  }
  return scale;
}
