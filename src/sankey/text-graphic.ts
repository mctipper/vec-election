/** Free-standing text on a chart, for what a sankey node's single label cannot carry. */
import { MUTED } from "#src/sankey/theme.ts";

/** An ECharts `graphic` text element, placed in chart pixels. */
export interface TextGraphic {
  readonly type: "text";
  readonly silent: true;
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly style: {
    readonly text: string;
    readonly fill: string;
    readonly font: string;
    readonly align: "left" | "center" | "right";
    readonly verticalAlign: "middle";
    readonly lineHeight?: number;
    readonly backgroundColor?: string;
    readonly padding?: number | number[];
    readonly borderRadius?: number;
  };
  /** Where its entrance starts from. Left out, the text is there at once. */
  readonly enterFrom?: { readonly style: { readonly opacity: number } };
  /** Timing of that entrance, in milliseconds. */
  readonly enterAnimation?: { readonly delay: number; readonly duration: number };
}

/** Small muted text that ignores the pointer, anchored at its vertical middle. */
export function textGraphic(
  text: string,
  position: { readonly x: number; readonly y: number },
  align: TextGraphic["style"]["align"] = "center",
): TextGraphic {
  return {
    type: "text",
    silent: true,
    ...position,
    style: { text, fill: MUTED, font: "600 11px sans-serif", align, verticalAlign: "middle" },
  };
}
