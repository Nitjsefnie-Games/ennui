import type { Game } from '../core/game.ts';
import type { Habit, Input, Life } from '../core/types.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { nameIn } from './words.ts';

/** What a press on the page of habits has just done at once, and the press that takes it back. It is told where the page is laid out next, in sight wherever somebody is on it, and once. */
let just: { say: string; key: string; back(): void } | undefined;

/** Whether what this would take back is still as it was done: somebody may have woken the habit elsewhere since, or forgotten it. */
export const isStill = (game: Pick<Game, 'offers'>, life: Life, undo: Input): boolean =>
  undo.do === 'rest' ? life.habits.some((x) => x.id === undo.id && x.on !== undo.on)
    : undo.do === 'deed' && game.offers(life, (p, key) => p === undo.p && key === undo.key).some((o) => JSON.stringify(o.args) === JSON.stringify(undo.args ?? {}));

const them = (game: Game, { life }: Pick<Session, 'life'>, all: readonly Habit[]): string => (all.length === 1 ? `“${nameIn(game, life, all[0]!)}”` : `${all.length} habits`);
/** Lays these to rest, or wakes them, and says so. */
export function laysNow(game: Game, session: Session, all: readonly Habit[]): void {
  if (all.length === 0) return;
  session.lay(all.map((x) => x.id));
  just = { say: `${them(game, session, all)} ${all.length === 1 ? 'rests' : 'rest'} from now on.`, key: all.length === 1 ? 'Wake it again' : 'Wake them again', back: () => session.wake(all) };
}
/** The same of some that have been woken already. */
export function wokeNow(game: Game, session: Session, all: readonly Habit[]): void {
  if (all.length === 0) return;
  just = { say: `${them(game, session, all)} ${all.length === 1 ? 'is' : 'are'} awake from now on.`, key: all.length === 1 ? 'Let it rest again' : 'Let them rest again', back: () => session.lay(all.map((x) => x.id)) };
}
export const forgetJust = (): void => { just = undefined; };
export function justNow(redraw: () => void): HTMLElement | false {
  if (!just) return false;
  const { say, key, back } = just;
  just = undefined;
  return h('div', { class: 'just-now' }, h('p', { role: 'status' }, say), h('button', { onclick: () => { back(); redraw(); } }, key));
}
