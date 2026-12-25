import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import type { Input, Life } from '../core/types.ts';
import { doesAt } from '../pastimes/cat.ts';
import { CAT, catOf, NINE, NTH, under } from '../twists/cat.ts';
import { h } from './dom.ts';
import { nameIn, sayTime, sinceThen } from './words.ts';

/** The cat, once it has been let out: a small shape at the top of every page, which says where it is, and what can be done with it. */

/** Sitting, and lying down. */
const SITS = 'M9 22c-1-5 0-8 2-10-2-1-3-3-3-5L7 3l3 2h3l3-2-1 4c0 2-1 4-2 5 4 2 6 6 6 10zM19 22c3 0 4-2 3-4-.6-1.400-2-1-1.600.2.3 1-.4 1.800-1.600 1.800z';
const LIES = 'M2 21c0-5 4-8 10-8 2 0 3 .3 4.500.8L16 9l2.500 1.500h2L23 9l-.2 5c0 2-1.300 3.300-3 3.600.2 1.400.2 2.400 0 3.400z';
/** So many habits are named that it could be put on. */
const MANY = 6;

const isIn = (life: Life): boolean => !!catOf(life)?.at;
/** The key to it. Nothing while there is no cat, or it is out. */
export function catKey(ask: () => void): { el: HTMLElement; draw(game: Pick<Game, 'pastimes'>, life: Life): void } {
  const el = h('button', { class: 'cat', hidden: true, 'aria-haspopup': 'dialog', onclick: ask });
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
  const path = el.querySelector('path')!;
  let print = '';
  return { el, draw(game, life) {
    const [s, on] = [catOf(life), under(life)];
    el.hidden = !isIn(life);
    if (!s || el.hidden) return;
    const now = `The cat, ${on ? `on “${nameIn(game as Game, life, on)}”` : `in the ${game.pastimes.get(s.at)!.name}`}`;
    if (now === print) return;
    print = now;
    path.setAttribute('d', on ? LIES : SITS);
    el.classList.toggle('lies', !!on);
    el.setAttribute('aria-label', now);
    el.title = now;
  } };
}

/** Where it is, what it does there, and what could be done with it. */
export function catSheet(game: Game, life: Life, shown: string, done: (input: Input) => void): HTMLElement {
  const s = catOf(life)!;
  const on = under(life);
  const lay = (whom: string) => () => done({ do: 'deed', p: CAT, key: 'lay', args: { whom } });
  const could = life.habits.filter((x) => x.on && x !== on && placeOf(x) === shown).sort((a, b) => b.done - a.done).slice(0, MANY);
  return h('div', {},
    ...(on ? [h('p', {}, `It lies on “${nameIn(game, life, on)}”. Nobody gets up who has a cat on them, so that habit does nothing for as long as it is there: ${sayTime(Math.max(1, s.until - life.now))} at most.${s.called > 0 ? ` It has been called ${s.called === 1 ? 'once' : s.called === 2 ? 'twice' : `${s.called} times`} meanwhile, and has looked at the cat.` : ''}`),
      h('div', { class: 'row' }, h('button', { class: 'main', onclick: () => done({ do: 'deed', p: CAT, key: 'lift' }) }, 'Lift it down'))]
      : [h('p', {}, `It is in the ${game.pastimes.get(s.at)!.name}. ${doesAt(s.at, s.since, life.pastimes[s.at]?.s)}`)]),
    could.length > 0 && h('div', { class: 'on-offer' }, h('p', {}, 'It could be put on one of these. That one does nothing then for ten minutes, or until the cat is lifted down, or you go.'),
      ...could.map((x) => h('button', { class: 'wide', onclick: lay(`h${x.id}`) }, h('span', {}, `On “${nameIn(game, life, x)}”`), h('small', {}, x.done === 0 ? `has not done anything yet${sinceThen(x)}` : `has done something ${x.done === 1 ? 'once' : `${x.done} times`}`)))),
    h('p', { class: 'note' }, `With nobody here it is out, and every habit does what it always does. This is the ${NTH[s.life]} of its lives.${s.life === NINE ? ' It has not said anything about that.' : ' It has nine.'}`));
}
