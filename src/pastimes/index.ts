import type { Pastime } from '../core/types.ts';
import { bazaar } from './bazaar/rules.ts';
import { cipher } from './cipher/rules.ts';
import { ember } from './ember/rules.ts';
import { hamlet } from './hamlet/rules.ts';
import { skirmish } from './skirmish/rules.ts';
import { statute } from './statute/rules.ts';
import { tide } from './tide/rules.ts';
import { understudy } from './understudy/rules.ts';

/** The order here is the order of a first life. */
export const pastimes = [ember, hamlet, bazaar, tide, skirmish, statute, cipher, understudy] as unknown as readonly Pastime[];
