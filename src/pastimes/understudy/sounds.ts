import type { Sound, Sounds, Touch } from '../../ui/hearing.ts';

const wall = (at: number, pitch: number, loud = 0.08): Touch => ({ at, pitch, of: [1, 1.42, 2.1], out: 0.12, loud });
const paper = (at: number, pitch: number, to: number, out = 0.12): Touch => ({ at, pitch, to, air: 2.6, up: 0.04, out, loud: 0.035 });
const pin: Touch = { at: 0.16, pitch: 2500, of: [1, 1.7], out: 0.04, loud: 0.05 };
/** A chair that somebody has walked into, and the wall between. */
const chair: Sound = [wall(0, 170, 0.11), wall(0.14, 210, 0.07), { at: 0.2, pitch: 420, to: 300, air: 2, up: 0.03, out: 0.22, loud: 0.02 }];

/** Somebody at the window, and whoever is outside says something. */
const window_: Sound = [wall(0, 300, 0.05), { at: 0.15, pitch: 620, to: 540, up: 0.04, out: 0.2, loud: 0.03 }];

/** Paper, and what one hears through a wall that has been papered. */
export const understudySounds: Sounds = {
  done: { slip: [paper(0, 2200, 3400, 0.2)], forge: [paper(0, 2200, 3400, 0.2)], find: [paper(0, 1800, 3000, 0.2), pin], told: [wall(0, 280, 0.05), wall(0.18, 250, 0.05)], keep: [paper(0, 1700, 2100), pin], on: [paper(0, 1500, 1100, 0.1)], over: [wall(0, 330), wall(0.3, 330)], guess: [paper(0, 2000, 2600, 0.1)], turn: [paper(0, 1300, 2600, 0.3)] },
  comes: { back: [paper(0, 3300, 2000, 0.24)], written: [paper(0, 1900, 2600), pin], own: [wall(0, 260, 0.06), wall(0.2, 260, 0.05)] },
  told: { dark: chair, 'did-both': chair, 'did-reach': chair, 'did-page': chair, seen: window_, 'did-stay': window_, 'did-two': window_, 'did-burn': window_, found: [wall(0, 240, 0.06), wall(0.25, 320, 0.06)], met: [{ pitch: 3400, to: 5200, air: 1, up: 0.02, out: 0.11, loud: 0.03 }] },
  // It is dark on this side.
  wrong: [{ pitch: 2100, to: 500, air: 1.2, up: 0.03, out: 0.4, loud: 0.03 }, wall(0.35, 150, 0.09)],
};
