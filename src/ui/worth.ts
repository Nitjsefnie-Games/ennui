import { again, changes as changesOf, gain, judge, parting, type Change, type Night } from '../core/again.ts';
import { isLeft, without } from '../core/byhand.ts';
import { changed, lastNight, undo, undoAll, wasNight, type How, type Said } from '../core/evening.ts';
import { fresh, type Game } from '../core/game.ts';
import { inTurn, isLeave, leaves, livedWith, placeOf, waitsLike, written } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { BUDGET, drawnAs, foreseen, goingBy, nightsOf, points, saidOf, sayChanges, sayChangesShort, sayFared, sayMorning, strips, tallied, UNCOUNTED, whole, wrongs, type Lived } from './again.ts';
import { h } from './dom.ts';
import { keptApart } from './kept.ts';
import { allOthers, holds, knownOdds, nightAhead, oddsBetween, oftenOf, saidOfOdds, sayLasts, sayMoreOf, tonight, type Often } from './odds.ts';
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
  /** What is better and what is worse without it. */
  changes: readonly Change[];
  /** How many more things go wrong without it. */
  more: number;
  /** When the two part, as a share of the absence, and after how many seconds. */
  parts?: { share: number; after: number } | undefined;
  /** The absence with it and without it, as far as the pastime `of` goes: the one that decided it, or else the one it is for. */
  of: string;
  was: Lived;
  without: Lived;
  /** What it comes to on most nights, once it has been tried on a few others. */
  odds?: Odds | undefined;
  /** What happens more or less often without it, and what of that goes wrong. */
  often?: Often | undefined;
  wrongs?: Often | undefined;
}
/** Which way it counts: as most nights have it, once that is known, and a hair is nothing. Whatever was luck is neither good nor bad. */
export const lasting = ({ better, p, odds }: Pick<Worth, 'better' | 'p' | 'odds'>): -1 | 0 | 1 => (!p ? 0 : odds ? odds.better : better);
/** Whether other nights were asked and did not agree. That is not the same as nothing, and nobody is to be told that it is. */
export const isTorn = ({ p, odds }: Pick<Worth, 'p' | 'odds'>): boolean => !!p && !!odds?.torn;
/** By how much, in the same way. */
export const lastingBy = ({ by, odds }: Pick<Worth, 'by' | 'odds'>): number => Math.abs(odds ? odds.by : by);
/** Whether one night is all there is to go by still, where it said anything. */
export const isOpen = ({ p, odds }: Pick<Worth, 'p' | 'odds'>): boolean => !!p && !odds;
/** One thing that the player changed before the absence, and what became of the absence by that. */
export interface Deed {
  id: number;
  how: How;
  /** The habit it was done to: as it is, or as it was where it is not in force any more. */
  h: Habit;
  worth: Worth;
  /** The same of the night that was kept, where one was. */
  kept?: Worth | undefined;
  /** What the absence before had promised of it. */
  said?: Said | undefined;
}
/** What a hand had arranged in one place, and what the absence would have been without it. */
export interface Arrangement {
  p: string;
  worth: Worth;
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
/** What was made of the absence by rewriting a habit since, and what happens more or less often for it on nights to come, where that has no number. */
export interface Anew {
  worth: Worth;
  asked: Asked;
  what?: string;
}
/** One habit done another way: the cards it has then. */
export interface Way {
  /** The habit that was in force. */
  h: Habit;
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
  ways: Map<string, { h: Habit; habits: readonly Habit[]; night: Night; worth: Worth; asked: Asked }>;
  /** What was made by rewriting them of those that were rewritten since, by `keyOfAnew`. */
  anew: Map<string, Anew>;
  /** The absence without all of those together that did harm one by one, where there are several. */
  joint?: { n: number; worth: Pick<Worth, 'better' | 'by' | 'p' | 'changes' | 'odds'> };
  /** What the player had changed, whatever mattered most first, once it is known of all of it, and what all of that came to together. */
  tried?: { all: Worth; each: readonly Deed[] };
  /** What the player's own hands had arranged, whatever matters most first, once other nights have been asked about all of it. */
  hands?: readonly Arrangement[];
  /** The life as it would have been left without that, by place: no night of it is lived twice. */
  unhanded?: Map<string, Life>;
  /** What all of it came to, which is known before that, and to what in the night that was `kept`, where one was. */
  together?: { now: Worth; kept?: Worth | undefined };
  /** The life of the night that was kept when that was worked out. Once another one is kept, or none, all of it is worked out anew. */
  on?: Life | undefined;
  /** Of the one that cost the most, what the night that was `kept` is without it. */
  cost?: { id: number; life: Life; worth: Worth };
  todo: Habit[];
  /** Other ways that somebody has asked about. They come before `todo`. */
  wanted: Way[];
  going: { h?: Habit | undefined; way?: Way; habits?: readonly Habit[]; harm?: number; nights: Generator<Night, Night> } | { h?: Habit | undefined; of: Pick<Worth, 'odds'>; odds: Generator<void, Odds> } | undefined;
}

/** One for each absence, so that nothing is worked out twice while it is the last. */
const books = new WeakMap<Life, Book>();

/** What is known of the last absence so far. */
export const bookOf = ({ left }: Pick<Session, 'left'>): Book | undefined => left && books.get(left);

/** What can be expected of a change, as far as it was tried: on several nights, or on the last one alone. Of one habit that goes the page of habits may know it. */
export function foresee(game: Game, session: Session, before: readonly Habit[], after: readonly Habit[]): Said | undefined {
  const to = lastNight(session.life)?.to;
  // Most of what a hand does changes no habit.
  if (to === undefined || livedWith(before) === livedWith(after)) return undefined;
  const gone = before.filter((x) => x.on && !after.some((y) => y.id === x.id && y.on));
  const same = gone.length === 1 && livedWith(before.filter((x) => x !== gone[0])) === livedWith(after);
  // A short break after the last night has nothing to say.
  const was = wasNight(session.life);
  const w = same && was ? bookOf(session)?.worth.get(gone[0]!.id) : undefined;
  const there = w && session.left!.habits.some((x) => x.id === gone[0]!.id && x.made === gone[0]!.made);
  const eve = tonight(game, session);
  const odds = knownOdds(nightAhead(session), { life: eve, habits: before }, { life: eve, habits: after }) ?? (there ? w.odds : undefined);
  return odds ? saidOfOdds(to, odds) : !was ? undefined : foreseen(session.left, to, before, after) ?? (there ? saidOf(to, w.by, w.changes) : undefined);
}

export const keyOf = ({ h, ifs, dos }: Way): string => JSON.stringify([h.id, ifs, dos]);

/**
 * The habits as they are now, and as they would be if this one had not been rewritten since the last absence: the same two sets that the editor holds
 * against each other while it is rewritten. None of one that was not there, or has not been touched.
 */
function around(session: Session, x: Habit): readonly [readonly Habit[], readonly Habit[]] | undefined {
  const [left, night, { habits }] = [session.left?.habits ?? [], session.night(), session.life];
  const at = left.findIndex((y) => y.id === x.id && y.on);
  if (!night || at < 0 || x.made < night.to) return undefined;
  const then = left[at]!;
  const now = habits.map((y) => (y.id === x.id ? { ...y, on: true } : y));
  // One that has begun to leave something be was moved by that. Any other stands where it stood when it was rewritten.
  if (!leaves(x) || (leaves(then) && waitsLike(then, x))) return [now, habits.map((y) => (y.id === x.id ? then : y))];
  const others = habits.filter((y) => y.id !== x.id);
  return [now, inTurn(others, then, left.slice(at + 1).map((y) => others.find((z) => z.id === y.id)).find(Boolean))];
}
const keyOfAnew = (x: Habit, sets: readonly (readonly Habit[])[]) => [x.id, ...sets.map(livedWith)].join();
/** What is known by now of a habit that was rewritten since. */
export const anewOf = (session: Session, book: Book, x: Habit): Anew | undefined => {
  const sets = around(session, x);
  return sets && book.anew.get(keyOfAnew(x, sets));
};
/** Whether there is anything that it could be held against. */
export const isAnew = (session: Session, x: Habit): boolean => !!around(session, x);

/** The habit that costs the most on most nights, of those that can still be changed, whether or not the player has just changed it. */
export function costliest(book: Pick<Book, 'worth'>, habits: readonly Habit[]): { x: Habit; w: Worth } | undefined {
  return habits.flatMap((x) => { const w = book.worth.get(x.id); return w && lasting(w) > 0 ? [{ x, w }] : []; }).sort((a, b) => lastingBy(b.w) - lastingBy(a.w))[0];
}
/** The same for the last absence, with what is known of it in the night that was kept. `ready` says that no more will be known. */
export function costOf(session: Session, book: Book): { x: Habit; w: Worth; kept?: Worth | undefined; ready: boolean } | undefined {
  const [most, night, kept] = [costliest(book, session.life.habits.filter((x) => x.on && x.made < session.night()!.to)), book.cost, keptApart(session)];
  const known = !!most && !!kept && night?.id === most.x.id && night.life === kept.life;
  return most && { ...most, ...(known && { kept: night.worth }), ready: !kept || known };
}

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

/** Whether there was another in its place before. */
export const replaces = ({ how }: Pick<Deed, 'how'>): boolean => how === 'rewritten' || how === 'instead';

/** `about` is the habit that makes the difference, or the place in which something does. */
function held(was: Night, night: Night, about: Habit | string): Worth {
  const { better, p } = judge(was, night);
  const parted = parting(was, night);
  const of = p ?? drawnAs([was, night], typeof about === 'string' ? about : placeOf(about));
  return {
    better, p, by: gain(was, night), changes: changesOf(was, night), more: night.wrongs.length - was.wrongs.length, of, was: only(was, of), without: only(night, of),
    parts: parted && { share: (parted.at - was.from) / (was.to - was.from), after: parted.at - was.from },
  };
}

/** What is worked out of an absence beside what each habit was worth, and how. */
export interface Also {
  /** The place that comes first. */
  own?: string | undefined;
  /** Other ways to have gone about it, in each of which one habit has other cards. */
  ways?: readonly Way[];
  /** Comes before anything else. */
  first?: Generator<void, void> | undefined;
  /** Those of these that were rewritten since are held against what they were. */
  since?: readonly Habit[];
  /** What the player had changed before the absence comes right after the absence as it was, and then this. */
  tried?: Generator<void, void> | true;
  /** Comes after everything else. */
  after?: Generator<void, void>;
  /** Milliseconds of each frame. */
  budget?: number;
}
/**
 * Lives the last absence again without each of the habits, one after the other, a little in each frame for as long as `alive`,
 * and goes on where it was the next time it is asked. `then` hears each time something is known. Last of all is what comes of leaving out
 * together all that did harm.
 */
export function weighAll(game: Game, session: Session, alive: () => boolean, then: (book: Book, h?: Habit) => void, { own, ways = [], first, since = [], tried, after, budget = BUDGET }: Also = {}): Book | undefined {
  const [left, night] = [session.left, session.night()];
  if (!left || !night) return undefined;
  const why = new Reasons(game);
  const book = books.get(left) ?? {
    habits: left.habits, why, asked: new Map(), worth: new Map(), ways: new Map(), anew: new Map(), wanted: [], todo: left.habits.filter((x) => x.on), going: { nights: again(game, left, left.habits, night.to, why) },
  } as Book;
  books.set(left, book);
  const on = keptApart(session)?.life;
  if (tried && book.on !== on) {
    delete book.together;
    delete book.tried;
    book.on = on;
  }
  // What is on the page comes first.
  if (own) book.todo.sort((a, b) => Number(placeOf(b) === own) - Number(placeOf(a) === own));

  /** Whether something was luck is asked of the evening before that night. */
  const onOthers = (was: readonly Habit[], now: readonly Habit[]) => oddsBetween(game, night.to - left.now, { life: left, habits: was }, { life: left, habits: now });
  const weigh = (was: Night, now: Night, about: Habit | string): Worth => ({ ...held(was, now, about), often: oftenOf(game, session.life, [[was, now]]), wrongs: wrongsOf(was, now) });
  const wrongsOf = (was: Night, now: Night): Often | undefined => {
    const [most] = tallied(game, [was, now]).filter(({ bad, times: [a, b], say }) => bad && a! - b! >= Math.max(3, a! / 5) && say !== UNCOUNTED);
    return most && { say: most.say, was: most.times[0]!, now: most.times[1]! };
  };

  book.wanted = ways.filter((w) => !book.ways.has(keyOf(w)) && !(book.going && 'way' in book.going && book.going.way && keyOf(book.going.way) === keyOf(w)));
  if (book.was) book.going ??= turn();

  /** The next habit without which it could have gone otherwise, or that could have gone about it otherwise. */
  function turn(): Book['going'] {
    const way = book.wanted.shift();
    if (way) {
      const old = left!.habits.find((x) => x.id === way.h.id)!;
      const now = { ...fresh({ ...old, ifs: way.ifs, dos: way.dos }, old.id, left!.now), on: old.on };
      const habits = written(left!.habits, now, old);
      return { h: way.h, way, habits, nights: again(game, left!, habits, night!.to) };
    }
    // What one night said is asked of a few others: of whoever has another way of their own at once, and of the rest once all of them are known, whatever mattered most first.
    for (const { h, habits, worth } of book.ways.values()) if (isOpen(worth)) return { h, of: worth, odds: onOthers(left!.habits, habits) };
    for (let x = book.todo.shift(); x; x = book.todo.shift()) {
      const { id } = x;
      if (book.worth.has(id)) continue;
      // One that never did anything changed nothing, unless the rules of this life count how often a habit is called.
      if (book.asked.get(id)!.did > 0 || left!.twists.length > 0) return { h: x, nights: again(game, left!, left!.habits.filter((y) => y.id !== id), night!.to) };
      settle(x, book.was!);
    }
    const without = (gone: (x: Habit) => boolean) => left!.habits.filter((x) => !gone(x));
    const [open] = [...book.worth].filter(([, w]) => isOpen(w)).sort(([, a], [, b]) => Math.abs(b.by) - Math.abs(a.by));
    if (open) return { h: left!.habits.find((x) => x.id === open[0])!, of: open[1], odds: onOthers(left!.habits, without((x) => x.id === open[0])) };
    const harm = left!.habits.filter((x) => { const w = book.worth.get(x.id); return !!w && lasting(w) > 0; });
    if (book.joint && isOpen(book.joint.worth)) return { of: book.joint.worth, odds: onOthers(left!.habits, without((x) => harm.includes(x))) };
    return harm.length > 1 && !book.joint ? { harm: harm.length, nights: again(game, left!, without((x) => harm.includes(x)), night!.to) } : undefined;
  }
  function* rewritten(): Generator<void, void> {
    for (const x of since) {
      const sets = around(session, x);
      const known = sets && book.anew.get(keyOfAnew(x, sets));
      if (!sets || (known?.worth.odds && (known.worth.odds.better !== 0 || known.what !== undefined))) continue;
      const [now, was] = (yield* nightsOf(game, left!, night!.to, sets, book.was)) as [Night, Night];
      const worth = weigh(was, now, x);
      const it: Anew = { worth, asked: ask(now, x) };
      book.anew.set(keyOfAnew(x, sets), it);
      then(book, x);
      // The night is held against how it was then, and so are the others. What is to come of it is asked of this evening, as it is over the cards.
      const [life, seconds] = [tonight(game, session), nightAhead(session)];
      const [had, has] = [{ life, habits: sets[1] }, { life, habits: sets[0] }];
      worth.odds = yield* oddsBetween(game, seconds, had, has);
      then(book, x);
      if (worth.odds.better !== 0) continue;
      yield* allOthers(game, seconds, [had, has]);
      it.what = sayMoreOf(game, life, seconds, had, has);
      then(book, x);
    }
  }
  /** Holds the absence against what it would have been without each thing that was changed before it. */
  function* changes(): Generator<void, void> {
    const [evening, { habits }] = [session.tried ?? {}, left!];
    const deeds = changed(habits, evening);
    if (deeds.length > 0 && !book.tried) {
      const [was, each, kept] = [book.was!, [] as Deed[], keptApart(session)];
      const live = function* (some: readonly Habit[]): Generator<void, Night> { return ((yield* nightsOf(game, left!, night!.to, [some], was)) as [Night])[0]; };
      /** What the habits there were come to in both nights, held against these. */
      const both = function* (some: readonly Habit[], h: Habit): Generator<void, { now: Worth; kept?: Worth | undefined }> {
        const now = weigh(yield* live(some), was, h);
        if (!kept) return { now };
        const [, without, so] = (yield* nightsOf(game, kept.life, kept.to, [kept.life.habits, some, habits])) as [Night, Night, Night];
        return { now, kept: weigh(without, so, h) };
      };
      const those = deeds.map((x) => { const old = undo(habits, evening, x.id); return { ...x, old, h: habits.find((y) => y.id === x.id && y.on) ?? old.find((y) => y.id === x.id)! }; });
      const undone = undoAll(habits, evening);
      const all = (book.together = yield* both(undone, those[0]!.h));
      then(book);
      all.now.odds = yield* onOthers(undone, habits);
      then(book);
      for (const { id, how, old, h } of those) {
        const { now: worth, kept } = deeds.length === 1 ? all : yield* both(old, h);
        worth.odds ??= yield* onOthers(old, habits);
        each.push({ id, how, h, worth, kept, said: evening[id]!.said ?? undefined });
      }
      // What matters on most nights comes before what mattered on one.
      const much = ({ worth: { better, by, p, more, odds } }: Deed) => (odds!.better !== 0 ? 1e6 + Math.abs(odds!.by) : better === 0 ? 0 : p ? 1000 + Math.abs(by) : Math.min(999, Math.abs(more)));
      each.sort((a, b) => much(b) - much(a));
      // What took the place of something is told apart from the old one being gone.
      for (const d of each) if (replaces(d) && !book.worth.has(d.id)) settle(d.h, yield* live(habits.filter((x) => x.id !== d.id)));
      book.tried = { all: book.together.now, each };
      then(book);
    }
    if (!book.hands) {
      const [all, { pastimes }] = [[] as Arrangement[], game];
      for (const [p, was] of Object.entries(session.stood)) {
        const life = book.unhanded?.get(p) ?? without(left!, pastimes, p, was);
        (book.unhanded ??= new Map()).set(p, life);
        const [other] = (yield* nightsOf(game, life, night!.to, [habits])) as [Night];
        const worth = weigh(book.was!, other, p);
        worth.odds = yield* oddsBetween(game, night!.to - left!.now, { life: left!, habits }, { life, habits });
        all.push({ p, worth, over: !isLeft(pastimes, p, Object.keys(was), left!, session.life) });
      }
      const much = ({ worth: { odds, by } }: Arrangement) => (odds!.better !== 0 ? 1e6 + Math.abs(odds!.by) : Math.abs(by));
      book.hands = all.sort((a, b) => much(b) - much(a));
      then(book);
    }
    if (tried && tried !== true) yield* tried;
  }
  let anew: Generator<void, void> | undefined = (function* () {
    if (tried) yield* changes();
    yield* rewritten();
  })();
  /** Whoever is said to have cost the most is held against the night that was kept as well. */
  let last: Generator<void, void> | undefined = tried && (function* () {
    const kept = keptApart(session);
    // Whoever it is may be changed meanwhile, and then it is another one.
    for (let most = costOf(session, book); kept && most && !most.ready; most = costOf(session, book)) {
      const [, so, without] = (yield* nightsOf(game, kept.life, kept.to, [kept.life.habits, left!.habits, left!.habits.filter((y) => y.id !== most.x.id)])) as [Night, Night, Night];
      book.cost = { id: most.x.id, life: kept.life, worth: weigh(so, without, most.x) };
      then(book);
    }
    if (after) yield* after;
  })();
  function settle(x: Habit, without: Night) {
    const worth = weigh(book.was!, without, x);
    book.worth.set(x.id, worth);
    then(book, x);
  }
  const frame = () => {
    if (!alive()) return;
    const until = performance.now() + budget;
    while (first && performance.now() < until) if (first.next().done) first = undefined;
    while (!first && book.was && anew && performance.now() < until) if (anew.next().done) anew = undefined;
    while (!first && !(book.was && anew) && book.going && performance.now() < until) {
      if ('odds' in book.going) {
        const { h: x, of, odds } = book.going;
        const next = odds.next();
        if (!next.done) continue;
        of.odds = next.value;
        then(book, x);
        book.going = turn();
        continue;
      }
      const next = book.going.nights.next();
      if (!next.done) continue;
      const { h: x, way, harm } = book.going;
      if (way) {
        book.ways.set(keyOf(way), { h: way.h, habits: book.going.habits!, night: next.value, worth: weigh(book.was!, next.value, way.h), asked: ask(next.value, { ...way.h, ifs: way.ifs, dos: way.dos }) });
        then(book, way.h);
      } else if (x) settle(x, next.value);
      else if (harm) {
        book.joint = { n: harm, worth: { ...judge(book.was!, next.value), by: gain(book.was!, next.value), changes: changesOf(book.was!, next.value) } };
        then(book);
      }
      else {
        book.was = next.value;
        for (const y of left.habits) book.asked.set(y.id, ask(next.value, y));
        then(book);
      }
      book.going = turn();
    }
    while (!first && !anew && !book.going && last && performance.now() < until) if (last.next().done) last = undefined;
    if (first || anew || book.going || last) requestAnimationFrame(frame);
  };
  if (first || since.length > 0 || tried || book.going) requestAnimationFrame(frame);
  return book;
}

const RATHER = ['It would rather you had not looked.', 'It had hoped this would not come up.', 'It says that it meant well.', 'It has gone rather quiet.'];
const rather = (h: Pick<Habit, 'id'>) => RATHER[h.id % RATHER.length]!;
/** What other nights have to say to that, behind what the last one did without a habit. Nothing for as long as nobody knows. */
export const sayOthersToo = (w: Worth): string => { const said = w.odds ? sayLasts(w, w.odds) : ''; return said && ` ${said}`; };
/** What the last absence would have been without a habit, in a sentence or two. */
export function sayWorth(game: Game, h: Pick<Habit, 'id' | 'when' | 'dos'>, w: Worth): string {
  const { better, by, p, changes: what, more, was, without } = w;
  if (better === 0) return 'Your last absence would have gone the same without it.';
  const how = better < 0 ? 'worse' : 'better';
  const ends = p ? sayMorning(was, without, p, better) : '';
  const said = p ? `Without it, your last absence goes ${how} by ${points(by)}${goingBy(game, what, better, p)}${ends}. ${sayChanges(game, whole(what, ends !== ''), better, placeOf(h))}`.trim() + `${more === 0 ? '' : ` ${wrongs(more)}${more > 0 === better > 0 ? ', and that is not enough to change it' : ''}.`}`
    : `Without it, your last absence goes ${how} by a hair: ${wrongs(more)}.`;
  return `${said}${sayOthersToo(w) || (p ? '' : ' One night is not much to go by.')}${lasting(w) > 0 ? ` ${rather(h)}` : ''}`;
}
/** The place that decided it, where that is another one than the habit is for. */
export const sayWhere = (game: Game, h: Pick<Habit, 'when' | 'dos'>, { p }: Pick<Worth, 'p'>): string => (p && p !== placeOf(h) ? ` in the ${game.pastimes.get(p)?.name}` : '');
/** How much better or worse it is, and in what, in a few words. Where what went wrong says something else than the verdict, that is said as well. */
export const sayHow = (game: Game, h: Pick<Habit, 'when' | 'dos'>, { better, by, changes: what, more, p, was, without }: Worth): string => {
  if (better === 0) return 'the same';
  const ends = p ? sayMorning(was, without, p, better) : '';
  const how = `${better > 0 ? 'better' : 'worse'} by ${p ? points(by) : 'a hair'}${sayWhere(game, h, { p })}${ends}${sayChangesShort(game, whole(what, ends !== ''), better, p, p)}`;
  return more === 0 ? how : p && more > 0 === better > 0 ? `${how}, though ${wrongs(more)}` : `${how}, ${wrongs(more)}`;
};
/** Before what the absence would have been without a habit. Where anything has been changed `since`, that is about the habits as they were. */
export const sayWithout = (since: boolean): string => (since ? 'As it was then, without it:' : 'Without it:');
/** The same as `sayWorth`, short enough for a list. */
export const sayWorthShort = (game: Game, h: Pick<Habit, 'id' | 'when' | 'dos'>, w: Worth, since = false): string =>
  `${sayWithout(since)} ${sayHow(game, h, w)}.${sayOthersToo(w)}${lasting(w) > 0 ? ` ${rather(h)}` : ''}`;

/** The two absences under each other, with a word for each and for where they part. It is drawn as soon as it is on the page. */
export function twoStrips(worth: Worth, names: [string, string] = ['with it', 'without it'], between?: HTMLElement): HTMLElement {
  const { was, without, parts, of } = worth;
  const two = strips(between);
  two.name(...names);
  two.weigh(worth);
  two.trust(holds(worth, worth.odds));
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
