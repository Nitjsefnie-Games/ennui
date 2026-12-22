import type { Pastime } from '../core/types.ts';
import { ember } from './ember/rules.ts';

/** The order here is the order of a first life. */
export const pastimes = [ember] as unknown as readonly Pastime[];
