import { changed, type How } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Went } from '../core/save.ts';
import type { Habit, Life } from '../core/types.ts';
import { before } from '../twists/telling.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { allWeighed } from './many.ts';
import type { Session } from './session.ts';
import { nameIn } from './words.ts';
import { replaces, sayHow, sayThen, type Book, type Deed, type Worth } from './worth.ts';

/** From so many habits on it is worth counting which of them did good. */
const COUNTED = 4;

/** A habit by the name it goes by now, or went by when it was still there. */
export const sayName = (game: Game, life: Life, x: Habit): string => `“${life.habits.some((y) => y.id === x.id) ? nameIn(game, life, x) : titleOf(game.pastimes, x, life)}”`;

/** What was done, to one habit and to several. */
const DID: Record<How, [one: (name: string) => string, many: (n: string) => string]> = {
  new: [(x) => `wrote ${x}`, (n) => `wrote ${n}`], rewritten: [(x) => `rewrote ${x}`, (n) => `rewrote ${n}`], instead: [(x) => `put ${x} in the place of another`, (n) => `had ${n} take the place of others`],
  rest: [(x) => `laid ${x} to rest`, (n) => `laid ${n} to rest`], woken: [(x) => `woke ${x}`, (n) => `woke ${n}`], forgotten: [(x) => `forgot ${x}`, (n) => `forgot ${n}`], moved: [(x) => `gave ${x} another turn`, (n) => `gave ${n} another turn`],
};
/** What the player did before they left. That is known at once. */
export function sayDeeds(deeds: readonly { how: How; name: string }[]): string {
  const [first] = deeds;
  if (!first) return '';
  const alike = deeds.every((x) => x.how === first.how);
  return `Before you left you ${deeds.length === 1 ? DID[first.how][0](first.name) : alike ? DID[first.how][1](`${deeds.length} habits`) : `changed ${deeds.length} habits`}.`;
}

const signed = ({ better, by, p }: Pick<Worth, 'better' | 'by' | 'p'>): number => (better === 0 || !p ? 0 : better * points(by));
const did = (n: number) => (n > 0 ? 'good' : 'harm');
/** What a habit does by itself, where it took the place of another, and what comes of that one being gone. `own` is the absence without it, and `acts` whether it did anything. */
export function sayOwn(change: Pick<Worth, 'better' | 'by' | 'p'>, own: Pick<Worth, 'better' | 'by' | 'p'>, acts: boolean): string {
  const [all, mine] = [signed(change), -signed(own)];
  const old = all - mine;
  if (!acts) return change.better === 0 ? 'Like this it never does anything.' : `Like this it never does anything. What it did before ${change.better > 0 ? 'was no good' : 'is missed'}.`;
  if (old === 0) return '';
  if (mine === 0) return `By itself it makes no difference. What was there before ${old > 0 ? 'was no good' : 'is missed'}.`;
  const self = `By itself it does ${did(mine)} by ${Math.abs(mine)}`;
  // What was there before did good where it is missed now.
  if (mine > 0 === old > 0) return `${self}, and the rest is that the old one is gone.`;
  return `${self}, ${Math.abs(old) > Math.abs(mine) ? `but the old one did more` : Math.abs(old) === Math.abs(mine) ? 'and so did the old one' : `and the old one did ${did(mine)} as well`}.`;
}

/** What came of it: of the one that mattered most by name, and of the others how many did what. */
export function sayCame(game: Game, life: Life, { tried, worth, asked }: Pick<Book, 'tried' | 'worth' | 'asked'>): string {
  if (!tried) return '';
  const { all, each } = tried;
  const [top, ...rest] = each as [Deed, ...Deed[]];
  const mine = replaces(top) && worth.get(top.id);
  const own = mine ? sayOwn(top.worth, mine, (asked.get(top.id)?.did ?? 0) > 0) : '';
  const once = top.worth.better < 0 ? 'It has had one night like this.' : '';
  if (rest.length === 0) {
    const never = top.how !== 'rest' && top.how !== 'forgotten' && !mine && asked.get(top.id)?.n === 0;
    if (top.worth.better === 0) return `That made no difference. ${own || (never ? 'Nothing asked it for anything.' : '')}`.trim();
    return `That did ${did(top.worth.better)}: for that it goes ${sayHow(game, top.h, top.worth)}. ${[own, once].filter(Boolean).join(' ')}`.trim();
  }
  if (each.every((x) => x.worth.better === 0)) return all.better === 0 ? 'None of that made a difference.' : `One by one that made no difference. Together it goes ${sayHow(game, top.h, all)}.`;
  const sum = all.better === 0 ? 'Together that made no difference.' : `Together that did ${did(all.better)}: it goes ${all.better > 0 ? 'better' : 'worse'} by ${all.p ? points(all.by) : 'a hair'}.`;
  const count = (better: number) => rest.filter((x) => x.worth.better === better).length;
  const [good, harm] = [count(1), count(-1)];
  const others = good + harm === 0 ? `${rest.length === 1 ? 'The other made' : `None of the other ${rest.length} made a`}${rest.length === 1 ? ' no' : ''} difference.`
    : rest.length === 1 ? `The other did ${good > 0 ? 'good' : 'harm'}.` : `Of the other ${rest.length}, ${[good > 0 && `${good} did good`, harm > 0 && `${harm} did harm`].filter(Boolean).join(' and ')}.`;
  return [sum, `What mattered most is that you ${DID[top.how][0](sayName(game, life, top.h))}: for that alone it goes ${sayHow(game, top.h, top.worth)}.`, own, others].filter(Boolean).join(' ');
}

