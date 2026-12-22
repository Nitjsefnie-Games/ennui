import type { Ctx, Option, Pastime } from '../../core/types.ts';
import { blame, finger, holds, ideas, LATEST, NAIL, plainly, planOf, STEP, type Blame, type Card, type Finger, type Hour } from './hour.ts';

export interface Understudy {
  /** The hour that is being looked at, and the habits it is lived with. */
  hour: Hour;
  wall: Card[];
  /** Cards that were not there an hour ago. */
  fresh: Finger[];
  /** What is going to be sent, and has been. Nothing can come twice running: they would be waiting for it. */
  last: string;
  /** What was done to this hour, and what came of it. */
  sent: { what: string; at: number; finger: Finger; gave: Blame[]; end: 'right' | 'wrong' | 'none' } | null;
  /** The wall as it will be in the next hour, once they have thought of something. */
  next: Card[] | null;
  /** How many ways of mending it they have tried. */
  tried: number;
  /** How it was mended. */
  how: 'taken' | 'mended' | 'given up' | '';
  hours: number;
  mine: number;
  theirs: number;
}

export const THINGS = ['gale', 'blow', 'tallow'] as const;
export const SAY: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody who blows it out', tallow: 'far too much tallow' };

/** What anybody would write, for whoever has not. */
const ANYBODY = ([['draught', 'shield'], ['smoke', 'trim'], ['low', 'feed'], ['dark', 'light']] as const)
  .map(([key, does]) => ({ name: '', when: { p: 'ember', key }, ifs: [], dos: [{ p: 'ember', key: does, args: {} }] }));

const hourOf = (ctx: Ctx, n: number): Hour => ({ seed: 1 + ctx.roll(1, 100_000), age: [300, 1500, 2700, 900][n % 4]! });

/** Ways that are tried in one beat. */
const WAYS = 25;

/** They sit up over the hour that went wrong, and try one card after another until one holds. */
function mend(s: Understudy, ctx: Ctx) {
  const { sent, wall, hour } = s;
  if (!sent || s.next) return;
  const beside = ctx.beside!;
  const done = (next: Card[], how: Understudy['how']) => {
    s.next = next;
    s.how = how;
  };
  const [first] = sent.gave;
  if (!first) return done(wall, '');
  const named = sent.end === 'right' ? sent.finger : first.finger;
  const [id, card] = (named === NAIL ? first.finger : named).split('.').map(Number) as [number, number];
  const h = wall.find((x) => x.id === id);
  if (sent.end === 'right' && h && card > 0) return done(wall.map((x) => (x === h ? { ...h, ifs: h.ifs.filter((_, i) => i !== card - 1) } : x)), 'taken');
  const plan = planOf(hour, wall);
  const without = beside.live(plan)!;
  // A nail is for what nobody minds: whoever is there gets a twin that does.
  const id2 = Math.max(...wall.map((x) => x.id)) + 1;
  const ways: Card[][] = h
    ? beside.variants(plan, h).filter((v) => (card > 0 ? v.card === card : true)).map((v) => wall.map((x) => (x === h ? { ...v.draft, id } : x)))
    : wall.map((x) => [...wall, { ...x, id: id2, ifs: [], when: { p: 'ember', key: first.key! } }]);
  // They begin somewhere, and not always at the same place.
  const start = (s.hours * 37) % ways.length;
  const till = Math.min(ways.length, s.tried + WAYS);
  for (; s.tried < till; s.tried++) {
    const next = ways[(start + s.tried) % ways.length]!;
    if (holds(without, beside.live(planOf(hour, next, [sent]))!)) return done(next, 'mended');
  }
  if (s.tried >= ways.length) done(wall, 'given up');
}

