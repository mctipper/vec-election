// Entry for the statewide page: its controls and chart are wired up here.
import { showChosen } from "#src/dom/choice-panel.ts";
import { readParam, replaceParam } from "#src/dom/query-param.ts";
import { requireElement } from "#src/dom/require-element.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import type { SankeyChartOption } from "#src/sankey/chart-option.ts";
import { mountSankey, type ChartSize } from "#src/sankey/mount-chart.ts";
import { loadElectorates } from "#src/site-data/electorates.ts";
import { partyChoices, selectedParty } from "#src/statewide/party-choices.ts";
import { fillPartyPicker } from "#src/statewide/party-picker.ts";
import { statewideOption } from "#src/statewide/statewide-option.ts";
import { chartDescription, exclusionsNote, preferenceRatio } from "#src/statewide/statewide-text.ts";
import { logVersion } from "#src/version/log-version.ts";
import { stateLedgers, type StateLedger } from "#src/vote-model/state-ledgers.ts";

const PARTY_PARAM = "party";
const MIN_HEIGHT = "460px";
const EXPANDED_MIN_HEIGHT = "660px"; // each extra party needs a label line of its own

// First, so the version is known even if the page then fails.
logVersion();

const choicePanel = {
  panel: requireElement("party-panel", HTMLElement),
  prompt: requireElement("party-prompt", HTMLParagraphElement),
};
const select = requireElement("party-select", HTMLSelectElement);
const includeOwn = requireElement("include-own", HTMLInputElement);
const expandOther = requireElement("expand-other", HTMLInputElement);
const note = requireElement("party-note", HTMLParagraphElement);
const ratio = requireElement("party-ratio", HTMLParagraphElement);
const chartBox = requireElement("party-sankey", HTMLDivElement);
const chart = mountSankey(chartBox);

// The data never changes while the page is open, so both settings are summed once.
const electorates = loadElectorates();
const collapsedLedgers = stateLedgers(electorates, PARTY_DICTIONARY, false);
const expandedLedgers = stateLedgers(electorates, PARTY_DICTIONARY, true);
const everyMinor = partyChoices(expandedLedgers, PARTY_DICTIONARY).minors;

/** The ledgers matching the OTH checkbox, which is the only record of that setting. */
function currentLedgers(): ReadonlyMap<string, StateLedger> {
  return expandOther.checked ? expandedLedgers : collapsedLedgers;
}

/**
 * Shows the selected party as the controls are set: its notes, then the chart. Throws if none is
 * selected. `sweep` is true only when the party has just been chosen, not when a checkbox redraws it.
 */
function render(sweep: boolean = false): void {
  const partyKey = select.value;
  const ledger = currentLedgers().get(partyKey);
  if (!ledger) throw new Error(`No state-wide ledger for "${partyKey}"`);

  showChosen(choicePanel, true);
  // Text and height first, as both decide how much room the chart has.
  note.textContent = exclusionsNote(partyKey, ledger);
  ratio.textContent = preferenceRatio(ledger);
  chartBox.style.setProperty("--sankey-min", expandOther.checked ? EXPANDED_MIN_HEIGHT : MIN_HEIGHT);

  const view = {
    partyKey,
    ledger,
    dictionary: PARTY_DICTIONARY,
    includeOwn: includeOwn.checked,
    expanded: expandOther.checked,
    description: chartDescription(partyKey, ledger, PARTY_DICTIONARY, includeOwn.checked),
  };
  chart.show((size: ChartSize): SankeyChartOption => statewideOption(view, size), { sweep });
}

/**
 * Rebuilds the dropdown for the OTH setting and selects the party that stands in for `wanted`.
 * Returns that party, or null when the dropdown is left asking for one.
 */
function offerParties(wanted: string | null): string | null {
  const choices = partyChoices(currentLedgers(), PARTY_DICTIONARY);
  const selected = selectedParty(wanted, choices, everyMinor);
  fillPartyPicker(select, choices, PARTY_DICTIONARY, selected);
  return selected;
}

select.addEventListener("change", (): void => {
  replaceParam(PARTY_PARAM, select.value);
  render(true);
});
// Wrapped, so the event is not taken for `sweep`.
includeOwn.addEventListener("change", (): void => render());
expandOther.addEventListener("change", (): void => {
  const previous = select.value;
  const selected = offerParties(previous);
  // Left alone otherwise, as the address already names this party.
  if (selected !== null && selected !== previous) replaceParam(PARTY_PARAM, selected);
  render();
});

// Set rather than read, so a state the browser restored cannot override the address.
const shared = readParam(PARTY_PARAM);
includeOwn.checked = false;
expandOther.checked = shared !== null && everyMinor.includes(shared);
if (offerParties(shared) === null) showChosen(choicePanel, false);
else render();
