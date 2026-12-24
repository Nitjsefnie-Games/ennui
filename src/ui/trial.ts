import { LOOKS, setBack } from '../core/again.ts';
import type { Game, Witness } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { isMet, isTurn, placesIn, soThat, type Came } from '../core/tasks.ts';
import type { Call, Habit, Life, Need, Tale, Tick } from '../core/types.ts';
import { needsOf, SLATE, soFar, TASKS, tasksOf, withSlate, type Slate } from '../twists/tasks.ts';
import { nameOf as habitOf, sayDoers, sayGaps, sayPast, sayTooFew, times, type Gapped } from './decided.ts';
import { isEvening } from './odds.ts';
import { add, Watch, type Watched } from './watched.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayIf } from './words.ts';

/** A night that somebody asks for, tried: what it comes to, what was in the way, and why a habit makes no difference to it. */

/** What was behind a need on a night, where that is counted: what went wrong, and which habit did what it is about, by how often. A habit goes by its number. */
interface Behind {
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
  /** What changed what, when something was over, and how trouble came all the same. */
  watched: Watched;
}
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
  const bad = new Map<string, number>();
  /** What went wrong last, and what each deed that is asked about is the answer to. */
  let wrong: Pick<Tale, 'at' | 'p' | 'kind'> | undefined;
  const answered = needs.map((need) => { if (need.of !== 'deed') return ''; const [p, key] = need.name.split('.') as [string, string]; return `${p}.${game.pastimes.get(p)?.deeds[key]?.answers}`; });
  const watch = new Watch(game, needs, places, habits);
  const witness: Witness = {
    asks: watch.asks.bind(watch), stuck: watch.stuck.bind(watch), sent: watch.sent.bind(watch),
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
  return { came: soFar(last, game.pastimes) ?? needs.map(() => ({ n: 0, ok: false })), behind, did, acts, asked, habits, from: eve.now, last, bad, watched: watch.ends() };
}

/** What a need came to, in as few letters as can be. */
export const sayCame = (need: Need, { n }: Came): string => (need.of === 'evening' || need.of === 'morning' ? (n ? 'yes' : 'no') : need.of === 'time' ? String(Math.floor(n / 10)) : String(n));

/** The first of what it is about, for a line that is only to be told from the others. */
export const aboutOf = ({ of, say }: Need): string => say.replace(of === 'time' ? /, \d+ hours .*$/ : /, .*$/, '');
/** What it is about, without for how long: that stands beside its numbers. */
const nameOf = ({ say }: Need): string => capital(say.replace(/, \d+ hours .*$/, ''));
const most = <K>(all: ReadonlyMap<K, number>): [K, number] | undefined => [...all].reduce<[K, number] | undefined>((a, b) => (a && a[1] >= b[1] ? a : b), undefined);
const middle = (all: readonly number[]): number => [...all].sort((x, y) => x - y)[all.length >> 1]!;
const least = <K>(all: ReadonlyMap<K, number>): [K, number] | undefined => [...all].reduce<[K, number] | undefined>((a, b) => (a && a[1] <= b[1] ? a : b), undefined);
export const sumOf = <K>(all: readonly ReadonlyMap<K, number>[]): Map<K, number> => {
  const sum = new Map<K, number>();
  for (const one of all) for (const [key, n] of one) add(sum, key, n);
  return sum;
};

/** What was in the way of one need on the nights on which it was missed: `by` is the habit whose doing it was, and `past` how the trouble that was behind it got past whoever is there for it. */
export interface Way {
  say: string;
  by?: number | undefined;
  past?: { say: string; h?: number | undefined } | undefined;
}
/** Which of the needs was missed on most of these nights, the first of several. */
export function mostMissed(needs: readonly Need[], tried: readonly Tried[]): number {
  const missed = needs.map((_, i) => tried.filter((x) => !x.came[i]!.ok).length);
  return missed.indexOf(Math.max(...missed));
}
/** What stood there on a morning on which it was not so, in the first sentence of its page: that it was not says nothing of what was there in its place. */
export const sayStood = (need: Need, { came, last }: Pick<Tried, 'came' | 'last'>, i: number, when: string, describe: (p: string, life: Life) => string): string =>
  (need.of === 'morning' && !came[i]!.ok ? ` How it stood ${when}: “${/^.*?\.(?= |$)/.exec(describe(need.so.p, last))?.[0] ?? ''}”` : '');
