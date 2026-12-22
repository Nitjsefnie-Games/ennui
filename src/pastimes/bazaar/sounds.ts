import type { Sounds, Touch } from '../../ui/hearing.ts';

const wood = (at: number, pitch: number, loud = 0.07, out = 0.07): Touch => ({ at, pitch, of: [1, 2.57, 4.9], out, loud });
const creak = (at: number, pitch: number, to: number): Touch => ({ at, pitch, to, air: 16, up: 0.1, out: 0.14, loud: 0.05 });

/** A table: one thing is put down, another is taken up. */
export const bazaarSounds: Sounds = {
  done: {
    swap: [wood(0, 520), wood(0.17, 700)],
    hand: [wood(0, 520), wood(0.15, 610), wood(0.3, 780)],
    drop: [wood(0, 400)],
    stow: [wood(0, 400)],
    turn: [creak(0, 700, 1050)],
  },
  comes: {
    comes: [wood(0, 460, 0.05), wood(0.12, 460)],
    sits: [creak(0, 900, 760), wood(0.18, 380, undefined, 0.12)],
    // Fingers on the table.
    going: [wood(0, 860, 0.05, 0.04), wood(0.07, 820, 0.05, 0.04), wood(0.14, 780, 0.06, 0.04), wood(0.22, 720, 0.07, 0.05)],
  },
  // It falls over, and rolls.
  wrong: [wood(0, 700, 0.1), wood(0.12, 560, 0.08), wood(0.21, 470, 0.07), wood(0.28, 410, 0.06), wood(0.34, 370, 0.05, 0.16)],
};
