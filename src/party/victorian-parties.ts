/** The committed dictionary, shared by the site and the scraper. */
import { createPartyDictionary } from "#src/party/dictionary.ts";
import file from "#src/reference/parties.json" with { type: "json" };

// Widened on purpose: the inferred JSON type must not stand in for validation.
const raw: unknown = file;

/** Validated on import, so a bad dictionary stops the program before any figure is produced. */
export const PARTY_DICTIONARY = createPartyDictionary(raw);
