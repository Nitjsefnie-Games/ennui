export type Tone = readonly [number, number, number];
/** From here down there is no light to speak of, and the paper goes black. */
export const DARK = 0.15;
/** The paper near the light, halfway to its rim, and at the rim. */
const LIT: readonly [Tone, Tone, Tone] = [[255, 232, 178], [244, 194, 122], [230, 176, 110]];
export const BLACK: Tone = [18, 16, 15];

/** The paper everybody is seen against, for so much light (0 … 1): the three tones, and how much of the black behind them is covered. */
export function paper(light: number, flicker = 1): { tones: readonly [Tone, Tone, Tone]; cover: number } {
  const k = light < DARK ? light * 1.4 : (0.82 + 0.18 * light) * flicker;
  const tone = ([r, g, b]: Tone): Tone => [Math.round(r * k), Math.round(g * k), Math.round(b * k)];
  return { tones: [tone(LIT[0]), tone(LIT[1]), tone(LIT[2])], cover: Math.min(1, k * 1.6) };
}
