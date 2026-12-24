import type { Game } from '../core/game.ts';
import { but } from '../core/habits.ts';
import type { Ctx, IfCard, Life } from '../core/types.ts';
import { h } from './dom.ts';
import { saySeen } from './words.ts';

/** What a card asks about, for whoever has just chosen it: what that is at this moment (`now`), and what it measures, where its name does not say so (`means`). What is about somebody who is there only once the habit is called has no moment. Time stands still for whoever is writing, so it stays so. */
export function meaningOf(game: Game, life: Life, c: IfCard): { now: string; means: string } {
  const [sense, s] = [game.pastimes.get(c.p)?.senses[c.key], life.pastimes[c.p]?.s];
  if (!sense || s === undefined) return { now: '', means: '' };
  let asks = false;
  const ctx: Ctx = but(game.look(life, c.p), {});
  Object.defineProperty(ctx, 'subject', { get: () => { asks = true; return ''; } });
  const v = sense.read(s, ctx);
  return { now: asks ? '' : `Now: ${saySeen(game, { ...c, v })}.`, means: sense.means ?? '' };
}
/** The same on the card. Whichever was chosen last is `open`, and of any other it is said for a press, so that several of them do not push each other off the page. */
export function meaning(game: Game, life: Life, c: IfCard, open: boolean): HTMLElement | false {
  const { now, means } = meaningOf(game, life, c);
  return means ? h('details', { class: 'means', open }, h('summary', {}, now || 'What that is'), h('small', {}, means)) : now !== '' && h('small', { class: 'means' }, now);
}
