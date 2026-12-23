import { byHand, tongue } from '../tongue.ts';
import type { Hamlet } from './rules.ts';

export { ALONE, attend, either, from, has, is, once, when, type Telling } from '../tongue.ts';

/** The village keeps what it has said in its own state. */
export const { told, tell } = tongue<Hamlet>({ of: (s) => s, day: (s) => s.day, answers: byHand, aside: ['told-own', 'told-love', 'told-hate', 'bucket-put', 'bucket-later'] });
