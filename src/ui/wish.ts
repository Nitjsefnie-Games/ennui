import type { Game } from '../core/game.ts';
import { waitsLike } from '../core/habits.ts';
import { OTHERS, plainness, SURE, type Odds } from '../core/odds.ts';
import type { Wish } from '../core/save.ts';
import type { Habit, Life, Story } from '../core/types.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { liveOthers, liveWhile, nightAhead, nightsSoFar, tonight, type Eve } from './odds.ts';
import { countedBy, nameSubject, sayPurpose, timesOf, wayOf, type Purpose, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { whole } from './whole.ts';
import type { Book } from './worth.ts';

/**
 * What a player wants most, if they care to say so, out of what the places count already. Whatever is said of a habit, of an evening and of a morning begins with that then, in its own count, and what comes of it for all places
 * together stands after it. It is a question of theirs and never a task: nothing is paid for it, and nobody is told that they have got there.
 */

export const keyOfWish = (wish: Wish | undefined): string => (wish ? `${'part' in wish ? 'part' : 'tale'} ${wish.p}.${'part' in wish ? wish.part : wish.tale}` : '');
export const subjectOf = (wish: Wish): Subject => ({ of: { p: wish.p, key: '' }, ...('part' in wish ? { part: wish.part } : { shows: [wish.tale] }) });
/** The same by its key. */
export function subjectIn(key: string): Subject {
  const [, kind, p, name] = /^(part|tale) ([^.]+)\.(.+)$/.exec(key)!;
  return subjectOf(kind === 'part' ? { p: p!, part: name! } : { p: p!, tale: name! });
}
/** Whether anybody can say how many there are of it, or how often it happens: any other part is told in points. */
const hasNumber = (game: Pick<Game, 'pastimes'>, { of, part }: Subject): boolean => part === undefined || !!game.pastimes.get(of.p)!.fares!.counted?.[part];

/** What it is called, after “You want”: “more people”, “fewer coughs passed on”. */
export function sayWanted(game: Pick<Game, 'pastimes'>, { of: { p }, part, shows }: Subject): string {
  const { fares, tales } = game.pastimes.get(p)!;
  return part === undefined ? `${wayOf(game, p, shows![0]!) > 0 ? 'more' : 'fewer'} ${tales[shows![0]!]!.many}` : fares!.words[part]![0];
}
/** All that can be wanted, place by place: what somebody who looks after a place minds comes first. Only what this player has met is among it. */
export function wishes(game: Pick<Game, 'pastimes'>, { life, left, wish }: Pick<Session, 'life' | 'left' | 'wish'>): { p: string; all: Wish[] }[] {
  return life.deal.filter((p) => life.pastimes[p] && game.pastimes.get(p)?.fares).map((p) => {
    const { fares, signals, tales } = game.pastimes.get(p)!;
    const seen = new Set([life, left].flatMap((x) => (x?.pastimes[p] ? fares!.parts(x.pastimes[p].s) : [])).flatMap(({ key, n }) => (key !== undefined && n !== 0 ? [key] : [])));
    const dear = (fares!.dear ?? []).map((x): Wish => ('part' in x ? { p, part: x.part } : { p, tale: x.tale }));
    const all = [...dear, ...Object.keys(fares!.words).map((part): Wish => ({ p, part })), ...Object.entries(signals).flatMap(([key, { shows = [] }]) => (`signal:${p}.${key}` in life.firsts ? shows.map((tale): Wish => ({ p, tale })) : [])), ...(wish?.p === p ? [wish] : [])];
    const said = new Set<string>();
    return { p, all: all.filter((x) => {
      const isMet = 'part' in x ? seen.has(x.part) : `tale:${p}.${x.tale}` in life.firsts && !!tales[x.tale]!.many && wayOf(game, p, x.tale) !== 0;
      if (!isMet && keyOfWish(x) !== keyOfWish(wish)) return false;
      const say = sayWanted(game, subjectOf(x));
      return !said.has(say) && !!said.add(say);
    }) };
  }).filter(({ all }) => all.length > 0);
}

/** What becomes of it for something: so many without that and with it, on nights like this one. Only what is clear is ever one of these. */
export interface Wished extends Purpose {
  /** Whether there is more of what they want for it (1), or less (-1). */
  way: 1 | -1;
  /** How much that is, whichever way. */
  by: number;
}
/** What comes of something on most nights, and for what is wanted. */
export type Told = Odds & { wish?: Wished | undefined };
/** Whether that speaks against it, going by what is wanted where it does anything for that, or against it. */
export const isAgainst = ({ better, wish }: Pick<Told, 'better' | 'wish'>): boolean => (wish ? wish.way < 0 : better < 0);
/** After so many nights it can be known already that nothing clear can come of the others. */
const SOME = 2;
/** So many of them, on average, are worth a word, and of what is told in a night such a share of how often it is. */
const [HEADS, ONE, SHARE] = [0.5, 1, 0.1];
/** So many times more than what chance alone brings about: under the first it is no use to go on, over the last eight nights are enough, and in between twice as many have to come to the middle one. Of 48 things that habits did for
 * some wish by this, or against it, 46 went the same way on eight nights that had not been asked, and two the other way. With eight nights for all of them it was one in ten that did. */
const [HARDLY, CLEAR, PLAIN] = [2, 3, 5];
const MOST = 2 * SURE;
/** So many of all of them may go the other way. */
const UNLIKE = 3;
const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);

