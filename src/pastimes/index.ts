import type { Pastime } from '../core/types.ts';
import { ember } from './ember/rules.ts';
import { hamlet } from './hamlet/rules.ts';

/** The order here is the order of a first life. */
export const pastimes = [ember, hamlet] as unknown as readonly Pastime[];
