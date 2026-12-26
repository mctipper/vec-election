/**
 * Reaches the bars and flows of an already drawn sankey, so they can be hidden and revealed.
 * The only module that touches ECharts internals.
 *
 * ECharts is pinned to exactly 5.6.0 in package.json because of this file: there is no public way
 * to get from a chart to its drawn elements, so any release, even a patch, may rename or reshape
 * what is read here. Before changing the version, watch a round play on the electorate page.
 *
 * Nothing about the internals is trusted: each is checked before anything is changed, so an
 * unexpected shape leaves the chart as drawn.
 */
import { graphic } from "echarts/core";

/** Something drawn whose opacity can be changed. */
export interface Fadeable {
  setOpacity(opacity: number): void;
  /** Eases to the opacity over `duration` milliseconds. */
  fadeTo(opacity: number, duration: number): void;
}

/** A bar's label. */
export interface DrawnLabel extends Fadeable {
  /** The top left corner of its text, in chart pixels. Throws `DrawnSankeyError` if it is not laid out. */
  corner(): { readonly x: number; readonly y: number };
  /** Lets it show in full while the chart is still sweeping in. */
  ignoreSweep(): void;
}

/** A layer over the chart. What is added stays through redraws until it is removed. */
export interface DrawnOverlay {
  add(shape: Displayable): void;
  remove(shape: Displayable): void;
}
type Displayable = InstanceType<typeof graphic.Circle>;

/** One node's bar. Changes last only until the chart is next drawn. */
export interface DrawnBar extends Fadeable {
  /** The node's entry in the series data, as given to ECharts. */
  readonly item: unknown;
  /** The left and top edges and the height, in the series' own pixels. */
  readonly left: number;
  readonly top: number;
  readonly height: number;
  /** The opacity it was drawn with. */
  readonly opacity: number;
  /** Null when the node has no label. */
  readonly label: DrawnLabel | null;
  /** Hides all but the top `height` pixels. This also cuts off the label. */
  clipTo(height: number): void;
  /** Eases a clipped bar back to its full height, then removes the clip. */
  revealAll(duration: number): void;
  unclip(): void;
}

/** One link's ribbon. Assumes a left-to-right sankey. */
export interface DrawnFlow {
  /** The link's entry in the series data, as given to ECharts. */
  readonly item: unknown;
  /** Hides the whole ribbon. */
  close(): void;
  /** Uncovers a closed ribbon from its source end; does nothing to one that was never closed. */
  open(duration: number): void;
}

export interface DrawnSankey {
  readonly bars: readonly DrawnBar[];
  readonly flows: readonly DrawnFlow[];
  readonly overlay: DrawnOverlay;
}

/** The chart is not built the way this module expects. */
export class DrawnSankeyError extends Error {
  /** Says which part was unexpected, to show what an ECharts upgrade broke. */
  constructor(problem: string) {
    super(`Cannot reach the drawn sankey: ${problem}`);
    this.name = "DrawnSankeyError";
  }
}

// The slices of ECharts' private model and zrender's elements that are used here.
interface ChartInternals {
  getModel(): unknown;
  getZr(): unknown;
}
interface ModelInternals {
  getSeriesByIndex(index: number): unknown;
}
interface SeriesInternals {
  getData(type?: "edge"): unknown;
}
interface DataInternals {
  count(): unknown;
  getRawDataItem(index: number): unknown;
  getItemGraphicEl(index: number): unknown;
}
interface StyledElement {
  setStyle(key: "opacity", value: number): unknown;
  animateTo(target: { style: { opacity: number } }, config: { duration: number }): unknown;
}
interface LabelElement extends StyledElement {
  /** The matrix placing it on the chart, once drawn. */
  readonly transform?: unknown;
  /** Exempts it from every clip above it, the sweep included. */
  ignoreClip?: boolean;
  getBoundingRect(): unknown;
  markRedraw(): unknown;
}
interface OverlayInternals {
  add(shape: Displayable): unknown;
  remove(shape: Displayable): unknown;
}
interface ClippableElement extends StyledElement {
  readonly shape: unknown;
  readonly style: unknown;
  setClipPath(clip: InstanceType<typeof graphic.Rect>): unknown;
  removeClipPath(): unknown;
  getTextContent(): unknown;
}

/** Narrows to an object whose properties can be inspected. */
function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

/** Narrows to an object offering each named method. */
function hasMethods<T>(value: unknown, names: readonly (keyof T & string)[]): value is T {
  return isObject(value) && names.every((name: keyof T & string): boolean => typeof value[name] === "function");
}

/** Returns `value` as a `T`, or throws `DrawnSankeyError` naming what was missing. */
function expect<T>(value: unknown, names: readonly (keyof T & string)[], what: string): T {
  if (!hasMethods<T>(value, names)) throw new DrawnSankeyError(`unexpected ${what}`);
  return value;
}

