import { byHand, tongue } from '../tongue.ts';
import type { Statute } from './rules.ts';

/** What has been said about the board, and in which words. */
export const { told, tell: speak } = tongue<Statute>({ of: (s) => s.voice, day: (s) => s.day, answers: byHand });
