import { createGame } from '../core/game.ts';
import type { Life } from '../core/types.ts';
import { pastimes } from '../pastimes/index.ts';
import { rooms } from '../rooms.ts';
import { twists } from '../twists/index.ts';
import type { Told } from './frames.ts';
import { leftFrom, live } from './sleeper.ts';

/** Lives nights off the thread that draws the page, one after the other. */
const game = createGame(pastimes, twists, rooms);
/** Evenings that it has been told of, by their numbers: each comes once, for all the nights that begin with it. */
const evenings = new Map<number, Life>();
addEventListener('message', ({ data: { eve, comes, goes, asked } }: MessageEvent<Told>) => {
  if (goes !== undefined) evenings.delete(goes);
  if (comes) evenings.set(eve, leftFrom(JSON.parse(comes.life) as Life, comes.page));
  const nights = live(game, { ...asked, life: evenings.get(eve)! });
  let next = nights.next();
  while (!next.done) next = nights.next();
  postMessage({ answer: next.value });
});
