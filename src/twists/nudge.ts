import { isLeave, leaves, placeOf, titleOf, waitsLike } from '../core/habits.ts';
import type { Ctx, DoCard, Habit, Life, Option, Pastime, Tick, Twist, WhenCard } from '../core/types.ts';

/** A habit that has done something nudges the next one of its pastime, and that one looks at its cards, whatever it waits for. */
export interface Nudge {
  /** Those who have done something in the row that is going on, in order. */
  row: number[];
  /** Whoever looks at its cards just now does so because it was nudged. */
  pushed: boolean;
  /** At this moment: who has done something because of a nudge and about what, how often each has begun a row about the same thing or been nudged on purpose, and who was nudged and has not moved, with what that was about. */
  at: Tick;
  fell: string[];
  times: Record<string, number>;
  walls: Record<string, string>;
  /** Until when nobody nudges anybody in a place, after they had to sit down or were told to. */
  sit: Record<string, Tick>;
  /** For each place the last row there: who has done something in it, and who was nudged and ended it. */
  went: Record<string, { row: number[]; end: number }>;
  end: number;
  /** How often each habit has been nudged. */
  often: Record<string, number>;
  /** The longest row so far. */
  best: number;
  places: Option[];
  /** Nobody is there, and something has gone wrong meanwhile. */
  away: boolean;
  sore: boolean;
  /** Whether anybody has thought of telling them to stop it. */
  tired: boolean;
}

/** Times that one habit can be set off about the same thing within a moment, before everybody has to sit down, and for how long. */
const ROUNDS = 3;
const SITS = 300;
/** Seconds that make an absence, and seconds from beat to beat with somebody there and without. */
const ABSENCE = 900;
const BEAT = 60;
const SLOW = 600;

/** Times in one story that somebody is told of who was nudged into something, and after that one in so many, so that a long absence is not told by its first hour. */
const TOLD = 9;
const ONE_IN = 16;

/** By which it is remembered that a habit has done something about this. Most of the time it is about nobody. */
const meOf = (id: number, about: string): string => (about === '' ? (plain[id] ??= `${id} `) : `${id} ${about}`);
const plain: string[] = [];

/** Written out, as below, for the two or three there are. */
function has<T>(list: readonly T[], x: T): boolean {
  for (let i = 0; i < list.length; i++) if (list[i] === x) return true;
  return false;
}
function onlyLeaves(cards: readonly DoCard[]): boolean {
  for (const c of cards) if (!isLeave(c)) return false;
  return true;
}
/** The list with this one after the others. Written out for the few there mostly are, since a list that grows makes room for sixteen more. */
const withOne = <T>(list: readonly T[], x: T): T[] => (list.length === 0 ? [x] : list.length === 1 ? [list[0]!, x] : list.length === 2 ? [list[0]!, list[1]!, x] : [...list, x]);

