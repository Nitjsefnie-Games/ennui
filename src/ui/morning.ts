import { quoted } from '../core/chronicle.ts';
import { changed, latest, type How, type Said } from '../core/evening.ts';
import { MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { placeOf, titleOf } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { nightOf, points, sayChanges, sayWith, wrongs } from './again.ts';
import { h } from './dom.ts';
import { keptApart, sayOtherwise } from './kept.ts';
import { lateDoor, lateFold, lateLine } from './late.ts';
import { allWeighed, sayMain } from './many.ts';
import type { Session } from './session.ts';
import { holds, near, sayHolds, sayLasts, sayOften, type Came } from './odds.ts';
import { spared } from './together.ts';
import { capital, nameIn } from './words.ts';
import { costOf, isOpen, isTorn, lasting, lastingBy, replaces, sayAskedShort, times, type Asked, type Book, type Deed, type Worth } from './worth.ts';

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
/** What a habit does by itself and what the one before it had done, where it took the place of another. `own` is the absence without it. Nothing where that is all of the change. */
export function sayOwn(change: Pick<Worth, 'better' | 'by' | 'p'>, own: Pick<Worth, 'better' | 'by' | 'p'>): string {
  const [all, mine] = [signed(change), -signed(own)];
  // What the old one had come to is what the change would be if the new one did nothing, the other way round.
  const old = mine - all;
  if (old === 0) return '';
  if (mine === 0) return `By itself it makes no difference. The old one did ${did(old)}, by ${Math.abs(old)}.`;
  return `By itself it does ${did(mine)}, by ${Math.abs(mine)}. The old one did ${old > 0 === mine > 0 ? `${did(old)} as well` : did(old)}, by ${Math.abs(old)}.`;
}

/** What had been promised of a change: what could be expected, or, where only one night had been asked, what that said, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | null | undefined, night = 'the night before'): string {
  // Nothing is said where nobody could have known.
  if (!said) return said === null ? ' Nobody had said what would come of it.' : '';
  if (said.on === 'torn') return ' Nobody could have said what would come of it.';
  const words = said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  if (said.on) return Math.abs(said.by) < MOVED ? ' No difference was to be expected.' : ` It was to be ${said.by > 0 ? 'better' : 'worse'} by about ${points(said.by)}${words ? ` (${words})` : ''}.`;
  return ` Tried on ${night}, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** What kept a habit from acting the most often. */
function sayWhy(game: Game, life: Life, { h: x }: Deed, { asked, why }: Pick<Book, 'asked' | 'why'>): string {
  const a = asked.get(x.id);
  if (!a) return '';
  const most = [a.held, a.none, a.vain].reduce((m, y) => ((y?.n ?? 0) > (m?.n ?? 0) ? y : m), undefined);
  if (a.n === 0 || !most) return a.n === 0 ? sayAskedShort(game, life, x, a) : '';
  return most === a.held ? sayAskedShort(game, life, x, a) : why.mostly(x.id, most.card) ?? '';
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
/** What a new one does by itself where it took the place of another, or what kept it from doing anything, or as much as was hoped of it. */
function sayMore(game: Game, life: Life, d: Deed, { worth, asked, why }: Pick<Book, 'asked' | 'why' | 'worth'>): string {
  const [{ how, said, worth: w }, mine] = [d, replaces(d) && worth.get(d.id)];
  // What one night says of both of them is of no use where that night was luck.
  const sure = !w.odds || holds(w, w.odds);
  if (mine && (asked.get(d.id)?.did ?? 0) > 0) { const own = sure ? sayOwn(w, mine) : ''; if (own) return ` ${own}`; }
  else if (mine) return spaced(sayWhy(game, life, d, { asked, why }), sure && w.better !== 0 ? `What it did before ${w.better > 0 ? 'was no good' : 'is missed'}.` : '');
  return !said || said.on === 'torn' || how === 'rest' || how === 'forgotten' || w.by >= said.by - MOVED ? '' : spaced(sayWhy(game, life, d, { asked, why }));
}
/** What a night is better and worse in for it, or nothing where nothing of that stands out. */
const sayIn = (game: Game, { better, more, changes, p, often }: Worth): string => (p ? sayChanges(game, changes, better) : [often && sayOften(often), more !== 0 && `${wrongs(more)}.`].filter(Boolean).join(' '));
/** Of a single thing that was changed, what it was good or bad for, as far as there is anything to say. */
export function sayWhatFor(game: Game, life: Life, d: Deed, book: Pick<Book, 'asked' | 'why' | 'worth'>): string {
  return spaced(sayIn(game, d.worth), sayLuck(d.id, d.worth, d.worth.odds), sayMore(game, life, d, book), d.kept ? sayOtherwise(d.kept, d.worth.odds) : '').trim();
}
/** What came of one of several, and whether most nights say the same, in so few words that they stand beside a name on a phone. */
export function sayBriefly({ better, by, p, odds }: Pick<Worth, 'better' | 'by' | 'p' | 'odds'>): string {
  const how = (way: number) => (way > 0 ? 'better' : 'worse');
  const it = better === 0 ? 'The same' : `${capital(how(better))} by ${p ? points(by) : 'a hair'}`;
  if (!odds) return `${it}.`;
  if (odds.torn) return `${it}, but it goes either way.`;
  if (odds.better === 0) return better === 0 ? 'The same, as on most nights.' : p ? `${it}, but that was ${better > 0 ? '' : 'bad '}luck.` : `${it}, mostly the same.`;
  if (odds.better !== better) return `${it}, but mostly ${how(odds.better)} by ${points(odds.by)}.`;
  return p && near(by, odds.by) ? `${it}, as on most nights.` : `${it}, mostly by ${points(odds.by)}.`;
}
/** Which of several mattered most, and what came of it. `last` is the one that was changed last, of which that has just been said. */
export function sayMost(game: Game, life: Life, { all, each }: NonNullable<Book['tried']>, last?: number): string {
  const [top] = each as [Deed, ...Deed[]];
  // What mattered most comes first, so that nothing did where that one did not.
  if (top.worth.p || top.worth.odds?.better) return top.id === last ? 'Nothing mattered more than that one.' : `Most of all: ${sayName(game, life, top.h)}. ${sayBriefly(top.worth)}`;
  return all.p ? 'One by one that made hardly any difference.' : `None of it made ${each.some((x) => x.worth.better !== 0) ? 'much of a' : 'a'} difference by itself.`;
}

/** What the numbers of a sheet are numbers of. It is said once on each, and on the first few only. */
export const scale = (): HTMLElement => h('p', { class: 'note scale' }, 'A place at its best is a hundred. All places add up.');

/** A habit that does harm on most nights, or good: as it was in the absence, with what that is without it, and what it was asked. */
export interface Weighed {
  x: Habit;
  w: Worth;
  asked: Asked;
}
/** By how much one of them does harm, and why that is: how often it did what it does, what there is less of for it, what goes wrong more often, and which nights say so. `night` is what the absence is called. */
export function sayWhyHarm(game: Game, { x, w, asked: { did } }: Weighed, night = 'last night'): string {
  // It is about this one night, and so is what there was less of.
  const less = sayWith(game, w.changes, placeOf(x)).join(' and ');
  const wrong = w.wrongs && ` ${/[.?!]$/.test(w.wrongs.say) ? `“${w.wrongs.say}” ${times(w.wrongs.was)}` : `${w.wrongs.say}: ${w.wrongs.was}`}, and ${w.wrongs.now === 0 ? 'never' : `only ${w.wrongs.now}`} without it.`;
  return [`By ${w.odds ? 'about ' : ''}${points(lastingBy(w))}: ${night} it ${did === 0 ? 'did nothing' : `acted ${times(did)}`}${less && `, with ${less}`}.`, wrong,
    w.odds && ` Most nights go better without it.${w.better > 0 && w.p ? '' : ` ${capital(night)} by itself did not.`}`].filter(Boolean).join('');
}
/** Whether each does harm by itself, and it is no better without all of them together, by the last night and by most. */
const amends = (joint: Came & { odds?: Odds | undefined }): boolean => !isTorn(joint) && joint.better <= 0 && lasting(joint) <= 0;
/** How many others there are that do harm, and what comes of leaving out all of them: nobody is told of harm and of a loss without it in one line, so where the nights do not agree the number stands behind it. Those that only did so on this one night had bad luck, and what nobody can say is no bad luck. */
export function sayOthersHarm(all: readonly Pick<Worth, 'better' | 'p' | 'odds'>[], joint?: Came & { odds?: Odds | undefined }): [line: string, had: string] {
  const harm = all.filter((w) => lasting(w) > 0).length;
  const [unlucky, torn] = [all.filter((w) => w.p && w.better > 0 && !isTorn(w) && lasting(w) <= 0).length, all.filter(isTorn).length];
  const luck = `${unlucky} ${harm > 0 ? (unlucky === 1 ? 'other ' : 'others ') : ''}had bad luck`;
  const had = unlucky + torn === 0 ? (harm > 0 ? 'None of the others had bad luck.' : 'Nor did any of them have bad luck.')
    : torn === 0 ? `${luck}.` : `${unlucky > 0 ? `${luck}, of` : 'Of'} ${torn} nobody can say.`;
  if (harm < 2) return [had, ''];
  const so = !joint ? '' : amends(joint) ? ' They make up for each other.' : joint.better > 0 && lasting(joint) > 0 ? ` Without ${harm === 2 ? 'both' : `all ${harm}`}: better by ${points(joint.by)}.` : '';
  return [`${harm - 1} more ${harm === 2 ? 'does' : 'do'}.${so}`, had];
}
/** Whether other nights say the same of leaving something out, in a line of its own. */
const sayWithout = (now: Came, odds: Odds): string => sayLasts(now, odds) || 'So do most nights.';

/** What a night says of the habits: what came of what the player had changed, and what those come to that did harm. What is known late has a line that is there from the beginning. `see` shows one that does harm. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, without: () => void, see: (of: Weighed, book: Book) => void): { deeds: HTMLElement | false; count: HTMLElement | false; tell(book: Book): void } {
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
  const promised = session.promised ?? (one ? session.tried![one.id]!.said ?? session.promised : session.promised);
  const on = (said: Said | undefined | null) => (said && said.to === kept?.to ? 'the night you kept' : undefined);
  const [came, luck] = names.length > 0 ? [lateLine('You go through the night once more.'), lateLine('Whether it was luck is not known yet.')] : [];
  const each = h('ul', {});
  const verdict = came && luck ? [came.el, luck.el] : [];
  // What a single one was good for lies behind what it came to: there may turn out to be nothing, and then nothing has been kept free for it.
  const why = h('p', {});
  const door = one && lateDoor('came-to', h('div', {}, ...verdict), why);
  // Whoever went to bed over one last change looks for that one first.
  const last = names.find((x) => x.id === latest(left.habits, session.tried ?? {}, names.map((y) => y.id)));
  const lately = h('p', {});
  const newest = !one && last && lateFold(`The last: ${last.name}.`, 'newest two', lately);
  const most = names.length > 1 && lateFold('Which of it mattered most is not known yet.', 'what two', each);
  const count = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  /** The worst of them by its name, which leads to it, then why, and then the others. */
  const [worst, reason, others] = [h('p', { class: 'worst', role: 'status' }, h('i', {}, 'You go through it without one habit after another.')), lateFold('And then a few other nights.', 'two plain'), h('div', {})];
  const more = lateFold('Which of them do harm is not known yet.', 'others', others);
  /** Each is said once: nobody loses the place that they have come to. */
  let [summed, held, listed, told] = [false, false, false, false];
  return {
    deeds: names.length > 0 && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names), old(one.id)) : [sayDeeds(names)]), sayPromised(game, promised, on(promised))), ...(door ? [door.el] : verdict), newest && newest.el, most && most.el),
    count: count && h('section', { class: 'morning harms' }, worst, reason.el, more.el),
    tell(book) {
      if (came && book.together && !summed) {
        summed = true;
        came.tell(sayCame(book.together.now, promised ?? undefined, !one));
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
        const told = (x: Deed) => linked(sayEachDeed(game, life, x, book, sayPromised(game, x.said, on(x.said))), x.h);
        const mine = newest && book.tried.each.find((x) => x.id === last!.id);
        if (mine) {
          lately.replaceChildren(...told(mine));
          newest.tell(`The last: ${last!.name}. ${sayBriefly(mine.worth)}`);
        }
        if (most) most.tell(sayMost(game, life, book.tried, last?.id));
        if (most) each.replaceChildren(...book.tried.each.map((x) => h('li', {}, ...told(x))));
      }
      // What all of those come to that did harm is known last.
      if (!count || told || !allWeighed(book) || (book.joint ? isOpen(book.joint.worth) : [...book.worth.values()].filter((w) => lasting(w) > 0).length > 1)) return;
      const costliest = costOf(session, book);
      if (costliest && !costliest.ready) return;
      told = true;
      const by = (way: number) => [...book.worth].flatMap(([id, w]): Weighed[] => { const x = book.habits.find((y) => y.id === id); return x && lasting(w) === way ? [{ x, w, asked: book.asked.get(id)! }] : []; }).sort((a, b) => lastingBy(b.w) - lastingBy(a.w));
      const all = by(1);
      // Whoever comes back to the sheet has seen to some of them.
      const harm = all.filter(({ x }) => life.habits.some((y) => y.id === x.id && y.on && y.made < night.to));
      const joint = harm.length === all.length ? book.joint?.worth : undefined;
      const [line, had] = sayOthersHarm([...book.worth.values()].filter((w) => lasting(w) <= 0 || harm.some((y) => y.w === w)), joint);
      const [first, ...rest] = harm;
      if (!first) {
        const [good, [best]] = [by(-1).length, by(-1)];
        worst.textContent = `${all.length > 0 ? 'You have seen to all that did harm.' : 'None of your habits is known to do harm.'} ${line}`;
        reason.tell(best ? `The most good, by about ${points(lastingBy(best.w))}, does ${sayName(game, life, best.x)}. It acted ${times(best.asked.did)}.` : 'Nor is any of them known to do much good.');
        return more.tell(`${good} of ${book.worth.size} do good on most nights.`, false);
      }
      const go = (y: Weighed, say: string) => way(say, () => see(y, book));
      const name = sayName(game, life, first.x);
      worst.replaceChildren(go(first, name), ' does harm.');
      reason.tell(`${sayWhyHarm(game, first, nightOf(night))}${costliest?.kept ? spaced(sayOtherwise(costliest.kept, first.w.odds)) : ''}`);
      others.replaceChildren(
        ...rest.map((y) => { const [less] = sayWith(game, y.w.odds?.changes ?? [], placeOf(y.x)); return h('p', {}, go(y, sayName(game, life, y.x)), `: by about ${points(lastingBy(y.w))}${less ? `, ${less}` : ''}.`); }),
        joint && !isOpen(joint) ? h('p', {}, `${amends(joint) ? 'Each does harm by itself, and together they make up for each other. ' : ''}${joint.better === 0 ? 'Without all of them it comes to the same.' : `Without all of them it goes ${joint.better > 0 ? 'better' : 'worse'}, by ${joint.p ? points(joint.by) : 'a hair'}.`} ${joint.odds ? sayWithout(joint, joint.odds) : 'One night is not much to go by.'}`) : '',
        // Those that can still be laid to rest, and it goes better without: that is where it is tried.
        joint && lasting(joint) > 0 && spared(session).some((x) => harm.some((y) => y.x.id === x.id)) ? h('div', { class: 'row' }, h('button', { onclick: without }, 'Leave out several, and see')) : '',
        had && h('p', {}, had));
      more.tell(line, rest.length > 0);
    },
  };
}
