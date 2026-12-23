import { changed, type How, type Said } from '../core/evening.ts';
import { MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Went } from '../core/save.ts';
import type { Habit, Life } from '../core/types.ts';
import { before } from '../twists/telling.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { allWeighed, sayMain } from './many.ts';
import type { Session } from './session.ts';
import { nameIn } from './words.ts';
import { replaces, sayAskedShort, sayThen, type Book, type Deed, type Worth } from './worth.ts';

/** From so many habits on it is worth counting which of them did good. */
const COUNTED = 4;

/** A habit by the name it goes by now, or by the one it had where it is gone or does something else since. */
export function sayName(game: Game, life: Life, x: Habit): string {
  const cards = ({ when, ifs, dos }: Habit) => JSON.stringify([when, ifs, dos]);
  return `“${life.habits.some((y) => y.id === x.id && cards(y) === cards(x)) ? nameIn(game, life, x) : titleOf(game.pastimes, x, life)}”`;
}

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

/** What the absence before had promised of a change, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | undefined): string {
  if (!said) return '';
  const words = said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  return ` Tried on the night before, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** Why a habit did less than was hoped of it: what kept it from acting the most often. */
function sayWhy(game: Game, life: Life, { h: x, how, worth, said }: Deed, { asked, why }: Pick<Book, 'asked' | 'why'>): string {
  const a = asked.get(x.id);
  if (!a || !said || how === 'rest' || how === 'forgotten' || worth.by >= said.by - MOVED) return '';
  const most = [a.held, a.none, a.vain].reduce((m, y) => ((y?.n ?? 0) > (m?.n ?? 0) ? y : m), undefined);
  if (a.n === 0 || !most) return a.n === 0 ? ` ${sayAskedShort(game, life, x, a)}` : '';
  return ` ${most === a.held ? sayAskedShort(game, life, x, a) : why.mostly(x.id, most.card) ?? ''}`.trimEnd();
}

/** What came of one thing that was changed, for whoever wants to know it of each. */
export const sayEachDeed = (game: Game, life: Life, d: Deed, book: Pick<Book, 'asked' | 'why'>): string =>
  `You ${DID[d.how][0](sayName(game, life, d.h))}: ${sayMain(game, d.h, d.worth)}.${sayPromised(game, d.said)}${sayWhy(game, life, d, book)}`;

/** What came of it: of the one that mattered most by name. */
export function sayCame(game: Game, life: Life, { tried, worth, asked, why }: Pick<Book, 'tried' | 'worth' | 'asked' | 'why'>): string {
  if (!tried) return '';
  const { all, each } = tried;
  const [top, ...rest] = each as [Deed, ...Deed[]];
  const mine = replaces(top) && worth.get(top.id);
  const own = mine ? sayOwn(top.worth, mine, (asked.get(top.id)?.did ?? 0) > 0) : '';
  const promised = sayPromised(game, top.said) || (top.worth.better < 0 ? ' It has had one night like this.' : '');
  // Of a single one that has been said before.
  const more = `${rest.length === 0 && top.said ? '' : promised}${own ? ` ${own}` : sayWhy(game, life, top, { asked, why })}`;
  const it = top.said ? 'This time it' : 'That';
  if (rest.length === 0) return top.worth.better === 0 ? `${it} made no difference.${more}` : `${it} did ${did(top.worth.better)}: it goes ${sayMain(game, top.h, top.worth)}.${more}`;
  // What mattered most comes first, so that nothing did where that one did not.
  if (!top.worth.p) return all.p ? `One by one that made hardly any difference. Together it goes ${sayMain(game, top.h, all)}.` : `None of that made ${each.some((x) => x.worth.better !== 0) ? 'much of a' : 'a'} difference.`;
  return `${saySum(all)} It mattered most that you ${DID[top.how][0](sayName(game, life, top.h))}: ${sayMain(game, top.h, top.worth)}.${more}`;
}
/** What all of it came to. */
const saySum = (all: Worth): string => (all.better === 0 ? 'Together that made no difference.' : `Together that did ${did(all.better)}: it goes ${all.better > 0 ? 'better' : 'worse'} by ${all.p ? points(all.by) : 'a hair'}.`);
/** The others, counted, where one of them is named. */
export function sayOthers([top, ...rest]: readonly Pick<Deed, 'worth'>[]): string {
  if (!top?.worth.p) return 'What came of each of them.';
  const count = (better: number) => rest.filter((x) => x.worth.better === better).length;
  const [good, harm, n] = [count(1), count(-1), rest.length];
  if (n === 1) return `The other one ${good > 0 ? 'did good' : harm > 0 ? 'did harm' : 'made no difference'}.`;
  const all = n === 2 ? 'Both others' : `All ${n} others`;
  if (good === n || harm === n) return `${all} did ${good === n ? 'good' : 'harm'}.`;
  return good + harm === 0 ? `${n === 2 ? 'Neither' : 'None'} of the ${n === 2 ? '' : `${n} `}others made a difference.` : `Of the ${n} others ${[good > 0 && `${good} did good`, harm > 0 && `${harm} did harm`].filter(Boolean).join(' and ')}.`;
}

