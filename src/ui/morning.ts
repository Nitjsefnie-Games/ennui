import { latest, changed, undo, undoAll, type Clearly, type Evening, type How } from '../core/evening.ts';
import { gain, MOVED, onAverage, type Change, type Night } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import { SURE, type Brief } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { loanOf } from '../twists/tasks.ts';
import { askedIn } from '../twists/telling.ts';
import { nightsOf, points, sayFor } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { sayHeadsFor, type Hand } from './heads.ts';
import { knownThen } from './foremost.ts';
import { headsIn, isSameCount, nameSubject, sayPurposeLast, subjectsOf } from './purpose.ts';
import { mindedOf, nightsSoFar, oddsBetween, purposeSoFar, type Eve } from './odds.ts';
import { isKept, ledBy, sayKept, sayMissed, sayMissedShort, type Came } from './promise.ts';
import type { Session } from './session.ts';
import { allJudged, APART, doesHarm, harmIn, isGood, isSaidBefore, judgeOne, judgeWhole, keyOf, numberOf, sayAll, sayBeside, sayVerdict, settled, signed, toDo, verdictOf, weightOf, type Verdict } from './verdict.ts';
import { sayMuch, sayWanted, sayWished, wishBetween } from './wish.ts';
import { capital, nameIn } from './words.ts';
import { times, type Book } from './worth.ts';

/** From so many habits on it is worth counting which of them did good. */
const COUNTED = 4;

/** A habit by the name it goes by now, or by the one it had where it is gone or does something else since. */
export function sayName(game: Game, life: Life, x: Habit): string {
  const cards = ({ when, ifs, dos }: Habit) => JSON.stringify([when, ifs, dos]);
  return `“${life.habits.some((y) => y.id === x.id && cards(y) === cards(x)) ? nameIn(game, life, x) : titleOf(game.pastimes, x, life)}”`;
}

const didTo = (name: string, how: How): string => (how === 'instead' ? `chose ${name}` : DID[how][0](name));
/** One habit that somebody changed before they left, by its `name`, and what it did in the night: that is known at once. Nothing is said of what it did where nobody has written that down. */
export const sayRule = (name: string, how: How, called?: number, did = 0): string =>
  `You ${didTo(name, how)}.${called === undefined ? '' : did > 0 ? ` It did something ${times(did)}` : called > 0 ? ` It was called ${times(called)} and did nothing` : ' Nothing called it'}`;
/** What is said of its worth after that, and `harm` is in what it did some: “less light”. Where that is of a change it says with what it is compared (`than`): the habit can be good all the same. */
export const sayWorth = ({ odds, idle }: Pick<Verdict, 'odds' | 'idle'>, harm = '', than = ''): string => (idle ? '' : odds.better === 0 ? odds.torn ? ', which helps on some nights, and does harm on others' : than ? `, and it comes to the same ${than}` : ', and it comes to much the same'
  : than ? `, and is ${odds.better > 0 ? 'better' : 'worse'} than ${than} by about ${points(odds.by)}${odds.better < 0 && harm ? `: ${harm}` : ''}` : `, and did ${odds.better > 0 ? 'good' : 'harm'} by about ${points(odds.by)}${odds.better < 0 && harm ? `: ${harm}` : ''}`);
