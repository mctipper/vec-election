/** The one error raised for electorate data that cannot be trusted. */

/** Each check an electorate must pass. */
export type ValidationRule =
  | "schema"
  | "known-party"
  | "listed-candidate"
  | "first-preferences-total"
  | "still-in-count"
  | "round-total"
  | "two-remaining"
  | "progressive-totals"
  | "final-totals";

/** Names the electorate and the broken rule, both in the message and as properties. */
export class ElectorateValidationError extends Error {
  readonly electorate: string;
  readonly rule: ValidationRule;

  /** `detail` should give the figures that disagree, so the VEC page can be checked by hand. */
  constructor(electorate: string, rule: ValidationRule, detail: string, options?: ErrorOptions) {
    super(`${electorate} failed rule "${rule}": ${detail}`, options);
    this.name = "ElectorateValidationError";
    this.electorate = electorate;
    this.rule = rule;
  }
}
