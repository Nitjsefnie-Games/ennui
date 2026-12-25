import { setBack } from '../core/again.ts';
import type { Game, Witness } from '../core/game.ts';
import { isTurn, placesIn, soThat, type Came } from '../core/tasks.ts';
import type { Habit, Life, Tale, Tick } from '../core/types.ts';
import { needsOf, soFar, tasksOf } from '../twists/tasks.ts';
import { add, Watch, type Watched } from './watched.ts';

/** One night of those that somebody asks for, as it is lived to find out what it comes to and what was in the way. There is no page in it. */

/** What was behind a need on a night, where that is counted: what went wrong, and which habit did what it is about, by how often. A habit goes by its number. */
export interface Behind {
  wrongs: Map<string, number>;
  by: Map<number, number>;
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
  /** How often each thing went wrong in those places all night, by what it is called where it is counted. */
  bad: ReadonlyMap<string, number>;
  /** How often each habit was called. */
  asked: ReadonlyMap<number, number>;
  /** The habits that it was lived with. */
  habits: readonly Habit[];
  /** When it began, and the life as it was in the morning after it. */
  from: Tick;
  last: Life;
  /** What any place said that it lacked, by what it is called there: at how many of the looks, and in which words. */
  lacked: ReadonlyMap<string, { n: number; say: string }>;
  looks: number;
  /** What changed what, when something was over, and how trouble came all the same. */
  watched: Watched;
}
/** Seconds between two looks, as the room itself takes them. */
const LOOK = 60;
/** Lives one night with these habits, and finds out what was in the way. */
export function* tryOne(game: Game, eve: Life, habits: readonly Habit[], seconds: Tick): Generator<void, Tried> {
  const asked = new Map<number, number>();
  const task = tasksOf(eve)!.now!;
  const needs = needsOf(game.pastimes, task);
  const places = placesIn(needs);
  const behind = needs.map((need): Behind => ({ wrongs: new Map(), by: new Map(), alone: need.of === 'time' ? need.so.map(() => 0) : [], each: need.of === 'time' ? need.so.map(() => 0) : [], looks: 0 }));
  const did = new Map<number, number>();
  const acts = new Map<number, number>();
  const bad = new Map<string, number>();
  const lacked = new Map<string, { n: number; say: string }>();
  let looks = 0;
  /** What went wrong last, and what each deed that is asked about is the answer to. */
  let wrong: Pick<Tale, 'at' | 'p' | 'kind'> | undefined;
  const answered = needs.map((need) => { if (need.of !== 'deed') return ''; const [p, key] = need.name.split('.') as [string, string]; return `${p}.${game.pastimes.get(p)?.deeds[key]?.answers}`; });
  const watch = new Watch(game, needs, places, habits);
  const witness: Witness = {
    asks: watch.asks.bind(watch), stuck: watch.stuck.bind(watch), sent: watch.sent.bind(watch), touched: watch.touched.bind(watch),
    call(x, call, cards) {
      const { by } = call;
      watch.call(x, call, cards);
      if (by === undefined) add(asked, x.id);
      if (cards.length > 0) add(acts, x.id);
      for (const { p, key } of cards) {
        if (places.includes(p)) add(did, x.id);
        needs.forEach((need, i) => { if (need.of === 'deed' ? need.name === `${p}.${key}` : need.of === 'hands' && need.p === p) add(behind[i]!.by, x.id); });
      }
    },
    signal(at, p, key) {
      watch.signal(at, p, key);
      // Whatever goes wrong makes work for whoever answers what comes of it: the match is there for the dark, and the scissors are not.
      if (wrong?.at === at && wrong.p === p) needs.forEach((need, i) => { if (need.of === 'deed' && answered[i] === `${p}.${key}`) add(behind[i]!.wrongs, `${p}.${wrong!.kind}`); });
    },
    tale(t) {
      watch.tale(t);
      if (watch.acting !== undefined) needs.forEach((need, i) => { if (need.of === 'tale' && need.name === `${t.p}.${t.kind}`) add(behind[i]!.by, watch.acting!); });
      if (!places.includes(t.p) || !game.pastimes.get(t.p)?.tales[t.kind]?.bad || !game.pastimes.get(t.p)!.tales[t.kind]!.many) return;
      add(bad, `${t.p}.${t.kind}`);
      wrong = t;
    },
  };
  // Looked at once before anything happens, the life is known from then on.
  const stops = Array.from({ length: Math.max(1, Math.floor(seconds / LOOK)) }, (_, i) => Math.min(eve.now + seconds, eve.now + LOOK * (i + 1)));
  if (stops.at(-1)! < eve.now + seconds) stops.push(eve.now + seconds);
  let last = eve;
  const nextHabit = habits.reduce((n, x) => Math.max(n, x.id + 1), eve.nextHabit);
  for (const life of game.along({ ...eve, habits: setBack(eve, habits), nextHabit }, [eve.now, ...stops], witness, [])) {
    watch.look(life as Life);
    if (life.now === eve.now) continue;
    looks += 1;
    for (const [p, { s }] of Object.entries(life.pastimes)) for (const { key, say } of game.pastimes.get(p)?.fares?.lacks?.(s) ?? []) lacked.set(`${p}.${key}`, { n: (lacked.get(`${p}.${key}`)?.n ?? 0) + 1, say });
    needs.forEach((need, i) => {
      if (need.of !== 'time') return;
      const so = soThat(need, life, game.pastimes, (p) => game.look(life, p));
      const { alone, each } = behind[i]!;
      behind[i]!.looks += 1;
      if (alone.length > 1) {
        const not = need.so.flatMap((c, k) => (so || soThat({ ...need, so: [c] }, life, game.pastimes, (p) => game.look(life, p)) ? [] : [k]));
        each.forEach((_, k) => { if (!not.includes(k)) each[k]! += 1; });
        // Of what is asked for every so many-th time nothing is missing in between.
        if (not.length === 1 && (not[0] === 0 || isTurn(need, tasksOf(life as Life)?.tally, i))) alone[not[0]!]! += 1;
      }
    });
    last = life as Life;
    yield;
  }
  return { came: soFar(last, game.pastimes) ?? needs.map(() => ({ n: 0, ok: false })), behind, did, acts, asked, habits, from: eve.now, last, bad, lacked, looks, watched: watch.ends() };
}
