import { quoted } from '../core/chronicle.ts';
import { changed, type Evening, type How, type Said } from '../core/evening.ts';
import { MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Went } from '../core/save.ts';
import type { Habit, Life } from '../core/types.ts';
import { before } from '../twists/telling.ts';
import { points, sayChanges, wrongs } from './again.ts';
import { h } from './dom.ts';
import { keptApart } from './kept.ts';
import { lateDoor, lateFold, lateLine } from './late.ts';
import { allWeighed, sayMain } from './many.ts';
import type { Session } from './session.ts';
import { spared } from './together.ts';
import { nameIn } from './words.ts';
import { costOf, replaces, sayAskedShort, sayThen, type Book, type Deed, type Worth } from './worth.ts';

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

/** What had been promised of a change on the `night` on which it was tried, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | undefined, night = 'the night before'): string {
  if (!said) return '';
  const words = said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  return ` Tried on ${night}, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** Why a habit did less than was hoped of it: what kept it from acting the most often. */
function sayWhy(game: Game, life: Life, { h: x, how, worth, said }: Deed, { asked, why }: Pick<Book, 'asked' | 'why'>): string {
  const a = asked.get(x.id);
  if (!a || !said || how === 'rest' || how === 'forgotten' || worth.by >= said.by - MOVED) return '';
  const most = [a.held, a.none, a.vain].reduce((m, y) => ((y?.n ?? 0) > (m?.n ?? 0) ? y : m), undefined);
  if (a.n === 0 || !most) return a.n === 0 ? ` ${sayAskedShort(game, life, x, a)}` : '';
  return ` ${most === a.held ? sayAskedShort(game, life, x, a) : why.mostly(x.id, most.card) ?? ''}`.trimEnd();
}

/** What was promised of all that was changed in an evening: one change after the other adds up. None where not each was tried, all on the same night, or where two changed places with one press, of which both were promised the same. */
export function promisedOf(evening: Evening, ids: readonly number[]): Said | undefined {
  if (ids.length === 1) return evening[ids[0]!]!.said ?? undefined;
  const all = Object.values(evening);
  const [first] = all;
  if (!first?.said || !all.every((x) => x.said && x.said.to === first.said!.to && x.for === undefined)) return undefined;
  return { by: all.reduce((sum, x) => sum + x.said!.by, 0), to: first.said.to };
}

type Came = Pick<Worth, 'better' | 'by' | 'p'>;
const hair = (w: Came) => (w.p ? '' : 'a hair of ');
const much = (w: Came) => (w.p ? `, by ${points(w.by)}` : '');
/**
 * What all that was changed comes to, in one sentence of a line for each night: the last one, and the one that was kept. `was` is what had been promised of it, of
 * 1000, where anything had, and `many` that it was more than one thing. Where two nights disagree, that is what it says.
 */
export function sayCame(now: Came, kept?: Came, was?: number, many = false): [string, string?] {
  const before = was === undefined || Math.abs(was) < MOVED ? 0 : Math.sign(was);
  const it = was === undefined ? (many ? 'Together that' : 'That') : now.better === before ? 'This time it' : before === 0 ? 'This time it' : 'But this time it';
  const as = was !== undefined && now.better === before;
  const last = now.better === 0 ? `${it} made no difference${as ? ' either' : ''}` : `${it} did ${hair(now)}${did(now.better)}${as ? ' as well' : ''}${much(now)}`;
  if (!kept) return [`${last}.`];
  const there = 'on the night you kept';
  if (kept.better === 0) return [`${last},`, now.better === 0 ? `nor did it ${there}.` : 'and left the night you kept as it was.'];
  if (kept.better === now.better) return [`${last},`, `and ${there} too, by ${kept.p ? points(kept.by) : 'a hair'}.`];
  return [`${last},`, `but ${now.better === 0 && kept.p ? 'did ' : ''}${hair(kept)}${did(kept.better)} ${there}${much(kept)}.`];
}

/** How much better or worse something is, and, behind the same number, what it is on the night that was kept. */
export function sayBothNights(said: string, now: Came, kept?: Came): string {
  if (!kept) return said;
  const there = 'on the night you kept';
  if (kept.better === 0) return `${said}, ${now.better === 0 ? 'also' : 'but no different'} ${there}`;
  const by = `by ${kept.p ? points(kept.by) : 'a hair'}`;
  return kept.better === now.better ? `${said}, and ${by} ${there}` : `${said}, but ${kept.better > 0 ? 'better' : 'worse'} ${by} ${there}`;
}

/** What came of one of several things that were changed. */
export const sayEachDeed = (game: Game, life: Life, d: Deed, book: Pick<Book, 'asked' | 'why' | 'worth'>, promised: string): string =>
  `You ${DID[d.how][0](sayName(game, life, d.h))}: ${sayBothNights(sayMain(game, d.h, d.worth), d.worth, d.kept)}.${promised}${sayMore(game, life, d, book)}`;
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
  const there = d.kept && sayIn(game, d.kept);
  return `${sayIn(game, d.worth)}${sayMore(game, life, d, book)}${there ? ` On the night you kept, ${there[0]!.toLowerCase()}${there.slice(1)}` : ''}`.trim();
}
/** Which of several mattered most. */
export function sayMost(game: Game, life: Life, { all, each }: NonNullable<Book['tried']>): string {
  const [top] = each as [Deed, ...Deed[]];
  // What mattered most comes first, so that nothing did where that one did not.
  return top.worth.p ? `Most of all: ${sayName(game, life, top.h)}.`
    : all.p ? 'One by one that made hardly any difference.' : `None of it made ${each.some((x) => x.worth.better !== 0) ? 'much of a' : 'a'} difference by itself.`;
}

