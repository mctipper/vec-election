/** A small burst of sparks, drawn over a chart to mark an ending. */
import { graphic } from "echarts/core";
import type { DrawnOverlay } from "#src/sankey/drawn-sankey.ts";

/** How long the whole firework takes, in milliseconds, so callers can wait for it. */
export const FIREWORK_DURATION = 1150;

// The second burst overlaps the first, which is what makes it read as a firework.
const BURSTS = [
  { delay: 0, dx: -10, dy: -4, reach: 34 },
  { delay: 250, dx: 14, dy: -10, reach: 44 },
] as const;
const FLIGHT = 900;
const SPARKS = 14;
const DROP = 8; // sparks sag a little, as if falling

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Sets off the firework around `centre`, cycling the sparks through `colours`, which must not be
 * empty. Returns a clean-up that removes every spark; it must be called even when the firework has
 * finished, as redrawing the chart leaves the overlay alone.
 */
export function launchFirework(overlay: DrawnOverlay, centre: Point, colours: readonly string[]): () => void {
  const sparks = BURSTS.flatMap(({ delay, dx, dy, reach }: (typeof BURSTS)[number]): InstanceType<typeof graphic.Circle>[] =>
    Array.from({ length: SPARKS }, (_: unknown, index: number): InstanceType<typeof graphic.Circle> => {
      const angle = (index / SPARKS) * 2 * Math.PI;
      // Alternate long and short, so it looks like a burst and not a ring.
      const distance = reach * (index % 2 === 0 ? 1 : 0.62);
      const cx = centre.x + dx;
      const cy = centre.y + dy;
      const spark = new graphic.Circle({
        shape: { cx, cy, r: 2.6 },
        style: { fill: colours[index % colours.length], opacity: 0 },
        silent: true,
        z: 100, // above the labels
      });
      spark.animateTo(
        { shape: { cx: cx + Math.cos(angle) * distance, cy: cy + Math.sin(angle) * distance + DROP, r: 1 } },
        { duration: FLIGHT, delay, easing: "cubicOut" },
      );
      // Hidden until its burst starts, then bright for most of the flight.
      spark.animate("style").when(delay, { opacity: 0 }).when(delay + 1, { opacity: 1 })
        .when(delay + FLIGHT * 0.55, { opacity: 1 }).when(delay + FLIGHT, { opacity: 0 }).start();
      return spark;
    }));
  sparks.forEach(overlay.add);
  return (): void => sparks.forEach(overlay.remove);
}
