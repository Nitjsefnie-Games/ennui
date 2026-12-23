import { again, gain, judge, onAverage, parting, type Night } from '../core/again.ts';
import { fresh, type Game } from '../core/game.ts';
import { isLeave, placeOf, written } from '../core/habits.ts';
import type { Habit, Life, Pastime } from '../core/types.ts';
import { BUDGET, points, sayMorning, strips, wrongs, type Lived } from './again.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { sayCard } from './habits.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayTime } from './words.ts';

/** How the last absence went for one habit, and how it would have gone without it. */
export interface Worth {
  /** Whether the absence is better (1) or worse (-1) without it, by how much, and what decided that. */
  better: -1 | 0 | 1;
  by: number;
  p?: string | undefined;
  /** How many more things go wrong without it. */
  more: number;
  /** When the two part, as a share of the absence, and after how many seconds. */
  parts?: { share: number; after: number } | undefined;
  /** The absence with it and without it, as far as the pastime `of` goes: the one that decided it, or else the one it is for. */
  of: string;
  was: Lived;
  without: Lived;
}
/** What was asked of a habit in an absence. */
export interface Asked {
  n: number;
  did: number;
  /** The card that held it back most often, and how often. */
  held?: { card: number; n: number };
  /** The deed for which there was most often nobody and nothing, and how often. */
  none?: { card: number; n: number };
  /** The deed that was done and did no good most often, and how often. */
  vain?: { card: number; n: number };
  /** Who most often had left it be, itself perhaps, and how often anybody had. Then it was not asked. */
  by?: { h: Habit; n: number };
}
/** One habit done another way: the cards it has then. */
export interface Way {
  /** The habit that was in force. */
  h: Habit;
  /** What it waits for then, if not for the same. */
  when?: Habit['when'];
  ifs: Habit['ifs'];
  dos: Habit['dos'];
}
export interface Book {
  /** The habits as they were during the absence. */
  habits: readonly Habit[];
  /** The absence as it was, once it has been lived again. */
  was?: Night;
  /** What kept its habits from doing any good. */
  why: Reasons;
  asked: Map<number, Asked>;
  worth: Map<number, Worth>;
  /** The absence as it would have gone another way, by `keyOf`. */
  ways: Map<string, { night: Night; worth: Worth; asked: Asked }>;
  todo: Habit[];
  /** Other ways that somebody has asked about. They come before `todo`. */
  wanted: Way[];
  going: { h?: Habit; way?: Way; nights: Generator<Night, Night> } | undefined;
}

/** One for each absence, so that nothing is worked out twice while it is the last. */
const books = new WeakMap<Life, Book>();

export const keyOf = ({ h, when, ifs, dos }: Way): string => JSON.stringify([h.id, when ?? h.when, ifs, dos]);

const only = (night: Night, p: string): Lived => ({ fared: { [p]: night.fared[p] ?? [] }, wrong: { [p]: night.wrong[p] ?? [] } });

function ask(was: Night, habit: Habit): Asked {
  const mine = was.calls.filter((c) => c.h === habit.id);
  const calls = mine.filter((c) => c.by === undefined);
  const spared = new Map<number, number>();
  for (const { by } of mine) if (by !== undefined) spared.set(by, (spared.get(by) ?? 0) + 1);
  const [by] = [...spared].sort((a, b) => b[1] - a[1]);
  const left = by && was.habits.find((x) => x.id === by[0]);
  const [count, vain] = [new Map<number, number>(), new Map<number, number>()];
  const deeds = habit.dos.map((d) => JSON.stringify(d));
  // A deed that was done and did no good is not one that found nobody.
  for (const c of calls) {
    if (c.card === 0) continue;
    const of = c.card <= habit.ifs.length || !c.did.some((d) => JSON.stringify(d) === deeds[c.card - habit.ifs.length - 1]) ? count : vain;
    of.set(c.card, (of.get(c.card) ?? 0) + 1);
  }
  const most = (of: (card: number) => boolean, all = count) => [...all].filter(([card]) => of(card)).map(([card, n]) => ({ card, n })).sort((a, b) => b.n - a.n)[0];
  const [held, none, idle] = [most((c) => c <= habit.ifs.length), most((c) => c > habit.ifs.length), most(() => true, vain)];
  return { n: calls.length, did: calls.filter((c) => c.did.length > 0).length, ...(held && { held }), ...(none && { none }), ...(idle && { vain: idle }), ...(left && { by: { h: left, n: mine.length - calls.length } }) };
}

function weigh(was: Night, night: Night, habit: Habit): Worth {
  const { better, p } = judge(was, night);
  const parted = parting(was, night);
  const of = p ?? placeOf(habit);
  return {
    better, p, by: gain(was, night), more: night.wrongs.length - was.wrongs.length, of, was: only(was, of), without: only(night, of),
    parts: parted && { share: (parted.at - was.from) / (was.to - was.from), after: parted.at - was.from },
  };
}

