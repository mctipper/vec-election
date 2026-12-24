/**
 * Plays one round of the count on a drawn electorate sankey.
 *
 * The chart is drawn in its finished state first and parts of it are then hidden and revealed, so
 * stopping early or skipping the animation can never leave different figures on screen.
 */
import { preferenceShade } from "#src/electorate/preference-shade.ts";
import { drawnSankey, DrawnSankeyError, type DrawnBar, type DrawnFlow } from "#src/sankey/drawn-sankey.ts";
import { FIREWORK_DURATION, launchFirework } from "#src/sankey/firework.ts";
import { textWidth } from "#src/sankey/measure-text.ts";
import type { Playback } from "#src/sankey/mount-chart.ts";

// Milliseconds for each phase.
const LOOK = 350;
const HIGHLIGHT = 450;
const CARRY = 350;
const FLOW = 380;
const ALL_FLOWS = 2600; // crowded rounds speed up to stay within this
const DIMMED = 0.2;

const GOLD = "#F5B301"; // shows up beside every party's colour, black included
// Roughly the surname line of the last step's labels, to centre the firework on it.
const NAME_FONT = "700 12px sans-serif";
const NAME_MIDDLE = 7;

/** A bar with what the animation needs to know about its node. */
interface RoundBar {
  readonly bar: DrawnBar;
  readonly name: string;
  readonly surname: string;
  readonly colour: string;
  readonly stage: number;
  readonly excluded: boolean;
  /** Share of the bar held before the latest round. */
  readonly carriedShare: number;
}

/** A flow with what the animation needs to know about its link. */
interface RoundFlow {
  readonly flow: DrawnFlow;
  readonly target: string;
  /** Undefined for votes a candidate kept. */
  readonly transferIn: number | undefined;
}

/** Narrows to an object whose properties can be inspected. */
function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

/** Reads a bar's node back from the chart. Throws `DrawnSankeyError` if it is not a candidate's. */
function roundBar(bar: DrawnBar): RoundBar {
  const { item } = bar;
  if (isObject(item) && isObject(item.candidate)) {
    const { name, stage, candidate: { surname, colour, excluded, received, total } } = item;
    if (typeof name === "string" && typeof stage === "number" && typeof excluded === "boolean" &&
      typeof surname === "string" && typeof colour === "string" &&
      typeof received === "number" && typeof total === "number") {
      return { bar, name, surname, colour, stage, excluded, carriedShare: total > 0 ? 1 - received / total : 1 };
    }
  }
  throw new DrawnSankeyError("a node is not a candidate's bar");
}

/** Reads a flow's link back from the chart. Throws `DrawnSankeyError` if it is not a candidate's. */
function roundFlow(flow: DrawnFlow): RoundFlow {
  const { item } = flow;
  if (isObject(item)) {
    const { target, transferIn } = item;
    if (typeof target === "string" && (transferIn === undefined || typeof transferIn === "number")) {
      return { flow, target, transferIn };
    }
  }
  throw new DrawnSankeyError("a link is not between candidates' bars");
}

/**
 * The animation for round `step`: the bars before it, whoever is eliminated picked out, everyone
 * else's votes carried across, then the eliminated candidate's votes sent to each recipient from
 * the bottom up, each labelled as its votes land. `finale` ends it with a firework around the
 * winner's name, to show that the count is over.
 *
 * Expects the chart to show that round, finished. It leaves the chart altered in places, so the
 * caller must redraw once it is done or stopped. Throws `DrawnSankeyError`, having changed
 * nothing, if the chart is not as expected.
 */
