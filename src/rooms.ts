import type { Room } from './core/types.ts';
import { still } from './still/rules.ts';
import { own } from './twists/own.ts';
import { telling } from './twists/telling.ts';

/** What belongs to no pastime and to no rule of a life. */
export const rooms = [still, own, telling] as unknown as readonly Room[];
