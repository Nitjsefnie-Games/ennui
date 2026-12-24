import type { Game } from '../core/game.ts';
import { reserved } from '../core/lives.ts';
import type { Habit, Life, Spent } from '../core/types.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { h } from './dom.ts';
import { cards } from './habits.ts';
import { takes } from './odds.ts';
import type { Session } from './session.ts';
import { nameIn, sayTime } from './words.ts';

/** What habits have used up of the ennui: it is said once it is gone, with whose doing it was and a way there. */

/** All that habits have used up after this. */
export function tookSince({ spent }: Pick<Life, 'spent'>, last: Spent | undefined): Spent[] {
  const at = last ? spent.findLastIndex((x) => x.at === last.at && x.by === last.by && x.what === last.what) : -1;
  return spent.slice(at + 1).filter((x) => x.by !== 0);
}
/** What it was used up for, the last first: what was paid for in several goes, one right after the other, is one thing. */
export function inOne(all: readonly Spent[]): Spent[] {
  const one: Spent[] = [];
  for (const x of all) {
    const last = one.at(-1);
    if (last && last.by === x.by && last.what === x.what) one[one.length - 1] = { ...x, n: last.n + x.n };
    else one.push(x);
  }
  return one.reverse();
}
export const sumOf = (all: readonly Spent[]): number => all.reduce((sum, x) => sum + x.n, 0);

/** Whose doing it was and what for, in a sentence. `of` is the one habit that has done all of it. */
export function sayTook(game: Game, life: Life, all: readonly Spent[]): { text: string; of?: Habit } {
  const each = [...new Set(all.map((x) => x.by))].map((id) => ({ of: life.habits.find((x) => x.id === id), n: sumOf(all.filter((x) => x.by === id)) }));
  const name = (x: Habit | undefined) => (x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten');
  if (each.length > 1) return { text: `Your habits took ${sumOf(all)} ennui: ${each.map((x) => `${name(x.of)} ${x.n}`).join(', ')}.` };
  const [of, same] = [each[0]!.of, all.every((x) => x.what === all[0]!.what)];
  return { text: `${of ? name(of) : 'A habit since forgotten'} took ${sumOf(all)} ennui${same ? '' : ', the last of it'} ${all.at(-1)!.what}.`, ...(of && { of }) };
}

/** Whether habits may go on using it, for whoever has one that does. */
export function keeping(game: Game, session: Pick<Session, 'life' | 'send'>, redraw: () => void): HTMLElement | false {
  const { life } = session;
  const kept = reserved(life);
  if (!life.shut && !life.spent.some((x) => x.by !== 0) && !life.habits.some((x) => x.on && takes(game, life, x.dos).any)) return false;
  return h('div', { class: 'keeping' },
    h('p', {}, life.shut ? 'Your habits may not use any ennui, whatever they are asked for, until you let them.'
      : `Your habits use up what is not put by for anything.${kept > 0 ? ` They leave ${kept} alone for what you are learning by heart.` : ''}`),
    h('div', { class: 'row' }, h('button', { 'data-key': 'shut', onclick: () => {
      session.send({ do: 'shut', on: !life.shut });
      redraw();
      // It is laid out anew, and whoever goes by keys stays where they were.
      document.querySelector<HTMLElement>('dialog[open] [data-key="shut"]')?.focus({ preventScroll: true });
    } }, life.shut ? 'Let them use it again' : 'Keep all of it from them')));
}

/** What a habit took, on its own sheet, with what can be done about it. */
export function tookSheet(game: Game, session: Session, x: Habit, { edit, close, redraw, lead }: { edit: (card: number) => void; close: () => void; redraw: () => void; lead: (p: string, want: string) => void }): HTMLElement {
  const { life } = session;
  const at = x.dos.findIndex((d) => takes(game, life, [d]).any);
  const card = at < 0 ? -1 : x.ifs.length + at + 1;
  return h('div', {},
    h('ul', {}, ...inOne(life.spent.filter((y) => y.by === x.id)).map((y) => h('li', {}, `${y.n} ennui ${y.what}, ${sayTime(life.now - y.at)} ago.`))),
    ...x.dos.flatMap(({ p, key }) => { const s = life.pastimes[p]?.s; return (s === undefined ? [] : wantsOf(p, s).all).filter((y) => y.by?.includes(key)).map((y) => ({ p, want: y })); })
      .map(({ p, want: { key, n, say = 'something' } }) => h('div', { class: 'owed' }, h('p', {}, `Something that has been promised is still to be paid for: ${say}, ${n} ennui.`), h('button', { onclick: () => lead(p, key) }, 'Keep it, or take it back'))),
    cards(game, life, x, card),
    keeping(game, session, redraw),
    h('div', { class: 'row' },
      !x.nature && h('button', { onclick: () => edit(card) }, 'Rewrite it'),
      !x.nature && x.on && h('button', { onclick: () => { session.send({ do: 'rest', id: x.id, on: false }); close(); } }, 'Let it rest'),
      h('button', { class: 'main', onclick: close }, 'Leave it as it is')));
}
