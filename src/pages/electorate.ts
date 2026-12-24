// Entry for the electorate page: its controls and chart are wired up here.
import "#src/frame/page.css";
import "#src/picker/search-picker.css";
import "#src/electorate/electorate-page.css";
import { readParam, replaceParam } from "#src/dom/query-param.ts";
import { requireElement } from "#src/dom/require-element.ts";
import type { DistributionRound, Electorate } from "#src/election/types.ts";
import { electorateDescription, roundDescription } from "#src/electorate/electorate-description.ts";
import { electorateOption } from "#src/electorate/electorate-option.ts";
import { electorateSummary } from "#src/electorate/electorate-summary.ts";
import { preferenceShade } from "#src/electorate/preference-shade.ts";
import { ShownCount, type Shown } from "#src/electorate/shown-count.ts";
import { roundAnimation } from "#src/electorate/step-animation.ts";
import { mountStepControls, type StepAction } from "#src/electorate/step-controls.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { mountSearchPicker, type PickerOption } from "#src/picker/search-picker.ts";
import { mountSankey, type ChartSize } from "#src/sankey/mount-chart.ts";
import type { SankeyChartOption } from "#src/sankey/chart-option.ts";
import { loadElectorates } from "#src/site-data/electorates.ts";
import { logVersion } from "#src/version/log-version.ts";
import { electorateStages, finalTwo, roundOutcome, type Standing } from "#src/vote-model/electorate-stages.ts";

const ELECTORATE_PARAM = "electorate";

// First, so the version is known even if the page then fails.
logVersion();

const input = requireElement("electorate-select", HTMLInputElement);
const list = requireElement("electorate-list", HTMLUListElement);
const primaryKey = requireElement("key-primary", HTMLSpanElement);
const preferenceKey = requireElement("key-preferences", HTMLSpanElement);
const keyPoint = requireElement("electorate-note", HTMLParagraphElement);
const chart = mountSankey(requireElement("sankey-chart", HTMLDivElement));

const electorates = loadElectorates();
const bySlug = new Map(
  electorates.map((electorate: Electorate): [string, Electorate] => [electorate.slug, electorate]),
);

const count = new ShownCount();

const controls = mountStepControls(
  {
    container: requireElement("step-controls", HTMLDivElement),
    previous: requireElement("btn-back", HTMLButtonElement),
    start: requireElement("btn-start", HTMLButtonElement),
    next: requireElement("btn-forward", HTMLButtonElement),
    reset: requireElement("btn-reset", HTMLButtonElement),
    status: requireElement("step-line", HTMLSpanElement),
    position: requireElement("step-status", HTMLSpanElement),
    eliminated: requireElement("step-out", HTMLSpanElement),
    announcement: requireElement("step-announcement", HTMLParagraphElement),
  },
  (action: StepAction): void => {
    // Only going forwards plays the round; Start asks for "next" too.
    draw(count.press(action), action === "next");
  },
);

/**
 * Draws the current step: the controls, then the chart, playing the round if `animate`.
 * The words are final at once; only the chart is revealed over time.
 */
function draw({ electorate, stages, state: current }: Shown, animate: boolean = false): void {
  const { step, rounds } = current;
  // Text first, as its line count decides how much height the chart has.
  controls.show(current, step ? roundOutcome(electorate, stages, step).excluded : null);

  const view = {
    electorate,
    stages,
    step,
    description: step
      ? roundDescription(electorate, stages, step)
      : electorateDescription(electorate, stages),
  };
  chart.show(
    (size: ChartSize): SankeyChartOption => electorateOption(view, size),
    animate && step > 0 ? roundAnimation(step, step === rounds) : undefined,
  );
}

/** Shows one electorate from its overview: the key and key point, then the controls and chart. */
function render(electorate: Electorate): void {
  const stages = electorateStages(electorate, PARTY_DICTIONARY);
  const [winner] = finalTwo(electorate, stages);

  primaryKey.style.background = winner.colour;
  preferenceKey.style.background = preferenceShade(winner.colour);
  keyPoint.textContent = electorateSummary(electorate, stages);

  controls.prepare(electorate.rounds.map(
    (_: DistributionRound, index: number): Standing => roundOutcome(electorate, stages, index + 1).excluded,
  ));
  draw(count.open(electorate, stages));
}

// The list is sorted by name, so the first is the default. An unknown or missing slug gets it.
const initial = bySlug.get(readParam(ELECTORATE_PARAM) ?? "") ?? electorates[0];
if (!initial) throw new Error("No electorate to show");

mountSearchPicker({
  input,
  list,
  options: electorates.map(({ slug, electorate }: Electorate): PickerOption => ({ value: slug, label: electorate })),
  value: initial.slug,
  onPick: (slug: string): void => {
    const picked = bySlug.get(slug);
    if (!picked) throw new Error(`No electorate "${slug}"`);
    replaceParam(ELECTORATE_PARAM, slug);
    render(picked);
  },
});
render(initial);
