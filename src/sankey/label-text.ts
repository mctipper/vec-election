/** Makes data text safe to place in an ECharts label formatter. */

// Braces start placeholders and rich-text styles, and a pipe ends a style's name.
const LOOKALIKES: Readonly<Record<string, string>> = { "{": "｛", "}": "｝", "|": "｜" };

/**
 * Swaps the characters ECharts would read as markup for full-width ones that look the same, as
 * formatters have no escape syntax. Line breaks become spaces, so a name cannot add a line.
 */
export function labelText(text: string): string {
  return text.replace(/[{}|]/g, (character: string): string => LOOKALIKES[character] ?? character).replace(/[\r\n]+/g, " ");
}