/** So much more or less of something, by itself and as a share of the larger number, makes another evening of it. */
const [OTHERWISE, SHARE] = [4, 0.25];
/** Where the number of a habit is clearly another than the one that it had on the evening before the night (`then`): that one, and how much of what it is for there was for it to do on nights like that one, where that is what has changed. */
export function sayWas(game: Pick<Game, 'pastimes'>, then: Pick<Verdict, 'odds' | 'purpose' | 'wish'> | undefined, { odds, purpose, wish }: Pick<Verdict, 'odds' | 'purpose' | 'wish'>): string {
  if (!then || then.wish || wish || then.odds.torn || odds.torn || Math.abs(signed(then.odds) - signed(odds)) < APART) return '';
  const n = signed(then.odds);
  const was = `Last evening ${n === 0 ? 'it came to the same' : `that was ${n > 0 ? '+' : '−'}${points(n)}`}`;
  const [a, b] = [then.purpose, purpose];
  if (!a || !b || a.half || b.half || !isSameCount(a, b) || Math.abs(a.was - b.was) < Math.max(OTHERWISE, SHARE * Math.max(a.was, b.was))) return `${was}.`;
  return `${was}, with ${a.was === 0 ? 'no' : a.was} ${nameSubject(game, undefined, b).replace(/^./, (x) => x.toLowerCase())} without it and not ${b.was === 0 ? 'none' : b.was}: there is ${b.was < a.was ? 'less' : 'more'} for it to do now.`;
}
/** Everything that was changed, by the names of the habits. One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest. */
export const namesOf = (game: Game, life: Life, habits: readonly Habit[], evening: Evening): { id: number; how: How; name: string }[] =>
  changed(habits, evening).map(({ id, how }) => ({ id, how, name: sayName(game, life, habits.find((x) => x.id === id && x.on) ?? { ...habits[0]!, ...evening[id]!.was!, id }) }));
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

/** What was done to one that is not there any more, beside its name. */
const WAS: Partial<Record<How, string>> = { rest: ', laid to rest', forgotten: ', forgotten' };
/** What nights that begin as somebody left make of one change to a habit that was there before. */
export const sayChange = ({ v: { odds }, than }: Pick<Mine, 'v' | 'than'>): string =>
  (odds.better === 0 ? `Nights that begin as that one did come to the same ${than}.` : `Nights that begin as that one did are ${odds.better > 0 ? 'better' : 'worse'} like that than ${than}, by about ${points(odds.by)}.`);

/** The same as a verdict, on as many nights as the page of habits asks before it says of anything that it does harm. A habit that was there before is not what somebody has changed: with other words it can do nothing at all any more, and that be the good of it. */
export function* worthOfChange(game: Game, session: Session, x: Habit, seconds: number): Generator<void, Verdict> {
  const { left, life, tried } = session;
  const [was, now] = [undo(left!.habits, tried!, x.id), left!.habits].map((habits) => ({ life: left!, habits })) as [Eve, Eve];
  const odds = yield* oddsBetween(game, seconds, was, now, SURE);
  return { odds, minded: mindedOf(game, life, seconds, was, now, SURE), purpose: purposeSoFar(game, seconds, was, now, x, SURE), idle: false, word: 'leave', wish: yield* wishBetween(game, session, was, now) };
}
/** What had been said to come of the one that was changed last, by its `name`, beside what came of it: in the words of the line for all of them. What is said of one habit is said without what is `lent` for a night. */
export const sayLast = (name: string, clear: Clearly, came?: Came, lent = false): string => (came ? `${sayKept(1, { by: 0, to: 0, on: 'most', clear: { ...clear, wanted: true } }, came, false, lent).replace(/^Your change/, `${name}, changed last`)}` : `${name}, changed last: the page goes through the night without it.`);

/** What a set of changes consists of, by what was done and with every name: whoever is told a number of twenty can count them. */
export const whatChanged = (deeds: readonly { how: How; name: string }[]): HTMLElement =>
  h('ul', { class: 'what-changed' }, ...[...new Set(deeds.map((x) => x.how))].map((how) => { const names = deeds.filter((x) => x.how === how).map((x) => x.name); return h('li', {}, `${names.length} ${KIND[how]}: ${names.join(', ')}.`); }));
const KIND: Record<How, string> = { new: 'new', rewritten: 'rewritten', instead: 'in the place of another', rest: 'laid to rest', woken: 'woken', forgotten: 'forgotten', moved: 'given another turn' };

/** What the night came to for all that was changed, held against the same night without that (`undone`): in points, and in the count of what the evening had been `clear` about. */
export function cameTo(game: Pick<Game, 'pastimes'>, clear: Clearly | undefined, undone: Night, was: Night): Came {
  const [p, part] = clear ? clear.of[0]!.split(/\.(.*)/s) as [string, string] : ['', ''];
  const count = (night: Night) => (clear!.there ? Math.round(headsIn(game, p, part, night.parts)) : clear!.of.reduce((sum, key) => sum + (night.counts[key] ?? 0), 0));
  return { by: gain(undone, was), ...(clear && { has: count(was), without: count(undone) }) };
}

