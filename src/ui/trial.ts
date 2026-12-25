import { LOOKS, setBack } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { isMet, soThat, toldIn, type Came } from '../core/tasks.ts';
import type { Call, Habit, Life, Need, Tick, Told } from '../core/types.ts';
import { needsOf, SLATE, TASKS, tasksOf, withSlate, type Asked, type Gift, type Slate } from '../twists/tasks.ts';
import { headsAt, movedIn } from './age.ts';
import { nameOf as habitOf, sayDoers, sayGaps, sayPast, sayTooFew, times, type Gapped } from './decided.ts';
import { liveAll, liveOne, type Wanted } from './frames.ts';
import type { Hint } from './hints.ts';
import { isEvening, sayMoved } from './odds.ts';
import { sameEve, type Begins } from './sleeper.ts';
import type { Tried } from './tried.ts';
import { add } from './watched.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayIf, sayTime } from './words.ts';

export type { Tried } from './tried.ts';

/** A night that somebody asks for, tried: what it comes to, what was in the way, and why a habit makes no difference to it. */

/**
 * The evening `of` with what is asked for in it, as the night begins that somebody sees to: with no marks on the door frame, and nothing of the slate, since what is lent is among the habits that are tried and not to be there twice. What has to be so as somebody leaves is so on
 * all the others that begin with it if it is on this one.
 */
export function withAsked(game: Game, of: Life, task: Asked, gifts: readonly Gift[]): Life {
  const place = of.pastimes[TASKS]!;
  const dusk = needsOf(game.pastimes, task).map((x) => x.of === 'evening' && soThat(x, of, game.pastimes, (p) => game.look(of, p)));
  return sameEve(of, { ...of, pastimes: { ...of.pastimes, [TASKS]: { ...place, s: { ...tasksOf(of)!, now: { ...task, taken: true, dusk }, gifts: [...gifts], marks: 0, slate: { drafts: [], struck: [] }, out: null, tally: null, was: null } } } });
}

/** One night with these habits, and what was in the way: see `tried.ts`. */
export const tryNight = (game: Game, eve: Begins, habits: readonly Habit[], seconds: Tick): Generator<void, Tried> => liveOne(game, nightKey(eve, habits, seconds), { what: 'tried', ...eve, habits, seconds });
/** What tells it from all others that begin with the same evening: where it stands among those that somebody asks for is no matter, since they are asked for in another order the next time. */
export const nightKey = ({ i, later }: Pick<Begins, 'i' | 'later'>, habits: readonly Habit[], seconds: Tick): string => `${i} ${later} ${seconds} ${livedWith(habits)}`;

/** The same evening begun in several ways, side by side where that can be done. `tell` hears of those that are over each time that one is. */
export function* tryNights(game: Game, eves: readonly Begins[], habits: readonly Habit[], seconds: Tick, tell: (over: readonly Tried[]) => void = () => {}): Generator<void, Tried[]> {
  const all: Tried[] = [];
  yield* liveAll(game, eves.map((eve, i): Wanted<'tried'> => ({ key: nightKey(eve, habits, seconds), asked: { what: 'tried', ...eve, habits, seconds }, then: (one) => { all[i] = one; tell(all.filter(Boolean)); } })));
  return all;
}

/** What a need came to, in as few letters as can be. */
export const sayCame = (need: Need, { n }: Came): string => (need.of === 'evening' || need.of === 'morning' ? (n ? 'yes' : 'no') : need.of === 'time' ? String(Math.floor(n / 10)) : String(n));

