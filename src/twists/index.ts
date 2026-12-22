import type { Twist } from '../core/types.ts';
import { children } from './children.ts';
import { echo } from './echo.ts';
import { foretold } from './foretold.ts';
import { past } from './past.ts';
import { thanks } from './thanks.ts';

/** The first is part of every life but a first one. The rest are dealt, two to a life. */
export const twists = [past, echo, thanks, children, foretold] as unknown as readonly Twist[];
