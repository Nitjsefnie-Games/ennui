import { again, changes as changesOf, gain, judge, parting, withDraft, type Change, type Night } from '../core/again.ts';
import { isLeft, without } from '../core/byhand.ts';
import { changed, undoAll } from '../core/evening.ts';
import { fresh, type Game } from '../core/game.ts';
import { isLeave, livedWith, placeOf, written } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Life, Tick } from '../core/types.ts';
import { loanOf } from '../twists/tasks.ts';
import { BUDGET, drawnAs, nightsOf, sayFared, strips, type Lived } from './again.ts';
import type { Proof } from './blame.ts';
import type { Doer } from './doer.ts';
import { h } from './dom.ts';
import { sayCard } from './habits.ts';
import type { Hand } from './heads.ts';
import { nightAhead, oddsBetween, tonight } from './odds.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayTime } from './words.ts';

/** The last absence, and how it would have gone otherwise. It is a story: what a habit is worth is asked of most nights (`verdict.ts`). */
export interface OtherNight {
  /** Whether it is better (1) or worse (-1) the other way, by how much, and what decided that. */
  better: -1 | 0 | 1;
  by: number;
  p?: string | undefined;
  changes: readonly Change[];
  /** When the two part, as a share of the absence, and after how many seconds. */
  parts?: { share: number; after: number } | undefined;
  /** The absence as it was and the other way, as far as the pastime `of` goes: the one that decided it, or else the one it is for. */
  of: string;
  was: Lived;
  without: Lived;
  /** What the other way comes to on most nights. */
  odds?: Odds | undefined;
}
/** Which way it counts: as most nights have it. */
export const lasting = ({ odds }: Pick<OtherNight, 'odds'>): -1 | 0 | 1 => odds?.better ?? 0;
/** What a hand had arranged in one place, and what the absence would have been without it. */
export interface Arrangement {
  p: string;
  /** Its `odds` are what most nights are for it. */
  worth: OtherNight;
  /** Nothing of it is there any more, whatever has changed it. */
  over: boolean;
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
  ifs: Habit['ifs'];
  dos: Habit['dos'];
}
/** What places lacked at one moment of an absence. */
export interface Lacked {
  at: Tick;
  all: Readonly<Record<string, readonly string[]>>;
}
export interface Book {
  /** The habits as they were during the absence. */
  habits: readonly Habit[];
  /** The absence as it was, once it has been lived again. */
  was?: Night;
  /** What kept its habits from doing any good. */
  why: Reasons;
  asked: Map<number, Asked>;
  /** What each place lacked at each look at it, by its name on the page there: see `Lack.what`. */
  lacked: readonly Lacked[];
  /** The absence as it would have gone another way, by `keyOf`. */
  ways: Map<string, { h: Habit; habits: readonly Habit[]; night: Night; worth: OtherNight }>;
  /** The absence as it would have been without anything that the player had changed before it. */
  undone?: Night;
  /** Whose doing the worst of it was, where many had a hand in that. */
  doer?: Doer;
  /** Whose doing something that went wrong was, by what it was and who was asked about: a night can be told in more than one way, and a habit be another one since. */
  proofs?: Map<string, Proof>;
  /** Who did most for how many there are, or that nobody did. */
  hand?: Hand | null;
  /** What the player's own hands had arranged, whatever matters most first. */
  hands?: readonly Arrangement[];
  /** The life as it would have been left without that, by place: no night of it is lived twice. */
  unhanded: Map<string, Life>;
}

/** One for each absence, so that nothing is worked out twice while it is the last. */
const books = new WeakMap<Life, Book>();

/** What is known of the last absence so far. */
export const bookOf = ({ left }: Pick<Session, 'left'>): Book | undefined => left && books.get(left);

export const keyOf = ({ h, ifs, dos }: Way): string => JSON.stringify([h.id, ifs, dos]);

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

/** `about` is the habit that makes the difference, or the place in which something does. */
function held(was: Night, night: Night, about: Habit | string): OtherNight {
  const { better, p } = judge(was, night);
  const parted = parting(was, night);
  const of = p ?? drawnAs([was, night], typeof about === 'string' ? about : placeOf(about));
  return {
    better, p, by: gain(was, night), changes: changesOf(was, night), of, was: only(was, of), without: only(night, of),
    parts: parted && { share: (parted.at - was.from) / (was.to - was.from), after: parted.at - was.from },
  };
}