export function roundAnimation(step: number, finale: boolean): Playback {
  return (chart: unknown, done: () => void): (() => void) => {
    const drawn = drawnSankey(chart);
    const nodes = drawn.bars.map(roundBar);
    const links = drawn.flows.map(roundFlow);
    const before = nodes.filter(({ stage }: RoundBar): boolean => stage === step - 1);
    const after = nodes
      .filter(({ stage }: RoundBar): boolean => stage === step)
      .sort((a: RoundBar, b: RoundBar): number => b.bar.top - a.bar.top);
    const loser = before.find(({ excluded }: RoundBar): boolean => excluded);
    if (!loser || after.length === 0) throw new DrawnSankeyError(`round ${step} is not on the chart`);
    const others = before.filter((node: RoundBar): boolean => node !== loser);
    // Only the phone's view, or a count of one round, has nothing but this round on screen.
    const oneRound = nodes.length === before.length + after.length;
    const transfers = new Map(links
      .filter(({ transferIn }: RoundFlow): boolean => transferIn === step)
      .map(({ target, flow }: RoundFlow): [string, DrawnFlow] => [target, flow]));
    // With every round on screen the kept votes are already a faint backdrop, so they stay as they are.
    const keeps = oneRound
      ? links
        .filter(({ transferIn }: RoundFlow): boolean => transferIn === undefined)
        .map(({ flow }: RoundFlow): DrawnFlow => flow)
      : [];

    const timers: ReturnType<typeof setTimeout>[] = [];
    let clearFirework = (): void => {};
    const stop = (): void => {
      timers.forEach((timer: ReturnType<typeof setTimeout>): void => clearTimeout(timer));
      clearFirework();
    };
    /** Schedules one change. A failure ends the round, so the chart is never left part hidden. */
    const at = (time: number, action: () => void): void => {
      timers.push(setTimeout((): void => {
        try {
          action();
        } catch (error) {
          console.warn("Ended the animation early", error);
          done();
        }
      }, time));
    };

    // ---- Starting picture: only the bars before the round ----
    for (const { bar } of before) bar.setOpacity(1);
    loser.bar.label?.setOpacity(0);
    for (const { bar, carriedShare } of after) {
      bar.setOpacity(oneRound ? 0 : DIMMED);
      bar.label?.setOpacity(0);
      bar.clipTo(bar.height * carriedShare);
    }
    for (const flow of [...transfers.values(), ...keeps]) flow.close();

    // ---- Pick out who is eliminated ----
    at(LOOK, (): void => {
      for (const { bar } of others) bar.fadeTo(DIMMED, HIGHLIGHT / 2);
      loser.bar.label?.fadeTo(1, HIGHLIGHT / 2);
    });

    // ---- Everyone else keeps what they had ----
    let time = LOOK + HIGHLIGHT;
    at(time, (): void => {
      for (const flow of keeps) flow.open(CARRY);
      for (const { bar } of after) bar.fadeTo(1, CARRY);
    });
    time += CARRY;

    // ---- The eliminated candidate's votes, one recipient at a time ----
    const each = Math.min(FLOW, ALL_FLOWS / after.length);
    for (const { bar, name } of after) {
      // Someone who received nothing has no transfer to open.
      at(time, (): void => transfers.get(name)?.open(each * 0.75));
      at(time + each * 0.75, (): void => bar.revealAll(each * 0.25));
      at(time + each, (): void => {
        bar.unclip(); // the clip would also cut off the label
        bar.label?.fadeTo(1, 150);
      });
      time += each;
    }

    // ---- Settle into the finished picture ----
    at(time + 150, (): void => {
      for (const { bar } of nodes) bar.fadeTo(bar.opacity, 200);
    });
    if (!finale) {
      at(time + 400, done);
      return stop;
    }

    // ---- The end of the count ----
    // The winner is the topmost bar, so their name has only just landed.
    const winner = after[after.length - 1];
    at(time, (): void => {
      const corner = winner?.bar.label?.corner();
      if (!winner || !corner) return;
      const centre = { x: corner.x + textWidth(winner.surname, NAME_FONT) / 2, y: corner.y + NAME_MIDDLE };
      clearFirework = launchFirework(drawn.overlay, centre, [winner.colour, GOLD, preferenceShade(winner.colour)]);
    });
    at(time + FIREWORK_DURATION, done);

    return stop;
  };
}
