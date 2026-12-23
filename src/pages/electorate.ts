// Entry for the electorate page: its controls and chart are wired up here.
import "#src/frame/page.css";
import "#src/picker/search-picker.css";
import "#src/electorate/electorate-page.css";
import { readParam, replaceParam } from "#src/dom/query-param.ts";
import { requireElement } from "#src/dom/require-element.ts";
import type { Electorate } from "#src/election/types.ts";
import { electorateDescription } from "#src/electorate/electorate-description.ts";
import { electorateOption } from "#src/electorate/electorate-option.ts";
import { electorateSummary } from "#src/electorate/electorate-summary.ts";
import { preferenceShade } from "#src/electorate/preference-shade.ts";
import { PARTY_DICTIONARY } from "#src/party/victorian-parties.ts";
import { mountSearchPicker } from "#src/picker/search-picker.ts";
import { mountSankey } from "#src/sankey/mount-chart.ts";
import { loadElectorates } from "#src/site-data/electorates.ts";
import { electorateStages, finalTwo } from "#src/vote-model/electorate-stages.ts";

const ELECTORATE_PARAM = "electorate";

const input = requireElement("electorate-select", HTMLInputElement);
const list = requireElement("electorate-list", HTMLUListElement);
const primaryKey = requireElement("key-primary", HTMLSpanElement);
const preferenceKey = requireElement("key-preferences", HTMLSpanElement);
const keyPoint = requireElement("electorate-note", HTMLParagraphElement);
const chart = mountSankey(requireElement("sankey-chart", HTMLDivElement));

const electorates = loadElectorates();
const bySlug = new Map(electorates.map((electorate) => [electorate.slug, electorate]));

/** Shows one electorate: the key and key point, then the chart. */
function render(electorate: Electorate): void {
  const stages = electorateStages(electorate, PARTY_DICTIONARY);
  const [winner] = finalTwo(electorate, stages);

  // Text first, as its line count decides how much height the chart has.
  primaryKey.style.background = winner.colour;
  preferenceKey.style.background = preferenceShade(winner.colour);
  keyPoint.textContent = electorateSummary(electorate, stages);

  const view = {
    stages,
    totalVotes: electorate.grandTotal,
    description: electorateDescription(electorate, stages),
  };
  chart.show((size) => electorateOption(view, size));
}

// The list is sorted by name, so the first is the default. An unknown or missing slug gets it.
const initial = bySlug.get(readParam(ELECTORATE_PARAM) ?? "") ?? electorates[0];
if (!initial) throw new Error("No electorate to show");

mountSearchPicker({
  input,
  list,
  options: electorates.map(({ slug, electorate }) => ({ value: slug, label: electorate })),
  value: initial.slug,
  onPick: (slug) => {
    const picked = bySlug.get(slug);
    if (!picked) throw new Error(`No electorate "${slug}"`);
    replaceParam(ELECTORATE_PARAM, slug);
    render(picked);
  },
});
render(initial);
