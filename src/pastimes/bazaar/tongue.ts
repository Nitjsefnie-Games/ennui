import { byHand, tongue } from '../tongue.ts';
import type { Bazaar } from './rules.ts';

/** What somebody is told who has dealt with whoever would deal with nobody else: they want to know each time. */
export const ASKED = 11;
/** What has been said at the table, and in which words. Its days are beats. */
export const { told, tell } = tongue<Bazaar>({ of: (s) => s.voice, day: (s) => s.n, answers: (s, ctx, w) => w === ASKED || byHand(s, ctx) });
