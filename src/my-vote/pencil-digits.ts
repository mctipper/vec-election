/**
 * Numbers as if pencilled into a square, shown at once or drawn stroke by stroke. Every digit is a
 * fixed path under a fixed grain, so a number always looks the same. Styled by `pencil-digits.css`.
 */

// One or two strokes a digit, on a 20 by 30 grid, in the order a hand would draw them.
const STROKES: readonly (readonly string[])[] = [
  ["M12 2C5 3 2 10 3 17C4 25 9 28 13 25C18 21 19 10 15 4C14 2 12 1 9 3"],
  ["M6 8C8 6.5 10 4.5 12 2C11.5 10 11 18 10.5 27"],
  ["M4 8C5 2 15 0 16 7C17 14 8 19 3 26C8 25 13 26 18 25"],
  ["M4 5C8 0 17 2 15 8C14 12 10 13 8 13C13 12 18 16 16 21C14 28 6 28 3 23"],
  ["M12 2C10 8 6 13 3 18C8 18 13 17 18 17", "M14 10C13.5 16 13 22 13 28"],
  ["M6 3C5.5 7 5 10 5 13C10 10 17 12 16 19C15 27 7 28 3 24", "M6 3C10 3.5 13 3 17 2"],
  ["M14 2C7 6 3 13 4 20C5 28 15 28 16 21C17 14 8 13 5 19"],
  ["M3 4C8 3.5 13 4 17 3C13 11 10 18 8 27"],
  ["M15 6C12 0 4 2 5 8C6 13 15 14 16 20C17 28 4 29 4 21C4 15 14 12 15 6"],
  ["M16 7C13 0 4 3 5 10C6 15 14 14 16 7C16 14 15 21 12 28"],
];

const DIGIT_MS = 320;
const SVG_NS = "http://www.w3.org/2000/svg";
const GRAIN_ID = "pencil-grain";
const DRAWING_CLASS = "drawing";

// Fixed noise with a fixed seed: it roughens the edge of a stroke and leaves small gaps in it.
const GRAIN = `<filter id="${GRAIN_ID}" filterUnits="userSpaceOnUse" x="0" y="0" width="44" height="44">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="noise"/>
  <feDisplacementMap in="SourceGraphic" in2="noise" scale=".9" result="rough"/>
  <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.1" result="holes"/>
  <feComposite in="rough" in2="holes" operator="in"/>
</filter>`;

/**
 * The pencilled `number`, a whole number of at least 0, filling whatever holds it. With `draw`,
 * it is drawn one stroke after another, unless the visitor asks for reduced motion.
 *
 * Hidden from screen readers, so whatever holds it must say the number. Side effect: the first
 * call adds the grain, which every number shares, to the document.
 */
export function pencilNumber(number: number, draw: boolean): SVGSVGElement {
  addGrain();
  const digits = [...String(number)].map(Number);
  let delay = 0;
  const groups = digits.map((digit: number, place: number): string => {
    const strokes = STROKES[digit] ?? [];
    // A lone digit sits in the middle of the square; two sit side by side.
    const position = digits.length === 1 ? "translate(10.5 4.5) scale(1.15)" : `translate(${2.5 + place * 19} 7)`;
    const paths = strokes.map((path: string): string => {
      const time = DIGIT_MS / strokes.length;
      const timing = draw ? ` style="animation-duration:${time}ms;animation-delay:${delay}ms"` : "";
      delay += time;
      return `<path pathLength="1" d="${path}"${timing}/>`;
    });
    return `<g transform="${position}">${paths.join("")}</g>`;
  });

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 44 44");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("pencil-digits");
  svg.classList.toggle(DRAWING_CLASS, draw);
  svg.innerHTML = `<g filter="url(#${GRAIN_ID})">${groups.join("")}</g>`;
  return svg;
}

/**
 * Shows every number within `root` as already drawn. Without this, one that was drawn would be
 * drawn again each time it is shown after being hidden.
 */
export function finishDrawing(root: Element): void {
  for (const svg of root.querySelectorAll(`.pencil-digits.${DRAWING_CLASS}`)) svg.classList.remove(DRAWING_CLASS);
}

/** Puts the grain in the document once. It takes no room, but must not be `display: none`. */
function addGrain(): void {
  if (document.getElementById(GRAIN_ID)) return;
  const defs = document.createElementNS(SVG_NS, "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.setAttribute("aria-hidden", "true");
  defs.style.position = "absolute";
  defs.innerHTML = GRAIN;
  document.body.append(defs);
}