/** How many habits did good and how many harm, in one night and in the one before it, how many of those that did harm had done good then, and whether it would have gone worse without all of those. */
export function sayCount(all: readonly Pick<Worth, 'better' | 'then'>[], was: Pick<Went, 'worth' | 'all'> | undefined, missed = false): string {
  const [good, harm] = [-1, 1].map((better) => all.filter((w) => w.better === better).length) as [number, number];
  const old = was?.all && was.worth ? Object.values(was.worth) : undefined;
  const torn = all.filter((w) => w.better > 0 && w.then === -1).length;
  return [good + harm === 0 ? 'None of your habits made a difference.' : `${good} of your habits did good, and ${harm} did harm.`,
    missed && 'Without all of those it would have gone worse.',
    old && `The night before it was ${old.filter((x) => x > 0).length} and ${old.filter((x) => x < 0).length}.`,
    torn > 0 && `One night proves little: ${torn === harm ? (harm === 1 ? 'that one' : 'those') : `${torn} of the ${harm}`} had done good then.`].filter(Boolean).join(' ');
}

/** The habit that cost the most, of those that can still be changed: one that did harm on both nights before one of which only one night is known, and none that did good the night before. */
export function costliest(book: Pick<Book, 'worth'>, habits: readonly Habit[]): { x: Habit; w: Worth } | undefined {
  const all = habits.flatMap((x) => { const w = book.worth.get(x.id); return w && w.better > 0 && w.p && w.then !== -1 ? [{ x, w }] : []; }).sort((a, b) => b.w.by - a.w.by);
  return all.find(({ w }) => w.then === 1) ?? all[0];
}
export const sayCost = (game: Game, life: Life, { x, w }: { x: Habit; w: Worth }): string => {
  const [name, without] = [sayName(game, life, x), `Without it: ${sayMain(game, x, w)}.`];
  return w.then === 1 ? `Of those that did harm on both nights ${name} cost the most. ${without}` : `${name} cost the most. ${without}${sayThen(w) || ' One night is not much to go by.'}`;
};

/** A line that is known later. What it may come to holds its place, so that nothing below it moves when it is there. Where nobody can see it move, it takes only the room it needs. */
export function later(longest: string, cls: string): { el: HTMLElement; tell(...what: (string | HTMLElement)[]): void } {
  const said = h('span', { role: 'status' });
  const room = h('span', { class: 'room', 'aria-hidden': 'true' }, longest);
  const el = h('p', { class: `later ${cls}` }, room, said);
  return { el, tell(...what) {
    if (!el.isConnected || el.getBoundingClientRect().top > innerHeight) room.remove();
    said.replaceChildren(...what);
  } };
}