/** What the numbers of a sheet are numbers of. It is said once. */
export const scale = (): HTMLElement => h('p', { class: 'note scale' }, 'A place at its best is a hundred. All places add up.');

/** Of the habits that did harm, what comes of leaving out all of them, and what those did the night before, a line for each. `was` is what every habit there was then had been worth, more than nothing where it did good. */
export function sayHarm(all: readonly Pick<Worth, 'better' | 'then'>[], joint?: Came, was: Went['worth'] = {}): [string, string] {
  const harm = all.filter((w) => w.better > 0);
  if (harm.length === 0) return ['None of your habits did harm.', `The night before ${Object.values(was).some((x) => x < 0) ? 'some did' : 'none did either'}.`];
  const [{ then }] = harm as [(typeof harm)[number]];
  if (harm.length === 1) return ['Only one of your habits did harm.', then === undefined ? 'The night before it was not as it is now.' : then === 0 ? 'The night before it made no difference.' : `It did ${did(-then)} the night before${then > 0 ? ' too' : ''}.`];
  const so = !joint || joint.better === 0 ? 'the same' : `${joint.better > 0 ? 'better' : 'worse'} by ${joint.p ? points(joint.by) : 'a hair'}`;
  const torn = harm.filter((w) => w.then === -1).length;
  return [`Without all that did harm: ${so}.`, torn === 0 && harm.some((w) => w.then === undefined) ? 'None is known to have done good before.'
    : `${torn === 0 ? 'None' : torn === harm.length ? 'All' : torn} of them had done good the night before.`];
}
/** Which of them cost the most, in as few words before its name as can be, and what it is without that. `touched` says that others had just been changed, of which it is said elsewhere. */
export function sayCost(game: Game, life: Life, { x, w, kept }: { x: Habit; w: Worth; kept?: Worth | undefined }, touched = false): [line: string, all: string] {
  const name = sayName(game, life, x);
  const those = [w.then === 1 && 'did harm on both nights', touched && 'you had left as they were'].filter(Boolean);
  return [`The costliest: ${name}.`,
    `${those.length > 0 ? `Of those that ${those.join(' and that ')}, ` : ''}${name} cost the most. Without it: ${sayBothNights(sayMain(game, x, w), w, kept)}.${w.then === 1 ? '' : sayThen(w) || ' One night is not much to go by.'}`];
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
  // What was promised on the night that was kept is what it comes to there, and is not said again.
  const there = kept && !on(promised);
  const [came, too] = names.length > 0 ? [lateLine(`You go through the night once more${there ? ',' : '.'}`), there && lateLine('and through the one that you kept.')] : [];
  const each = h('ul', {});
  const verdict = came ? [came.el, ...(too ? [too.el] : [])] : [];
  // What a single one was good for lies behind what it came to: there may turn out to be nothing, and then nothing has been kept free for it.
  const why = h('p', {});
  const door = one && lateDoor('came-to', h('div', {}, ...verdict), why);
  const most = names.length > 1 && lateFold('Which of it mattered most is not known yet.', 'what', each);
  const count = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const [harm, torn] = [lateLine('You go through it without one habit after another.'), lateLine('That takes a moment.')];
  const costs = h('p', {});
  const cost = lateFold('Which of them cost the most is not known yet.', 'cost', costs);
  const was = session.wentAt(before(life, night)?.to);
  /** Each is said once: nobody loses the place that they have come to. */
  let [summed, listed, told] = [false, false, false];
  return {
    deeds: names.length > 0 && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names), old(one.id)) : [sayDeeds(names)]), sayPromised(game, promised, on(promised))), ...(door ? [door.el] : verdict), scale(), most && most.el),
    count: count && h('section', { class: 'morning' }, harm.el, !!was?.all && torn.el, names.length === 0 && !kept && scale(), cost.el),
    tell(book) {
      if (came && book.together && !summed) {
        summed = true;
        const [last, other] = sayCame(book.together.now, there ? book.together.kept : undefined, promised?.by, !one);
        came.tell(last);
        if (too && other) too.tell(other);
      }
      if (book.tried && !listed) {
        listed = true;
        if (door) {
          const said = sayWhatFor(game, life, book.tried.each[0]!, book);
          why.textContent = quoted(said);
          door.opens(said !== '');
        }
        if (most) most.tell(sayMost(game, life, book.tried));
        if (most) each.replaceChildren(...book.tried.each.map((x) => h('li', {}, ...linked(sayEachDeed(game, life, x, book, x.kept && on(x.said) ? '' : sayPromised(game, x.said)), x.h))));
      }
      // What all of those come to that did harm is known last.
      if (!count || told || !allWeighed(book) || (!book.joint && [...book.worth.values()].filter((w) => w.better > 0).length > 1)) return;
      const worst = costOf(session, book);
      if (worst && !worst.ready) return;
      told = true;
      const [all, had] = sayHarm([...book.worth.values()], book.joint?.worth, was?.worth);
      // Those that can still be laid to rest, and it goes better without: that is where it is tried.
      const can = (book.joint?.worth.better ?? 0) > 0 && spared(session).some((x) => (book.worth.get(x.id)?.better ?? 0) > 0);
      harm.tell(can ? way(all, without) : all);
      torn.tell(had);
      // Of what was changed it has been said already what it cost.
      if (!worst && book.tried?.each.some((d) => (book.worth.get(d.id)?.better ?? 0) > 0)) return cost.tell('None of the others is known to cost much.', false);
      if (!worst) return cost.tell([...book.worth.values()].some((w) => w.better > 0) ? 'None of them is known to cost much.' : 'No single one of them cost anything.', false);
      const [line, said] = sayCost(game, life, worst, names.length > 0);
      costs.replaceChildren(...linked(said, worst.x));
      cost.tell(line);
    },
  };
}
