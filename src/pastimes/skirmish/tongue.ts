import { tongue } from '../tongue.ts';
import type { Skirmish } from './rules.ts';

/** What the end of a night is worth that somebody has asked for: they want to know each time. */
export const ASKED = 30;
/** What has been said by the candle, and in which words. Its days are raids. */
export const { told, tell } = tongue<Skirmish>({ of: (s) => s.voice, day: (s) => s.raids, answers: (_, __, w) => w >= ASKED });
