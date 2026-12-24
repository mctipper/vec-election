/** Colour arithmetic on the dictionary's `#RRGGBB` party colours. */

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

/** Mixes a colour towards white; 0 leaves it alone and 1 gives white. Throws for another format. */
export function tintHex(hex: string, whiteRatio: number): string {
  const tinted = channels(hex).map((channel: number): number => Math.round(channel + (255 - channel) * whiteRatio));
  return `#${tinted.map((channel: number): string => channel.toString(16).padStart(2, "0")).join("")}`;
}

/** Black or white, whichever has the higher WCAG contrast against the colour. Throws as `tintHex`. */
export function inkOn(hex: string): "#ffffff" | "#000000" {
  const [red = 0, green = 0, blue = 0] = channels(hex).map((value: number): number => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05 ? "#ffffff" : "#000000";
}

/** Splits a colour into red, green and blue, rejecting anything that would silently become NaN. */
function channels(hex: string): number[] {
  if (!HEX_COLOUR.test(hex)) throw new Error(`Not a #RRGGBB colour: "${hex}"`);
  return [1, 3, 5].map((start: number): number => parseInt(hex.slice(start, start + 2), 16));
}