/** Reads one number of an element's shape, throwing `DrawnSankeyError` if it is not there. */
function shapeNumber({ shape }: ClippableElement, key: string): number {
  const value = isObject(shape) ? shape[key] : undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new DrawnSankeyError(`no shape.${key}`);
  return value;
}

/** Narrows a drawn node or link element. */
function element(value: unknown): ClippableElement {
  return expect<ClippableElement>(
    value,
    ["setStyle", "animateTo", "setClipPath", "removeClipPath", "getTextContent"],
    "element",
  );
}

/** Wraps something with a style in the two ways its opacity is changed. */
function fadeable(target: StyledElement): Fadeable {
  return {
    setOpacity: (opacity: number): void => {
      target.setStyle("opacity", opacity);
    },
    fadeTo: (opacity: number, duration: number): void => {
      target.animateTo({ style: { opacity } }, { duration });
    },
  };
}

/** Wraps a label's text element. */
function drawnLabel(value: unknown): DrawnLabel {
  const text = expect<LabelElement>(value, ["setStyle", "animateTo", "getBoundingRect", "markRedraw"], "label");
  return {
    ...fadeable(text),
    corner(): { x: number; y: number } {
      const rect = text.getBoundingRect();
      const matrix = text.transform;
      if (!isObject(rect) || typeof rect.x !== "number" || typeof rect.y !== "number" || !isObject(matrix)) {
        throw new DrawnSankeyError("a label is not laid out");
      }
      // Labels are only ever moved, never scaled or turned, so the matrix's offsets are enough.
      const { 4: dx, 5: dy } = matrix;
      if (typeof dx !== "number" || typeof dy !== "number") throw new DrawnSankeyError("unexpected label position");
      return { x: rect.x + dx, y: rect.y + dy };
    },
    ignoreSweep(): void {
      text.ignoreClip = true;
      text.markRedraw();
    },
  };
}

/** Wraps a node's element. */
function bar(item: unknown, el: ClippableElement): DrawnBar {
  const x = shapeNumber(el, "x");
  const top = shapeNumber(el, "y");
  const width = shapeNumber(el, "width");
  const height = shapeNumber(el, "height");
  const opacity = isObject(el.style) && typeof el.style.opacity === "number" ? el.style.opacity : 1;
  const text = el.getTextContent();
  let clip: InstanceType<typeof graphic.Rect> | null = null;
  return {
    ...fadeable(el),
    item,
    left: x,
    top,
    height,
    opacity,
    label: text ? drawnLabel(text) : null,
    clipTo(shown: number): void {
      clip = new graphic.Rect({ shape: { x, y: top, width, height: shown } });
      el.setClipPath(clip);
    },
    revealAll(duration: number): void {
      clip?.animateTo({ shape: { height } }, { duration, done: (): void => {
        el.removeClipPath();
      } });
    },
    unclip(): void {
      el.removeClipPath();
    },
  };
}

/** Wraps a link's element. */
function flow(item: unknown, el: ClippableElement): DrawnFlow {
  const from = shapeNumber(el, "x1");
  const to = shapeNumber(el, "x2");
  let clip: InstanceType<typeof graphic.Rect> | null = null;
  return {
    item,
    close(): void {
      // Far taller than any chart, so only the width ever clips.
      clip = new graphic.Rect({ shape: { x: from, y: -5000, width: 0, height: 10000 } });
      el.setClipPath(clip);
    },
    open(duration: number): void {
      clip?.animateTo({ shape: { width: to - from } }, { duration, easing: "cubicInOut" });
    },
  };
}

/** Pairs each drawn element of a node or edge list with the item that produced it. */
function drawnItems<T>(value: unknown, wrap: (item: unknown, el: ClippableElement) => T): T[] {
  const data = expect<DataInternals>(value, ["count", "getRawDataItem", "getItemGraphicEl"], "series data");
  const count = data.count();
  if (typeof count !== "number") throw new DrawnSankeyError("unexpected data count");
  return Array.from({ length: count }, (_: unknown, index: number): T =>
    wrap(data.getRawDataItem(index), element(data.getItemGraphicEl(index))));
}

/**
 * Reads the first series of a drawn sankey chart, changing nothing.
 * Throws `DrawnSankeyError` if the chart is not as expected.
 */
export function drawnSankey(chart: unknown): DrawnSankey {
  const internals = expect<ChartInternals>(chart, ["getModel", "getZr"], "chart");
  const model = internals.getModel();
  const layer = expect<OverlayInternals>(internals.getZr(), ["add", "remove"], "drawing layer");
  const series = expect<ModelInternals>(model, ["getSeriesByIndex"], "model").getSeriesByIndex(0);
  const data = expect<SeriesInternals>(series, ["getData"], "series");
  return {
    bars: drawnItems(data.getData(), bar),
    flows: drawnItems(data.getData("edge"), flow),
    overlay: {
      add: (shape: Displayable): void => {
        layer.add(shape);
      },
      remove: (shape: Displayable): void => {
        layer.remove(shape);
      },
    },
  };
}