/**
 * Lives the last absence again without each of the habits, one after the other, a little in each frame for as long as `alive`,
 * and goes on where it was the next time it is asked. `then` hears each time something is known. Before that come the `ways`,
 * in each of which one habit has other cards, and before anything else whatever is `first`.
 */
export function weighAll(game: Game, session: Session, alive: () => boolean, then: (book: Book, h?: Habit) => void, own?: string, ways: readonly Way[] = [], first?: Generator<void, void>): Book | undefined {
  const [left, night] = [session.left, session.night()];
  if (!left || !night) return undefined;
  const why = new Reasons(game);
  const book = books.get(left) ?? {
    habits: left.habits, why, asked: new Map(), worth: new Map(), ways: new Map(), wanted: [], todo: left.habits.filter((x) => x.on), going: { nights: again(game, left, left.habits, night.to, why) },
  } as Book;
  books.set(left, book);
  // What is on the page comes first.
  if (own) book.todo.sort((a, b) => Number(placeOf(b) === own) - Number(placeOf(a) === own));

  book.wanted = ways.filter((w) => !book.ways.has(keyOf(w)) && !(book.going?.way && keyOf(book.going.way) === keyOf(w)));
  if (book.was) book.going ??= turn();

  /** The next habit without which it could have gone otherwise, or that could have gone about it otherwise. */
  function turn(): Book['going'] {
    const way = book.wanted.shift();
    if (way) {
      const old = left!.habits.find((x) => x.id === way.h.id)!;
      const now = { ...fresh({ ...old, when: way.when ?? old.when, ifs: way.ifs, dos: way.dos }, old.id, left!.now), on: old.on };
      // In the turn that it would have in the editor as well.
      return { h: way.h, way, nights: again(game, left!, written(left!.habits, now, old), night!.to) };
    }
    for (let x = book.todo.shift(); x; x = book.todo.shift()) {
      const { id } = x;
      // One that never did anything changed nothing, unless the rules of this life count how often a habit is called.
      if (book.asked.get(id)!.did > 0 || left!.twists.length > 0) return { h: x, nights: again(game, left!, left!.habits.filter((y) => y.id !== id), night!.to) };
      settle(x, book.was!);
    }
    return undefined;
  }
  function settle(x: Habit, without: Night) {
    book.worth.set(x.id, weigh(book.was!, without, x));
    then(book, x);
  }
  const frame = () => {
    if (!alive()) return;
    const until = performance.now() + BUDGET;
    while (first && performance.now() < until) if (first.next().done) first = undefined;
    while (!first && book.going && performance.now() < until) {
      const next = book.going.nights.next();
      if (!next.done) continue;
      const { h: x, way } = book.going;
      if (way) {
        book.ways.set(keyOf(way), { night: next.value, worth: weigh(book.was!, next.value, way.h), asked: ask(next.value, { ...way.h, ifs: way.ifs, dos: way.dos }) });
        then(book, way.h);
      } else if (x) settle(x, next.value);
      else {
        book.was = next.value;
        for (const y of left.habits) book.asked.set(y.id, ask(next.value, y));
        then(book);
      }
      book.going = turn();
    }
    if (first || book.going) requestAnimationFrame(frame);
  };
  if (first || book.going) requestAnimationFrame(frame);
  return book;
}

const RATHER = ['It would rather you had not looked.', 'It had hoped this would not come up.', 'It says that it meant well.', 'It has gone rather quiet.'];
const rather = (h: Pick<Habit, 'id'>) => RATHER[h.id % RATHER.length]!;
/** What the last absence would have been without a habit, in a sentence or two. */
export function sayWorth(game: Game, h: Pick<Habit, 'id'>, { better, by, p, more, was, without }: Worth): string {
  if (better === 0) return 'Your last absence would have gone the same without it.';
  const how = better < 0 ? 'worse' : 'better';
  const said = p ? `Without it, your last absence goes ${how} by ${points(by)}, going by ${game.pastimes.get(p)!.fares!.by}.${more === 0 ? '' : ` ${wrongs(more)}${more > 0 === better > 0 ? ', and that is not enough to change it' : ''}.`} ${sayMorning(was, without, p, better)}`.trimEnd()
    : `Without it, your last absence goes ${how} by a hair: ${wrongs(more)}.`;
  return better < 0 ? said : `${said} ${rather(h)}`;
}
/** The place that decided it, where that is another one than the habit is for. */
export const sayWhere = (game: Game, h: Pick<Habit, 'when' | 'dos'>, { p }: Pick<Worth, 'p'>): string => (p && p !== placeOf(h) ? ` in the ${game.pastimes.get(p)?.name}` : '');
/** How much better or worse it is, in a few words. Where what went wrong says something else than the verdict, that is said as well, and what the verdict goes by. */
export const sayHow = (game: Game, h: Pick<Habit, 'when' | 'dos'>, { better, by, more, p }: Worth): string => {
  if (better === 0) return 'the same';
  const how = `${better > 0 ? 'better' : 'worse'} by ${p ? points(by) : 'a hair'}${sayWhere(game, h, { p })}`;
  return more === 0 ? how : p && more > 0 === better > 0 ? `${how}, going by ${game.pastimes.get(p)!.fares!.by}, though ${wrongs(more)}` : `${how}, ${wrongs(more)}`;
};
/** The same as `sayWorth`, short enough for a list. */
export const sayWorthShort = (game: Game, h: Pick<Habit, 'id' | 'when' | 'dos'>, w: Worth): string =>
  `Without it: ${sayHow(game, h, w)}.${w.better > 0 ? ` ${rather(h)}` : ''}`;

