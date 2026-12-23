import type { Room } from './core/types.ts';
import { still } from './still/rules.ts';
import { own } from './twists/own.ts';

/** What belongs to no pastime and to no rule of a life. */
export const rooms = [still, own] as unknown as readonly Room[];