/** The part of a place that the changes do most more for on other nights than they did on this one, where that is as much as somebody would see. */
export function missedIn([undone, was]: readonly [Pick<Night, 'parts'>, Pick<Night, 'parts'>], others: readonly (readonly [Pick<Brief, 'parts'>, Pick<Brief, 'parts'>])[]): Change | undefined {
  const all = Object.entries(was.parts).flatMap(([p, parts]) => Object.keys(parts).filter((key) => key !== '').map((key) => {
    const mean = onAverage(others.map(([a, b]) => (b.parts[p]?.[key]?.[0] ?? 0) - (a.parts[p]?.[key]?.[0] ?? 0)));
    return { p, key, by: mean, gone: false, less: mean - onAverage(parts[key]!) + onAverage(undone.parts[p]?.[key] ?? []) };
  }));
  const [most] = all.filter((x) => x.by > 0 && x.less >= 2 * MOVED).sort((a, b) => b.less - a.less);
  return most && { p: most.p, key: most.key, by: most.by, gone: false };
}

/** What has become well since the evening, in no more than so many sentences. */
export const tidings = (game: Pick<Game, 'pastimes'>, { left, life }: Pick<Session, 'left' | 'life'>, most: number): { p: string; say: string }[] =>
  Object.entries(life.pastimes).flatMap(([p, { s }]) => { const was = left?.pastimes[p]?.s; return was === undefined ? [] : (game.pastimes.get(p)!.fares?.mended?.(was, s) ?? []).map((say) => ({ p, say })); }).slice(0, most);

/** Such a share of the ennui that somebody had left has to have been used up, and so much of it, to be worth a line. */
const [NOTICED, LEAST] = [0.1, 10];
/** What habits have used up of the ennui that there was, and whoever took most of it: the others stand behind the line. */
export function sayPaid(game: Game, life: Life, had: number, paid: ReadonlyMap<number, readonly { n: number }[]>): string {
  const all = [...paid].map(([id, x]) => ({ id, n: x.reduce((sum, y) => sum + y.n, 0) })).sort((a, b) => b.n - a.n);
  const x = life.habits.find((y) => y.id === all[0]!.id);
  return `Your habits used up ${all.reduce((sum, y) => sum + y.n, 0)} of your ${had} ennui, ${all.length === 1 ? 'all' : all[0]!.n} of it by ${x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'}.`;
}
/** The same line on the sheet of the morning, with what each of them took it for behind it. Nothing where little was used up: that is known at once. */
export function spending(game: Game, session: Session, edit: (x: Habit) => void): { el: HTMLElement; tell(book: Book): void } | undefined {
  const { left, life, used } = session;
  if (!left || used < Math.max(LEAST, left.ennui * NOTICED)) return undefined;
  const each = h('div', {});
  const line = lateFold(`${left.ennui} ennui when you left, and ${left.ennui - used} when you came back.`, 'paid two', each);
  return { el: line.el, tell({ why }) {
    if (why.paid.size === 0 || each.childElementCount > 0) return;
    each.append(...[...why.paid].sort(([, a], [, b]) => b.reduce((n, y) => n + y.n, 0) - a.reduce((n, y) => n + y.n, 0)).map(([id, all]) => ({ x: life.habits.find((y) => y.id === id), all })).flatMap(({ x, all }) => {
      const whats = [...new Set(all.map((y) => y.what))].map((what) => ({ what, all: all.filter((y) => y.what === what) }));
      return [x ? h('button', { class: 'who-did', onclick: () => edit(x) }, `“${nameIn(game, life, x)}”`) : h('p', {}, 'A habit since forgotten'),
        h('ul', {}, ...whats.map(({ what, all: some }) => h('li', {}, `${some.reduce((n, y) => n + y.n, 0)} ${what}${some.length > 1 ? `, ${times(some.length)}` : ''}`)))];
    }));
    line.tell(sayPaid(game, life, left.ennui, why.paid), true);
  } };
}

/** What the numbers of a sheet are numbers of. It is said once on each, and on the first few only. */
export const scale = (): HTMLElement => h('p', { class: 'note scale' }, 'A place at its best is a hundred. All places add up.');