/** What a night says of the habits: what came of what the player had changed, and which did good and harm. Each has its room before it is known. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void): { deeds: HTMLElement | false; count: HTMLElement | false; tell(book: Book): void } {
  const [left, night] = [session.left!, session.night()!];
  const was = session.wentAt(before(session.life, night)?.to);
  const tried = session.tried ? changed(left.habits, session.tried) : [];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const old = (id: number): Habit => left.habits.find((x) => x.id === id && x.on) ?? { ...left.habits[0]!, ...session.tried![id]!.was!, id };
  const names = tried.map(({ id, how }) => ({ id, how, name: sayName(game, life, old(id)) }));
  /** The name of a habit in a line is the way to its cards. */
  const linked = (text: string, x: Habit): (string | HTMLElement)[] => {
    const name = sayName(game, life, x);
    const [at, now] = [text.indexOf(name), life.habits.find((y) => y.id === x.id)];
    return at < 0 || !now ? [text] : [text.slice(0, at), h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); edit(now); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); edit(now); } } }, name), text.slice(at + name.length)];
  };
  const longest = names.reduce((a, b) => (b.name.length > a.length ? b.name : a), '');
  // Where nothing stands out by itself, what a place goes by is said, and that is longer than any reason.
  const some = ', going by who was at work, what was in store and what they knew';
  // Whatever may be said after that: what was promised or that there was no such night, and what the new one does by itself or what kept it from doing any.
  const promised = names.some(({ id }) => session.tried![id]!.said) ? ' Tried on the night before, it was better by 12 (grain for more of them).' : ' It has had one night like this.';
  const own = names.some(replaces) ? ' By itself it does harm by 12, and the rest is that the old one is gone.' : names.some(({ how, id }) => how !== 'rest' && how !== 'forgotten' && session.tried![id]!.said) ? ' Did it 40 of 312 times: the rest could not be done.' : '';
  const one = names.length === 1 ? names[0]! : undefined;
  /** What a single one had promised is known at once, and stands there while the rest is worked out. */
  const had = one && sayPromised(game, session.tried![one.id]!.said ?? undefined);
  const came = names.length > 0 && later(one ? `This time it did good: it goes better by 12${some}.${had ? '' : promised}${own}`
    : `Together that did good: it goes better by 12. It mattered most that you laid ${longest} to rest: better by 12${some}.${promised}${own}`, 'came');
  if (came) came.el.lastElementChild!.append(h('span', { class: 'meanwhile' }, 'You go through the night once more.'));
  const others = names.length > 1 && h('span', { role: 'status' });
  const list = h('ul', {});
  const on = left.habits.filter((x) => x.on);
  const count = on.length >= COUNTED && night.to - night.from >= 600 && { sum: later(`32 of your habits did good, and 13 did harm. Without all of those it would have gone worse.${was?.all ? ' The night before it was 22 and 38. One night proves little: 4 of the 13 had done good then.' : ''}`, 'count'),
    cost: later(`${on.reduce((a, x) => { const b = sayName(game, life, x); return b.length > a.length ? b : a; }, '')} cost the most. Without it: better by 12${some}. The night before it made no difference.`, 'cost') };
  let [heard, told] = [false, false];
  return {
    deeds: names.length > 0 && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names) + had, old(one.id)) : [sayDeeds(names)])), came && came.el,
      others && h('details', {}, h('summary', {}, others), list)),
    count: count && h('section', { class: 'morning' }, count.sum.el, count.cost.el),
    tell(book) {
      if (came && book.together && !heard) came.tell(saySum(book.together));
      if (came && book.tried && !heard) {
        heard = true;
        came.tell(...linked(sayCame(game, life, book), book.tried.each[0]!.h));
        if (others) others.textContent = sayOthers(book.tried.each);
        list.replaceChildren(...book.tried.each.slice(book.tried.each[0]!.worth.p ? 1 : 0).map((x) => h('li', {}, ...linked(sayEachDeed(game, life, x, book), x.h))));
      }
      // What all of those come to that did harm is known last.
      if (!count || told || !allWeighed(book) || (!book.joint && [...book.worth.values()].filter((w) => w.better > 0).length > 1)) return;
      told = true;
      count.sum.tell(sayCount([...book.worth.values()], was, (book.joint?.worth.better ?? 0) < 0));
      const most = costliest(book, life.habits.filter((x) => x.on && x.made < night.to));
      count.cost.tell(...(most ? linked(sayCost(game, life, most), most.x) : [[...book.worth.values()].some((w) => w.better > 0) ? 'None of them is known to cost much.' : 'It would not have gone better without any one of them.']));
    },
  };
}
