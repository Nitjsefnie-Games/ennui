import { byHand, tongue } from '../tongue.ts';
import type { Cipher } from './rules.ts';

/** What has been told of the yard, and in which words. Its days are the seconds that somebody has been there. */
export const { told: worded, tell: speak } = tongue<Cipher>({ of: (s) => s.voice, day: (s) => s.time, answers: byHand });