/** How many habits did good and how many harm, in one night and in the one before it, and how many of those that did harm had done good then. */
export function sayCount(all: readonly Pick<Worth, 'better' | 'then'>[], was: Pick<Went, 'worth' | 'all'> | undefined): string {
  const [good, harm] = [-1, 1].map((better) => all.filter((w) => w.better === better).length) as [number, number];
  const old = was?.all && was.worth ? Object.values(was.worth) : undefined;
  const torn = all.filter((w) => w.better > 0 && w.then === -1).length;
  return [good + harm === 0 ? 'None of your habits made a difference.' : `${good} of your habits did good, and ${harm} did harm.`,
    old && `The night before it was ${old.filter((x) => x > 0).length} and ${old.filter((x) => x < 0).length}.`,
    torn > 0 && `One night proves little: ${torn === harm ? (harm === 1 ? 'that one' : 'those') : `${torn} of the ${harm}`} had done good then.`].filter(Boolean).join(' ');
}

/** The habit that cost the most, of those that can still be changed: one that did harm on both nights before one of which only one night is known, and none that did good the night before. */
export function costliest(book: Pick<Book, 'worth'>, habits: readonly Habit[]): { x: Habit; w: Worth } | undefined {
  const all = habits.flatMap((x) => { const w = book.worth.get(x.id); return w && w.better > 0 && w.p && w.then !== -1 ? [{ x, w }] : []; }).sort((a, b) => b.w.by - a.w.by);
  return all.find(({ w }) => w.then === 1) ?? all[0];
}
export const sayCost = (game: Game, life: Life, { x, w }: { x: Habit; w: Worth }): string =>
  `${sayName(game, life, x)} cost the most. Without it: ${sayHow(game, x, w)}.${sayThen(w) || ' One night is not much to go by.'}`;

/** A line that is known later. What it may come to holds its place, so that nothing below it moves when it is there. */
export function later(longest: string, cls: string): { el: HTMLElement; tell(...what: (string | HTMLElement)[]): void } {
  const said = h('span', { role: 'status' });
  return { el: h('p', { class: `later ${cls}` }, h('span', { class: 'room', 'aria-hidden': 'true' }, longest), said), tell: (...what) => said.replaceChildren(...what) };
}

/** What a night says of the habits: what came of what the player had changed, and which did good and harm. Each has its room before it is known. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void): { deeds: HTMLElement | false; count: HTMLElement | false; tell(book: Book): void } {
  const [left, night] = [session.left!, session.night()!];
  const was = session.wentAt(before(session.life, night)?.to);
  const tried = session.tried ? changed(left.habits, session.tried) : [];
  const { life } = session;
  const old = (id: number): Habit => left.habits.find((x) => x.id === id) ?? { ...left.habits[0]!, ...session.tried![id]!.was!, id };
  const names = tried.map(({ id, how }) => ({ id, how, name: sayName(game, life, old(id)) }));
  /** The name of a habit in a line is the way to its cards. */
  const linked = (text: string, x: Habit): (string | HTMLElement)[] => {
    const name = sayName(game, life, x);
    const [at, now] = [text.indexOf(name), life.habits.find((y) => y.id === x.id)];
    return at < 0 || !now ? [text] : [text.slice(0, at), h('button', { class: 'who-did', onclick: () => edit(now) }, name), text.slice(at + name.length)];
  };
  const longest = names.reduce((a, b) => (b.name.length > a.length ? b.name : a), '');
  const other = names.some(replaces) ? ' By itself it does harm by 12, but the old one did more.' : '';
  const some = '(grain for more of them, but fewer places in use)';
  const came = names.length > 0 && later(names.length === 1 ? `That did good: for that it goes better by 12 ${some}.${other}`
    : `Together that did good: it goes better by 12. What mattered most is that you laid ${longest} to rest: for that alone it goes better by 12 ${some}.${other} Of the other 12, 4 did good and 4 did harm.`, 'came');
  const on = left.habits.filter((x) => x.on);
  const count = on.length >= COUNTED && night.to - night.from >= 600 && { sum: later(`32 of your habits did good, and 13 did harm.${was?.all ? ' The night before it was 22 and 38. One night proves little: 4 of the 13 had done good then.' : ''}`, 'count'),
    cost: later(`“${'n'.repeat(26)}” cost the most. Without it: better by 12 ${some}. One night is not much to go by.`, 'cost') };
  let told = false;
  return {
    deeds: names.length > 0 && h('section', { class: 'morning' }, h('p', {}, ...(names.length === 1 ? linked(sayDeeds(names), old(names[0]!.id)) : [sayDeeds(names)])), came && came.el),
    count: count && h('section', { class: 'morning' }, count.sum.el, count.cost.el),
    tell(book) {
      if (came && book.tried) came.tell(...linked(sayCame(game, life, book), book.tried.each[0]!.h));
      if (!count || told || !allWeighed(book)) return;
      told = true;
      count.sum.tell(sayCount([...book.worth.values()], was));
      const most = costliest(book, life.habits.filter((x) => x.on && x.made < night.to));
      if (most) count.cost.tell(...linked(sayCost(game, life, most), most.x));
    },
  };
}
