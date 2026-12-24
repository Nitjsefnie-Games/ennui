import { LOOKS, setBack } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { OTHERS, SURE } from '../core/odds.ts';
import { isMet, placesIn, placesOf, soThat, type Came } from '../core/tasks.ts';
import type { Call, DoCard, Habit, Life, Need, Tick } from '../core/types.ts';
import { needsOf, SLATE, soFar, TASKS, tasksOf, withSlate, type Slate } from '../twists/tasks.ts';
import { eveOf, isEvening } from './odds.ts';
import { sayEvening, whatMoved } from './since.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayIf } from './words.ts';

/** A night that somebody asks for, tried: what it comes to, what was in the way, and why a habit makes no difference to it. */

/** What was behind a need that was not met on a night: what went wrong, or which habit had done something just then, by how often. A habit goes by its number. */
interface Behind {
  wrongs: Map<string, number>;
  by: Map<number, number>;
  /** Of what has to be so in the morning: whether it ever was, and after how many seconds it was so for the first time. */
  first?: Tick;
  /** Of several things that have to be so together: at how many looks each of them was all that was missing, at how many it was so, and how many looks there were. */
  alone: number[];
  each: number[];
  looks: number;
}
export interface Tried {
  came: readonly Came[];
  behind: readonly Behind[];
  /** How often each habit did something in the places it is about. */
  did: ReadonlyMap<number, number>;
  /** And how often anywhere at all. */
  acts: ReadonlyMap<number, number>;
  /** How often each habit was called. */
  asked: ReadonlyMap<number, number>;
  /** The life as it was in the morning after it. */
  last: Life;
}
const add = <K>(to: Map<K, number>, key: K, n = 1) => to.set(key, (to.get(key) ?? 0) + n);
/** Seconds between two looks, as the room itself takes them. */
const LOOK = 60;
/** Lives one night with these habits, and finds out what was in the way. */
export function* tryNight(game: Game, eve: Life, habits: readonly Habit[], seconds: Tick): Generator<void, Tried> {
  const asked = new Map<number, number>();
  const task = tasksOf(eve)!.now!;
  const needs = needsOf(game.pastimes, task);
  const places = placesIn(needs);
  const behind = needs.map((need): Behind => ({ wrongs: new Map(), by: new Map(), alone: need.of === 'time' ? need.so.map(() => 0) : [], each: need.of === 'time' ? need.so.map(() => 0) : [], looks: 0 }));
  const did = new Map<number, number>();
  const acts = new Map<number, number>();
  /** Who did something last, and what went wrong last, in each place since the last look. */
  let [hand, wrong]: [Record<string, number>, Record<string, string>] = [{}, {}];
  const was = needs.map(() => false);
  /** How often each thing went wrong all night. */
  const bad = new Map<string, number>();
  const witness = {
    call(x: Habit, { by }: Call, cards: readonly DoCard[]) {
      if (by === undefined) add(asked, x.id);
      if (cards.length > 0) add(acts, x.id);
      for (const { p, key } of cards) {
        if (places.includes(p)) { hand[p] = x.id; add(did, x.id); }
        needs.forEach((need, i) => { if (need.of === 'deed' && need.name === `${p}.${key}`) add(behind[i]!.by, x.id); });
      }
    },
    tale(t: { p: string; kind: string }) {
      if (!places.includes(t.p) || !game.pastimes.get(t.p)?.tales[t.kind]?.bad || !game.pastimes.get(t.p)!.tales[t.kind]!.many) return;
      wrong[t.p] = `${t.p}.${t.kind}`;
      add(bad, `${t.p}.${t.kind}`);
      needs.forEach((need, i) => { if (need.of === 'deed' && placesOf(need).includes(t.p)) add(behind[i]!.wrongs, `${t.p}.${t.kind}`); });
    },
  };
  const stops = Array.from({ length: Math.max(1, Math.floor(seconds / LOOK)) }, (_, i) => Math.min(eve.now + seconds, eve.now + LOOK * (i + 1)));
  if (stops.at(-1)! < eve.now + seconds) stops.push(eve.now + seconds);
  let last = eve;
  const nextHabit = habits.reduce((n, x) => Math.max(n, x.id + 1), eve.nextHabit);
  for (const life of game.along({ ...eve, habits: setBack(eve, habits), nextHabit }, stops, witness, [])) {
    needs.forEach((need, i) => {
      if (need.of !== 'time' && need.of !== 'morning') return;
      const so = soThat(need, life, game.pastimes, (p) => game.look(life, p));
      const { by, wrongs, first, alone, each } = behind[i]!;
      behind[i]!.looks += 1;
      if (need.of === 'time' && alone.length > 1) {
        const not = need.so.flatMap((c, k) => (so || soThat({ ...need, so: [c] }, life, game.pastimes, (p) => game.look(life, p)) ? [] : [k]));
        each.forEach((_, k) => { if (!not.includes(k)) each[k]! += 1; });
        if (not.length === 1) alone[not[0]!]! += 1;
      }
      if (so && first === undefined) behind[i]!.first = life.now - eve.now;
      if (was[i] && !so) {
        const [p] = placesOf(need);
        if (wrong[p!]) add(wrongs, wrong[p!]!);
        if (hand[p!]) add(by, hand[p!]!);
      }
      was[i] = so;
    });
    [hand, wrong] = [{}, {}];
    last = life as Life;
    yield;
  }
  // What goes wrong at all hours was not what put an end to it for happening in the same minute.
  needs.forEach((need, i) => { if (need.of === 'time' || need.of === 'morning') for (const [key, n] of behind[i]!.wrongs) if (n * 2 < bad.get(key)!) behind[i]!.wrongs.delete(key); });
  return { came: soFar(last, game.pastimes) ?? needs.map(() => ({ n: 0, ok: false })), behind, did, acts, asked, last };
}