const called = (h: Readonly<Habit>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
/** What the one with this number is called, or this one when it has gone. */
const nameOf = (id: number, h: Readonly<Habit>, ctx: Ctx) => called(ctx.mind!.life.habits.find((x) => x.id === id) ?? h, ctx);
const didAlready = (s: Nudge, life: Life, when: WhenCard, about: string) => life.habits.some((h) => waitsLike(h, { when }) && s.fell.includes(meOf(h.id, about)));
/** Whether a habit stands in the row of a place that is open: it is awake, and at home. */
const stands = (life: Life, x: Readonly<Habit>, p: string) => x.on && placeOf(x) === p && (x.when.p === p || !!life.pastimes[x.when.p]);
/** Whether a card of it says that it nudges nobody. */
export function keeps({ dos }: Pick<Habit, 'dos'>): boolean {
  for (const c of dos) if (c.key === 'stay' && c.p === 'nudge') return true;
  return false;
}
/** Where a habit belongs, and those after it that belong there as well, awake or not. */
interface Row { h: Readonly<Habit>; p: string; after: readonly Habit[] }
/** That of each habit by its number, for the list that was last asked about: it is asked a hundred thousand times in a month, and what a habit does never changes. `waits` are those that wait for a nudge, awake or not. Whoever changes which habits there are puts another list there or makes it longer. */
let rows: { habits: readonly Habit[]; among: number; of: (Row | undefined)[]; waits: readonly Habit[] } = { habits: [], among: 0, of: [], waits: [] };
function rowsOf({ habits }: Life): typeof rows {
  if (rows.habits !== habits || rows.among !== habits.length) rows = { habits, among: habits.length, of: [], waits: habits.filter((h) => h.when.p === 'nudge') };
  return rows;
}
function rowOf(life: Life, h: Readonly<Habit>): Row {
  const { of } = rowsOf(life);
  const known = of[h.id];
  return known?.h === h ? known : (of[h.id] = rowIn(life.habits, h));
}
function rowIn(habits: readonly Habit[], h: Readonly<Habit>): Row {
  const p = placeOf(h);
  const at = habits.findIndex((x) => x.id === h.id);
  return { h, p, after: at < 0 || keeps(h) || leaves(h) ? [] : habits.slice(at + 1).filter((x) => placeOf(x) === p) };
}
/** Whom a habit nudges when it has done something. Whoever leaves something be has settled it, and has nothing to pass on. */
export const nextTo = (life: Life, h: Readonly<Habit>): Habit | undefined => {
  const { p, after } = rowOf(life, h);
  if (after.length === 0 || !life.pastimes[p]) return undefined;
  for (const x of after) if (x.on && (x.when.p === p || life.pastimes[x.when.p])) return x;
  return undefined;
};

/** Everything that a row has anybody meet, and the words of the life in which all of it was met when that was last asked. Nothing is ever forgotten, so there is nothing more to meet in that one. Whatever else is met behind `allMet` has to be named here. */
const WORDS = ['deed:nudge.stay', 'rule:nudge.nudged', 'deed:nudge.poke', 'rule:nudge.wall', 'signal:nudge.wall'];
let met: Life['firsts'] | undefined;
function allMet({ firsts }: Life): boolean {
  if (met === firsts) return true;
  if (!WORDS.every((x) => x in firsts)) return false;
  met = firsts;
  return true;
}

/** Whether they are sitting down in the place of a habit, so that nobody there nudges anybody. */
export const sitting = (life: Life, h: Readonly<Habit>): boolean => life.now < ((life.pastimes.nudge?.s as Nudge | undefined)?.sit[placeOf(h)] ?? 0);

/** How often a habit has been nudged, and what became of the last row of its place when it came to this one. */
export function nudgedSo(life: Life, h: Readonly<Habit>): { often: number; last?: 'moved' | 'ended' } | undefined {
  const s = life.pastimes.nudge?.s as Nudge | undefined;
  if (!s) return undefined;
  const { row, end } = s.went[placeOf(h)] ?? { row: [], end: 0 };
  const last = end === h.id ? 'ended' : row.length > 1 && row.includes(h.id) ? 'moved' : undefined;
  return { often: s.often[h.id] ?? 0, ...(last && { last }) };
}

export const nudge: Twist<Nudge> = {
  id: 'nudge', no: -6, name: 'Elbows', v: 1, apart: 'turns',
  rule: 'A habit that has done something nudges the one below it, and that one does its own thing as well.',

  begin: () => ({ row: [], pushed: false, at: -1, fell: [], times: {}, walls: {}, sit: {}, went: {}, end: 0, often: {}, best: 2, places: [], away: false, sore: false, tired: false }),

  may(s, h, ctx) {
    if (s.at !== ctx.now) return true;
    // It has done it already, a moment ago, because it was nudged.
    const me = meOf(h.id, ctx.subject);
    if (has(s.fell, me)) return false;
    if ((s.times[me] ?? 0) < ROUNDS) return true;
    if (sits(s, placeOf(h), ctx)) return false;
    s.sit[placeOf(h)] = ctx.now + SITS;
    s.sore = true;
    ctx.tell('dance', ctx.first('failure', 'dance') ? 12 : 6, { who: called(h, ctx) }, h.id);
    return false;
  },

  did(s, { h, cards, good }, ctx) {
    if (!h || onlyLeaves(cards)) return;
    const { life } = ctx.mind!;
    today(s, ctx);
    // Of an empty list nothing is asked: whatever is not there takes many times longer to look for.
    const by = s.row.length > 0 ? s.row[s.row.length - 1] : undefined;
    const { p } = rowOf(life, h);
    if (by !== undefined) {
      s.fell = withOne(s.fell, meOf(h.id, ctx.subject));
      const all = allMet(life);
      if (!all) ctx.first('deed', 'stay');
      if (!all && ctx.first('rule', 'nudged')) ctx.tell('first', 12, { who: nameOf(by, h, ctx), next: called(h, ctx) });
      else if (!good && cards.length === h.dos.length && ctx.mind!.pastimes.get(p)!.no > 0 && ((life.story.counts['nudge.pushed'] ?? 0) < TOLD || ctx.roll(h.id, ONE_IN) === 0)) {
        s.sore = true;
        ctx.first('failure', 'pushed');
        ctx.tell('pushed', 5, { who: called(h, ctx), by: nameOf(by, h, ctx) }, h.id);
      }
    }
    if (by === undefined) s.end = 0;
    s.row = withOne(s.row, h.id);
    const next = nextTo(life, h);
    if (next && !has(s.row, next.id) && !sits(s, p, ctx)) push(s, next, ctx.subject, ctx);
    if (by !== undefined) return;
    const n = s.row.length;
    // Only who sets somebody off can be set off by what came of it.
    if (n > 1 && !s.pushed) counted(s, meOf(h.id, ctx.subject));
    const went = s.went[p];
    if (went) {
      went.row = s.row;
      went.end = s.end;
    } else s.went[p] = { row: s.row, end: s.end };
    s.row = [];
    if (n > s.best) {
      s.best = n;
      ctx.first('rule', `row-${n}`);
      ctx.tell('row', 9, { n });
    }
  },

  // Whoever was nudged into it a moment ago has done it already.
  unanswered: (s, when, about, ctx) => s.at === ctx.now && s.fell.length > 0 && didAlready(s, ctx.mind!.life, when, about),

  beat(s, ctx) {
    for (const id of Object.keys(s.often)) {
      const gone = Number(id);
      if (!ctx.mind!.life.habits.some((h) => h.id === gone)) delete s.often[id];
    }
    const away = ctx.now - ctx.here > ABSENCE;
    if (away && !s.away) s.sore = false;
    // Whoever comes back to what they have made of it may have had enough.
    if (!away && s.away && s.sore && !s.tired) {
      s.tired = true;
      openPlaces(s, ctx);
      ctx.first('deed', 'calm');
      ctx.tell('sore', 12);
    }
    s.away = away;
    return away ? SLOW : BEAT;
  },

  signals: { wall: { say: 'a nudged habit has not moved', quiet: true } },
  senses: {
    by: {
      say: 'what has set it off', read: (s) => (s.pushed ? 'nudge' : 'own'),
      show: (v) => (v === 'nudge' ? 'a nudge' : 'what it waits for'),
      options: () => [{ value: 'own', say: 'what it waits for' }, { value: 'nudge', say: 'a nudge' }],
    },
  },
  deeds: {
    stay: {
      say: 'nudge nobody', aside: true, light: true, can: (_, __, ctx) => ctx.habit > 0, act: () => true,
      because: () => 'only a habit has an elbow to keep still',
    },
    calm: {
      say: 'have {where} keep their elbows in', chore: 'having them keep their elbows in', light: true,
      slots: [{ name: 'where', options: (s) => s.places.map(({ value, say }) => ({ value, say: say.replace('the first', 'those') })) }],
      called: ({ where = '' }) => `have the ${where.slice(1).charAt(0).toUpperCase()}${where.slice(2)} keep its elbows in`,
      can: (s, { where = '' }, ctx) => s.tired && !sits(s, where.slice(1), ctx) && !!whomOf(s, where, ctx),
      because: (s, { where = '' }, ctx) => (sits(s, where.slice(1), ctx) ? 'they were sitting down already' : 'nobody was awake there'),
      act(s, { where = '' }, ctx) {
        s.sit[where.slice(1)] = ctx.now + SITS;
        if (ctx.first('rule', 'calm')) ctx.tell('calm', 8);
        return true;
      },
    },
    poke: {
      say: 'nudge {whom}', chore: 'nudging', answers: 'wall', light: true,
      called: ({ whom = '' }) => (whom === '@after' ? 'nudge the one after it' : `nudge the first of the ${whom.slice(1).charAt(0).toUpperCase()}${whom.slice(2)}`),
      slots: [{
        name: 'whom',
        options: (s, forHabit) => (forHabit ? [{ value: '@after', say: 'the one after it' }, ...s.places] : []),
      }],
      can: (s, { whom = '' }, ctx) => !!whomOf(s, whom, ctx),
      because: (s, { whom = '' }, ctx) => (whom !== '@after' ? 'nobody was awake there' : s.at === ctx.now && ctx.subject in s.walls ? 'there was nobody after it' : 'it was not about a habit that had been nudged'),
      act(s, { whom = '' }, ctx) {
        const h = whomOf(s, whom, ctx)!;
        const about = whom === '@after' ? s.walls[ctx.subject]! : ctx.subject;
        today(s, ctx);
        if (counted(s, meOf(h.id, about)) > ROUNDS) return false;
        const { row } = s;
        s.row = [];
        const did = push(s, h, about, ctx);
        s.row = row;
        if (ctx.habit === 0 && ctx.first('rule', 'hand')) ctx.tell(did ? 'hand' : 'handwall', 8, { who: called(h, ctx) });
        return did;
      },
    },
  },
  tales: {
    first: { say: [(d) => `“${d.who}” has done it, and has nudged “${d.next}” with its elbow. “${d.next}” has done its own thing as well. Nothing had asked it to.`] },
    pushed: { bad: true, say: [
      (d) => `“${d.who}” was nudged by “${d.by}”, and has done it. It would have been better not to.`,
      (d) => `“${d.by}” nudged, and “${d.who}” did what it always does. It says that nobody told it what for.`,
    ] },
    row: { say: [(d) => `One of them did something and nudged the next, and that one the next. It has gone through ${d.n} of them, like a cough.`] },
    wall: { say: [(d) => `“${d.who}” was nudged. It has looked at its cards, and has stayed where it was. Nobody behind it has noticed a thing.`] },
    dance: { bad: true, many: 'times that all of them had to sit down', say: [
      (d) => `“${d.who}” has set off all the others, and what they did has set off “${d.who}”. They have been round three times without anybody drawing breath, and have had to sit down.`,
      (d) => `Three times round again, beginning with “${d.who}”. They are sitting along the wall, and nobody is nudging anybody.`,
    ] },
    sore: { say: [() => 'They have been at it for the whole time that you were gone, and each of them says that it was the one above. They would keep their elbows in for a while, if somebody told them to.'] },
    calm: { say: [() => 'They have their hands in their laps, and are looking straight ahead. It will hold for about five minutes.'] },
    hand: { say: [(d) => `You gave “${d.who}” a nudge. It did it at once, and looked round to see who that was.`] },
    handwall: { say: [(d) => `You gave “${d.who}” a nudge. It has read you its cards.`] },
  },
};

const sits = (s: Nudge, p: string, ctx: Ctx) => ctx.now < (s.sit[p] ?? 0);

function today(s: Nudge, ctx: Ctx) {
  if (s.at === ctx.now) return;
  s.at = ctx.now;
  if (s.fell.length > 0) s.fell = [];
  for (const _ in s.times) {
    s.times = {};
    break;
  }
  for (const _ in s.walls) {
    s.walls = {};
    break;
  }
}

/** Counts once more, and says how often it has been at this moment. */
const counted = (s: Nudge, me: string): number => (s.times[me] = (s.times[me] ?? 0) + 1);

function openPlaces(s: Nudge, ctx: Ctx) {
  const { life, pastimes } = ctx.mind!;
  // They open one after the other, so that the next one says whether any is missing.
  if (s.places.length === 0 || (s.places.length < life.deal.length && life.pastimes[life.deal[s.places.length]!])) s.places = placesIn(life, pastimes);
}
const placesIn = (life: Life, pastimes: ReadonlyMap<string, Pastime>): Option[] =>
  life.deal.filter((id) => life.pastimes[id]).map((id) => ({ value: `@${id}`, say: `the first of the ${pastimes.get(id)!.name}` }));

/** Whoever does nothing about it stops whatever is going on there. */
function push(s: Nudge, h: Habit, about: string, ctx: Ctx): boolean {
  const often = s.often[h.id];
  s.often[h.id] = (often ?? 0) + 1;
  const was = s.pushed;
  s.pushed = true;
  if (often === undefined) ctx.first('sense', 'by');
  const did = ctx.mind!.ask(h.id, about);
  s.pushed = was;
  if (did) return true;
  s.end = h.id;
  const { life } = ctx.mind!;
  const all = allMet(life);
  // Of one that did not move nobody has heard before one did.
  if (!all && !('rule:nudge.nudged' in life.firsts)) return false;
  openPlaces(s, ctx);
  if (!all) {
    // A hand does it where the habits are, and is not asked to.
    ctx.first('deed', 'poke');
    if (ctx.first('rule', 'wall')) ctx.tell('wall', 9, { who: called(h, ctx) });
  }
  // Every row ends like this, and most of the time nobody waits for it.
  if ((all || 'signal:nudge.wall' in life.firsts) && !isAwaited(life)) return false;
  s.walls[`h${h.id}`] = about;
  ctx.signal('wall', `h${h.id}`);
  return false;
}

/** Whether any habit waits for something that is only so because habits nudge each other. */
const isAwaited = (life: Life): boolean => rowsOf(life).waits.some((h) => h.on);

function whomOf(s: Nudge, whom: string, ctx: Ctx): Habit | undefined {
  const { life } = ctx.mind!;
  if (whom !== '@after') return whom.startsWith('h') ? life.habits.find((h) => h.on && `h${h.id}` === whom) : life.pastimes[whom.slice(1)] && life.habits.find((h) => stands(life, h, whom.slice(1)));
  const wall = s.at === ctx.now && ctx.subject in s.walls && life.habits.find((h) => `h${h.id}` === ctx.subject);
  return wall ? nextTo(life, wall) : undefined;
}
