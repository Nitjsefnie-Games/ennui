import type { Sound, Sounds, Touch } from '../../ui/hearing.ts';

const step = (at: number, pitch: number, loud = 0.1): Touch => ({ at, pitch, air: 2, out: 0.08, loud });
const stitch: Sound = [{ pitch: 2700, to: 3300, air: 7, up: 0.02, out: 0.05, loud: 0.07 }];

/** Wool on linen. */
export const skirmishSounds: Sounds = {
  done: {
    // The cloth is shaken out.
    stand: [{ pitch: 800, to: 1700, air: 1.2, up: 0.05, out: 0.09, loud: 0.06 }, { at: 0.14, pitch: 760, to: 560, air: 1.5, up: 0.01, out: 0.12, loud: 0.06 }],
    tell: stitch,
    same: stitch,
    place: stitch,
  },
  comes: {
    // Somebody comes nearer, on wool.
    edge: [step(0, 430, 0.05), step(0.2, 480, 0.07), step(0.4, 540, 0.1)],
    held: [step(0, 540, 0.1), step(0.17, 500, 0.07), step(0.34, 470, 0.04)],
  },
  // Somebody falls over in it.
  wrong: [{ pitch: 1200, to: 420, air: 1.2, up: 0.03, out: 0.25, loud: 0.03 }, { at: 0.2, pitch: 620, to: 430, out: 0.13, loud: 0.1 }, { at: 0.38, pitch: 540, to: 360, out: 0.17, loud: 0.07 }],
};
