// Entry for the electorate page: its controls and chart are wired up here.
import "#src/frame/page.css";
import { loadElectorates } from "#src/site-data/electorates.ts";

// Loaded on arrival so bad data fails loudly instead of being charted.
loadElectorates();
