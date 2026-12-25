import type { Ctx, DeedSpec, SenseSpec, SignalSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { from, hears, is, when } from '../tongue.ts';
import { isHeld, road, type Kind, type Tide } from './rules.ts';
import { OWN, PARCELS, parcelTales } from './parcels.ts';
import { tell } from './tongue.ts';
import { base, lay, N, recall, SEA, TIDE, W } from './water.ts';

/** A way down from the spring, and what becomes of a letter on it: it is there, somebody has read it who should not (`by`), it has not been to whoever is to have it first (`by`), or it goes out to sea. */
export interface Course {
  way: number[];
  end: 'there' | 'read' | 'missed' | 'sea';
  by?: Kind;
}
/**
 * Letters, folded into boats and put in where the water comes out of the hills. One goes downhill with the river, and whom it comes past is up to whoever shapes the ground: a single spadeful can send all of it another way.
 * It is for one of those who live here, and some are not to be read by everybody.
 */
export interface Post {
  /** Letters of the story that have got to where they were going. */
  no: number;
  /** Where it is, or -1 while there is none. */
  at: number;
  to: Kind | 'sea';
  /** Who is to have it before that, and who is not to see it. */
  via: Kind | '';
  shun: Kind[];
  /** What is still before it, once it has been let go: it gets to where it would have got at that moment. */
  goes: Course | null;
  tries: number;
  /** The moment from which there is another one, or from which this one goes by itself with nobody there. */
  next: number;
  /** How many each of them has had. */
  had: Partial<Record<Kind, number>>;
  /** What became of the last one after the story: 1 where it got there, and else -1. */
  last: number;
  /** What is not for the river it carries with its eyes shut, by the ground that it knows by heart: as that was when this one was put in. Neither sand nor a hole turns it, only what holds. Empty for a letter. */
  bed: number[];
  /** Whether this one is of the story of the parcels, how many of those have been opened, whom it is meant for where somebody else keeps it, and where the river comes back to since the last of them, or -1. */
  story: boolean;
  part: number;
  meant: Kind | '';
  home: number;
  /** A hand has let it go, and hears what becomes of it in any case. */
  mine?: true;
}
/** What is so before the first parcel. */
export const unopened = (): Pick<Post, 'bed' | 'story' | 'part' | 'meant' | 'home'> => ({ bed: [], story: false, part: 0, meant: '', home: -1 });
type Ask = Pick<Post, 'to' | 'via' | 'shun'>;

/** Letters in the story, the last of them for the sea. */
export const LETTERS = 9;
/** The tide of the story from which there are any. */
const FROM = 11;
/** Moments between two letters, of the story and after it, and those after which one goes with nobody there to send it. */
const SOON = 40;
const LATER = 3 * TIDE;
const PATIENCE = TIDE + TIDE / 2;
/** Seconds for which those who wait for a parcel do so with nobody there. */
const WAITS = 40;
/** So often it goes wrong before it is all the same to whoever wrote it who else reads it. Of the one for the sea it never is. */
const TRIES = 3;
/** Those who can read. An eel reads with its whole body, and has had it before anybody can say whom it is for. */
export const READERS: readonly Kind[] = ['crab', 'heron', 'folk', 'swan', 'beaver', 'otter'];

const row = (i: number) => Math.floor(i / W);
const far = (a: number, b: number) => Math.max(Math.abs((a % W) - (b % W)), Math.abs(row(a) - row(b)));
/** From how far away one of them gets hold of it. A heron has the neck for it, and nobody digs next to one. */
export const reachOf = (kind: Kind): number => (kind === 'heron' ? 2 : 1);
const past = (s: Tide, kind: Kind, i: number): boolean => !!s.folk[kind] && far(i, s.folk[kind].at) <= reachOf(kind);
/** Higher than any ground. */
const WALL = 2000;
/** The way downhill from the spring: a hollow fills up, and runs over where its edge is lowest. */
const downhill = (s: Tide): number[] => road(s, (_, i) => s.ground[i]!);
/** The same with its eyes shut: by the ground that it knows by heart, which it only finds lower than it was, and round whatever holds. */
const blindly = (s: Tide, bed: readonly number[], holds: (i: number) => boolean = (i) => isHeld(s, i)): number[] => road(s, (_, i) => (holds(i) ? WALL : Math.min(bed[i]!, s.ground[i]!)));
/** The ground as the river remembers it, without what has been put in its way to stay. */
const heart = (s: Tide): number[] => s.ground.map((g, i) => (isHeld(s, i) ? Math.min(g, base(i)) : g));
/** Whether the river has its eyes shut for this one. */
export const isBlind = (p: Post | undefined): boolean => !!p && p.bed.length > 0;
/** Whether the river still has something to carry that it is not to know of. */
export const isSecret = (s: Tide): boolean => !!s.post && s.post.no >= LETTERS && s.post.part < PARCELS.length;

/** Where it would get to if it went now, as the ground lies. */
export const carried = (s: Tide, ask: Ask = s.post!): Course => ends(s, isBlind(s.post) ? blindly(s, s.post!.bed) : downhill(s), ask);
/** What becomes of it on such a way. */
function ends(s: Tide, all: number[], { to, via, shun }: Ask): Course {
  let waits = via !== '' && !!s.folk[via];
  for (const [k, i] of all.entries()) {
    const by = shun.find((kind) => past(s, kind, i));
    if (by) return { way: all.slice(0, k + 1), end: 'read', by };
    if (waits && past(s, via as Kind, i)) waits = false;
    if (to !== 'sea' && !waits && past(s, to, i)) return { way: all.slice(0, k + 1), end: 'there' };
  }
  return { way: all, ...(waits ? { end: 'missed', by: via as Kind } : { end: to === 'sea' ? 'there' : 'sea' }) };
}
/** Whether somebody has heard that there is a parcel that is about them, and stays where they are until it has come: as long as anybody is there to bring it. */
export const awaits = (s: Tide, ctx: Ctx, kind: Kind): boolean => isBlind(s.post) && ctx.now - ctx.here <= WAITS && [s.post!.to, s.post!.via, ...s.post!.shun].includes(kind);
/** Whether one lies there and waits to be let go. */
export const isLying = (s: Tide): boolean => !!s.post && s.post.at >= 0 && !s.post.goes;

/** Whether there is any way at all from the spring that keeps clear of these: next to somebody, or to the sea. */
function isOpen(s: Tide, to: number, shun: readonly Kind[]): boolean {
  const been = [s.spring];
  for (const i of been) {
    if (to < 0 ? i >= SEA : far(i, to) <= 1) return true;
    for (const j of [i + W, i % W < W - 1 ? i + 1 : -1, i % W > 0 ? i - 1 : -1, i - W]) if (j >= 0 && j < SEA + W && !been.includes(j) && !shun.some((kind) => past(s, kind, j))) been.push(j);
  }
  return false;
}
/** Whether what is asked of the way can be had as they live just now: nothing runs uphill, and nobody gets past a shut shore. */
function canBe(s: Tide, { to, via, shun }: Ask): boolean {
  if (to === 'sea') return isOpen(s, -1, shun);
  const [last, first] = [s.folk[to]!.at, via === '' ? undefined : s.folk[via]?.at];
  return isOpen(s, last, shun) && (first === undefined || (row(first) <= row(last) && isOpen(s, first, shun)));
}
/** They have moved about since it came: where it cannot be done any more the two whom it is to go to change places on it, or it asks for less. */
function heeds(s: Tide, ctx: Ctx, p: Post) {
  if (canBe(s, p)) return;
  if (p.to === 'sea') return void address(s, ctx, p, true);
  const other = p.via === '' ? undefined : { to: p.via, via: p.to, shun: p.shun };
  if (other && s.folk[other.to] && canBe(s, other)) {
    Object.assign(p, other);
    return void tell(s, ctx, 'post-turned', 6, saysOf(s, p));
  }
  Object.assign(p, { via: '', shun: [] });
  tell(s, ctx, 'post-minds', 6, saysOf(s, p));
}
/** Where a spade could go without driving off anybody whom it is about. */
const isFree = (s: Tide, i: number): boolean => i >= W && i < SEA && !(s.folk.heron && far(i, s.folk.heron.at) <= 2) && i !== s.folk.folk?.at && i !== s.folk.swan?.at;
/** So many ways of beginning are followed any further. */
const FOLLOWED = 24;
/** The ways that a letter could be made to take with one spadeful, anywhere beside the one that it takes now, and with a second one after that. */
function turns(s: Tide): Record<'one' | 'two', number[][]> {
  const tries = (from: Tide): { then: Tide; way: number[] }[] => {
    const near = new Set(downhill(from).flatMap((i) => [i - 1, i, i + 1]).filter((i) => isFree(s, i)));
    return [...near].flatMap((i) => [60, -60].map((by) => {
      const then = { ...from, ground: [...from.ground] };
      lay(then, i, by);
      return { then, way: downhill(then) };
    }));
  };
  const one = tries(s);
  const other = [...new Map(one.map((x) => [x.way.join(), x])).values()];
  const some = other.filter((_, n) => n % Math.ceil(other.length / FOLLOWED) === 0);
  return { one: one.map(({ way }) => way), two: some.flatMap(({ then }) => tries(then).map(({ way }) => way)) };
}
/** Steps from one square to another in a line that a finger draws: aslant, and sideways, a little downhill or not at all. */
const DRAWN = [W - 1, W + 1, -1, 1, W] as const;
const LONG = 6;
/** The ways that it could be made to take with its eyes shut: by one stroke of a spade, which is a ditch, or takes away what holds; by one thing that holds; and by either of these and one more thing that holds. */
function bends(s: Tide, bed: readonly number[]): Record<'ditch' | 'one' | 'two', number[][]> {
  const held = new Set(bed.map((_, i) => i).filter((i) => isHeld(s, i)));
  const known = new Set<string>();
  const all = { ditch: [] as number[][], one: [] as number[][], two: [] as number[][] };
  const free = (way: readonly number[]) => way.filter((i) => isFree(s, i) && !held.has(i));
  /** What comes of one stroke, and of whatever holds after that. */
  const tries = (what: 'ditch' | 'one', ground: number[], holds: Set<number>) => {
    const then = { ...s, ground };
    const way = blindly(then, bed, (i) => holds.has(i));
    all[what].push(way);
    if (known.has(way.join())) return;
    known.add(way.join());
    for (const i of free(way)) all.two.push(blindly(then, bed, (j) => j === i || holds.has(j)));
  };
  const now = free(blindly(s, bed));
  for (const i of now) tries('one', s.ground, new Set([...held, i]));
  for (const i of held) tries('ditch', s.ground, new Set([...held].filter((j) => j !== i)));
  for (const i of now) for (const step of DRAWN) for (const long of step === W ? [1, LONG] : [LONG / 2, LONG]) {
    const ground = [...s.ground];
    for (let k = 0, j = i; k < long && isFree(s, j) && !held.has(j); k++, j += step) if (k === 0 || far(j, j - step) === 1) lay({ ...s, ground }, j, -60);
    tries('ditch', ground, held);
  }
  return all;
}
const [bent, turned] = [recall<ReturnType<typeof bends>>(), recall<ReturnType<typeof turns>>()];
/** For whom it is, by way of whom, and who is not to see it: something that takes a spade while somebody is there who has one, if there is any such thing, and never what cannot be done. */
function address(s: Tide, ctx: Ctx, p: Post, here: boolean): boolean {
  const all = READERS.filter((kind) => s.folk[kind]);
  if (all.length === 0) return false;
  const at = (kind: Kind) => s.folk[kind]!.at;
  const shy = (kind: Kind) => far(at(kind), s.spring) > reachOf(kind);
  if (p.no === LETTERS - 1) {
    Object.assign(p, { to: 'sea', via: '', shun: all.filter(shy) });
    // Where all of them together shut off the shore, some of them may look.
    while (!isOpen(s, -1, p.shun)) p.shun.pop();
    return true;
  }
  const dealt = <T>(list: readonly T[], salt: number) => { const n = ctx.roll(salt, Math.max(1, list.length)); return list.map((_, i) => list[(i + n) % list.length]!); };
  const least = Math.min(...all.map((kind) => p.had[kind] ?? 0));
  const those = dealt(all, 73).sort((a, b) => Number((p.had[a] ?? 0) > least) - Number((p.had[b] ?? 0) > least));
  const meant = p.story ? PARCELS[p.part]! : undefined;
  // Best of all is whoever it is meant for. But somebody else can pass it on, so that nobody guesses, and more can be asked of the way there.
  const whom: readonly (Kind | 'sea')[] = meant === 'sea' ? [meant] : [...those].sort((a, b) => Number(b === meant) - Number(a === meant));
  // The first two only have to get there. Then somebody is not to see one, then one goes by way of somebody, and from then on it is either or both.
  const hows = p.no < 2 ? [''] : p.no === 2 ? ['shun', ''] : p.no === 3 ? ['via', ''] : [...dealt(['shun', 'via', 'both'], 74), ''];
  const asks = hows.flatMap((how) => whom.flatMap((to): Ask[] => {
    const others = dealt(all.filter((x) => x !== to && x !== meant && (to === 'sea' || far(at(x), at(to)) > 3)), 75);
    const vias = how === 'via' || how === 'both' ? others : ['' as const];
    return vias.flatMap((via) => (how === 'shun' || how === 'both' ? others.filter((x) => x !== via && shy(x)).map((x) => [x]) : [[]]).map((shun) => ({ to, via, shun })));
  }));
  const gets = (way: number[]) => (ask: Ask) => ends(s, way, ask).end === 'there';
  const open = asks.filter((ask) => canBe(s, ask) && (!here || carried(s, ask).end !== 'there'));
  let best: Ask | undefined;
  if (here && isBlind(p)) {
    const { ditch, one, two } = bent([p.bed, s.ground, s.firm, s.stone, s.spring, s.folk.heron?.at, s.folk.swan?.at, s.folk.folk?.at], () => bends(s, p.bed));
    const by = (ways: readonly number[][]) => open.filter((ask) => ways.some((way) => gets(way)(ask)));
    const [spade, soon, late] = [by(ditch), by(one), by(two)];
    // What takes two of them comes first, and what a spade alone can do last.
    for (const some of [late.filter((ask) => !soon.includes(ask) && !spade.includes(ask)), soon.filter((ask) => !spade.includes(ask)), spade, late, open.filter(({ via, shun }) => via === '' && shun.length === 0)])
      best ??= some.find(({ to }) => to === meant) ?? some[0];
  } else if (here && p.no > 3) {
    const { one, two } = turned([s.ground, s.spring, s.stone, s.folk.heron?.at, s.folk.swan?.at, s.folk.folk?.at], () => turns(s));
    best = open.find((ask) => !one.some((way) => gets(way)(ask)) && two.some((way) => gets(way)(ask)));
  }
  Object.assign(p, best ?? open[0] ?? { to: whom[0]!, via: '', shun: [] });
  p.meant = meant && meant !== 'sea' && meant !== p.to ? meant : '';
  return true;
}

/** Puts it where the water comes out of the hills. */
const back = (s: Tide, p: Post) => Object.assign(p, { at: s.spring, goes: null, next: s.t + PATIENCE });
/** It is over with this one. */
const done = (s: Tide, p: Post, last: number) => Object.assign(p, { at: -1, goes: null, last: p.no >= LETTERS ? last : 0, next: s.t + (p.no >= LETTERS ? LATER : SOON), bed: [], story: false, meant: '' });
const nameOf = (s: Tide, kind: Kind | 'sea'): string => (kind !== 'folk' ? `the ${kind}` : (s.folk.folk?.id ?? 0) > 0 ? s.folk.folk!.name : 'whoever lives in the hut');
const saysOf = (s: Tide, p: Post) => ({ ...(isBlind(p) && { parcel: 1 }), ...(p.meant !== '' && { meant: nameOf(s, p.meant), ...(!s.folk[p.meant] && { away: 1 }) }), to: nameOf(s, p.to), ...(p.via !== '' && { via: nameOf(s, p.via) }), ...(p.shun.length > 0 && { shun: nameOf(s, p.shun[0]!) }) });

function comes(s: Tide, ctx: Ctx, p: Post, here: boolean) {
  /** What there is to carry goes on where somebody is there to see it. */
  const secret = here && isSecret(s);
  // The river's own it carries with its eyes open. Once it is all over it is now this and now that.
  Object.assign(p, { tries: 0, story: secret, bed: (secret ? p.part !== OWN : here && p.no >= LETTERS && ctx.roll(76, 2) === 0) ? heart(s) : [] });
  back(s, p);
  if (!address(s, ctx, p, here)) return void Object.assign(p, { at: -1, next: s.t + SOON });
  if (p.no < LETTERS) {
    ctx.first('rule', `post-${p.no + 1}`);
    ctx.tell((p.no === 2 && p.shun.length === 0) || (p.no === 3 && p.via === '') ? 'posted-other' : `posted-${p.no + 1}`, p.no === 0 || p.no === LETTERS - 1 ? 14 : 9, saysOf(s, p));
  } else if (secret) {
    ctx.first('rule', `parcel-${p.part + 1}`);
    ctx.tell(`parcel-${p.part + 1}`, p.part === 0 || p.part === PARCELS.length - 1 ? 14 : 9, saysOf(s, p));
  } else tell(s, ctx, 'posted', 5, { ...saysOf(s, p), ...(isBlind(p) && { blind: 1 }) });
  for (const key of ['letter', 'arrives']) ctx.first('sense', key);
  ctx.signal('posted', `c${p.at}`);
}

function arrives(s: Tide, ctx: Ctx, p: Post) {
  const told = saysOf(s, p);
  if (p.story) return opens(s, ctx, p);
  if (p.to === 'sea') ctx.tell('post-sea', 20);
  else {
    const n = p.no < LETTERS ? (p.had[p.to] = (p.had[p.to] ?? 0) + 1) : Infinity;
    if (n <= 2) ctx.tell(`post-${p.to}-${n}`, 13, told);
    else tell(s, ctx, 'post-came', 5, { ...told, kind: p.to });
  }
  done(s, p, 1);
  if (p.no < LETTERS) p.no += 1;
  if (p.to === 'sea') p.next = s.t + LATER;
}
/** A parcel is opened, and what is in it is for the next one to answer. */
function opens(s: Tide, ctx: Ctx, p: Post) {
  const last = p.part === PARCELS.length - 1;
  ctx.tell(`opened-${p.part + 1}`, last ? 20 : 13, saysOf(s, p));
  done(s, p, 1);
  p.part += 1;
  if (last) p.home = s.spring;
  else p.next = s.t + SOON;
}
/** Which way the river moves over to be where it likes to be, or 0 where it does not mind. */
export const homely = (s: Tide): number => (s.post && s.post.home >= 0 ? Math.sign(s.post.home - s.spring) : 0);
/** It was not to end like that. It lies by the spring again, and after some of this it is all the same to whoever wrote it. */
function fails(s: Tide, ctx: Ctx, p: Post, how: 'read' | 'out', by?: Kind) {
  ctx.first('failure', `post-${how}`);
  // What is for the sea has got there, and still has not been where it was to go first.
  tell(s, ctx, p.to === 'sea' && how === 'out' ? 'post-missed' : `post-${how}`, 6, { ...saysOf(s, p), ...(by && { by: nameOf(s, by), kind: by }) });
  if (p.no >= LETTERS && !p.story && !ctx.looked) return void done(s, p, -1);
  // Whoever has heaped something up in its way sees what that was good for.
  if (isBlind(p) && s.banks.some(({ at }) => !isHeld(s, at) && blindly(s, p.bed).includes(at))) tell(s, ctx, 'post-through', 6);
  p.tries += 1;
  if (p.tries >= TRIES && isBlind(p)) {
    p.bed = [];
    tell(s, ctx, 'post-peeks', 6);
  } else if (p.tries >= TRIES && (p.via !== '' || p.shun.length > 0) && p.to !== 'sea') {
    Object.assign(p, { via: '', shun: [] });
    tell(s, ctx, 'post-minds', 6, { ...saysOf(s, p), ...(how === 'read' && { read: 1 }) });
  }
  back(s, p);
  // They may stand in another way by now, and leave none open.
  if (p.to === 'sea' && !(p.story && canBe(s, p))) address(s, ctx, p, true);
}

/** What becomes now of one that a hand has let go is told as if it had happened under that hand, and so in any case. Returns whether one had. */
function under(s: Tide, ctx: Ctx, p: Post): boolean {
  if (!p.mine) return false;
  delete p.mine;
  if (hears(ctx)) s.hand = ctx.now;
  return true;
}
/** Goes on by so many squares, and is there in the end, wherever that is. */
function goesOn(s: Tide, ctx: Ctx, p: Post, course: Course, by: number) {
  const gone = course.way.splice(0, by);
  if (gone.length > 0) p.at = gone.at(-1)!;
  if (course.way.length > 0) return;
  under(s, ctx, p);
  if (course.end === 'there') arrives(s, ctx, p);
  else fails(s, ctx, p, course.end === 'read' ? 'read' : 'out', course.end === 'read' ? course.by : undefined);
}

/** A moment of it. `here` says whether there is anybody to see what they have not seen yet, and `busy` whether something else out there wants an answer first. */
export function posts(s: Tide, ctx: Ctx, here: boolean, busy: boolean): void {
  if (s.story < FROM) return;
  const p = (s.post ??= { no: 0, at: -1, to: 'sea', via: '', shun: [], goes: null, tries: 0, next: s.t + 8, had: {}, last: 0, ...unopened() });
  if (p.at < 0) {
    // What came of a night is no reason to wait for the next parcel.
    if (here && isSecret(s) && p.part > 0) p.next = Math.min(p.next, s.t + SOON);
    if (s.t >= p.next && !busy && (here || p.no >= LETTERS)) comes(s, ctx, p, here);
    return;
  }
  // Whom it was for has gone, and somebody else gets it, if there is anybody.
  if (p.to !== 'sea' && !s.folk[p.to]) {
    p.tries = 0;
    const mine = under(s, ctx, p);
    back(s, p);
    if (!address(s, ctx, p, here)) {
      if (mine) ctx.tell('post-nobody', 6);
      return void done(s, p, 0);
    }
    tell(s, ctx, 'post-gone', 6, saysOf(s, p));
  }
  if (p.goes) goesOn(s, ctx, p, p.goes, s.slow ? N : 2);
  else {
    // The river comes in somewhere else now and then.
    p.at = s.spring;
    if (s.t % TIDE === 0) heeds(s, ctx, p);
    if (!here && p.no >= LETTERS && !p.story && s.t >= p.next) p.goes = carried(s);
    else if (s.t % TIDE === 0) ctx.signal('posted', `c${p.at}`);
  }
}

export const signals: Readonly<Record<string, SignalSpec>> = {
  posted: { say: 'a letter lies by the spring', shows: ['post-came'] },
};
const CALLED: Readonly<Partial<Record<string, string>>> = { crab: 'the crab', heron: 'the heron', folk: 'the hut', swan: 'the swan', beaver: 'the beaver', otter: 'the otter', sea: 'the sea' };
const CLEAR: Readonly<Record<string, string>> = { yes: 'clear', no: 'not clear' };
export const senses: Readonly<Record<string, SenseSpec<Tide>>> = {
  letter: {
    say: 'the one the letter is for', read: (s) => (s.post && s.post.at >= 0 ? s.post.to : 'nobody'), show: (v) => CALLED[String(v)] ?? 'nobody',
    options: () => [...READERS, 'sea', 'nobody'].map((value) => ({ value, say: CALLED[value] ?? value })),
  },
  arrives: {
    say: 'the way for the letter', means: 'Whether it would get to whom it is for if it went now, past whoever is to have it first and past nobody who is not to see it.', read: (s) => (s.post && s.post.at >= 0 && carried(s).end === 'there' ? 'yes' : 'no'), show: (v) => CLEAR[String(v)]!,
    options: () => Object.entries(CLEAR).map(([value, say]) => ({ value, say })),
  },
};
/** All that can become of one that has been let go. */
const ENDS = ['post-read', 'post-out', 'post-missed', 'post-gone', 'post-nobody', 'post-came', 'post-sea', ...READERS.flatMap((kind) => [`post-${kind}-1`, `post-${kind}-2`]), ...PARCELS.map((_, i) => `opened-${i + 1}`)];
export const deeds: Readonly<Record<string, DeedSpec<Tide>>> = {
  send: {
    say: 'let the letter go', answers: 'posted', light: true, about: ['letter', 'arrives'],
    can: (s) => isLying(s) && !s.off.on,
    because: (s) => (s.off.on ? 'the sea was away, and you were it' : s.post?.goes ? 'it was on its way already' : 'there was no letter'),
    touches: () => [{ what: 'post', say: 'let it go' }],
    comes: () => ENDS,
    act(s, _, ctx) {
      s.post!.goes = carried(s);
      if (ctx.habit === 0) [s.hand, s.post!.mine] = [ctx.now, true];
      return true;
    },
  },
};

const cap = (x: string): string => x.replace(/^./, (c) => c.toUpperCase());
/** Whom it is for, and what is asked of the way there. */
export function sayFor(s: Tide): string {
  const { to, via, shun } = s.post!;
  const those = shun.filter((kind) => s.folk[kind]);
  return `For ${nameOf(s, to)}${via !== '' && s.folk[via] ? `, by way of ${nameOf(s, via)}` : ''}${those.length > 1 ? ' and nobody else' : those.length > 0 ? `, not past ${nameOf(s, those[0]!)}` : ''}.`;
}
/** Where it would get to if it went now, or `then`. */
export function sayWay(s: Tide, then = ''): string {
  const { end, by } = carried(s);
  const how = then || (isBlind(s.post) ? 'with its eyes shut' : '');
  return `${cap(`${how} ${end === 'there' ? 'it would get there' : end === 'read' ? `${nameOf(s, by!)} would read it` : end === 'missed' ? `it would not come past ${nameOf(s, by!)} first` : 'it would go out to sea'}`.trim())}.`;
}

const d = (x: unknown): string => String(x ?? 'somebody');
const C = (x: unknown): string => cap(d(x));
const it = ({ parcel }: TaleData): string => (parcel ? 'parcel' : 'letter');
export const postTales: Readonly<Record<string, TaleSpec<Tide>>> = {
  'posted-1': { stays: isLying, say: [(x) => `A letter has come, folded into a boat. It lies where the water comes out of the hills, and is for ${d(x.to)}, who does not get letters. How it is to get there has been left to the river. The river has always left that to you.`] },
  'posted-2': { say: [(x) => `There is another one by the spring, folded the same way. This one is for ${d(x.to)}. The writing leans downhill.`] },
  'posted-3': { say: [(x) => `A letter for ${d(x.to)}. On the outside it says that ${d(x.shun)} is not to see it. It is about ${d(x.shun)}.`] },
  'posted-4': { say: [(x) => `This one is for ${d(x.to)}, by way of ${d(x.via)}, who has promised to look at the spelling. There is not one full stop in it.`] },
  'posted-5': { say: [(x) => `The next letter is for ${d(x.to)}. Nobody has ever been seen putting one in. The paper is wet on the inside as well.`] },
  'posted-6': { say: [(x) => `Now somebody wants to know something from ${d(x.to)}. It is the same hand again. It does not go over a crease in the paper. It goes round.`] },
  'posted-7': { say: [(x) => `A letter for ${d(x.to)}. It begins in the middle of a sentence, as if whoever it is had been talking all the time.`] },
  'posted-8': { say: [(x) => `Another one, for ${d(x.to)}. At the end, where the name should be, it has run on over the edge of the sheet, and down the bank, and out of sight.`] },
  'posted-9': { stays: isLying, say: [() => 'This one is for the sea. It is the river that has written them, all of them. It has gone down there every day since there was a sea, and has never known what to say when it got there. Now it has asked everybody, and has it in writing. Nobody else is to see it.'] },
  'posted-other': { say: [(x) => `There is a letter for ${d(x.to)}. Whoever writes them has looked round first, and has put it in without a sound.`] },
  ...parcelTales,
  posted: { many: 'letters', say: [
    when((x) => !!x.blind, (x) => `A parcel for ${d(x.to)}, and the river is to shut its eyes. It has got to like that, it says. One hears more.`),
    when((x) => !!x.blind, (x) => `There is something by the spring for ${d(x.to)} that the river is not to look at. It has asked whether it is about the river. They have said “No” all at once.`),
    when((x) => !!x.blind, (x) => `For ${d(x.to)}, and not to be looked at on the way. The river has shut its eyes already, and stands there, and waits for somebody to say when.`),
    (x) => `There is a letter for ${d(x.to)}. They all write now. It has turned out that they had a good deal to say to each other, and that none of it was urgent.`,
    (x) => `Post, for ${d(x.to)}. It has been folded in a hurry, and has one end too many.`,
    (x) => `Somebody has put in a letter for ${d(x.to)}, and has gone down to where it is to arrive, to be surprised.`,
    (x) => `A letter for ${d(x.to)}. It says “Answer” on the outside, and nobody can remember the question.`,
    (x) => `By the spring lies a letter for ${d(x.to)}, with a reed stuck through it for a mast. It has begun to be a competition.`,
    when((x) => !!x.shun, (x) => `A letter for ${d(x.to)}. ${C(x.shun)} is not to hear of it, and has asked twice already what it is that nobody is to hear of.`),
    when((x) => !!x.shun, (x) => `They have written to ${d(x.to)}, and it is not about ${d(x.shun)} at all. That is why ${d(x.shun)} is not to see it.`),
    when((x) => !!x.via, (x) => `This letter is for ${d(x.to)}, and is to go to ${d(x.via)} first, who is to say whether one can put it like that.`),
    when((x) => !!x.via, (x) => `A letter for ${d(x.to)}, by way of ${d(x.via)}. There is a line left free at the bottom, in case anything occurs to anybody.`),
  ] },
  'post-heron-1': { say: [() => 'The heron has read the letter standing up. Somebody asks what one says to somebody whom one sees every day. The heron has thought it over for a long time, and has written back: “Nothing.”'] },
  'post-heron-2': { say: [() => 'Is it rude, the heron is asked, to come running? “Yes,” it has written, and has drawn a line under that with one toe. It has looked at the line for a while. Then it has added: “Not always.”'] },
  'post-folk-1': { say: [(x) => `${C(x.to)} has read it out at the door. How do people live, somebody asks, with one of them who goes away twice a day? One leaves a light on, is the answer, and says nothing about the floor.`] },
  'post-folk-2': { say: [(x) => `Ought one to take one’s shoes off first, the letter asks, and further down that whoever wrote it has never had any, and is only asking. ${C(x.to)} has put a pair out on the step.`] },
  'post-swan-1': { say: [() => 'The swan holds the letter a long way off, to read it. Somebody would like to know how one stays so calm, with all that water underneath. The swan has not answered. For a moment one foot has stopped.'] },
  'post-swan-2': { say: [() => 'How long does it take, the swan is asked, until something comes of it? “It is not the sitting,” the swan has written. “It is the not getting up.”'] },
  'post-crab-1': { say: [() => 'Somebody asks the crab how one gets nearer to somebody without their noticing. The crab has drawn a map. The way goes out of the picture on the left, and comes in again on the right, much closer.'] },
  'post-crab-2': { say: [() => 'What is it like, the crab is asked, from underneath? The crab has written “large”, and has crossed it out, and has written “kind, but forgets things”.'] },
  'post-beaver-1': { say: [() => 'The beaver has a letter that says only “why”, three times, very politely. The beaver has read it to the end, has thought it over, and has built it in.'] },
  'post-beaver-2': { say: [() => 'Would the beaver let somebody through, it says, who is expected somewhere? The beaver has taken out one stick, and has put a number on it, so that it can go back in afterwards.'] },
  'post-otter-1': { say: [() => 'The otter has slid down the bank with the letter first, and then read it. Somebody has never once stopped to play, because they are always on their way to somebody. “So am I,” the otter has written. “That is the game.”'] },
  'post-otter-2': { say: [() => 'What does one wear, somebody asks the otter, to go and see somebody important? The otter has written “water”, and that it has never heard any complaints.'] },
  'post-sea': { say: [() => 'The sea has got a letter. It has stopped where it was, and has read it to the end, and nobody had ever seen the sea get to the end of anything. Then it has come up the river, quite slowly, as far as the spring. What was said up there nobody has heard. One small wave has stayed, and lies by the spring now.'] },
  'post-came': { better: 'more', many: 'letters that got there', say: [
    (x) => `${C(x.to)} has got a letter, and has read it, and has looked round to see who had been watching.`,
    (x) => `The letter has got there. ${C(x.to)} has read the end first, to see whether it was worth the beginning.`,
    (x) => `It has got there, a little damp. ${C(x.to)} says that one does get used to it, and has looked up the river for the next one.`,
    is('kind', 'heron', () => 'The heron has caught the letter in the air, although it was not in the air. It has read it with one eye, and has kept the other one on the water.'),
    is('kind', 'heron', () => 'There was a fish drawn on it, and the heron has eaten the letter. It says that the message was clear.'),
    is('kind', 'swan', () => 'The swan has read its letter and has put it into the nest, on the side where there is a draught.'),
    is('kind', 'swan', () => 'The swan has let the letter come, and then has let it wait, and then has read all of it, twice.'),
    is('kind', 'crab', () => 'The crab has read the letter from right to left. It says that it makes more sense like that, and that it is about crabs.'),
    is('kind', 'crab', () => 'The crab has taken its letter down into the hole. A little later one arm has come up again, and has taken the stamp as well.'),
    is('kind', 'beaver', () => 'The beaver has got its letter. It has knocked on it, and has listened, and has said that they do not make them like that any more.'),
    is('kind', 'beaver', () => 'The letter has got to the beaver. It is the second one in the third row from the bottom.'),
    is('kind', 'otter', () => 'The otter lies on its back, with the letter on its front, and laughs. It has it the wrong way round.'),
    is('kind', 'otter', () => 'The otter has got a letter, and has taken it straight back up again, so as to see it arrive.'),
    is('kind', 'folk', (x) => `${C(x.to)} has stuck the letter on the wall, beside the others. It is the best informed wall on the shore.`),
    from(6, (x) => `Another letter has got to where it was going. ${C(x.to)} has complained that it was late. That is how one knows that there is a post.`),
  ] },
  'post-read': { bad: true, many: 'letters read by somebody else', say: [
    (x) => `${C(x.by)} has read the ${it(x)}, out loud, with all the voices. Then it was folded again, almost along the same lines, and carried back up.`,
    (x) => `The ${it(x)} has come past ${d(x.by)}, of all of them. It lies by the spring again. There are now remarks in the margin.`,
    (x) => `${C(x.by)} has only had a quick look at it. The ${it(x)} is back up there now, a good deal more read.`,
    is('kind', 'heron', () => 'The heron has read it over the river’s shoulder. It has said nothing. It has only gone on standing there, knowing it.'),
    is('kind', 'otter', (x) => `The otter has got hold of the ${it(x)}, and has told everybody not to tell anybody. It is back by the spring.`),
  ] },
  'post-out': { bad: true, many: 'letters that went out to sea', say: [
    (x) => `The ${it(x)} has gone out to sea. The sea has brought it back with the next wave but one. It does not open other people’s post, it says, not since the last time.`,
    () => 'It has gone past everybody, and out. By the time that it lay by the spring again there was a stamp on it that nobody could read.',
    (x) => `The sea has had the ${it(x)}, has turned it over, and has put it back up where it came from. It had hoped that it was for the sea.`,
    from(3, (x) => `Out to sea again. It is getting to know the way, that ${it(x)}, and it is the wrong one.`),
  ] },
  'post-through': { bad: true, many: 'heaps of sand that nobody noticed', say: [
    () => 'With its eyes shut the river has gone straight through the sand in its way, and has not noticed that there was any. Sand by itself holds nothing. Sand that lies over something with roots does.',
    () => 'It has gone through your heap as if it were weather. There was nothing under it that held on to anything.',
    () => 'The river says that there was something soft on the way. It has wished it a good morning.',
  ] },
  'post-missed': { bad: true, many: 'parcels that the sea has sent back', say: [
    (x) => `The sea has had it, and has sent it back. It is for the sea, but ${d(x.via)} was to have it first, and has been standing there all this time.`,
    (x) => `Out it went, and in again. ${C(x.via)} has not seen it yet, says the sea, and it can wait. It has always been good at that.`,
  ] },
  'post-peeks': { many: 'times the river had to look', say: [
    () => 'The river cannot go on like that, it says. It will open one eye, the one on the other side, and will tell nobody what it has seen. Sand turns it again.',
    () => 'The river has looked. It says that it was only to see whether its eyes were shut. As long as it looks it can be turned like any other time.',
  ] },
  'post-minds': { many: 'letters that everybody might read', say: [
    when((x) => !!x.read, (x) => `By now they have all read it. On the outside it only says “For ${d(x.to)}” any more, and under that: “Oh well.”`),
    (x) => `Whoever wrote the ${it(x)} has given up, and does not mind any more who sees it. It only has to get to ${d(x.to)}.`,
  ] },
  'post-turned': { many: 'letters that were turned round', say: [
    (x) => `They have moved about down there, and somebody has thought of the ${it(x)}, and has turned it round. It is to go to ${d(x.via)} first now, and then to ${d(x.to)}.`,
    (x) => `The ${it(x)} would have had to go uphill. What stood first on it stands last now: ${d(x.via)}, and then ${d(x.to)}.`,
  ] },
  'post-nobody': { say: [() => 'There is nobody left down there whom one could write to. It has come back up by itself, and has been folded smaller, and put away until there is.'] },
  'post-gone': { many: 'letters to somebody who had gone', say: [
    (x) => `The ${it(x)} was for somebody who does not live here any more. The name on it has been crossed out, and there is another one under it: ${d(x.to)}.`,
    (x) => `Whom the ${it(x)} was for has gone. It has been turned inside out, and is for ${d(x.to)} now. It says the same in there.`,
  ] },
};
/** Whether the small wave lies by the spring. */
export const isAnswered = (s: Tide): boolean => (s.post?.no ?? 0) >= LETTERS;
