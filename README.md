# vec-election

Where preferences went in the 2026 Victorian Election: a static site with two pages.

- **Statewide Preference Flow**: the preferences each party received and gave across all 88 electorates.
- **Electorate Preference Flow**: every round of the count in one electorate, all at once or one elimination at a time.

`?party=` and `?electorate=` open a page on a particular party or electorate, such as `?party=GRN` or `?electorate=footscray`.

## Getting started

Needs Node 26, which `nvm use` picks up from `.nvmrc`.

```sh
nvm use
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Serves the site locally, reloading on changes |
| `npm run typecheck` | Type checks the site, scripts and tests |
| `npm test` | Runs the unit tests once |
| `npm run test:watch` | Runs the unit tests on every change |
| `npm run build` | Type checks, then builds the site into `dist/` |
| `npm run preview` | Serves the built site under `/vec-election/`, as GitHub Pages will |
| `npm run scrape -- <Electorate>` | Fetches one electorate, such as `Albert-Park` or `Narre-Warren-South` |
| `npm run scrape -- all` | Fetches all 88 electorates, one at a time |

## Data

The figures come from the VEC's public results pages. The scraper writes one file per electorate to `src/data/`, and the site bundles them at build time, so there is no copy step.

- **Checked before writing.** The scraper replays each count and refuses data that does not add up, leaving the existing file alone. A full run carries on past a failure, lists what failed at the end, and exits with an error.
- **Checked again on loading.** The site uses the same rules, so a bad file stops the page rather than showing wrong figures.
- **Names must match the VEC's.** Spell an electorate as in `2026-electorates.json`, including capitals.
- **Parties** are defined in `src/reference/parties.json`: name, abbreviation, group and colour. A party missing from it is an error, never quietly counted as OTH.

After a scrape, review the changes with `git diff src/data`, then run `npm test`. If the VEC has corrected a count, the reference figures in the tests will fail: update them with the data, and in the same commit.

## Code

| Folder | Holds |
| --- | --- |
| `src/election`, `src/party`, `src/json` | Data types, validation and the party dictionary, shared with the scraper |
| `src/vote-model` | All vote arithmetic, with no rendering |
| `src/statewide`, `src/electorate` | What is specific to each page |
| `src/sankey` | Chart helpers shared by both pages |
| `src/pages` | Page entries, which wire controls to charts |
| `src/frame`, `vite` | The shared header and footer, added at build time |
| `scripts` | The scraper |
| `tests` | Unit tests, mirroring `src` and `scripts` |

**ECharts is pinned to exactly 5.6.0.** The step animation reads chart internals that have no public API, so any other version could break it. `npm audit` reports GHSA-fgmj-fm8m-jvvx against this version; it only affects the "Lines" series with the default tooltip, and the site uses neither.

Domain terms are defined in `GLOSSARY.md`. The spec and its tickets are in `.scratch/vec-election/`.
