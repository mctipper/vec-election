/** The short form of a candidate's name, as charts and sentences use it. */

// The start of the text, or whatever can precede a capital inside a surname.
const WORD_START = /(^|[\s'’-])\p{L}/gu;

/**
 * The part before the comma of "SURNAME, Given", recased, keeping hyphenated and apostrophed
 * names capitalised. The VEC publishes capitals only, so "McKeeman" comes out as "Mckeeman":
 * accepted, as correcting it would need a hand-kept list.
 */
export function surname(name: string): string {
  return (name.split(",")[0] ?? name).toLowerCase().replace(WORD_START, (match: string): string => match.toUpperCase());
}