/** The hour goes by, and they have had an idea in it. */
function onward(s: Understudy, ctx: Ctx) {
  const was = new Set(s.wall.map((x) => JSON.stringify(x)));
  if (s.sent) s.last = s.sent.what;
  s.wall = s.next!;
  if (s.wall.reduce((n, x) => n + x.ifs.length, 0) < 5) s.wall = ideas(ctx.beside!, s.hour, s.wall, ctx.roll) ?? s.wall;
  s.fresh = s.wall.filter((x) => !was.has(JSON.stringify(x))).map((x) => finger(x.id, x.ifs.length));
  Object.assign(s, { sent: null, next: null, tried: 0, how: '', hours: s.hours + 1 });
  s.hour = hourOf(ctx, s.hours);
}

const times: readonly Option[] = Array.from({ length: LATEST / STEP }, (_, i) => ({ value: String((i + 1) * STEP), say: `${Math.floor(((i + 1) * STEP) / 60)}:${String(((i + 1) * STEP) % 60).padStart(2, '0')}` }));
const fingers = (s: Understudy): Finger[] => [...s.wall.flatMap((x) => [0, ...x.ifs.map((_, i) => i + 1)].map((c) => finger(x.id, c))), NAIL];

export const understudy: Pastime<Understudy> = {
  id: 'understudy', no: 8, name: 'Understudy', v: 1, later: true, asks: true,
  begin(ctx) {
    ctx.tell('begin', 9);
    const own = ctx.before.filter((h) => h.when.p === 'ember' && h.dos.every((d) => d.p === 'ember'));
    let wall = plainly(own.length < 3 ? ANYBODY : own);
    const s: Understudy = { hour: hourOf(ctx, 0), wall, fresh: [], last: '', sent: null, next: null, tried: 0, how: '', hours: 0, mine: 0, theirs: 0 };
    // Two of the cards are theirs from the first.
    for (let i = 0; i < 2; i++) wall = ideas(ctx.beside!, { ...s.hour, seed: s.hour.seed + 1 + i }, wall, (salt, n) => ctx.roll(salt + 1000 * i, n)) ?? wall;
    s.fresh = wall.filter((x, i) => x.ifs.length > s.wall[i]!.ifs.length).map((x) => finger(x.id, x.ifs.length));
    s.wall = wall;
    return s;
  },
  beat(s, ctx) {
    if (ctx.now - ctx.here > 60) return 60;
    mend(s, ctx);
    return 1;
  },
  signals: {},
  senses: {},
  deeds: {
    send: {
      say: 'send {what} at {at}, with a finger on {card}', chore: 'calling next door', handOnly: true, light: true,
      slots: [
        { name: 'what', options: () => THINGS.map((value) => ({ value, say: SAY[value]! })) },
        { name: 'at', options: () => times },
        { name: 'card', options: (s) => fingers(s).map((value) => ({ value, say: value })) },
      ],
      can: (s, { what, at, card }) => !s.sent && what !== s.last && !!what && !!at && !!card,
      act(s, args, ctx) {
        const [what, at, on] = [args.what!, Number(args.at), args.card!];
        const beside = ctx.beside!;
        const without = beside.live(planOf(s.hour, s.wall))!;
        const gave = blame(without, beside.live(planOf(s.hour, s.wall, [{ what, at }]))!, at, s.wall);
        const end = gave.length === 0 ? 'none' : gave.some((b) => b.finger === on) ? 'right' : 'wrong';
        s.sent = { what, at, finger: on, gave, end };
        if (end === 'right') s.mine += 1;
        if (end === 'wrong') s.theirs += 1;
        ctx.tell(end, 8);
        return end === 'right';
      },
    },
    on: {
      say: 'go back the next evening', handOnly: true, light: true,
      can: (s) => !!s.sent && !!s.next,
      act: (s, _, ctx) => (onward(s, ctx), true),
    },
  },
  tales: {
    begin: { say: [() => 'Somebody has moved in next door. They have your candle. They have your habits, too, on cards along the wall, in your handwriting.'] },
    right: { say: [() => 'It was that one. They take it off the wall and push it under your door.'] },
    wrong: { say: [() => 'It was another one. They have noticed as well, and will not need to be told.'] },
    none: { say: [() => 'The house next door shrugs.'] },
  },
};
