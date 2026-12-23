import { byHand, tongue } from '../tongue.ts';
import type { Tide } from './rules.ts';
import { TIDE } from './water.ts';

/** What the shore has said, and in which words. Its days are tides. */
export const { told, tell } = tongue<Tide>({ of: (s) => s.voice, day: (s) => Math.floor(s.t / TIDE), answers: byHand });