/**
 * Holds nights without something (`was`) against the same nights with it (`now`) by nothing but what is wanted. All of the first four have to go one way, then seven of eight, and more where that is not plain. One person more or less is what a single habit can come to at the
 * most, and that is what somebody has asked about, so it takes less than what is told of its own accord, and more nights. No more of them are lived than it takes to know that there is nothing to be said.
 */
export function* wishBetween(game: Game, session: Session, was: Eve, now: Eve): Generator<void, Wished | undefined> {
  if (!session.wish) return undefined;
  const [x, seconds] = [subjectOf(session.wish), nightAhead(session)];
  for (let n = SOME; n < SURE; n++) {
    yield* liveOthers(game, seconds, [was, now], n);
    if (!weigh(game, x, nightsSoFar(seconds, was, now, n))) return undefined;
  }
  /** Whether no more of them than may do so go against one way or the other. */
  const isOpen = (n: number): boolean => { const by = differences(game, x, nightsSoFar(seconds, was, now, n)); return [1, -1].some((way) => by.filter((y) => y * way <= 0).length <= UNLIKE); };
  for (const [n, least] of [[SURE, PLAIN], [MOST, CLEAR]] as const) {
    if (!(yield* liveWhile(game, seconds, [was, now], n, isOpen, OTHERS))) return undefined;
    const nights = nightsSoFar(seconds, was, now, n);
    const [wished, plain] = [weigh(game, x, nights), plainness(differences(game, x, nights))];
    if (!wished || plain < HARDLY) return undefined;
    if (plain >= least) return wished;
  }
  return undefined;
}
/** Whether these nights leave it open that something clear comes of it for what is wanted: as in `wishBetween`, which stops at the first of the numbers of nights that says otherwise. */
export function mayWish(game: Game, session: Session, was: Eve, now: Eve, n: number): boolean {
  if (!session.wish) return false;
  const [x, nights] = [subjectOf(session.wish), nightsSoFar(nightAhead(session), was, now, n)];
  for (let k = SOME; k <= Math.min(n, SURE); k++) if (!weigh(game, x, nights.slice(0, k))) return false;
  return true;
}
type Nights = readonly (readonly [was: Parameters<typeof timesOf>[2], now: Parameters<typeof timesOf>[2]])[];
const differences = (game: Pick<Game, 'pastimes'>, x: Subject, nights: Nights): number[] => nights.map(([a, b]) => timesOf(game, x, b) - timesOf(game, x, a));
/** The same of nights that have been lived, as far as nothing speaks against it yet. */
export function weigh(game: Pick<Game, 'pastimes'>, x: Subject, nights: Nights): Wished | undefined {
  const by = differences(game, x, nights);
  const has = nights.map(([, night]) => timesOf(game, x, night));
  const [n, more] = [by.length, mean(by)];
  const least = x.part === undefined ? Math.max(ONE, mean(has) * SHARE) : hasNumber(game, x) ? HEADS : ONE;
  if (Math.abs(more) < least || by.filter((y) => y * more <= 0).length > (n > SURE ? UNLIKE : n > OTHERS ? 1 : 0)) return undefined;
  // With all habits it is the number that it has beside every one of them, and what is added to that is how far they are apart.
  const now = Math.round(mean(has.slice(0, OTHERS)));
  const without = Math.max(0, now - Math.sign(more) * Math.max(1, Math.round(Math.abs(more))));
  const better = x.part === undefined ? wayOf(game, x.of.p, x.shows![0]!) : 1;
  return { ...x, was: without, now, differs: without !== now, steady: true, never: false, way: more * better > 0 ? 1 : -1, by: Math.abs(more) };
}