/** What a need came to, in as few letters as can be. */
export const sayCame = (need: Need, { n }: Came): string => (need.of === 'evening' || need.of === 'morning' ? (n ? 'yes' : 'no') : need.of === 'time' ? String(Math.floor(n / 10)) : String(n));

const most = <K>(all: ReadonlyMap<K, number>): [K, number] | undefined => [...all].reduce<[K, number] | undefined>((a, b) => (a && a[1] >= b[1] ? a : b), undefined);
export const sumOf = <K>(all: readonly ReadonlyMap<K, number>[]): Map<K, number> => {
  const sum = new Map<K, number>();
  for (const one of all) for (const [key, n] of one) add(sum, key, n);
  return sum;
};
export const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** What was in the way on the nights that were none, and whose doing it was: of the first need that was missed on most of them. */
export function inTheWay(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], habits: readonly Habit[], amiss?: (need: number, n: number) => string): { say: string; by?: number } | undefined {
  const missed = needs.map((_, i) => tried.filter((x) => !x.came[i]!.ok));
  const i = missed.reduce((a, x, k) => (x.length > missed[a]!.length ? k : a), 0);
  const nights = missed[i]!;
  if (nights.length === 0) return undefined;
  const need = needs[i]!;
  const behind = nights.map((x) => x.behind[i]!);
  const [wrongs, by] = [sumOf(behind.map((x) => x.wrongs)), sumOf(behind.map((x) => x.by))];
  const name = (id: number) => { const x = habits.find((y) => y.id === id); return x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'; };
  const perNight = (n: number) => Math.max(1, Math.round(n / nights.length));
  const [worst, who] = [most(wrongs), most(by)];
  const many = worst && game.pastimes.get(worst[0].slice(0, worst[0].indexOf('.')))!.tales[worst[0].slice(worst[0].indexOf('.') + 1)]!.many!;
  switch (need.of) {
    case 'evening': return { say: 'It is so already, before you have gone.' };
    case 'morning': {
      const there = behind.filter((x) => x.first !== undefined);
      if (there.length === 0) return { say: `${capital(need.say)}: it never came to that, at any hour.` };
      return who && !(many && worst[1] >= who[1]) ? { say: `${capital(need.say)}: it had come to that on ${times(there.length).replace('once', 'one').replace('twice', 'two').replace(' times', '')} of them, and was over again before the morning. Mostly it was ${name(who[0])}.`, by: who[0] } : { say: `${capital(need.say)}: it had come to that, and was over again before the morning.${many ? ` ${capital(many)}: ${perNight(worst[1])} a night.` : ''}` };
    }
    case 'time': {
      // Of several it is said which one.
      const it = needs.length > 1 ? `${capital(need.say.replace(/,? for \d.*$/, ''))}: it` : 'It';
      // Where it is about two places, one of them can be as it should while the other is not.
      if (new Set(placesOf(need)).size > 1) {
        // What was so for exactly as long on each night, such as the sea, goes by itself, and nobody can do anything about it.
        const itself = need.so.map((_, k) => tried.length > 1 && tried.every((x) => x.behind[i]!.each[k] === tried[0]!.behind[i]!.each[k]));
        const [looks, all] = [behind.reduce((n, x) => n + x.looks, 0), need.so.map((_, k) => behind.reduce((n, x) => n + x.alone[k]!, 0))];
        const theirs = all.map((n, k) => (itself[k] ? 0 : n));
        const alone = theirs.some((n) => n > 0) ? theirs : all;
        const k = alone.indexOf(Math.max(...alone));
        if (alone[k]! > 0) return { say: `${it} was all but so for ${Math.max(1, Math.round((100 * alone[k]!) / looks))} of a hundred hours, and only this was missing: ${sayIf(game, need.so[k]!, life).replace(/^if /, '')}.` };
      }
      if (many && worst[1] >= (who?.[1] ?? 0)) return { say: `${it} came to an end ${times(perNight(worst[1]))} a night over this: ${many}.` };
      return who ? { say: `${it} came to an end ${times(perNight([...by.values()].reduce((a, b) => a + b, 0)))} a night, and mostly it was ${name(who[0])} that had just done something.`, by: who[0] } : { say: `${it} hardly ever began.` };
    }
    default: {
      // Of what is told, and done by nobody, the place itself knows best how it went.
      if (need.of === 'tale') { const n = Math.round(nights.reduce((sum, x) => sum + x.came[i]!.n, 0) / nights.length); return amiss && { say: amiss(i, n) }; }
      if (need.most === undefined || nights.some((x) => x.came[i]!.n < (need.least ?? 0))) return { say: 'It did not happen often enough.' };
      if (need.most === 0 && who) return { say: `${name(who[0])} does that, ${times(perNight(who[1]))} a night.`, by: who[0] };
      return many ? { say: `${capital(many)}: ${perNight(worst[1])} a night.` } : who ? { say: `Mostly it was ${name(who[0])}.`, by: who[0] } : undefined;
    }
  }
}

/** Why no number has moved for a habit as it is written now: it is never called, or never does anything, and what is in its way then. The first night is lived once more for that. */
export function* sayStill(game: Game, eve: Life, habits: readonly Habit[], seconds: Tick, id: number, tried: readonly Tried[]): Generator<void, string> {
  const of = (all: (x: Tried) => ReadonlyMap<number, number>) => tried.reduce((n, x) => n + (all(x).get(id) ?? 0), 0) / Math.max(1, tried.length);
  const [asked, did] = [of((x) => x.asked), of((x) => x.acts)];
  // Nobody hears a timer that is set back every time before it has got there.
  const again = (x: Habit) => x.on && tried.some((y) => y.acts.has(x.id)) && x.dos.some((d) => d.p === TASKS && d.key === 'turn');
  if (asked === 0) return `Nothing moves by it: it is not called once in such a night.${habits.find((x) => x.id === id)?.when.p === TASKS && habits.some(again) ? ' Whoever turns an egg timer that is running begins again from the beginning.' : ''}`;
  const often = times(Math.max(1, Math.round(asked)));
  if (did > 0) return `Nothing moves by it: it is called ${often} a night and does something ${times(Math.max(1, Math.round(did)))}, and that makes no difference to this.`;
  const reasons = new Reasons(game, new Set([id]));
  const stops = new Map<number, number>();
  const witness = { call: (x: Habit, call: Call) => { if (x.id === id && call.by === undefined && call.card > 0) add(stops, call.card); }, tale() {}, stuck: reasons.stuck.bind(reasons) };
  const until = Array.from({ length: LOOKS }, (_, i) => eve.now + Math.floor((seconds * (i + 1)) / LOOKS));
  for (const _ of game.along({ ...eve, habits: setBack(eve, habits), nextHabit: SLATE * 2 }, until, witness, [])) yield;
  const [card] = most(stops) ?? [];
  const check = card !== undefined && habits.find((x) => x.id === id)?.ifs[card - 1];
  const why = check ? `“${capital(sayIf(game, check, eve))}” holds it back.` : (card !== undefined && reasons.mostly(id, card)) || '';
  return `Nothing moves by it: it is called ${often} a night, and never does anything. ${why}`.trim();
}

/** Whether what is asked for goes on being tried on this evening: the one by which habits are judged (`tonight`), or a later one, for as long as any evening lasts. */
export const isAskedStill = (of: Life, tonight: Life, life: Life): boolean => of === tonight || (of.now > tonight.now && isEvening(life, of.now));

/** Those that are not the same in the two, by what each was and is. */
const changedIn = (was: readonly Habit[], now: readonly Habit[]): { was?: Habit | undefined; now?: Habit | undefined }[] =>
  [...new Set([...was, ...now].map((x) => x.id))].flatMap((id) => { const [a, b] = [was, now].map((all) => all.find((x) => x.id === id)); return livedWith(a ? [a] : []) === livedWith(b ? [b] : []) ? [] : [{ was: a, now: b }]; });
/** So many of those that were changed are tried by themselves, for whose doing it is. */
const NAMED = 4;
/** An evening on which all four nights were what somebody wants, and the habits of the player's own that there were then. */
export interface Did {
  eve: Life;
  own: readonly Habit[];
}
/**
 * Whether what was solved is so still, and if not what has undone it. First the very same nights are asked with the habits that there are by now, so that whatever comes of it is theirs alone, and then those of the evening as it has become (`of`, and then it has `moved`): one of four can be bad luck, and two of eight are not. `asked` puts into an evening
 * what is asked for.
 */
export function* stillSo(game: Game, life: Life, { was, of, asked, slate, seconds }: { was: Did | undefined; of: Life; asked(eve: Life): Life; slate: Slate; seconds: Tick }): Generator<void, { why: string; moved?: true } | undefined> {
  const whole = (own: readonly Habit[]) => withSlate(own, slate, life.now);
  const isMissed = function* (eve: Life, habits: readonly Habit[], i: number): Generator<void, boolean> { return !isMet((yield* tryNight(game, yield* eveOf(game, eve, i), habits, seconds)).came); };
  /** Whether any of the four is not what is wanted. */
  const fails = function* (eve: Life, habits: readonly Habit[]): Generator<void, boolean> {
    for (let i = 1; i <= OTHERS; i++) if (yield* isMissed(eve, habits, i)) return true;
    return false;
  };
  const changed = was ? changedIn(was.own, life.habits) : [];
  if (was && changed.length > 0) {
    const eve = asked(was.eve);
    if (yield* fails(eve, whole(life.habits))) {
      for (const { was: old, now } of changed.length <= NAMED ? changed : []) {
        const back = now ? life.habits.flatMap((y) => (y.id !== now.id ? [y] : old ? [old] : [])) : [...life.habits, old!];
        if (changed.length > 1 && (yield* fails(eve, whole(back)))) continue;
        return { why: `“${nameIn(game, life, (now ?? old)!)}” ${!now ? 'is gone' : !now.on ? 'rests' : !old ? 'is there as well' : !old.on ? 'is awake' : 'says something else'} since` };
      }
      return { why: 'other habits stand beside it since' };
    }
  }
  const eve = asked(of);
  let no = 0;
  for (let i = 1; i <= (no === 0 ? OTHERS : SURE) && no < 2; i++) if (yield* isMissed(eve, whole(life.habits), i)) no += 1;
  if (no < 2) return undefined;
  if (!was) return { why: 'things stand otherwise by now', moved: true };
  return { why: sayEvening(yield* whatMoved(game, was.eve, of, placesIn(needsOf(game.pastimes, tasksOf(eve)!.now!)))), moved: true };
}
