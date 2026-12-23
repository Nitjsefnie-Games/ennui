import type { Sounds, Touch } from '../../ui/hearing.ts';

const knock = (at: number, loud: number): Touch => ({ at, pitch: 390, of: [1, 2.2], out: 0.09, loud });

/** Tallow, breath and flame. */
export const emberSounds: Sounds = {
  done: {
    light: [{ pitch: 3400, to: 5200, air: 1, up: 0.02, out: 0.11, loud: 0.03 }, { at: 0.12, pitch: 1300, to: 700, air: 0.8, up: 0.07, out: 0.45, loud: 0.03 }],
    kindle: [{ pitch: 1300, to: 700, air: 0.8, up: 0.07, out: 0.45, loud: 0.03 }],
    trim: [{ pitch: 4200, air: 4, out: 0.03, loud: 0.04 }, { at: 0.08, pitch: 3100, of: [1, 1.52], out: 0.04, loud: 0.07 }],
    feed: [{ pitch: 460, to: 300, out: 0.13, loud: 0.1 }, { pitch: 900, to: 500, air: 1.5, out: 0.1, loud: 0.03 }],
    shield: [{ pitch: 750, to: 480, air: 1.5, up: 0.08, out: 0.2, loud: 0.045 }],
  },
  comes: {
    draught: [{ pitch: 420, to: 900, air: 2, up: 0.45, out: 0.5, loud: 0.03 }],
    door: [{ pitch: 380, to: 760, air: 3, up: 0.6, out: 0.6, loud: 0.03 }],
  },
  told: {
    knocking: [knock(0, 0.1), knock(0.24, 0.08), knock(0.48, 0.09)],
    knockagain: [knock(0, 0.09), knock(0.24, 0.07)],
  },
  // A breath, and then no flame.
  wrong: [{ pitch: 1800, to: 420, air: 1, up: 0.03, out: 0.45, loud: 0.03 }, { at: 0.12, pitch: 560, to: 350, up: 0.05, out: 0.55, loud: 0.05 }],
};