/** What is worked out of an absence beside what was asked of each habit. */
export interface Also {
  /** What comes before all of it, as soon as the absence is known. */
  first?: (book: Book) => Generator<void, void>;
  /** Other ways to have gone about it, in each of which one habit has other cards. */
  ways?: readonly Way[];
  /** What came of all that the player had changed before it, and of what a hand had arranged, and then this. */
  tried?: Generator<void, void> | true;
  /** Milliseconds of each frame. */
  budget?: number;
}
/** The absence again with one habit done another way, and what most nights are like that. */
export function* goAnotherWay(game: Game, session: Session, book: Book, way: Way): Generator<void, void> {
  const left = session.left!;
  if (book.ways.has(keyOf(way))) return;
  const old = left.habits.find((x) => x.id === way.h.id)!;
  const habits = written(left.habits, { ...fresh({ ...old, ifs: way.ifs, dos: way.dos }, old.id, left.now), on: old.on }, old);
  const [night] = (yield* nightsOf(game, left, book.was!.to, [habits], book.was)) as [Night];
  const [life, { habits: now }] = [tonight(game, session), session.life];
  const odds = yield* oddsBetween(game, nightAhead(session), { life, habits: now }, { life, habits: withDraft(session.life, { ...way.h, ifs: way.ifs, dos: way.dos }) });
  book.ways.set(keyOf(way), { h: way.h, habits, night, worth: { ...held(book.was!, night, way.h), odds } });
}
/** The same game, with a note of what places lack at each look at a life that is lived in it. */
export const looking = (game: Pick<Game, 'pastimes' | 'along'>, lacked: Lacked[]): Pick<Game, 'pastimes' | 'along'> => ({ pastimes: game.pastimes, *along(...how) {
  for (const life of game.along(...how)) {
    lacked.push({ at: life.now, all: Object.fromEntries(Object.entries(life.pastimes).map(([p, { s }]) => [p, (game.pastimes.get(p)?.fares?.lacks?.(s) ?? []).map((x) => x.what)])) });
    yield life;
  }
} });
/** Lives the last absence again, a little in each frame for as long as `alive`. `then` hears each time something is known. */
export function goThrough(game: Game, session: Session, alive: () => boolean, then: (book: Book) => void, { first, ways = [], tried, budget = BUDGET }: Also = {}): Book | undefined {
  const [left, night] = [session.left, session.night()];
  if (!left || !night) return undefined;
  const book: Book = books.get(left) ?? { habits: left.habits, why: new Reasons(game), asked: new Map(), lacked: [], ways: new Map(), unhanded: new Map() };
  books.set(left, book);
  const live = function* (habits: readonly Habit[], life = left): Generator<void, Night> { return ((yield* nightsOf(game, life, night.to, [habits], life === left ? book.was : undefined)) as [Night])[0]; };
  const work = function* (): Generator<void, void> {
    if (!book.was) {
      const [why, asked, lacked] = [new Reasons(game), new Map<number, Asked>(), [] as Lacked[]];
      const nights = again(looking(game, lacked), left, left.habits, night.to, why);
      let next = nights.next();
      for (; !next.done; next = nights.next()) yield;
      for (const x of left.habits) asked.set(x.id, ask(next.value, x));
      Object.assign(book, { was: next.value, why, asked, lacked });
    }
    then(book);
    const was = book.was!;
    // What the evening had promised is answered before anything else: it takes one night, and is what somebody has gone to bed over.
    if (tried && !book.undone && session.tried) {
      const undone = undoAll(left.habits, session.tried);
      if (livedWith(undone) !== livedWith(left.habits)) {
        book.undone = yield* live(undone);
        then(book);
      // What was changed rested for the night in which something was lent: it made no difference to that one.
      } else if (changed(loanOf(left)?.own ?? left.habits, session.tried).length > 0) {
        book.undone = was;
        then(book);
      }
    }
    if (first) yield* first(book);
    for (const way of ways) if (!book.ways.has(keyOf(way))) {
      yield* goAnotherWay(game, session, book, way);
      then(book);
    }
    if (!tried) return;
    if (!book.hands) {
      const [all, { pastimes }] = [[] as Arrangement[], game];
      for (const [p, stood] of Object.entries(session.stood)) {
        const life = book.unhanded.get(p) ?? without(left, pastimes, p, stood);
        book.unhanded.set(p, life);
        const other = yield* live(left.habits, life);
        const odds = yield* oddsBetween(game, night.to - left.now, { life, habits: left.habits }, { life: left, habits: left.habits });
        all.push({ p, worth: { ...held(was, other, p), odds }, over: !isLeft(pastimes, p, Object.keys(stood), left, session.life) });
      }
      book.hands = all.sort((a, b) => Math.abs(b.worth.odds!.by) - Math.abs(a.worth.odds!.by));
      then(book);
    }
    if (tried !== true) yield* tried;
  };
  inFrames(work(), alive, budget);
  return book;
}

/** The two absences under each other, with a word for each and for where they part. The number beside them is what most nights say. It is drawn as soon as it is on the page. */
export function twoStrips(worth: OtherNight, names: [string, string] = ['with it', 'without it'], between?: HTMLElement): HTMLElement {
  const { was, without, parts, of } = worth;
  const two = strips(between);
  two.name(...names);
  if (worth.odds) two.weigh(worth.odds);
  two.part(parts?.share, parts && `they part after ${sayTime(parts.after)}`);
  requestAnimationFrame(() => two.draw([was, without], of));
  return two.el;
}

/** Whether all it does is to do nothing. */
const onlyLeaves = (h: Pick<Habit, 'dos'>) => h.dos.every(isLeave);
export const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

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
/** How each pastime went while nobody was there. */
export function sayEach(game: Game, life: Life, { was }: Book): { p: string; say: string; el: HTMLElement }[] {
  if (!was) return [];
  return life.deal.flatMap((id) => {
    const spec = game.pastimes.get(id)!;
    const fared = was.fared[id];
    if (!fared || !spec.fares) return [];
    const say = sayFared(spec.fares, fared);
    return [{ p: id, say, el: h('p', { class: 'note' }, h('i', {}, `${spec.name}. `), say) }];
  });
}