/** What was in the way on the nights that were none, and whose doing it was: of the first need that was missed on most of them. */
export function inTheWay(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], amiss?: (need: number, n: number) => string): Way | undefined {
  return whatDecided(game, life, needs, tried, mostMissed(needs, tried), amiss);
}
/** The same of the `i`th need, whatever became of the others. */
export function whatDecided(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], i: number, amiss?: (need: number, n: number) => string): Way | undefined {
  const [need, nights] = [needs[i]!, tried.filter((x) => !x.came[i]!.ok)];
  if (nights.length === 0) return undefined;
  // They are the habits that were there on those nights, by the names that they have among each other.
  const { habits } = nights[0]!;
  const to = { game, life: { ...life, habits: [...habits] }, habits };
  const behind = nights.map((x) => x.behind[i]!);
  const [wrongs, by] = [sumOf(behind.map((x) => x.wrongs)), sumOf(behind.map((x) => x.by))];
  const perNight = (n: number) => Math.max(1, Math.round(n / nights.length));
  const pastOf = (name: string) => sayPast(to, name.slice(0, name.indexOf('.')), name.slice(name.indexOf('.') + 1), nights);
  switch (need.of) {
    case 'evening': return { say: 'It is so already, before you have gone.' };
    case 'morning': case 'time': {
      // Of several it is said which one.
      const it = need.of === 'morning' ? capital(need.say) : needs.length > 1 ? `${nameOf(need)}: it` : 'It';
      if (need.of === 'time') {
        // What no habit has ever made so or put an end to, such as the season or the sea, goes by itself, and nobody can do anything about it. Nor is it what is missing where it only says at which times something is wanted.
        const moved = need.so.map((_, k) => (['on', 'off'] as const).map((way) => sumOf(tried.map((x) => x.watched.moved[i]![k]![way]))) as [Map<number, number>, Map<number, number>]);
        const itself = need.so.map((_, k) => (!!need.every && k === 0) || moved[k]!.every((x) => x.size === 0));
        // Where it is about two things, one of them can be as it should while the other is not, and it is only said what was missing.
        if (need.every || new Set(need.so.map((c) => `${c.p}.${c.key}`)).size > 1) {
          const [looks, all] = [behind.reduce((n, x) => n + x.looks, 0), need.so.map((_, k) => behind.reduce((n, x) => n + x.alone[k]!, 0))];
          const theirs = all.map((n, k) => (itself[k] ? 0 : n));
          const alone = theirs.some((n) => n > 0) ? theirs : all.map((n, k) => (need.every && k === 0 ? 0 : n));
          const k = alone.indexOf(Math.max(...alone));
          const who = most(moved[k]![0]);
          const theirDoing = who ? ` Mostly it is ${habitOf(to, who[0])} that sees to that.` : ` None of your habits has brought that about on ${tried.length === 1 ? 'that night' : 'any of these nights'}.`;
          if (alone[k]! > 0) return { say: `${it} was all but so for ${Math.max(1, Math.round((100 * alone[k]!) / looks))} of a hundred hours, and only this was missing: ${sayIf(game, need.so[k]!, life).replace(/^if /, '')}.${theirDoing}` };
          if (need.every && !amiss) return { say: `${it} was not so for long enough at the times that count.` };
        }
        // It ends every time, and not only when it counts: how it went the place itself knows best, and who had put an end to it is known here.
        if (need.every && amiss) {
          const who = most(sumOf(nights.map((x) => x.watched.moved[i]![0]!.off)));
          return { say: `${amiss(i, middle(nights.map((x) => x.came[i]!.n)))}${who ? ` Whenever it was over, it was mostly the doing of ${habitOf(to, who[0])}.` : ''}`, by: who?.[0] };
        }
      }
      const { tale, ...said } = sayGaps(to, need as Gapped, i, tried, nights, it);
      return { ...said, past: tale && pastOf(`${tale.p}.${tale.kind}`) };
    }
    case 'hands': { const few = least(by)!; return { say: `${habitOf(to, few[0])} does the least of them, ${times(perNight(few[1]))} a night.`, by: few[0] }; }
    default: {
      const tooFew = nights.some((x) => x.came[i]!.n < (need.least ?? 0));
      const few = tooFew ? sayTooFew(to, need.of === 'deed' ? habits.filter((x) => x.on && x.dos.some((d) => `${d.p}.${d.key}` === need.name)).map((x) => x.id) : [...by.keys()], nights) : '';
      // Of what is told, and done by nobody, the place itself knows best how it went. It hears of the middle one of those nights: between too few and too many the average could be just what was wanted.
      if (need.of === 'tale') { const n = middle(nights.map((x) => x.came[i]!.n)); return amiss && { say: `${amiss(i, n)}${few && n < need.least! ? ` ${few}` : ''}` }; }
      if (tooFew) return { say: `It did not happen often enough. ${few}`.trim() };
      const [worst, who] = [most(wrongs), most(by)];
      const those = sayDoers(to, need.say.replace(/, .*$/, ''), by, nights.length);
      const many = worst && `${capital(game.pastimes.get(worst[0].slice(0, worst[0].indexOf('.')))!.tales[worst[0].slice(worst[0].indexOf('.') + 1)]!.many!)}: ${perNight(worst[1])} a night.`;
      // That one and the same habit does it says nothing where it is known what makes it do so.
      const say = [many, !(many && by.size < 2) && those].filter(Boolean).join(' ');
      return say ? { say, ...(who && !many && { by: who[0] }), past: worst && pastOf(worst[0]) } : undefined;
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
export const isAskedStill = (of: Life, tonight: Life, life: Life): boolean => of === tonight || (of.now >= tonight.now && isEvening(life, of.now));

/** Those that are not the same in the two, by what each was and is. */
const changedIn = (was: readonly Habit[], now: readonly Habit[]): { was?: Habit | undefined; now?: Habit | undefined }[] =>
  [...new Set([...was, ...now].map((x) => x.id))].flatMap((id) => { const [a, b] = [was, now].map((all) => all.find((x) => x.id === id)); return livedWith(a ? [a] : []) === livedWith(b ? [b] : []) ? [] : [{ was: a, now: b }]; });
/** What has become of the one habit that is not the same in the two, or that there are several of those. */
export function sayChanged(game: Game, life: Life, was: readonly Habit[]): string {
  const [one, another] = changedIn(was, life.habits);
  return one && !another ? sayBecame(game, life, one) : 'other habits stand beside it since';
}
const sayBecame = (game: Game, life: Life, { was: old, now }: ReturnType<typeof changedIn>[number]): string =>
  `“${nameIn(game, life, (now ?? old)!)}” ${!now ? 'is gone' : !now.on ? 'rests' : !old ? 'is there as well' : !old.on ? 'is awake' : 'says something else'} since`;
/** So many of those that were changed are tried by themselves, for whose doing it is. */
const NAMED = 4;
/** An evening on which all four nights were what somebody wants (`eves` are how those began, with what is asked for in them), and the habits of the player's own that there were then. */
export interface Did {
  eves: readonly Life[];
  own: readonly Habit[];
}
/**
 * What has undone a night that was solved, where that was one of the player's own habits: the very same nights are asked with the habits that there are by now, so that whatever comes of it is theirs alone. What becomes of the evening meanwhile is no news: see `sayTonight`.
 */
export function* whoUndid(game: Game, life: Life, { eves, own }: Did, slate: Slate, seconds: Tick): Generator<void, string | undefined> {
  const changed = changedIn(own, life.habits);
  /** Whether any of them is not what is wanted. */
  const fails = function* (habits: readonly Habit[]): Generator<void, boolean> {
    for (const eve of eves) if (!isMet((yield* tryNight(game, eve, withSlate(habits, slate, life.now), seconds)).came)) return true;
    return false;
  };
  if (changed.length === 0 || !(yield* fails(life.habits))) return undefined;
  for (const { was: old, now } of changed.length <= NAMED ? changed : []) {
    const back = now ? life.habits.flatMap((y) => (y.id !== now.id ? [y] : old ? [old] : [])) : [...life.habits, old!];
    if (changed.length > 1 && (yield* fails(back))) continue;
    return sayBecame(game, life, { was: old, now });
  }
  return 'other habits stand beside it since';
}

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'] as const;
/** What the nights that were none came to in whatever they missed most often: “Matches, twelve at most: 14 and 18.” */
function sayMissed(needs: readonly Need[], tried: readonly Tried[]): string {
  const all = needs.map((_, i) => tried.flatMap(({ came }) => (came[i]!.ok ? [] : [came[i]!])));
  const i = all.reduce((a, x, k) => (x.length > all[a]!.length ? k : a), 0);
  const [need, missed] = [needs[i]!, all[i]!];
  if (need.of === 'evening' || need.of === 'morning') return `${capital(need.say)}: not on ${COUNT[missed.length] ?? missed.length} of them.`;
  const n = [...new Set(missed.map((x) => Number(sayCame(need, x))))].sort((a, b) => a - b);
  return `${nameOf(need)}: ${n.length > 2 ? `between ${n[0]} and ${n.at(-1)}` : n.join(' and ')}.`;
}
/** Something that somebody has been told of tonight is not so any more, or is better by now, on the very same nights: `why` is what has become of the habits. */
export const sayTakenBack = (called: string, needs: readonly Need[], was: readonly Tried[], now: readonly Tried[], why: string): string => {
  const [a, b] = [was, now].map((all) => all.filter((x) => isMet(x.came)).length) as [number, number];
  return `${capital(called)}: that was to be ${COUNT[a]} of ${COUNT[was.length]} nights. ${why.replace(/^o/, 'O')}, and it is ${COUNT[b]} of the same ${COUNT[was.length]} now.${b < now.length ? ` ${sayMissed(needs, now)}` : ''}`;
};
/** Whether tonight will do, by eight nights that begin as the evening is by now. Four nights that somebody has worked at until they were right say less than others: where four of them were, the next one was as well 95 times of 100 on 36 evenings of players, and on one of those evenings 62 times. */
export function sayTonight(needs: readonly Need[], tried: readonly Tried[], head = 'And tonight?'): string {
  const missed = tried.filter((x) => !isMet(x.came));
  const good = tried.length - missed.length;
  const say = `${head} Of ${COUNT[tried.length]} more nights, as things stand now, `;
  return missed.length === 0 ? `${say}every one is what they want.` : `${say}${COUNT[good]} ${good === 1 ? 'is' : 'are'} what they want. ${sayMissed(needs, missed)}`;
}

/** Something has to have gone wrong so many times as often as on the others, and so many times more, to be what made a night another one. */
const [TIMES, MORE] = [1.5, 2];
/** Why a night was none, held against others that began with the same evening: whether it was bad luck, and what there was more of, or else what was in the `way` of it. */
export function sayWhyNot(game: Game, was: Tried, others: readonly Tried[], way = ''): string {
  const good = others.filter((x) => isMet(x.came)).length;
  const say = `Of ${COUNT[others.length]} other nights from that evening ${COUNT[good]} would have been what they wanted`;
  const [most] = [...was.bad].map(([key, n]) => ({ key, n, usual: others.reduce((sum, x) => sum + (x.bad.get(key) ?? 0), 0) / others.length }))
    .filter(({ n, usual }) => n >= usual * TIMES && n - usual >= MORE).sort((a, b) => b.n - b.usual - (a.n - a.usual));
  const [p, kind] = most?.key.split(/\.(.*)/s) as [string, string] ?? [];
  const more = most ? `${capital(game.pastimes.get(p)!.tales[kind]!.many!)}: ${most.n} that night, and ${Math.round(most.usual) || 'none'} on the others.` : way;
  return [`${good * 2 > others.length ? `It was bad luck. ${say}` : say}.`, more].filter(Boolean).join(' ');
}
