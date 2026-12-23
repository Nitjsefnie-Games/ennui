import { quoted } from '../core/chronicle.ts';
import { changed, sum, type Evening, type How, type Said } from '../core/evening.ts';
import { MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { points, sayChanges, wrongs } from './again.ts';
import { h } from './dom.ts';
import { keptApart, sayOtherwise } from './kept.ts';
import { lateDoor, lateFold, lateLine } from './late.ts';
import { allWeighed, sayMain } from './many.ts';
import type { Session } from './session.ts';
import { sayHolds, sayLasts, type Came } from './odds.ts';
import { spared } from './together.ts';
import { nameIn } from './words.ts';
import { costOf, isOpen, isTorn, lasting, replaces, sayAskedShort, type Book, type Deed, type Worth } from './worth.ts';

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

/** What had been promised of a change: what could be expected, or, where only one night had been asked, what that said, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | undefined, night = 'the night before'): string {
  if (!said) return '';
  if (said.on === 'torn') return ' Nobody could have said what would come of it.';
  const words = said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  if (said.on) return Math.abs(said.by) < MOVED ? ' No difference was to be expected.' : ` It was to be ${said.by > 0 ? 'better' : 'worse'} by about ${points(said.by)}${words ? ` (${words})` : ''}.`;
  return ` Tried on ${night}, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** Why a habit did less than was hoped of it: what kept it from acting the most often. */
function sayWhy(game: Game, life: Life, { h: x, how, worth, said }: Deed, { asked, why }: Pick<Book, 'asked' | 'why'>): string {
  const a = asked.get(x.id);
  if (!a || !said || said.on === 'torn' || how === 'rest' || how === 'forgotten' || worth.by >= said.by - MOVED) return '';
  const most = [a.held, a.none, a.vain].reduce((m, y) => ((y?.n ?? 0) > (m?.n ?? 0) ? y : m), undefined);
  if (a.n === 0 || !most) return a.n === 0 ? ` ${sayAskedShort(game, life, x, a)}` : '';
  return ` ${most === a.held ? sayAskedShort(game, life, x, a) : why.mostly(x.id, most.card) ?? ''}`.trimEnd();
}

/** What was promised of all that was changed in an evening: one change after the other adds up. None where not each was tried, all in the same way, or where two changed places with one press, of which both were promised the same. */
export function promisedOf(evening: Evening, ids: readonly number[]): Said | undefined {
  if (ids.length === 1) return evening[ids[0]!]!.said ?? undefined;
  const [first, ...others] = Object.values(evening);
  if (!first || [first, ...others].some((x) => x.for !== undefined)) return undefined;
  return others.reduce<Said | null | undefined>((all, x) => sum(all, x.said), first.said) ?? undefined;
}

const hair = (w: Came) => (w.p ? '' : 'a hair of ');
const much = (w: Came) => (w.p ? `, by ${points(w.by)}` : '');
/** What all that was changed came to in the night that was, in a line. `said` is what had been promised of it, and `many` that it was more than one thing. */
export function sayCame(now: Came, said?: Pick<Said, 'by' | 'on'>, many = false): string {
  // Where nobody could have said what would come of it, nothing had been promised.
  const was = said?.on === 'torn' ? undefined : said?.by;
  const before = was === undefined || Math.abs(was) < MOVED ? 0 : Math.sign(was);
  const it = was === undefined ? (many ? 'Together that' : 'That') : now.better === before || before === 0 ? 'This time it' : 'But this time it';
  const as = was !== undefined && now.better === before;
  return now.better === 0 ? `${it} made no difference${as ? ' either' : ''}.` : `${it} did ${hair(now)}${did(now.better)}${as ? ' as well' : ''}${much(now)}.`;
}

/** What nobody says aloud of a thing that is praised or blamed for the luck of one night. */
const LUCK = { good: ['It was standing nearby when it went well.', 'It is taking the credit all the same.', 'Nobody has told it yet.'], bad: ['It was standing nearby when it went badly.', 'It has been looked at rather hard for that.', 'It has not said a word since.'] };
const sayLuck = (id: number, now: Came, odds: Odds | undefined): string => {
  const was = now.p ? now.better : 0;
  if (!odds || odds.torn || was === 0 || odds.better === was) return '';
  const all = was > 0 ? LUCK.good : LUCK.bad;
  return all[id % all.length]!;
};
const spaced = (...all: string[]) => all.filter(Boolean).map((x) => ` ${x.trim()}`).join('');

/** What came of one of several things that were changed. */
export const sayEachDeed = (game: Game, life: Life, d: Deed, book: Pick<Book, 'asked' | 'why' | 'worth'>, promised: string): string =>
  `You ${DID[d.how][0](sayName(game, life, d.h))}: ${sayMain(game, d.h, d.worth)}.${spaced(d.worth.odds ? sayHolds(d.worth, d.worth.odds) : '', sayLuck(d.id, d.worth, d.worth.odds), d.kept ? sayOtherwise(d.kept, d.worth.odds) : '', promised, sayMore(game, life, d, book))}`;
/** What a new one does by itself where it took the place of another, or what kept it from doing as much as was hoped of it. */
function sayMore(game: Game, life: Life, d: Deed, { worth, asked, why }: Pick<Book, 'asked' | 'why' | 'worth'>): string {
  const mine = replaces(d) && worth.get(d.id);
  const own = mine ? sayOwn(d.worth, mine, (asked.get(d.id)?.did ?? 0) > 0) : '';
  return own ? ` ${own}` : sayWhy(game, life, d, { asked, why });
}
/** What a night is better and worse in for it, or nothing where nothing of that stands out. */
const sayIn = (game: Game, { better, more, changes, p }: Worth): string => (p ? sayChanges(game, changes, better) : more === 0 ? '' : `${wrongs(more)}.`);
/** Of a single thing that was changed, what it was good or bad for, as far as there is anything to say. */
export function sayWhatFor(game: Game, life: Life, d: Deed, book: Pick<Book, 'asked' | 'why' | 'worth'>): string {
  return spaced(sayIn(game, d.worth), sayLuck(d.id, d.worth, d.worth.odds), sayMore(game, life, d, book), d.kept ? sayOtherwise(d.kept, d.worth.odds) : '').trim();
}
/** Which of several mattered most. */
export function sayMost(game: Game, life: Life, { all, each }: NonNullable<Book['tried']>): string {
  const [top] = each as [Deed, ...Deed[]];
  // What mattered most comes first, so that nothing did where that one did not.
  return top.worth.p || top.worth.odds?.better ? `Most of all: ${sayName(game, life, top.h)}.`
    : all.p ? 'One by one that made hardly any difference.' : `None of it made ${each.some((x) => x.worth.better !== 0) ? 'much of a' : 'a'} difference by itself.`;
}

/** What the numbers of a sheet are numbers of. It is said once. */
export const scale = (): HTMLElement => h('p', { class: 'note scale' }, 'A place at its best is a hundred. All places add up.');

/** Of the habits that do harm on most nights, what comes of leaving out all of them, and whether that was luck, a line for each. Those that only did so on this one had bad luck. */
export function sayHarm(all: readonly Pick<Worth, 'better' | 'p' | 'odds'>[], joint?: Came & { odds?: Odds | undefined }): [string, string] {
  const harm = all.filter((w) => lasting(w) > 0).length;
  // What nobody can say is no bad luck, and what no other night was asked about is not known.
  const [unlucky, torn] = [all.filter((w) => w.p && w.better > 0 && !isTorn(w) && lasting(w) <= 0).length, all.filter(isTorn).length];
  const luck = `${unlucky}${harm > 0 ? ' more' : ''} had bad luck`;
  const others = torn === 0 ? `${luck}.` : `${unlucky > 0 ? `${luck}, and of` : 'Of'} ${torn} nobody can say.`;
  const none = unlucky + torn === 0;
  if (harm === 0) return ['None of your habits is known to do harm.', none ? 'Nor did any of them have bad luck.' : others];
  if (harm === 1) return ['Only one of your habits is known to do harm.', none ? 'None of the others had bad luck.' : others];
  const so = !joint || joint.better === 0 ? 'the same' : `${joint.better > 0 ? 'better' : 'worse'} by ${joint.p ? points(joint.by) : 'a hair'}`;
  return [`Without all that do harm: ${so}.`, joint?.odds ? sayWithout(joint, joint.odds) : 'One night is not much to go by.'];
}
/** Whether other nights say the same of leaving something out, in a line of its own. */
const sayWithout = (now: Came, odds: Odds): string => sayLasts(now, odds) || 'So do most nights.';
/** Which of them costs the most, in as few words before its name as can be, and what it is without that. `touched` says that others had just been changed, of which it is said elsewhere. */
export function sayCost(game: Game, life: Life, { x, w, kept }: { x: Habit; w: Worth; kept?: Worth | undefined }, touched = false): [line: string, all: string] {
  const name = sayName(game, life, x);
  return [`The costliest: ${name}.`,
    `${touched ? 'Of those that you had left as they were, ' : ''}${name} costs the most. Without it: ${sayMain(game, x, w)}.${spaced(w.odds ? sayLasts(w, w.odds) : '', kept ? sayOtherwise(kept, w.odds) : '')}`];
}

/** What a night says of the habits: what came of what the player had changed, and what those come to that did harm. What is known late has a line that is there from the beginning. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, without: () => void): { deeds: HTMLElement | false; count: HTMLElement | false; tell(book: Book): void } {
  const [left, night, kept] = [session.left!, session.night()!, keptApart(session)];
  const tried = session.tried ? changed(left.habits, session.tried) : [];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const old = (id: number): Habit => left.habits.find((x) => x.id === id && x.on) ?? { ...left.habits[0]!, ...session.tried![id]!.was!, id };
  const names = tried.map(({ id, how }) => ({ id, how, name: sayName(game, life, old(id)) }));
  /** Some words of a line that lead somewhere. */
  const way = (say: string, go: () => void) => h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); go(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); go(); } } }, say);
  /** The name of a habit in a line is the way to its cards. */
  const linked = (text: string, x: Habit): (string | HTMLElement)[] => {
    const name = sayName(game, life, x);
    const [at, now] = [text.indexOf(name), life.habits.find((y) => y.id === x.id)];
    return at < 0 || !now ? [text] : [text.slice(0, at), way(name, () => edit(now)), text.slice(at + name.length)];
  };
  const one = names.length === 1 ? names[0]! : undefined;
  /** What had been promised is known at once. */
  const promised = names.length > 0 ? promisedOf(session.tried!, names.map((x) => x.id)) : undefined;
  const on = (said: Said | undefined | null) => (said && said.to === kept?.to ? 'the night you kept' : undefined);
  const [came, luck] = names.length > 0 ? [lateLine('You go through the night once more.'), lateLine('Whether it was luck is not known yet.')] : [];
  const each = h('ul', {});
  const verdict = came && luck ? [came.el, luck.el] : [];
  // What a single one was good for lies behind what it came to: there may turn out to be nothing, and then nothing has been kept free for it.
  const why = h('p', {});
  const door = one && lateDoor('came-to', h('div', {}, ...verdict), why);
  const most = names.length > 1 && lateFold('Which of it mattered most is not known yet.', 'what', each);
  const count = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const [harm, torn] = [lateLine('You go through it without one habit after another.'), lateLine('And then a few other nights.')];
  const costs = h('p', {});
  const cost = lateFold('Which of them cost the most is not known yet.', 'cost', costs);
  /** Each is said once: nobody loses the place that they have come to. */
  let [summed, held, listed, told] = [false, false, false, false];
  return {
    deeds: names.length > 0 && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names), old(one.id)) : [sayDeeds(names)]), sayPromised(game, promised, on(promised))), ...(door ? [door.el] : verdict), scale(), most && most.el),
    count: count && h('section', { class: 'morning' }, harm.el, torn.el, names.length === 0 && !kept && scale(), cost.el),
    tell(book) {
      if (came && book.together && !summed) {
        summed = true;
        came.tell(sayCame(book.together.now, promised, !one));
      }
      if (luck && book.together?.now.odds && !held) {
        held = true;
        luck.tell(sayHolds(book.together.now, book.together.now.odds));
      }
      if (book.tried && !listed) {
        listed = true;
        if (door) {
          const said = sayWhatFor(game, life, book.tried.each[0]!, book);
          why.textContent = quoted(said);
          door.opens(said !== '');
        }
        if (most) most.tell(sayMost(game, life, book.tried));
        if (most) each.replaceChildren(...book.tried.each.map((x) => h('li', {}, ...linked(sayEachDeed(game, life, x, book, sayPromised(game, x.said, on(x.said))), x.h))));
      }
      // What all of those come to that did harm is known last.
      if (!count || told || !allWeighed(book) || (book.joint ? isOpen(book.joint.worth) : [...book.worth.values()].filter((w) => lasting(w) > 0).length > 1)) return;
      const worst = costOf(session, book);
      if (worst && !worst.ready) return;
      told = true;
      const [all, had] = sayHarm([...book.worth.values()], book.joint?.worth);
      // Those that can still be laid to rest, and it goes better without: that is where it is tried.
      const harmful = (id: number) => { const w = book.worth.get(id); return !!w && lasting(w) > 0; };
      const can = !!book.joint && lasting(book.joint.worth) > 0 && spared(session).some((x) => harmful(x.id));
      harm.tell(can ? way(all, without) : all);
      torn.tell(had);
      // Of what was changed it has been said already what it cost.
      if (!worst && book.tried?.each.some((d) => harmful(d.id))) return cost.tell('None of the others is known to cost much.', false);
      if (!worst) return cost.tell([...book.worth.values()].some((w) => lasting(w) > 0) ? 'None of them is known to cost much.' : 'No single one of them costs anything.', false);
      const [line, said] = sayCost(game, life, worst, names.length > 0);
      costs.replaceChildren(...linked(said, worst.x));
      cost.tell(line);
    },
  };
}
