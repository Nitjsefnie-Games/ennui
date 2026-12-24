import type { Sound, Sounds } from '../../ui/hearing.ts';

const unfolds: Sound = [{ pitch: 1900, to: 3000, air: 1.2, up: 0.05, out: 0.1, loud: 0.022 }, { at: 0.16, pitch: 2500, to: 4200, air: 1.2, up: 0.05, out: 0.12, loud: 0.022 }];

/** Paper, and the sticks it is moved with. */
export const hamletSounds: Sounds = {
  done: {
    put: [{ pitch: 2300, to: 3000, air: 1.2, up: 0.04, out: 0.1, loud: 0.03 }, { at: 0.14, pitch: 1150, of: [1, 2.7], out: 0.04, loud: 0.06 }],
    feast: [{ pitch: 2300, to: 3200, air: 1.2, up: 0.04, out: 0.08, loud: 0.06 }, { at: 0.12, pitch: 2700, to: 3600, air: 1.2, up: 0.04, out: 0.08, loud: 0.06 }, { at: 0.24, pitch: 3100, to: 4000, air: 1.2, up: 0.04, out: 0.1, loud: 0.06 }],
  },
  comes: {
    // A sheet that settles on the ground.
    died: [{ pitch: 2600, to: 1300, air: 0.9, up: 0.12, out: 0.4, loud: 0.03 }],
    cough: [{ pitch: 1000, air: 1.6, up: 0.01, out: 0.08, loud: 0.03 }, { at: 0.17, pitch: 880, to: 700, air: 1.6, up: 0.01, out: 0.11, loud: 0.03 }],
  },
  told: { born: unfolds, stranger: unfolds, brought: unfolds, kin: unfolds },
  // Crumpled.
  wrong: [0, 0.05, 0.1, 0.17, 0.25, 0.35].map((at, i) => ({ at, pitch: 3800 * 0.8 ** i, air: 2.5, out: 0.05 + i * 0.015, loud: 0.09 })),
};
