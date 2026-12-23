import { titleOf, waitsLike } from '../core/habits.ts';
import type { Ctx, Habit, Life, Option, Tick, Twist, WhenCard } from '../core/types.ts';

interface Lost {
  p: string;
  key: string;
  about: string;
  asked: number[];
  /** It has been seen to, or it was never lost. */
  over: boolean;
}

/** Of all the habits that wait for the same thing only one is asked each time, and the next time the one after it. */
export interface Turns {
  /** By signal, whose turn it was last. */
  last: Record<string, number>;
  /** What is being answered: whose turn it is was settled when the first of them was asked. */
  now: string;
  /** By signal, how many turns running have come to something. */
  good: Record<string, number>;
  /** Turns that came to nothing at this moment, or were passed on: what they were about, where, and who has been asked. */
  at: Tick;
  spoilt: Lost[];
  /** How many have come to nothing so far, and how many of them each habit had. */
  n: number;
  had: Record<string, number>;
  places: Option[];
}

/** Turns that come to nothing before somebody asks for one of them. */
const ASKS = 6;

const keyOf = ({ p, key }: WhenCard) => `${p}.${key}`;
const same = (a: Readonly<Habit>, b: Readonly<Habit>) => JSON.stringify([a.ifs, a.dos]) === JSON.stringify([b.ifs, b.dos]);
const called = (h: Readonly<Habit>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
/** Everybody who waits for the same thing, in the order in which they are asked. */
const queue = (life: Pick<Life, 'habits'>, when: WhenCard) => life.habits.filter((h) => h.on && waitsLike(h, { when }));

/** Whether nobody else waits for the same thing. Asked at every call, and most of the time it is so. */
const alone = (life: Life, h: Readonly<Habit>) => !life.habits.some((x) => x !== h && x.on && waitsLike(x, h));

/** The one after whoever was last. One that has gone since, or rests, has left its place to the first. */
const after = (all: readonly Habit[], id: number | undefined) => all[(all.findIndex((h) => h.id === id) + 1) % all.length];

/** Whose turn it will be, among those of these habits who wait for the same thing as this one, itself included. */
export const turnOf = (life: Life, h: Pick<Habit, 'when'>, habits: readonly Habit[] = life.habits): Habit | undefined => {
  const s = life.pastimes.turns?.s as Turns | undefined;
  return s && after(queue({ habits: [...habits] }, h.when), s.last[keyOf(h.when)]);
};

/** How many of its turns came to nothing. */
export const wasted = (life: Life, h: Readonly<Habit>): number => (life.pastimes.turns?.s as Turns | undefined)?.had[h.id] ?? 0;

export const turns: Twist<Turns> = {
  id: 'turns', no: -7, name: 'Turns', v: 1, single: true,
  rule: 'Habits that wait for the same thing take turns.',

  begin: () => ({ last: {}, now: '', good: {}, at: -1, spoilt: [], n: 0, had: {}, places: [] }),

  may(s, h, ctx) {
    if (alone(ctx.mind!.life, h)) return true;
    const all = queue(ctx.mind!.life, h.when);
    const key = keyOf(h.when);
    const now = `${ctx.now} ${key} ${ctx.subject}`;
    if (s.now !== now) [s.now, s.last[key]] = [now, after(all, s.last[key])!.id];
    // One that was given the turn a moment ago has had it.
    if (s.last[key] === h.id) return !today(s, ctx).some((x) => keyOf(x) === key && x.about === ctx.subject && x.asked.includes(h.id));
    if (ctx.first('rule', 'turn')) ctx.tell('first', 12, { who: called(h, ctx), by: called(all.find((x) => x.id === s.last[key]) ?? h, ctx) });
    return false;
  },

  did(s, { h }, ctx) {
    if (!h) return;
    if (h.when.p === 'turns') {
      const it = lost(s, ctx);
      if (it) it.over = true;
    }
    // Whoever was asked for another reason has not had its turn.
    if (alone(ctx.mind!.life, h) || s.now !== `${ctx.now} ${keyOf(h.when)} ${ctx.subject}` || s.last[keyOf(h.when)] !== h.id) return;
    const all = queue(ctx.mind!.life, h.when);
    const n = (s.good[keyOf(h.when)] = (s.good[keyOf(h.when)] ?? 0) + 1);
    if (all.length > 2 && !('rule:turns.twin' in ctx.mind!.life.firsts) && all.some((x) => x !== h && same(x, h)) && ctx.first('rule', 'twin')) ctx.tell('twin', 9, { who: called(h, ctx) });
    if (all.length > 2 && n >= all.length && ctx.first('rule', 'round')) ctx.tell('round', 9, { n: all.length });
  },

  unanswered(s, { p, key }, about, ctx) {
    const { life, pastimes } = ctx.mind!;
    if (p === 'turns') {
      const it = lost(s, ctx, about);
      if (it) lose(it, ctx);
      return false;
    }
    const all = queue(life, { p, key });
    if (all.length < 2) return false;
    s.good[`${p}.${key}`] = 0;
    const whose = all.find((h) => h.id === s.last[`${p}.${key}`]);
    // Where somebody sees to such turns, it is told of and counted once they have not.
    const seen = life.habits.some((h) => h.on && h.when.p === 'turns');
    const it = { p, key, about, asked: whose ? [whose.id] : [], over: !seen };
    today(s, ctx).push(it);
    s.n += 1;
    if (whose) s.had[whose.id] = (s.had[whose.id] ?? 0) + 1;
    if (!seen) complain(it, ctx);
    if (s.n >= ASKS && ctx.first('rule', 'asks')) {
      ctx.first('deed', 'pass');
      ctx.tell('asks', 11, { who: called(after(all, whose?.id)!, ctx) });
    }
    const open = life.deal.filter((id) => life.pastimes[id]);
    if (open.length !== s.places.length) s.places = open.map((id) => ({ value: id, say: `the ${pastimes.get(id)!.name}` }));
    ctx.first('sense', 'where');
    ctx.signal('spoilt', about);
    return seen;
  },

  beat(s, ctx) {
    for (const id of Object.keys(s.had)) if (!ctx.mind!.life.habits.some((h) => h.id === Number(id))) delete s.had[id];
    return 3600;
  },

  signals: { spoilt: { say: 'a turn has come to nothing anywhere' } },
  senses: {
    where: {
      say: 'where the lost turn was', read: (s, ctx) => lost(s, ctx)?.p ?? '',
      show: (v) => `the ${String(v).charAt(0).toUpperCase()}${String(v).slice(1)}`, options: (s) => s.places,
    },
  },
  deeds: {
    pass: {
      say: 'let the next one have it', answers: 'spoilt', light: true,
      can: (s, _, ctx) => s.n >= ASKS && !!heir(s, ctx),
      because: (s, _, ctx) => (lost(s, ctx) ? 'everybody who waits for the same thing had been asked' : 'it was not its turn'),
      act(s, _, ctx) {
        const it = lost(s, ctx)!;
        // Whoever is asked now and passes it on as well goes on from there.
        if (!today(s, ctx).includes(it)) s.spoilt.push(it);
        for (let next = heir(s, ctx); next; next = heir(s, ctx)) {
          it.asked.push(next.id);
          s.last[`${it.p}.${it.key}`] = next.id;
          if (!ctx.mind!.ask(next.id, it.about)) continue;
          if (ctx.first('rule', 'passed')) ctx.tell('passed', 9, { who: called(next, ctx) });
          return true;
        }
        // Whoever only passes on what it has had itself has lost nothing.
        if (it.over) return true;
        lose(it, ctx);
        return false;
      },
    },
  },
  tales: {
    first: { say: [(d) => `“${d.who}” and “${d.by}” wait for the same thing. “${d.by}” has just had its turn at it, and “${d.who}” has looked on. They have agreed on this among themselves.`] },
    spoilt: { bad: true, many: 'turns that came to nothing', say: [
      (d) => `It was the turn of “${d.who}”, which could do nothing about it. The others looked at the ceiling.`,
      (d) => `“${d.who}” had its turn, and has let it go by. Nobody else said a word. It was not theirs.`,
    ] },
    twin: { say: [(d) => `There are two of “${d.who}”, and each of them has its turn. Nobody else gets as many. The others have begun to count.`] },
    round: { say: [(d) => `All ${d.n} of them have had their turn, one after the other, and each has found something to do. They have drawn up a list.`] },
    asks: { say: [(d) => `“${d.who}” would like to know whether it could have a turn that somebody else has no use for. It is only asking.`] },
    passed: { say: [(d) => `“${d.who}” has been given somebody else's turn, and has made something of it.`] },
  },
};

/** The turn that has come to nothing and is being answered, or the one that this habit has and may not want. */
function lost(s: Turns, ctx: Ctx, about = ctx.subject): Lost | undefined {
  const h = ctx.habit > 0 ? ctx.mind!.life.habits.find((x) => x.id === ctx.habit) : undefined;
  const all = s.at === ctx.now ? s.spoilt.filter((x) => x.about === about) : [];
  if (!h || h.when.p === 'turns') return all.find((x) => !x.over);
  const { p, key } = h.when;
  const mine = s.now === `${ctx.now} ${p}.${key} ${about}` && s.last[`${p}.${key}`] === h.id;
  return all.find((x) => x.p === p && x.key === key) ?? (mine ? { p, key, about, asked: [h.id], over: true } : undefined);
}

function today(s: Turns, ctx: Ctx): Lost[] {
  if (s.at !== ctx.now) [s.at, s.spoilt] = [ctx.now, []];
  return s.spoilt;
}

/** Nobody has seen to it, and it goes among what was left unanswered after all. */
function lose(it: Lost, ctx: Ctx) {
  it.over = true;
  const { life } = ctx.mind!;
  const { unanswered } = life.story;
  life.story = { ...life.story, unanswered: { ...unanswered, [`${it.p}.${it.key}`]: (unanswered[`${it.p}.${it.key}`] ?? 0) + 1 } };
  complain(it, ctx);
}

function complain({ asked }: Lost, ctx: Ctx) {
  const whose = ctx.mind!.life.habits.find((h) => h.id === asked[0]);
  const first = ctx.first('failure', 'spoilt');
  if (whose) ctx.tell('spoilt', first ? 12 : 4, { who: called(whose, ctx) }, whose.id);
}

/** Who could have it instead: the next of them who has not been asked. */
function heir(s: Turns, ctx: Ctx): Habit | undefined {
  const it = lost(s, ctx);
  if (!it) return undefined;
  const all = queue(ctx.mind!.life, it);
  const next = after(all, it.asked.at(-1));
  return next && !it.asked.includes(next.id) ? next : undefined;
}