/** How many there are of it on the nights of this evening, or how much, with all habits as they are there. */
export const nowOf = (game: Game, session: Session, eve: Eve, x: Subject): number => Math.round(mean(nightsSoFar(nightAhead(session), eve, eve).map(([night]) => timesOf(game, x, night))));
/** The same beside other habits than those it was found out with: what it makes of it stays for the evening, like its number, and how many there are goes along with the others. */
export const movedAlong = (x: Wished, now: number): Wished => ({ ...x, now, was: Math.max(0, now + x.was - x.now) });

/** How many more of them there are with it, or fewer, by what they are called: “2 more people”, “more people, by 1”, “more light, by 9”. */
export function sayMuch(game: Pick<Game, 'pastimes'>, x: Wished): string {
  if (!hasNumber(game, x)) return `${game.pastimes.get(x.of.p)!.fares!.words[x.part!]![x.way > 0 ? 0 : 1]}, by ${Math.max(1, Math.round(x.by))}`;
  const name = nameSubject(game, undefined, x).replace(/^./, (y) => y.toLowerCase());
  // What a lot of them are called is no name for one of them.
  return Math.round(x.by) <= 1 ? `${x.now > x.was ? 'more' : 'fewer'} ${name}, by 1` : `${numberOfWish(game, x)} ${name}`;
}
/** The number that stands beside something for it. */
export const numberOfWish = (game: Pick<Game, 'pastimes'>, x: Wished): string => {
  const n = Math.max(1, Math.round(x.by));
  return hasNumber(game, x) ? `${n} ${x.now > x.was ? 'more' : 'fewer'}` : `${x.way > 0 ? '+' : '−'}${n}`;
};
/** “People: 11 with it, and 9 without it.” Of what nobody can count, “Without it: less light, by 9.” `them` says that it is about several. */
export function sayWished(game: Pick<Game, 'pastimes'>, life: Life, x: Wished, them = false): string {
  if (!hasNumber(game, x)) return `Without ${them ? 'them' : 'it'}: ${game.pastimes.get(x.of.p)!.fares!.words[x.part!]![x.way > 0 ? 1 : 0]}, by ${Math.max(1, Math.round(x.by))}.`;
  const said = sayPurpose(game, life, x);
  return them ? said.replace(/(with(?:out)?) it\b/g, '$1 them') : said;
}
/** Whether something else that is told is counted by the same: it is told once. */
export const isSameAsWish = (x: Wished | undefined, of: readonly string[]): boolean => !!x && of.some((y) => countedBy(x).includes(y));

/** What became in the night of what had been wanted in the evening, where nobody can say how many there are of it at this moment: against the night before, and against the same night without what was changed in the evening, once it has been lived again. */
export function wantedLast(game: Pick<Game, 'pastimes'>, session: Pick<Session, 'wished' | 'night'>, last?: Pick<Story, 'counts'>): { el: HTMLElement; tell(book: Pick<Book, 'was' | 'undone'>): void; adds(whose: string, ...inside: (string | HTMLElement)[]): void } | undefined {
  const { wished } = session;
  const night = session.night();
  if (!wished || !night) return undefined;
  const behind = h('p', {});
  const line = lateFold(sayWantedLast(game, wished, night, last), 'wanted-last two three all', behind);
  let [say, whose] = ['', ''];
  const draw = () => line.tell(`${say} ${whose}`.trim(), behind.childNodes.length > 0);
  return { el: h('section', { class: 'foremost' }, line.el), tell(book) { if (book.was) { say = sayWantedLast(game, wished, night, last, book); draw(); } }, adds(more, ...inside) { whose = more; behind.replaceChildren(...inside); draw(); } };
}
/** “You wanted fewer coughs passed on: 19 last night, and 14 without your changes.” The night before stands there for as long as that is not known. */
export function sayWantedLast(game: Pick<Game, 'pastimes'>, wished: Wish, night: Pick<Story, 'counts'>, last?: Pick<Story, 'counts'>, { was, undone }: Pick<Book, 'was' | 'undone'> = {}): string {
  const x = subjectOf(wished);
  const often = (n: number) => (n === 0 ? 'none' : String(n));
  const times = ({ counts }: Pick<Story, 'counts'>) => counts[`${wished.p}.${x.shows![0]!}`] ?? 0;
  const [a, b] = [was, undone].map((y) => y && Math.round(timesOf(game, x, y)));
  const n = x.part === undefined ? times(night) : a;
  const said = n === undefined ? 'the page goes through the night once more' : `${often(n)} last night${b !== undefined ? b === n ? ', with your changes or without' : `, and ${often(b)} without your changes` : last && x.part === undefined ? `, and ${often(times(last))} the night before` : ''}`;
  return `You wanted ${sayWanted(game, x)}: ${said}.`;
}

