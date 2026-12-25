/**
 * The vote path drawn as a list: rows of squares and marks down one line. Works nothing out,
 * placing only what the path's wording says. Styled by `vote-path.css`.
 */
import { pencilNumber } from "#src/my-vote/pencil-digits.ts";
import type {
  CandidateRow,
  EliminatedRow,
  FinalBar,
  FinalRow,
  PathRow,
  SkippedRow,
  SurvivedRow,
} from "#src/my-vote/vote-path-text.ts";

const TICK = '<svg viewBox="0 0 12 12"><path d="M2 6.5L5 9.5L10 3"/></svg>';
const CROSS = '<svg viewBox="0 0 12 12"><path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"/></svg>';

/**
 * Fills `list` with one item a row, replacing whatever it held.
 *
 * The items are always new, so their animation starts afresh, and only once the list is shown:
 * nothing is drawn while an ancestor is `hidden`. The list is told how many rows share the run.
 */
export function drawVotePath(list: HTMLOListElement, rows: readonly PathRow[]): void {
  list.style.setProperty("--rows", String(rows.length));
  list.replaceChildren(...rows.map((row: PathRow, index: number): HTMLLIElement => {
    const item = rowItem(row);
    item.style.setProperty("--row", String(index));
    return item;
  }));
}

/** The item for one row, by its kind. */
function rowItem(row: PathRow): HTMLLIElement {
  switch (row.kind) {
    case "candidate": return candidateItem(row);
    case "survived": return survivedItem(row);
    case "eliminated": return eliminatedItem(row);
    case "skipped": return skippedItem(row);
    case "final": return finalItem(row);
  }
}

/** A holder's square, name and arrival, with the solid line that lasts as long as they hold. */
function candidateItem({ number, numberLabel, name, colour, move, noActualVote, last }: CandidateRow): HTMLLIElement {
  const title = element("b", "name", element("span", "chip"), name);
  const item = element(
    "li",
    last ? "candidate last" : "candidate",
    rail("solid"),
    square(number, numberLabel),
    element("span", "words", title, element("span", noActualVote ? "move no-vote" : "move", move)),
  );
  item.style.setProperty("--colour", colour);
  return item;
}

/** A tick on the line for a round come through. */
function survivedItem({ colour, text, gain }: SurvivedRow): HTMLLIElement {
  const item = element(
    "li",
    "survived",
    rail("solid"),
    mark("tick", TICK),
    element("span", "words", text, element("em", "gain", gain)),
  );
  item.style.setProperty("--colour", colour);
  return item;
}

/** A cross where the holder left the count, and the broken line on to the next. */
function eliminatedItem({ text }: EliminatedRow): HTMLLIElement {
  return element("li", "eliminated", rail("broken"), mark("cross", CROSS), element("span", "words", text));
}

/** A small square off the line for a number passed over. */
function skippedItem({ number, numberLabel, text }: SkippedRow): HTMLLIElement {
  return element("li", "skipped", square(number, numberLabel), element("span", "words", text));
}

/** The end of the line: how the holder finished, with both totals. */
function finalItem({ colour, text, bars }: FinalRow): HTMLLIElement {
  const item = element(
    "li",
    "final",
    mark("end"),
    element("span", "words", element("b", "", text), element("span", "bars", ...bars.map(barElement))),
  );
  item.style.setProperty("--colour", colour);
  return item;
}

/** One finalist's name and total over a bar drawn to scale. */
function barElement({ label, colour, votes, share, held }: FinalBar): HTMLSpanElement {
  const length = element("span", "length");
  length.style.width = `${share * 100}%`;
  const bar = element("span", held ? "bar held" : "bar", element("span", "", label), element("span", "", votes), length);
  bar.style.setProperty("--colour", colour);
  return bar;
}

/** The line behind a row's mark. Decoration: the words say the same. */
function rail(style: "solid" | "broken"): HTMLSpanElement {
  return element("span", `rail ${style}`);
}

/** A square with its number pencilled in, already drawn, and said in words for screen readers. */
function square(number: number, numberLabel: string): HTMLSpanElement {
  return element("span", "number", pencilNumber(number, false), element("span", "spoken", numberLabel));
}

/** A round mark on the line, hidden from screen readers. `icon` is markup of this module's own. */
function mark(kind: "tick" | "cross" | "end", icon: string = ""): HTMLSpanElement {
  const circle = element("span", `mark ${kind}`);
  circle.setAttribute("aria-hidden", "true");
  circle.innerHTML = icon;
  return circle;
}

/** A new element with its classes and content. Strings become text, never markup. */
function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  classes: string,
  ...children: readonly (Node | string)[]
): HTMLElementTagNameMap[Tag] {
  const created = document.createElement(tag);
  created.className = classes;
  created.append(...children);
  return created;
}
