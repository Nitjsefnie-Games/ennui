import type { Sound, Sounds, Touch } from '../../ui/hearing.ts';

const stone = (at: number, pitch: number, loud = 0.065, out = 0.1): Touch => ({ at, pitch, of: [1, 1.53, 2.32, 3.87], out, loud });
const grinds = (at: number, pitch: number, to: number): Touch => ({ at, pitch, to, air: 2.2, up: 0.1, out: 0.18, loud: 0.03 });
const chisel: Sound = [stone(0, 1900, 0.06), stone(0.12, 1780, 0.05)];
const shelf: Sound = [{ pitch: 1500, to: 900, air: 2.2, up: 0.03, out: 0.07, loud: 0.02 }, stone(0.08, 560)];
/** Said aloud, the wall says it as well. */
const aloud: Sound = [{ pitch: 392, of: [1, 2.01, 3.03], up: 0.07, out: 0.35, loud: 0.028 }, { at: 0.2, pitch: 523, of: [1, 2.01, 3.03], up: 0.07, out: 0.45, loud: 0.028 }];

/** Limestone. */
export const cipherSounds: Sounds = {
  done: {
    say: aloud, speak: aloud, ask: aloud, carve: [...chisel, stone(0.26, 1840, 0.05)], spare: [grinds(0, 620, 900)], aside: shelf, take: shelf, back: [grinds(0, 900, 620), stone(0.27, 500)],
    turn: [grinds(0, 650, 950)], swap: chisel, gloss: chisel,
  },
  comes: { stone: [grinds(0, 600, 900), stone(0.28, 640)] },
  // It comes off the wall.
  wrong: [stone(0, 640, 0.09), stone(0.15, 500, 0.09), stone(0.27, 400, 0.09, 0.3), { at: 0.28, pitch: 900, to: 380, air: 1.4, up: 0.02, out: 0.3, loud: 0.02 }],
};