/** Several that wait for the same thing and have a hand in the place where something is wanted. Each of them alone can be of no account where one of the others does the same in its place. */
export function* inTheirWay(game: Game, session: Session): Generator<void, { all: readonly Habit[]; wish: Wished }[]> {
  const { life, wish } = session;
  if (!wish) return [];
  const eve = tonight(game, session);
  const there = life.habits.filter((x) => x.on && !x.nature && x.dos.some((d) => d.p === wish.p));
  const lots = there.filter((x, i) => there.findIndex((y) => waitsLike(x, y)) === i).map((x) => there.filter((y) => waitsLike(x, y))).filter((all) => all.length > 1);
  const found: { all: readonly Habit[]; wish: Wished }[] = [];
  for (const all of lots) {
    const wished = yield* wishBetween(game, session, { life: eve, habits: life.habits.filter((x) => !all.includes(x)) }, { life: eve, habits: life.habits });
    if (wished && wished.way < 0) found.push({ all, wish: wished });
  }
  return found.sort((a, b) => b.wish.by - a.wish.by);
}

/** Those that somebody finds at once: what a place minds more than any number, or where it minds nothing what it fares by, and what has been chosen. Of fifty a player would want ten. */
export function atOnce(game: Pick<Game, 'pastimes'>, { p, all }: { p: string; all: readonly Wish[] }, wish?: Wish): Wish[] {
  const { dear = [], words } = game.pastimes.get(p)!.fares!;
  const mine = new Set((dear.length > 0 ? dear.map((x): Wish => ('part' in x ? { p, part: x.part } : { p, tale: x.tale })) : Object.keys(words).slice(0, 1).map((part): Wish => ({ p, part }))).map(keyOfWish));
  return all.filter((x) => mine.has(keyOfWish(x)) || keyOfWish(x) === keyOfWish(wish));
}
const MORE = 'more';
/** Where somebody says what they want most. It is there once there is more than one place, and says nothing of itself. */
export function wishing(game: Pick<Game, 'pastimes'>, session: Session, redraw: () => void): HTMLElement | false {
  const all = wishes(game, session);
  if (all.length < 2 && !session.wish) return false;
  const now = keyOfWish(session.wish);
  const flat = all.flatMap((x) => x.all);
  const few = all.map((x) => ({ p: x.p, all: atOnce(game, x, session.wish) }));
  const listed = (some: readonly { p: string; all: readonly Wish[] }[]) => [h('option', { value: '', selected: now === '' }, 'nothing in particular'),
    ...some.filter((x) => x.all.length > 0).map((x) => h('optgroup', { label: game.pastimes.get(x.p)!.name }, ...x.all.map((y) => h('option', { value: keyOfWish(y), selected: keyOfWish(y) === now }, sayWanted(game, subjectOf(y))))))];
  const isAll = few.every((x, i) => x.all.length === all[i]!.all.length);
  const el = h('select', { onchange: () => {
    if (el.value === MORE) {
      // The whole list takes the place of the short one, with what was chosen before still chosen.
      el.replaceChildren(...listed(all));
      return void el.dispatchEvent(new Event('change'));
    }
    if (el.value === now) return;
    session.wants(flat.find((x) => keyOfWish(x) === el.value));
    redraw();
  } }, ...listed(few), !isAll && h('option', { value: MORE }, 'something else: show all of it'));
  return h('label', { class: 'wanted' }, 'What you want most: ', whole(el));
}
