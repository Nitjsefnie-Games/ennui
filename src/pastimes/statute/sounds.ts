import type { Sound, Sounds, Touch } from '../../ui/hearing.ts';

const chalk = (at: number, pitch: number, to: number, out = 0.07): Touch => ({ at, pitch, to, air: 6, up: 0.02, out, loud: 0.07 });
const slate = (at: number, pitch: number, loud = 0.1): Touch => ({ at, pitch, of: [1, 1.86, 3.3], out: 0.05, loud });
const writes: Sound = [chalk(0, 2900, 3500), chalk(0.12, 3600, 2800), chalk(0.23, 3000, 3700, 0.1)];
const wipes: Sound = [{ pitch: 1500, to: 1900, air: 0.9, up: 0.08, out: 0.12, loud: 0.04 }, { at: 0.2, pitch: 1900, to: 1400, air: 0.9, up: 0.08, out: 0.14, loud: 0.04 }];

/** Chalk on slate. */
export const statuteSounds: Sounds = {
  done: { count: writes, change: writes, forbid: writes, restore: writes, uncount: wipes, strike: wipes, grant: [slate(0, 980, 0.065), slate(0.13, 1240, 0.065)], refuse: [slate(0, 980, 0.065)] },
  comes: { petition: [slate(0, 820, 0.05), slate(0.16, 820, 0.065), slate(0.32, 820, 0.05)] },
  // The chalk breaks.
  wrong: [{ pitch: 4600, air: 2, out: 0.025, loud: 0.03 }, slate(0, 1700), slate(0.2, 1420, 0.07), slate(0.31, 1230, 0.06), slate(0.39, 1080, 0.05), slate(0.45, 960, 0.04)],
};
