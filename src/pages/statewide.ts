// Entry for the statewide page: its controls and chart are wired up here.
import "#src/frame/page.css";
import { readParam, replaceParam } from "#src/dom/query-param.ts";
import { requireElement } from "#src/dom/require-element.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { mountSankey } from "#src/sankey/mount-chart.ts";
import { loadElectorates } from "#src/site-data/electorates.ts";
import { fillPartyPicker } from "#src/statewide/party-picker.ts";
import { statewideOption } from "#src/statewide/statewide-option.ts";
import { chartDescription, exclusionsNote, preferenceRatio } from "#src/statewide/statewide-text.ts";
import { stateLedgers } from "#src/vote-model/state-ledgers.ts";

const PARTY_PARAM = "party";
const DEFAULT_PARTY = "ON";

const select = requireElement("party-select", HTMLSelectElement);
const note = requireElement("party-note", HTMLParagraphElement);
const ratio = requireElement("party-ratio", HTMLParagraphElement);
const chart = mountSankey(requireElement("party-sankey", HTMLDivElement));

// The data never changes while the page is open, so it is summed once.
const ledgers = stateLedgers(loadElectorates(), PARTY_DICTIONARY, false);

/** Shows one party: its notes, then the chart. Throws for a key that has no ledger. */
function render(partyKey: string): void {
  const ledger = ledgers.get(partyKey);
  if (!ledger) throw new Error(`No state-wide ledger for "${partyKey}"`);

  // Text first, as its line count decides how much height is left for the chart.
  note.textContent = exclusionsNote(partyKey, ledger);
  ratio.textContent = preferenceRatio(ledger);

  const view = {
    partyKey,
    ledger,
    dictionary: PARTY_DICTIONARY,
    includeOwn: false,
    expanded: false,
    description: chartDescription(partyKey, ledger, PARTY_DICTIONARY),
  };
  chart.show((size) => statewideOption(view, size));
}

const initial = fillPartyPicker(select, [...ledgers.keys()], PARTY_DICTIONARY, readParam(PARTY_PARAM), DEFAULT_PARTY);
select.addEventListener("change", () => {
  replaceParam(PARTY_PARAM, select.value);
  render(select.value);
});
render(initial);
