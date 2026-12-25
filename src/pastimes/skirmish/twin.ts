import type { Ctx, DeedSpec } from '../../core/types.ts';
import { DEEP, MIDDLE, WIDE, type Act, type Order } from './fight.ts';
import { folkIn } from './keeps.ts';
import type { Foe, Skirmish, Spot } from './rules.ts';

/**
 * The band that only comes to whoever has put the other light out before, in another life: they stand as the player's own
 * people did. In a second life it is the way that was last of use, a visit late. In a third it is the way they stand now,
 * and every change is made on both sides at once.
 */
export interface Twin {
  cast: 'late' | 'now';
  /** How often they have come. */
  part: number;
  /** The first raid in which they may come again, and how many seconds of company there have to have been by then. */
  next: number;
  time: number;
  /** They have run out of what there was to copy, and want to be told something. */
  asks: boolean;
  told: '' | 'more' | 'done';
}
export const twin = (again: number): Twin => ({ cast: again % 2 === 1 ? 'late' : 'now', part: 0, next: 2, time: 40, asks: false, told: '' });
/** Visits in the story, and raids from one to the next. */
export const VISITS = 3;
const REST = 2;
const GAP = 150;
/** One against one is no question, so the first time they wait for two of ours, though not for longer than this. */
const ALONE = 240;

/** Whoever comes to put a candle out does not wait beside it. */
const goes = (act: Act): Act => (act === 'wait' || act === 'back' ? 'step' : act);
const onward = (o: Order): Order => ({
  ...o, do: goes(o.do), else: ['hold', 'lie', 'help'].includes(o.else) ? 'step' : goes(o.else), ...(o.do2 && { do2: goes(o.do2) }),
});
const TURNED: Partial<Record<Act, Act>> = { left: 'right', right: 'left' };
const other = (act: Act): Act => TURNED[act] ?? act;
/** The other way round: what was on the left is on the right. */
export const flipped = <T extends { x: number; order: Order }>(line: readonly T[]): T[] => line.map((p) => ({
  ...p, x: WIDE - 1 - p.x, order: { ...p.order, do: other(p.order.do), else: other(p.order.else), ...(p.order.do2 && { do2: other(p.order.do2) }) },
}));

/** A line-up of ours on the other side of the cloth. Two or fewer are always seen in a mirror. Of more, the first time as well, the second there is one more of them, and the third it is both. */
export function turned(line: readonly Spot[], part: number): Foe[] {
  const all = line.filter((p) => p.on).map((p): Foe => ({ x: p.x, y: DEEP - 1 - p.y, order: onward(p.order), read: true }));
  // As they are and as many as they are they would be sent home by whoever stood still: ours go first.
  const more = part % VISITS !== 1 && all.length > 2;
  const foes = more && part % VISITS === 2 ? all : flipped(all);
  if (!more) return foes;
  const c = [MIDDLE, 1, 3, 0, 4, WIDE + 1, WIDE + 3].find((k) => !foes.some((f) => f.y * WIDE + f.x === k));
  return c === undefined ? foes : [...foes, { x: c % WIDE, y: Math.floor(c / WIDE), order: { if: 'before', do: 'shove', else: 'step' }, read: true }];
}

/** Whether it is their turn. They come when there is something to copy. */
export function due(s: Skirmish, ctx: Ctx): boolean {
  if (ctx.again === 0) return false;
  const t = (s.twin ??= twin(ctx.again));
  const line = t.cast === 'now' ? s.line : s.nights.length > 0 ? s.nights.reduce((a, b) => (b.used >= a.used ? b : a)).line : [];
  const two = folkIn(s.people, line).filter((p) => p.on).length > 1;
  return t.told !== 'done' && !t.asks && s.raids >= t.next && s.time >= t.time && s.nights.length > 0 && (two || t.part > 0 || s.time >= ALONE);
}
/** They have come, and stand as this line does. Says which part of the story that is. */
export function comes(s: Skirmish, ctx: Ctx, all: readonly Spot[]): Foe[] {
  const line = folkIn(s.people, all);
  const t = s.twin!;
  t.part += 1;
  const foes = turned(line, t.part);
  t.next = s.raids + REST;
  t.time = s.time + (t.told === '' ? GAP : 2 * GAP);
  if (t.part <= VISITS) {
    ctx.first('rule', `twin-${t.cast}-${t.part}`);
    ctx.tell(`twin-${t.cast}-${t.part}`, 13, { more: Number(foes.length > line.filter((p) => p.on).length) });
  }
  ctx.first('sense', 'like');
  return foes;
}
/** Their visit is over. After the last of the story they want something. */
export function went(s: Skirmish, ctx: Ctx, held: boolean): void {
  const t = s.twin!;
  if (ctx.first(held ? 'rule' : 'failure', held ? 'twin-held' : 'twin-lost')) ctx.tell(held ? 'twin-held' : 'twin-lost', 9);
  if (t.told !== '' || t.part < VISITS || t.asks) return;
  t.asks = true;
  ctx.first('rule', `twin-asks-${t.cast}`);
  ctx.tell(`twin-asks-${t.cast}`, 14);
}

const last = (key: string, cast: Twin['cast'], say: string, told: Twin['told'], act: (s: Skirmish, ctx: Ctx) => void = () => {}): [string, DeedSpec<Skirmish>] => [key, {
  say, handOnly: true, light: true,
  can: (s) => s.phase !== 'fight' && !!s.twin?.asks && s.twin.cast === cast,
  act(s, _, ctx) {
    Object.assign(s.twin!, { asks: false, told });
    act(s, ctx);
    ctx.tell(`did-${key}`, 14);
    return true;
  },
}];
const leaves = (s: Skirmish) => {
  // Whoever is at the edge of the light already turns round there.
  if (s.phase === 'edge' && s.banner === 'match') s.phase = 'quiet';
  s.clans = s.clans.filter((c) => c.banner !== 'match');
  // Nobody waits for them on the night they were all asked for, either.
  if (s.rush.includes('match')) [s.rush, s.asked] = [s.rush.filter((b) => b !== 'match'), s.asked - 1];
  if (s.latest === 'match') s.latest = '';
  if (s.banner === 'match') s.banner = 'onion';
  if (s.plan === 'match') s.plan = null;
  for (const thing of Object.keys(s.taken) as (keyof Skirmish['taken'])[]) if (s.taken[thing] === 'match') delete s.taken[thing];
};
export const endings: Readonly<Record<string, DeedSpec<Skirmish>>> = Object.fromEntries([
  last('teach', 'late', 'show them something new', 'more', (s) => { s.also = true; }),
  last('retire', 'late', 'tell them that it is mostly waiting', 'done', leaves),
  last('sit', 'now', 'sit down', 'more'),
  last('snuff', 'now', 'blow out your own candle', 'done', (s, ctx) => { leaves(s); ctx.send('blow', 1); }),
]);
