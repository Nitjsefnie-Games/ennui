import type { Game } from '../core/game.ts';
import { but } from '../core/habits.ts';
import type { Ctx, IfCard, Life } from '../core/types.ts';
import { saySeen } from './words.ts';

/** What a card asks about, for whoever has just chosen it: what that measures, where its name does not say so, and what it is at this moment. What is about somebody who is there only once the habit is called has no moment. */
export function sayMeaning(game: Game, life: Life, c: IfCard): string {
  const [sense, s] = [game.pastimes.get(c.p)?.senses[c.key], life.pastimes[c.p]?.s];
  if (!sense || s === undefined) return '';
  let asks = false;
  const ctx: Ctx = but(game.look(life, c.p), {});
  Object.defineProperty(ctx, 'subject', { get: () => { asks = true; return ''; } });
  const v = sense.read(s, ctx);
  return [!asks && `Now: ${saySeen(game, { ...c, v })}.`, sense.means].filter(Boolean).join(' ');
}
