import type { Room } from './core/types.ts';
import { still } from './still/rules.ts';
import { cat } from './twists/cat.ts';
import { heart } from './twists/heart.ts';
import { own } from './twists/own.ts';
import { right } from './twists/right.ts';
import { tasks } from './twists/tasks.ts';
import { telling } from './twists/telling.ts';

/** What belongs to no pastime and to no rule of a life. */
export const rooms = [still, own, heart, tasks, right, telling, cat('rule:cipher.let-out')] as unknown as readonly Room[];