/** What is shorter than this has room for its worth in two lines of a phone. */
const SHORT = 52;
/** So many letters go into three of them, by and large. */
const ROOM = 112;

/** What each kind of change is held against, where it is not the night without the habit. */
const THAN: Partial<Record<How, string>> = { rewritten: 'as you had it', instead: 'with the other', moved: 'as you had it', rest: 'with it', forgotten: 'with it' };
/** One that was changed in the evening: what is said of it by now, or, of one that had been there before, what nights like that one make of the change, and how often it was called and did something. */
export interface Mine {
  x: Habit;
  v: Verdict;
  /** It is the change that this is about: what that is held against. */
  than?: string;
  called: number;
  did: number;
  /** There is good to be said of it, also where most nights come to the same. */
  good: boolean;
}
/**
 * Of several that were changed the one that did the most good, and the one that did the most harm or was there for nothing. `hand` is the one that makes the difference to how many there are of those whom somebody looks after, which counts more
 * than any number, but one of which there is good to be said all the same is not the worst: whoever opens it reads that it is to be kept. Nor is one that has been `praised` for what went best that night, unless most nights are worse for it. Where none stands out on a side there is none.
 */
export function extremes(all: readonly Mine[], hand?: Pick<Hand, 'h' | 'by'> | null, praised: readonly number[] = []): { best?: Mine; worst?: Mine } {
  const of = (way: number) => (hand && hand.by * way > 0 ? all.find(({ x, good }) => x.id === hand.h.id && (way > 0 || !good)) : undefined);
  const by = [...all].sort((a, b) => weightOf(b.v) - weightOf(a.v));
  const best = of(1) ?? by.find(({ v }) => weightOf(v) > 0) ?? by.find(({ good }) => good);
  const vain = all.filter((m) => m.did === 0 && !(m.than && m.good)).sort((a, b) => b.called - a.called)[0];
  const [fewer, harm] = [of(-1), by.findLast(({ v }) => doesHarm(v))];
  const worst = [fewer && praised.includes(fewer.x.id) && !doesHarm(fewer.v) ? undefined : fewer, harm, vain].find((m) => m && m !== best);
  return { ...(best && { best }), ...(worst && { worst }) };
}
/** One of several in two lines, or three: what it is for (`aim`), and where that has no room or is not clear by how much it is good or harm, or `much` it does for what is wanted, before its name, so that no long one cuts that off. Where the number is of a change and nothing else says so it is told what was `done` to it: the habit itself can be worth another one. */
export function sayMine(name: string, label: string, { v, called, did, than, good, done }: Pick<Mine, 'v' | 'called' | 'did'> & Partial<Pick<Mine, 'than' | 'good'>> & { done?: string }, aim = '', much?: string, harm = ''): string {
  // A change can be good, or do harm, for all that the habit does nothing any more.
  if (did === 0 && !(than && (good || doesHarm(v)))) return called > 0 ? `Called ${times(called)} for nothing: ${name}.` : `Never called: ${name}.`;
  // The first words of the label are enough where there is no room for all of it, and what it is best for says more than that it is so still.
  const short = label.replace(/ (of what you changed|as well)$/, '');
  const full = [label, short, short.replace(/^Still the b/, 'B')].map((x) => `${x}: ${name}. ${aim}`).find((x) => x.length <= ROOM);
  const often = v.odds.better === 0 || (v.odds.better < 0 && !doesHarm(v)) ? (than ? '' : `, ${times(did)}`) : `, by about ${points(v.odds.by)}${v.odds.better < 0 && harm ? `, ${harm}` : ''}`;
  return aim && full ? full : `${label}${much === undefined ? often : `, ${much}`}: ${name}${done ? `, ${done}` : ''}.`;
}
/**
 * What a morning says of the habits: first what the player has changed, the best and the worst of it by name, or the only one, and then whether the night kept to what had been said of all of them together (`deeds`). Which does the most good (`finest`) and what is to be done
 * now (`count`) are of all habits. `but` is the one that the worst is put down to, as far as that is known by then, and `praised` are those of whom it has been said that the best was their doing. What is known late has a line that is there from the beginning. `edit` leads to the cards of one, and `see` to what there is to do about it.
 */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, see: (x: Habit) => void, but: () => readonly number[] = () => [], praised: readonly number[] = []): { deeds: HTMLElement[] | false; answers: boolean; finest: HTMLElement | false; count: HTMLElement | false; hear(book: Book): void; others(): Generator<void, void>; tell(book?: Book): void; judge(hand?: Hand | null, many?: string): Generator<void, void> } {
  const [left, night] = [session.left!, session.night()!];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest. What was lent for the night has changed nothing of the player's own.
  const names = namesOf(game, life, loanOf(left)?.own ?? left.habits, session.tried ?? {});
  const now = (id: number) => life.habits.find((y) => y.id === id && y.on);
  const asked = askedIn(life, night);
  const awake = names.filter(({ id }) => left.habits.some((x) => x.id === id && x.on));
  /** Those that are new and stand as they did, unless somebody has written them anew over the morning: what it did is not what that one is worth. */
  const mine = awake.flatMap(({ id, how }) => (THAN[how] ? [] : life.habits.find((y) => y.id === id && y.on && y.made < night.to) ?? []));
  /** Those that were there before: what the evening has made of them is the change, and not the habit. One that rested for what was lent was not there as it had been changed. */
  const older = names.flatMap(({ id, how }) => { if (!WAS[how] && !awake.some((x) => x.id === id)) return []; const was = session.tried?.[id]?.was; const x = left.habits.find((y) => y.id === id) ?? (was && { ...left.habits[0]!, ...was, id }); return THAN[how] && x ? [{ x, how, than: THAN[how]! }] : []; });
  const several = mine.length + older.length > 1;
  const newest = latest(left.habits, session.tried ?? {}, awake.map((x) => x.id).filter((id) => !but().includes(id)));
  const top = awake.find((x) => x.id === newest);
  /** A habit, and what is said of it wherever it is spoken of. */
  const verdict = (x: Habit, go: (x: Habit) => void, more = '', among: readonly Habit[] = [x]) => {
    const v = verdictOf(game, session, x);
    // Whoever has gone to bed over a number and finds another one there wants to know why.
    const then = v && names.some((y) => y.id === x.id) ? knownThen(session).get(keyOf(x)) : undefined;
    const was = then ? sayWas(game, settled(then), v!) : '';
    return h('li', {}, wayIn(`“${nameIn(game, life, x)}”`, () => go(x)), v ? ` ${numberOf(game, v)}`.trimEnd() : '', `.${more} ${v ? sayVerdict(game, life, x, v, 0, isSaidBefore(game, session, x, among)) : ''}${was ? ` ${was}` : ''}`.trimEnd());
  };
  /** Whether one of the player's own had to rest that night for what was lent: then nothing could call it. */
  const restedFor = (id: number) => !!loanOf(left)?.own.some((x) => x.id === id && x.on) && !left.habits.some((x) => x.id === id && x.on);
  /** What came of a habit that was changed, for whoever paid for it. */
  const deed = ({ id }: Pick<Habit, 'id'>): string => { if (restedFor(id)) return ' It rested last night, for what was lent to you.'; const [n, did] = [asked?.called[id] ?? 0, asked?.did[id] ?? 0]; return !asked ? '' : n === 0 ? ' Nothing called it last night.' : did === 0 ? ` It was called ${times(n)} last night and did nothing.` : ` It did something ${times(did)} last night.`; };
  /** What had been promised is known at once. */
  const lent = !!loanOf(left);
  const promised = session.promised ?? (names.length === 1 ? session.tried![names[0]!.id]!.said ?? session.promised : session.promised);
  /** That was said without what was lent for the night, which is reason enough for another one. */
  const unlent = lent && !!promised && !promised.lent;
  let through: Book | undefined;
  /** Those that have a line of their own, and what was done to the others stands behind the line for all of them. */
  let own: readonly (number | undefined)[] = [];
  const [full, each] = [h('p', {}), h('div', {})];
  const listOthers = () => {
    const others = names.filter(({ id }) => !own.includes(id));
    if (names.length < 2) return;
    if (others.length === 0) return each.replaceChildren();
    // First those that are new: they were paid for.
    each.replaceChildren(h('p', { class: 'note' }, own.some((id) => id !== undefined) ? 'And what else you changed since the night before:' : 'All that you changed since the night before:'),
      h('ul', {}, ...others.sort((a, b) => Number(b.how === 'new') - Number(a.how === 'new')).map(({ id, how, name }) => { const x = now(id); return x ? verdict(x, edit, ` ${capital(KIND[how])}.${deed(x)}`) : h('li', {}, `${name}. ${capital(KIND[how])}.`); })));
  };
  const came = names.length > 0 ? lateFold(sayKept(names.length, promised), `came-to two all${ledBy(promised) ? ' three' : ''}`, h('div', {}, full, each)) : undefined;
  listOthers();
  /** Of the one that was changed last the evening had said something that can be counted: that stands beside what came of it, in the words of the line for all of them. */
  const clear = several && top ? session.foretold?.[top.id]?.clear : undefined;
  const rule = top && sayRule(top.name, top.how, asked && (asked.called[top.id] ?? 0), asked?.did[top.id]);
  /** One line for the only one, and two for the best and the worst of several. */
  const lines = (several ? ['The page looks for the best of what you changed.', 'And for the one that did harm, or nothing.'] : rule === undefined ? [] : [rule.endsWith('.') ? rule : `${rule}.`])
    .map((say) => { const behind = h('ul', {}); return { behind, line: lateFold(say, `rule two${several ? ' three grows' : rule!.length > SHORT ? ' three' : ''}`, behind) }; });
  const behindLast = h('ul', {});
  const lastLine = clear && lateFold(sayLast(top!.name, clear), 'came-to two all three', behindLast);
  const habits = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const rest = h('ul', {});
  const line = lateFold('The page goes through nights like this one, each time without one of your habits.', 'harms two', rest);
  const most = lateFold('The page looks for the one that does the most good.', 'finest two');
  /** Each is said once: nobody loses the place that they have come to. */
  let [told, known, chosen] = [false, false, false];
  /** What it is for is said by its name, also where there was none of it, beside what most nights have of it, and else by how much it is good or harm. */
  const tellRule = (at: number, { x, v, than, called, did: acted, good }: Mine, label = '', aimed = '') => {
    const { name, how } = names.find((y) => y.id === x.id)!;
    const [of] = subjectsOf(game, x);
    const aim = aimed || (v.wish ? (than ? `${capital(sayMuch(game, v.wish)).replace(/(, by \d+)$/, '$1,')} than ${than}.` : sayWished(game, life, v.wish)) : v.odds.better >= 0 && of && through?.was ? sayPurposeLast(game, life, of, through.was, 'it', v.purpose).replace(/ without it\./, than ? ` ${than}.` : '$&') : '');
    // Where there is no room for what is clear nobody is told that it goes either way: behind the line it says what is.
    const worth = asked?.did[x.id] && !v.wish && !(v.odds.better === 0 && v.purpose?.differs) ? sayWorth(v, harmIn(game, x, v), than) : '';
    // No number is cut off by a long name.
    if (label) {
      lines[at]!.line.tell(sayMine(`${name}${WAS[how] ?? ''}`, label, { v, called, did: acted, good, ...(than && { than, ...(!WAS[how] && { done: KIND[how] }) }) }, aim, v.wish && sayMuch(game, v.wish), harmIn(game, x, v)));
      return;
    }
    const [short, did] = [`You ${didTo(name, how)}.`, sayRule(name, how, asked && (asked.called[x.id] ?? 0), asked?.did[x.id]).replace(/\.$/, '')];
    const ways = [...(aim ? [`${short} ${aim}`] : []), !asked ? `${did}.` : `${did}${worth}.`, worth ? `${short} ${worth.replace(/^, and (it )?/, 'It ')}.` : short];
    lines[at]!.line.tell(ways.find((y) => y.length <= ROOM) ?? ways.at(-1)!);
  };
  /** What is said behind each of these lines: what is to be done about one is known later than what it is worth. */
  const sayBehind = () => {
    own.forEach((id, i) => { const [x, change] = [now(id ?? 0), changes.get(id ?? 0)]; lines[i]?.behind.replaceChildren(x ? verdict(x, edit, `${deed(x)}${change ? ` ${sayChange(change)}` : ''}`) : change ? h('li', {}, sayChange(change)) : ''); });
    const x = lastLine && now(top!.id);
    if (x) behindLast.replaceChildren(verdict(x, edit, deed(x)));
  };
  /** What nights like that one make of each change to a habit that was there before. */
  const changes = new Map<number, Mine>();
  /** What is known in full of those that seemed to do harm at first: as many nights as the page of habits asks before it says so. */
  const inFull = new Map<number, Verdict>();
  const ofMine = (): Mine[] => [...mine.flatMap((x): Mine[] => { const v = inFull.get(x.id) ?? verdictOf(game, session, x); return v ? [{ x, v, called: asked?.called[x.id] ?? 0, did: asked?.did[x.id] ?? 0, good: isGood(game, v) }] : []; }), ...changes.values()];
  /** The best and the worst of several, once each of them is known. */
  const choose = (hand?: Hand | null, many = '') => {
    const all = ofMine();
    if (chosen || lines.length === 0 || all.length < mine.length + older.length) return;
    chosen = true;
    if (!several) {
      const one = all.find(({ x }) => x.id === top?.id);
      if (one) tellRule(0, one);
      own = one ? [one.x.id] : [];
      sayBehind();
      return listOthers();
    }
    // The one that was changed last has a line of its own already.
    const those = (clear ? all.filter((m) => m.x.id !== top!.id) : all).map((m) => (asked ? m : { ...m, did: 1 }));
    const { best, worst } = extremes(those, hand, praised);
    // What went most wrong has been told by its name already.
    const bad = worst && !but().includes(worst.x.id) ? worst : undefined;
    const aimed = (m: Mine) => (hand && !m.v.wish && m.x.id === hand.h.id ? sayHeadsFor(hand, many) : '');
    const more = [...those].sort((a, b) => weightOf(b.v) - weightOf(a.v) || b.did - a.did).filter((m) => m !== best && m !== worst && !but().includes(m.x.id));
    if (best) tellRule(0, best, `${but().includes(best.x.id) ? 'Still the best' : 'Best'} of what you changed`, aimed(best));
    else lines[0]!.line.tell(`By itself none of ${clear ? 'the others' : 'them'} does much good on most nights.`, false);
    // Of one that neither did good nor harm it says nothing to whoever has only just come back, and that stands with the others.
    const second = bad ?? more.find((m) => weightOf(m.v) > 0 || m.good);
    if (second) tellRule(1, second, second !== bad ? 'Good as well' : `Worst${praised.includes(second.x.id) ? ' all the same' : ''}`, aimed(second));
    else lines[1]!.line.el.hidden = true;
    own = [best?.x.id, second?.x.id, ...(clear ? [top!.id] : [])];
    sayBehind();
    listOthers();
  };
  /** Whether the night was clearly another than had been said of nights: then others are asked why. */
  const isMissed = (): boolean => !!promised && !ledBy(promised) && promised.on !== 'torn' && !isKept(promised.by, gain(through!.undone!, through!.was!));
  return {
    /** Whether that line answers what the player had wanted most. */
    answers: names.length > 0 && !!promised?.clear?.wanted,
    deeds: !!came && [came.el, ...(lastLine ? [lastLine.el] : []), ...(lines.length > 0 ? lines.map((x) => x.line.el) : [h('p', {}, sayDeeds(names))])],
    finest: habits && h('section', { class: 'morning' }, most.el),
    count: habits && h('section', { class: 'morning' }, line.el),
    /** Those that somebody went to bed over do not wait for all the others. */
    *judge(hand, many) {
      const seconds = night.to - night.from;
      if (clear && through?.was) {
        const [without] = (yield* nightsOf(game, left, night.to, [left.habits.filter((x) => x.id !== top!.id)], through.was)) as [Night];
        lastLine!.tell(sayLast(top!.name, clear, cameTo(game, clear, without, through.was), lent));
      }
      for (const x of mine) yield* judgeOne(game, session, life.habits, x);
      for (const { x, than, how } of older) {
        const v = yield* worthOfChange(game, session, x, seconds);
        changes.set(x.id, { x, v, than, called: asked?.called[x.id] ?? 0, did: asked && !WAS[how] ? asked.did[x.id] ?? 0 : 1, good: isGood(game, v) });
      }
      // Of a change as many nights have been asked already. Nobody is called the worst here and told to be kept on the page of habits.
      for (let worst = extremes(ofMine(), hand, praised).worst; worst && !worst.than && doesHarm(worst.v) && !inFull.has(worst.x.id); worst = extremes(ofMine(), hand, praised).worst) inFull.set(worst.x.id, yield* judgeWhole(game, session, life.habits, worst.x));
      choose(hand, many);
    },
    /** What is known of the night alone. */
    hear(book) {
      through = book ?? through;
      if (!came || known || !through?.undone) return;
      known = true;
      const what = cameTo(game, promised?.clear, through.undone, through.was!);
      // What else the evening had said stands behind the line.
      full.textContent = quoted(sayKept(names.length, promised, what, true));
      const said = sayKept(names.length, promised, what, false, lent);
      came.tell(isMissed() && !unlent ? `${said} The page asks other nights why.` : said, full.textContent !== '' || each.childElementCount > 0);
    },
    /** Where the night was clearly another than had been said, eight others from that evening say whether it was only that one. */
    *others() {
      if (!known || !promised || !isMissed()) return;
      const was = { life: left, habits: undoAll(left.habits, session.tried ?? {}) };
      const odds = yield* oddsBetween(game, night.to - night.from, was, { life: left, habits: left.habits }, SURE);
      const [undone, last, by] = [through!.undone!, through!.was!, gain(through!.undone!, through!.was!)];
      full.textContent = quoted(`${full.textContent} ${sayMissed(promised.by, odds.by)}`.trim());
      const more = missedIn([undone, last], nightsSoFar(night.to - night.from, was, { life: left, habits: left.habits }, SURE));
      const why = unlent ? '' : sayMissedShort(names.length, promised.by, by, odds.by, more && sayFor(game, [more], 1)[0]);
      came!.tell(`${sayKept(names.length, promised, cameTo(game, undefined, undone, last), false, lent)} ${why}`.trim(), true);
    },
    /** What is known of the habits comes later than that, and by itself. */
    tell(book) {
      if (book) this.hear(book);
      if (told || !allJudged(game, session)) return;
      told = true;
      choose();
      sayBehind();
      listOthers();
      const best = life.habits.flatMap((y) => { const w = y.on ? verdictOf(game, session, y) : undefined; return w && weightOf(w) > 0 ? [{ x: y, v: w }] : []; }).sort((a, b) => weightOf(b.v) - weightOf(a.v))[0];
      most.tell(best?.v.wish ? `“${nameIn(game, life, best.x)}” does most for ${sayWanted(game, best.v.wish)}. ${sayWished(game, life, best.v.wish)}` : best ? `“${nameIn(game, life, best.x)}” does the most good of all your habits, by about ${points(best.v.odds.by)} most nights. ${sayBeside(game, best.x, best.v, 1)}`.trim() : 'None of your habits does much good by itself.', false);
      const all = toDo(life.habits, (y) => verdictOf(game, session, y)).filter((y) => !but().includes(y.id));
      const [first] = all;
      if (!first) {
        const said = sayAll(game, session);
        // Whoever was named above is not to stay as it is.
        const others = but().length === 0 ? said : said.replace(/All of them can stay as they are\.$/, 'All the others can stay as they are.');
        return line.tell(others.startsWith('All the others') ? others : `Your habits: ${others.replace(/^./, (y) => y.toLowerCase())}`, false);
      }
      rest.replaceChildren(...all.map((y) => verdict(y, see, '', all)));
      line.tell(`“${nameIn(game, life, first)}”: ${sayVerdict(game, life, first, verdictOf(game, session, first)!)}${all.length > 1 ? ` And ${all.length - 1} more.` : ''}`, true);
    },
  };
}
/** Some words of a line that lead somewhere. */
export const wayIn = (say: string, go: () => void): HTMLElement =>
  h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); go(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); go(); } } }, say);