/** The two absences under each other, with a word for each and for where they part. It is drawn as soon as it is on the page. */
export function twoStrips(worth: Worth, names: [string, string] = ['with it', 'without it'], between?: HTMLElement): HTMLElement {
  const { was, without, parts, of } = worth;
  const two = strips(between);
  two.name(...names);
  two.weigh(worth);
  two.part(parts?.share, parts && `they part after ${sayTime(parts.after)}`);
  requestAnimationFrame(() => two.draw([was, without], of));
  return two.el;
}

/** Whether all it does is to do nothing. */
const onlyLeaves = (h: Pick<Habit, 'dos'>) => h.dos.every(isLeave);
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** What was asked of a habit, which card held it back, and why. `habit` is as it was then. */
export function sayAsked(game: Game, life: Life, habit: Habit, { n, did, held, none, vain, by }: Asked, why?: Reasons): string {
  const before = by && (by.h.id === habit.id ? 'it had left it be itself' : `“${nameIn(game, life, by.h)}” had left it be`);
  if (n === 0) return before ? `It was not asked while you were gone. ${capital(times(by.n))}, ${before}.` : 'Nothing asked it for anything while you were gone.';
  const said = [`It was asked ${times(n)}, and ${onlyLeaves(habit) ? 'left it be' : 'did something'} ${did === n ? 'every time' : did === 0 ? 'none of those times' : times(did)}.`];
  if (held) said.push(`“${capital(sayCard(game, life, habit, held.card))}” held it back ${times(held.n)}.`);
  const mostly = (card: number, tried: boolean) => why?.mostly(habit.id, card, tried) ?? '';
  if (none) said.push(`${capital(times(none.n))} it could not do “${sayCard(game, life, habit, none.card)}”, and passed over that card. ${mostly(none.card, false)}`.trim());
  if (vain) said.push(`${capital(times(vain.n))} it did “${sayCard(game, life, habit, vain.card)}” for nothing. ${mostly(vain.card, true)}`.trim());
  if (before) said.push(`${capital(times(by.n))} it was not asked: ${before}.`);
  return said.join(' ');
}
/** The same, short enough for a list. */
export function sayAskedShort(game: Game, life: Life, habit: Habit, { n, did, held, none, vain, by }: Asked): string {
  const before = !by ? '' : by.h.id === habit.id ? `Then it let it be, ${times(by.n)}.` : `“${nameIn(game, life, by.h)}” had left it be, ${times(by.n)}.`;
  if (n === 0) return before || 'Never asked.';
  const idle = vain ? ` ${vain.n === did ? (did === 1 ? 'It did no good' : 'None of them did any good') : `${capital(times(vain.n))} for nothing`}.` : '';
  const why = held && held.n >= (none?.n ?? 0) ? `“${sayCard(game, life, habit, held.card)}” held it back` : none && 'the rest could not be done';
  const more = before && ` ${before}`;
  if (did === 0) return (held && why ? `${capital(why)} ${times(held.n)}.` : `Asked ${times(n)}, and it could not be done.`) + more;
  const does = onlyLeaves(habit) ? 'Left it be' : 'Did it';
  return (did === n || !why ? `${does} ${times(did)}.` : `${does} ${did} of ${n} times: ${why}.`) + idle + more;
}

/** How a stretch of time went, and how it stood at the end of it where that is something else: that is what there is to see. */
export function sayFared({ say }: Pick<NonNullable<Pastime['fares']>, 'say'>, fared: readonly number[]): string {
  const [all, last] = [say(onAverage(fared)), say(fared.at(-1) ?? 0)];
  return last === all ? all : `${all} By the morning, ${last[0]!.toLowerCase()}${last.slice(1)}`;
}

/** How each pastime went while nobody was there, and how much of that was the habits’ doing. */
export function sayEach(game: Game, life: Life, { was, asked, habits }: Book): { p: string; el: HTMLElement }[] {
  if (!was) return [];
  return life.deal.flatMap((id) => {
    const spec = game.pastimes.get(id)!;
    const fared = was.fared[id];
    const mine = habits.filter((x) => placeOf(x) === id && !onlyLeaves(x) && asked.get(x.id)!.did > 0);
    const sum = mine.reduce((n, x) => n + asked.get(x.id)!.did, 0);
    if (!fared || !spec.fares) return [];
    const did = mine.length === 0 ? '' : ` ${mine.length === 1 ? 'One habit of yours' : `${mine.length} of your habits`} saw to it, ${times(sum)}.`;
    return [{ p: id, el: h('p', { class: 'note' }, h('i', {}, `${spec.name}. `), sayFared(spec.fares, fared), did) }];
  });
}