/** The first of what it is about, for a line that is only to be told from the others. */
export const aboutOf = ({ of, say }: Need): string => say.replace(of === 'time' ? /, \d+ hours .*$/ : /, .*$/, '');
/** For how long it has to be so, or how often, where that is not all of it already. */
export const limitOf = (need: Need): string => need.say.slice(aboutOf(need).length).replace(/^, /, '');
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
/** What the place itself says of a night that was none, by the number that this need came to, and by what else was told in that night. */
export type Amiss = (need: number, n: number, told: Told) => string;
/** What was in the way on the nights that were none, and whose doing it was: of the first need that was missed on most of them. */
export function inTheWay(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], amiss?: Amiss, isVain?: (hint: Hint) => boolean): Way | undefined {
  return whatDecided(game, life, needs, tried, mostMissed(needs, tried), amiss, isVain);
}
/** The same of the `i`th need, whatever became of the others. */
export function whatDecided(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], i: number, amiss?: Amiss, isVain?: (hint: Hint) => boolean): Way | undefined {
  const [need, nights] = [needs[i]!, tried.filter((x) => !x.came[i]!.ok)];
  if (nights.length === 0) return undefined;
  // They are the habits that were there on those nights, by the names that they have among each other.
  const { habits } = nights[0]!;
  const to = { game, life: { ...life, habits: [...habits] }, habits };
  const behind = nights.map((x) => x.behind[i]!);
  const [wrongs, by] = [sumOf(behind.map((x) => x.wrongs)), sumOf(behind.map((x) => x.by))];
  const perNight = (n: number) => Math.max(1, Math.round(n / nights.length));
  // It hears of the middle one of those nights: between too few and too many the average could be just what was wanted.
  const inMiddle = () => { const n = middle(nights.map((x) => x.came[i]!.n)); return { n, say: amiss?.(i, n, toldIn(nights.find((x) => x.came[i]!.n === n)!.last.story)) }; };
  const pastOf = (name: string) => sayPast(to, name.slice(0, name.indexOf('.')), name.slice(name.indexOf('.') + 1), nights, isVain);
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
          return { say: `${inMiddle().say}${who ? ` Whenever it was over, it was mostly the doing of ${habitOf(to, who[0])}.` : ''}`, by: who?.[0] };
        }
      }
      const { tale, ...said } = sayGaps(to, need as Gapped, i, tried, nights, it);
      return { ...said, past: tale && pastOf(`${tale.p}.${tale.kind}`) };
    }
    case 'hands': { const few = least(by)!; return { say: `${habitOf(to, few[0])} does the least of them, ${times(perNight(few[1]))} a night.`, by: few[0] }; }
    default: {
      const tooFew = nights.some((x) => x.came[i]!.n < (need.least ?? 0));
      const few = tooFew ? sayTooFew(to, need.of === 'deed' ? habits.filter((x) => x.on && x.dos.some((d) => `${d.p}.${d.key}` === need.name)).map((x) => x.id) : [...by.keys()], nights) : '';
      // Of what is told, and done by nobody, the place itself knows best how it went.
      if (need.of === 'tale') { const { n, say } = inMiddle(); return say === undefined ? undefined : { say: `${say}${few && n < need.least! ? ` ${few}` : ''}` }; }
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
  eves: readonly Begins[];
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
/** By how much too soon something was over that was to be so in the morning, from the least to the most: “2 to 15 minutes”. Nothing where it had not begun on one of them. */
function sayTooSoon(i: number, missed: readonly Tried[]): string {
  const all = missed.map((x) => x.watched.gaps[i]!.at(-1)!);
  if (all.some((x) => x.first)) return '';
  const [a, b] = [Math.min, Math.max].map((of) => sayTime(Math.max(MINUTE, of(...all.map((x) => x.to - x.from))))) as [string, string];
  const [n, unit] = [a.split(' ')[0]!, b.replace(/^\d+ /, '')];
  return a === b ? a : a.replace(/s$/, '').endsWith(unit.replace(/s$/, '')) ? `${n} to ${b}` : `${a} to ${b}`;
}
const MINUTE = 60;
/** What the nights that were none came to in whatever they missed most often: “Matches, twelve at most: 14 and 18.” It is what tells somebody how far they are from it. */
export function sayMissed(needs: readonly Need[], tried: readonly Tried[]): string {
  const all = needs.map((_, i) => tried.flatMap(({ came }) => (came[i]!.ok ? [] : [came[i]!])));
  const i = all.reduce((a, x, k) => (x.length > all[a]!.length ? k : a), 0);
  const [need, missed] = [needs[i]!, all[i]!];
  const soon = need.of === 'morning' && sayTooSoon(i, tried.filter(({ came }) => !came[i]!.ok));
  if (soon) return `${capital(need.say)}: gone ${soon} too soon on ${missed.length} of them.`;
  if (need.of === 'evening' || need.of === 'morning') return `${capital(need.say)}: missing on ${missed.length} of them.`;
  const n = [...new Set(missed.map((x) => Number(sayCame(need, x))))].sort((a, b) => a - b);
  return `${nameOf(need)}: ${n.length > 2 ? `between ${n[0]} and ${n.at(-1)}` : n.join(' and ')}${need.of === 'time' ? ` hours, and not ${need.least / 10}` : ''}.`;
}
/** On how many of them it was what is wanted. */
export const goodOf = (tried: readonly Tried[]): number => tried.filter((x) => isMet(x.came)).length;
/** The one answer to whether a night will do, in the same words wherever it is given: on how many of those that have been asked it does. */
export const sayDo = (tried: readonly Tried[]): string => `${goodOf(tried)} of ${tried.length} night${tried.length === 1 ? '' : 's'} would do`;
/** Something that somebody has been told of tonight is not so any more, or is better by now, on the very same nights: `why` is what has become of the habits. */
export const sayTakenBack = (called: string, needs: readonly Need[], was: readonly Tried[], now: readonly Tried[], why: string): string =>
  `${capital(called)}, tonight: ${sayDo(now)}, and not ${goodOf(was)}: ${why}.${goodOf(now) < now.length ? ` ${sayMissed(needs, now)}` : ''}`;
/** Whether tonight will do, by eight nights that begin as the evening is by now, and what the others came to. Four nights that somebody has worked at until they were right say less than others: where four of them were, the next one was as well 95 times of 100 on 36 evenings of players, and on one of those evenings 62 times. */
export function sayTonight(needs: readonly Need[], tried: readonly Tried[], head = 'Tonight'): string {
  const missed = tried.filter((x) => !isMet(x.came));
  return `${head}: ${sayDo(tried)}.${missed.length === 0 ? '' : ` ${sayMissed(needs, missed)}`}`;
}
/** What has become of an answer (`n` of so many nights) since it was given `ago`: `why` is what has become of the habits, and where they are the same it is the evening, with how many `heads` there are by now where that is another number. Where nobody knows which habits there were then nothing is said of that. */
export const sayWas = (n: number, of: number, ago: Tick, why?: string, heads = ''): string =>
  `${capital(sayTime(ago))} ago it was ${n} of ${of}${why ? `: ${why}.` : why === undefined ? '.' : `. Your habits are the same, and the evening is not.${heads && ` ${heads}`}`}`;
/** Of whatever is counted in a place there are many more by now, or fewer. */
export function sayHeads(game: Game, was: Life, now: Life): string {
  const moved = movedIn(...([was, now].map((x) => headsAt(game, x, Object.keys(now.pastimes))) as [Record<string, number>, Record<string, number>]));
  if (!moved) return '';
  const [p, key] = moved[0].split('.') as [string, string];
  const { name, fares } = game.pastimes.get(p)!;
  return sayMoved(name, fares!.counted![key]!.many, moved[1], moved[2]);
}

/** Something has to have gone wrong so many times as often as on the others, and so many times more, to be what made a night another one. */
const [TIMES, MORE] = [1.5, 2];
/** Why a night was none, held against others that began with the same evening: whether it was bad luck, and what there was more of, or else what was in the `way` of it, apart from the first. */
export function sayWhyNot(game: Game, was: Tried, others: readonly Tried[], way = ''): { say: string; more: string } {
  const good = others.filter((x) => isMet(x.came)).length;
  const say = `Of ${COUNT[others.length]} other nights from that evening ${COUNT[good]} would have been what they wanted`;
  const [most] = [...was.bad].map(([key, n]) => ({ key, n, usual: others.reduce((sum, x) => sum + (x.bad.get(key) ?? 0), 0) / others.length }))
    .filter(({ n, usual }) => n >= usual * TIMES && n - usual >= MORE).sort((a, b) => b.n - b.usual - (a.n - a.usual));
  const [p, kind] = most?.key.split(/\.(.*)/s) as [string, string] ?? [];
  const more = most ? `${capital(game.pastimes.get(p)!.tales[kind]!.many!)}: ${most.n} that night, and ${Math.round(most.usual) || 'none'} on the others.` : way;
  return { say: `${good * 2 > others.length ? `It was bad luck. ${say}` : say}.`, more };
}
