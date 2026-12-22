import type { Sound, Sounds, Touch } from '../../ui/hearing.ts';

const drop = (at: number, pitch: number, loud = 0.06): Touch => ({ at, pitch, to: pitch * 1.7, up: 0.005, out: 0.08, loud });
const sinks = (at: number, pitch: number): Touch => ({ at, pitch, to: pitch * 0.62, up: 0.015, out: 0.14, loud: 0.07 });
const bell: Sound = [{ pitch: 1240, of: [1, 2.41, 3.9], out: 0.9, loud: 0.02 }];

/** Water, and wet sand. */
export const tideSounds: Sounds = {
  done: {
    dig: [{ pitch: 1500, to: 800, air: 1, up: 0.05, out: 0.16, loud: 0.04 }],
    heap: [{ pitch: 620, air: 1.5, out: 0.07, loud: 0.1 }, { at: 0.15, pitch: 560, air: 1.5, out: 0.09, loud: 0.1 }],
    bell,
  },
  comes: {
    turn: [{ pitch: 520, to: 1200, air: 0.8, up: 0.5, out: 0.7, loud: 0.03 }],
    bell,
    came: [drop(0, 640), drop(0.19, 820)],
    rain: [drop(0, 900, 0.03), drop(0.09, 1150, 0.035), drop(0.15, 820, 0.03), drop(0.26, 1050, 0.04), drop(0.31, 760, 0.03), drop(0.44, 980, 0.03)],
  },
  // The bucket was full already. It is a small thing, and must not wear out the ear for a large one.
  told: { full: [{ pitch: 830, of: [1, 1.47, 2.09], out: 0.12, loud: 0.05 }] },
  // It runs out.
  wrong: [sinks(0, 760), sinks(0.13, 640), sinks(0.24, 540), sinks(0.37, 440)],
};
