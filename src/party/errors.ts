/** Errors raised by the party dictionary. */

/** The dictionary file itself is malformed or inconsistent. */
export class PartyDictionaryError extends Error {
  /** Prefixes the detail so the failing file is obvious. */
  constructor(detail: string) {
    super(`Invalid party dictionary: ${detail}`);
    this.name = "PartyDictionaryError";
  }
}

/** A label or key that the dictionary does not list; silently counting it as OTH would corrupt totals. */
export class UnknownPartyError extends Error {
  /** `kind` says which lookup failed; `value` is quoted so stray whitespace shows. */
  constructor(kind: "label" | "key", value: string) {
    super(`Unknown party ${kind}: "${value}" is not in the party dictionary`);
    this.name = "UnknownPartyError";
  }
}
