# vec-election

2026 Victorian Election preference-flow data and dashboards.

## Data storage

Scraped election JSON files live under `src/data/` (one file per electorate: `<slug>.json`). The data collection script `scripts/scrape-vec-data.ts` writes directly into this directory, so no extra copy step is needed during `npm run build`. The Vite dashboard imports the data via `import.meta.glob('./src/data/*.json')` and the GitHub Pages publish step includes the built assets automatically.
