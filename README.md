# vec-election

Where preferences went in the 2026 Victorian Election: a static site with a landing page that introduces three pages.

- **Statewide Preference Flow**: the preferences each party received and gave across all 88 electorates.
- **Electorate Preference Flow**: every round of the count in one electorate, all at once or one elimination at a time.
- **My Vote**: fill in a ballot and see where that vote would have gone in the real count. Nothing entered is saved or sent anywhere.

`?party=` opens Statewide on a particular party, such as `statewide/?party=GRN`, and `?electorate=` opens Electorate on a particular electorate, such as `electorate/?electorate=footscray`. Without one, or with a name it does not know, each page asks for a choice and shows nothing else. Links to the old addresses, `/?party=` and `/electorate.html?electorate=`, are forwarded.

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
- **Names must match the VEC's.** Spell an electorate as in `scripts/scraper/2026-electorates.json`, including capitals.
- **Parties** are defined in `src/reference/parties.json`: name, abbreviation, group and colour. A party missing from it is an error, never quietly counted as OTH.

After a scrape, review the changes with `git diff src/data`, then run `npm test`. If the VEC has corrected a count, the reference figures in the tests will fail: update them with the data, and in the same commit.

## Deployment

The site is at <https://mctipper.github.io/vec-election/>, published by `.github/workflows/deploy.yml`.

- **When.** Every push to `main` deploys, unless it only changes Markdown files or `docs/`. It can also be run by hand from the Actions tab.
- **What.** It installs from the lockfile, runs the unit tests, type checks, builds and publishes `dist/`. A failure at any step leaves the live site as it was.
- **Data.** The scraper never runs in the workflow. New figures are scraped locally, reviewed and committed.
- **Setup.** The repo's Pages source is set to GitHub Actions, and Node's version comes from `.nvmrc`.

## Versioning

Versions follow [semantic versioning](https://semver.org), as read by someone using the site:

| Change | Example | Bump |
| --- | --- | --- |
| Major | A redesign, or shared `?party=` or `?electorate=` links stop working | `2.0.0` |
| Minor | A new page, chart or option | `1.1.0` |
| Patch | A fix, a wording change or corrected data | `1.0.1` |

`package.json` holds the version. Statewide, Electorate and My Vote log it to the browser console, such as `vec-election v1.1.0`, which shows what is deployed. The landing page logs nothing.

To release:

1. On a `release/vX.Y.Z` branch, run `npm version X.Y.Z --no-git-tag-version` and commit it.
2. Open a pull request to `main` and merge it, which deploys the site.
3. Check the version in the live site's console.
4. Create a GitHub release with the tag `vX.Y.Z` on `main`, with notes on what changed. The tag comes last, so it only ever marks a version that was deployed.

## Code

| Folder | Holds |
| --- | --- |
| `src/election`, `src/party`, `src/json` | Data types, validation and the party dictionary, shared with the scraper |
| `src/vote-model` | All vote arithmetic, with no rendering |
| `src/statewide`, `src/electorate`, `src/my-vote` | Each page's HTML, entry script and what is specific to it. The landing page is `src/index.html` |
| `src/sankey` | Chart helpers shared by Statewide and Electorate |
| `src/version` | Logs the deployed version to the console |
| `src/frame`, `vite` | The shared header and footer, added at build time |
| `public` | Files published as they are: the favicon and the forward from the old Electorate address |
| `scripts` | The scraper, and the list of electorates it reads |
| `tests` | Unit tests, mirroring `src` and `scripts` |

**ECharts is pinned to exactly 5.6.0.** The step animation reads chart internals that have no public API, so any other version could break it. `npm audit` reports GHSA-fgmj-fm8m-jvvx against this version; it only affects the "Lines" series with the default tooltip, and the site uses neither.

Domain terms are defined in `GLOSSARY.md`.
