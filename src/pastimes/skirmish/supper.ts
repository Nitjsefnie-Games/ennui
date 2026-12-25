import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import type { Act, Check, Order } from './fight.ts';
import { isKeep } from './keeps.ts';
import { against, clanOf, clothFor, midway, open, tellAgain, type Clan, type Past, type Person, type Skirmish, type Spot } from './rules.ts';
import { ACT_SAY, CHECK_SAY, THING_SAY, THINGS, isBand, type Banner } from './words.ts';

/**
 * Those who come for the candle are asked in for once, to sit down. Who sits beside whom is said as they come through the door, one after the other, and whoever sits, sits: each has the last
 * visit still on it. In the end it is late, somebody has to put the candle out, and the player asks one of them. Whoever that is stands on this side from then on.
 */
export interface Guest {
  name: string;
  /** A temper of ours, or nothing for one of theirs. */
  trait: string;
  banner: Banner | '';
  /** What it has with one of the others, and which of them that is, or -1. */
  key: Grudge;
  with: number;
  /** Whether they put the candle out the last time. Nobody asks that of ours. */
  got: 'in' | 'home' | '';
}
export interface Supper {
  /** Seconds of company, and those since anything else that takes a great deal was settled, then since it was thought of, and in the end since they went home. */
  sat: number;
  rest: number;
  /** How often one of them has looked at the table, and when it was thought of, or 0. */
  hints: number;
  open: number;
  /** It has been said that they are to be asked, and all that it takes is put by. */
  put: boolean;
  takes: number;
  /** When a hand last did something about it. */
  at: number;
  /** Everybody who has been asked, in the order in which they come, and who sits on each chair, or -1. The first chair is the player’s. */
  guests: Guest[];
  chairs: number[];
  /** Who stands in the door, and what has been on the table since the last of them sat down. */
  no: number;
  course: number;
  /** Who was asked to put it out, and since then stands on this side. */
  friend: Friend | '';
}
export type Friend = Banner | 'aunt' | 'nobody';
export type Grudge = '' | 'shoe' | 'out' | 'fell' | 'candle' | 'struck' | 'thrown' | 'shoved' | 'count' | 'soup' | 'heard';

const LEAST = 36;
const EACH = 3;
export const DEAREST = 60;
/** Seconds of company after which one of them looks at the table for the first time, says something, and it is thought of. */
const FROM = [480, 960, 1500] as const;
const SOONER = 600;
const BETWEEN = 150;
const PAUSE = 300;
const POLITE = 1500;
const AFTER = 600;
/** The most that come of theirs and of ours. */
const THEIRS = 5;
const OURS = 3;
/** The aunt is nobody’s guest. */
export const AUNT = 99;
export const COURSES = 4;

export const noSupper = (sat = 0): Supper => ({ sat, rest: 0, hints: 0, open: 0, put: false, takes: 0, at: 0, guests: [], chairs: [], no: 0, course: 0, friend: '' });
export const lateSupper = (time: number): Supper => noSupper(Math.min(time, FROM[2] - PAUSE));

const known = (s: Skirmish): Clan[] => s.clans.filter((c) => isBand(c.banner) && c.past);
export const thought = (s: Skirmish): boolean => s.supper.open > 0 && s.supper.friend === '';
export const asks = (s: Skirmish): boolean => thought(s) && (laid(s) || (!s.supper.put && s.supper.rest < POLITE));
/** They are sitting there, or on their way in. */
export const laid = (s: Skirmish): boolean => s.supper.guests.length > 0;
export const whole = (s: Skirmish): number => (s.supper.put ? s.supper.takes : Math.min(DEAREST, LEAST + EACH * invited(s).length));
export const served = (s: Skirmish): number => (thought(s) && s.supper.put && !laid(s) ? s.supper.takes : 0);
/** Whether these only stand on this side because they have been asked to put the candle out, and are told nothing. */
const stayed = (trait: string): boolean => trait === 'guest' || trait === 'aunt';
/** The same, and what has been left here. */
export const own = (trait: string): boolean => stayed(trait) || isKeep(trait);
/** Those who still come for it. */
export const foes = (s: Skirmish): Clan[] => (s.supper.friend === '' ? s.clans : s.clans.filter((c) => c.banner !== s.supper.friend));

/** Seconds of company until it is thought of, if nothing else comes between. */
export const thoughtIn = ({ supper: x }: Skirmish): number => Math.max(FROM[2] - x.sat, PAUSE - x.rest + (2 - Math.min(2, x.hints)) * BETWEEN);
/** One more second with somebody there. `free` says that nothing else wants an answer here. */
export function invites(s: Skirmish, ctx: Ctx, free: boolean) {
  const { supper: x } = s;
  if (laid(s)) return;
  x.sat += 1;
  if (x.friend !== '') {
    if (x.sat === AFTER) ctx.tell(x.friend === 'aunt' ? 'after-aunt' : x.friend === 'nobody' ? 'after-nobody' : 'after-friend', 12, { banner: x.friend });
    return;
  }
  x.rest += 1;
  if (x.open > 0) return;
  const due = x.sat >= FROM[Math.min(x.hints, 2)]! - (ctx.again > 0 ? SOONER * Math.min(1, x.hints) : 0);
  if (x.hints < 2) {
    if (!due || !free || x.rest < BETWEEN) return;
    x.hints += 1;
    x.rest = 0;
    ctx.tell(`table-${x.hints}`, 12);
    return;
  }
  if (busyElsewhere(ctx, 'laying') || savesForTwo(ctx, 'served')) x.rest = 0;
  if (!due || !free || x.rest < PAUSE) return;
  Object.assign(x, { open: ctx.now, rest: 0 });
  ctx.first('rule', 'supper');
  ctx.tell(ctx.again > 0 ? 'asked-again' : 'asked', 14);
}

/** What one of theirs has with ours since the last visit, the worst first: whom, by name. */
function since(past: Past, foe: number): { key: Grudge; who: string }[] {
  const { told, seats } = tellAgain(past);
  const [n, it] = [seats.length, seats.length + foe];
  const all: { key: Grudge; who: string; rank: number }[] = [];
  const add = (key: Grudge, i: number, rank: number) => all.push({ key, who: past.people[seats[i]!]!.name, rank });
  for (const t of told.turns) {
    if (t.to < 0 || t.who < n === t.to < n) continue;
    if (t.who === it) {
      if (t.fate === 'candle') add('candle', t.to, 0);
      if (t.act === 'throw' && t.fate === 'hit') add('struck', t.to, 3);
      if (t.fate === 'gone') add('thrown', t.to, 2);
      if (t.fate === 'tripped') add('fell', t.to, 3);
      if (t.act === 'shove') add('shoved', t.to, 5);
    } else if (t.to === it) {
      if (t.act === 'throw' && t.fate === 'hit') add('shoe', t.who, 1);
      if (t.fate === 'gone') add('out', t.who, 1);
      if (t.act === 'shove') add('shoved', t.who, 5);
    }
  }
  return all.sort((a, b) => a.rank - b.rank);
}

type Coming = Omit<Guest, 'with'> & { who: string };
/** Everybody who would be asked just now, as many of each side as there are chairs for. */
export function invited(s: Skirmish): Guest[] {
  const clans = known(s).slice(-THEIRS);
  const some: Coming[] = [];
  // The more bands there are the fewer come of each.
  const each = clans.length === 1 ? 3 : clans.length === 2 ? 2 : 1;
  for (const { banner, past } of clans) {
    const got = past!.result.held ? 'home' : 'in';
    const theirs = past!.theirs.map((_, i) => since(past!, i)[0]).sort((a, b) => Number(!!b) - Number(!!a));
    // Whoever has something of yours brings it along, and somebody has missed it.
    const hungry = s.taken.soup === banner && (s.people.find((p) => p.trait === 'hungry') ?? s.people.find((p) => p.trait !== 'goat'));
    for (let k = 0; k < each; k++) {
      const it = theirs[k];
      const talked = some.find((x) => x.banner === banner && x.who !== '')?.who ?? s.people.find((p) => p.trait !== 'goat')?.name ?? '';
      some.push({ name: '', trait: '', banner, got, ...(k === 0 && hungry ? { key: 'soup' as const, who: hungry.name } : it ? { key: it.key, who: it.who } : k >= theirs.length ? { key: 'heard' as const, who: talked } : { key: '' as const, who: '' }) });
    }
  }
  // Of ours come those with whom somebody has something.
  const need = (p: Person) => some.filter((x) => x.who === p.name).length + Number(p.trait === 'goat' && !s.taken.goat);
  const ours = s.people.map((p, i) => ({ p, i })).filter(({ p }) => !isKeep(p.trait) && !(p.trait === 'goat' && s.taken.goat)).toSorted((a, b) => need(b.p) - need(a.p) || a.i - b.i).slice(0, OURS)
    .map(({ p }): Coming => ({ name: p.name, trait: p.trait, banner: '', key: '', got: '', who: '' }));
  const all = [...some, ...ours];
  const guests = all.map(({ who, ...x }): Guest => ({ ...x, with: who === '' ? -1 : all.findIndex((y) => y.trait !== '' && y.name === who) }));
  // Whoever has nothing with anybody who is there has only the others to look at.
  for (const g of guests) if (g.with < 0) g.key = '';
  // The two who have put it out oftenest have both counted.
  const [first, second] = clans.filter((c) => c.out > 1).toSorted((a, b) => b.out - a.out).map((c) => guests.findIndex((g) => g.banner === c.banner));
  if (first !== undefined && second !== undefined) {
    const [a, b] = guests[first]!.key === '' ? [first, second] : [second, first];
    if (guests[a]!.key === '') Object.assign(guests[a]!, { key: 'count', with: b });
  }
  return guests;
}

/** Whether these two should not have been put beside each other, and why. */
export function trouble(guests: readonly Guest[], a: number, b: number): '' | 'feud' | 'boast' {
  const [x, y] = [guests[a], guests[b]];
  if (!x || !y) return '';
  if (x.with === b || y.with === a) return 'feud';
  return x.got !== '' && y.got !== '' && x.got !== y.got ? 'boast' : '';
}
/** Who sits to the left and to the right. */
export const beside = (chairs: readonly number[], at: number): [number, number] => [chairs[(at + chairs.length - 1) % chairs.length]!, chairs[(at + 1) % chairs.length]!];
/** Everybody who is having a bad evening, two by two. Whoever sits beside the aunt has their mouth full. */
export function quarrels(x: Supper): { a: number; b: number; why: 'feud' | 'boast' }[] {
  const fed = (at: number) => beside(x.chairs, at).includes(AUNT);
  return x.chairs.flatMap((a, at) => {
    const next = (at + 1) % x.chairs.length;
    const why = trouble(x.guests, a, x.chairs[next]!);
    return why === '' || fed(at) || fed(next) ? [] : [{ a, b: x.chairs[next]!, why }];
  });
}
/** The bands of whom somebody has had a good evening. */
export const pleased = (x: Supper): Banner[] => {
  const bad = quarrels(x).flatMap(({ a, b }) => [a, b]);
  return [...new Set(x.guests.flatMap((g, i) => (g.banner !== '' && !bad.includes(i) ? [g.banner] : [])))];
};
export const choosing = (s: Skirmish): boolean => laid(s) && s.supper.course >= COURSES;
export const seating = (s: Skirmish): boolean => laid(s) && s.supper.no < s.supper.guests.length;

const o = (check: Check, then: Act, otherwise: Act): Order => ({ if: check, do: then, else: otherwise });
/** Who stays, and what they have on their own cards. Each goes about it as they always have. */
const STAYS: Readonly<Partial<Record<Friend, readonly { name: string; order: Order; at: readonly [number, number] }[]>>> = {
  onion: [{ name: 'The onion', order: o('before', 'shove', 'wait'), at: [1, 3] }, { name: 'The other onion', order: o('before', 'shove', 'wait'), at: [3, 3] }],
  boot: [{ name: 'The left boot', order: o('near', 'throw', 'wait'), at: [1, 4] }, { name: 'The right boot', order: o('near', 'throw', 'wait'), at: [3, 4] }],
  ladle: [{ name: 'The ladle', order: o('near', 'hold', 'wait'), at: [2, 4] }, { name: 'The small ladle', order: o('before', 'shove', 'hold'), at: [1, 4] }],
  goose: [{ name: 'The goose', order: o('beside', 'left', 'wait'), at: [3, 4] }, { name: 'The other goose', order: o('before', 'shove', 'wait'), at: [2, 4] }],
  pillow: [{ name: 'The pillow', order: o('near', 'lie', 'wait'), at: [2, 3] }, { name: 'The spare pillow', order: o('down', 'help', 'hold'), at: [2, 4] }],
  aunt: [{ name: 'The aunt', order: o('before', 'shove', 'hold'), at: [2, 4] }],
};
/** The words that each of them would think of. */
const THINKS: Readonly<Partial<Record<Friend, { asks: readonly Check[]; does: readonly Act[] }>>> = {
  onion: { asks: ['before', 'near', 'pushed'], does: ['shove', 'step', 'wait'] }, boot: { asks: ['near', 'first', 'before'], does: ['throw', 'wait', 'back'] },
  ladle: { asks: ['near', 'before', 'pushed'], does: ['hold', 'shove', 'wait'] }, goose: { asks: ['beside', 'before', 'near'], does: ['left', 'right', 'swap', 'shove'] },
  pillow: { asks: ['near', 'down', 'before'], does: ['lie', 'help', 'hold'] }, aunt: { asks: ['before', 'near'], does: ['shove', 'hold', 'help'] },
};

/** Every card that such a one would think of. */
const cardsOf = (friend: Friend): Order[] => {
  const words = THINKS[friend];
  // Nobody makes a card for doing nothing.
  return words ? words.asks.flatMap((check) => words.does.filter((x) => x !== 'wait').flatMap((then) => [...new Set<Act>([...words.does, 'wait'])].map((otherwise) => o(check, then, otherwise)))) : [];
};
/** They stand up, each where they would have been of most use on the last visits. `kept` counts those that would have come to nothing. */
function joins(s: Skirmish, friend: Friend, kept: (line: readonly Spot[]) => number) {
  for (const { name, order, at } of STAYS[friend] ?? []) {
    s.people.push({ name, trait: friend === 'aunt' ? 'aunt' : 'guest', rested: false });
    const [x, y] = clothFor(s.line, at[0], at[1]);
    const line = [...s.line, { on: true, x, y, order: { ...order } }];
    const mine = line.length - 1;
    let most = kept(line);
    for (const [cx, cy] of open(s.line)) for (const card of cardsOf(friend)) {
      const other = line.map((q, i) => (i === mine ? { on: true, x: cx, y: cy, order: card } : q));
      const n = kept(other);
      if (n > most) [most, line[mine]] = [n, other[mine]!];
    }
    s.line = line;
  }
}
/** Tries for one of them with nobody there. */
const FEW = 8;
/** A visit has gone badly with them standing there, and they put their heads together. Nobody asks the player. */
export function ponders(s: Skirmish, ctx: Ctx, seen: boolean, helps: (line: readonly Spot[]) => boolean) {
  const all = cardsOf(s.supper.friend as Friend);
  if (all.length === 0) return;
  const from = seen ? 0 : ctx.roll(88, all.length);
  for (const [i, p] of s.people.entries()) {
    if (!stayed(p.trait) || !s.line[i]!.on) continue;
    for (let k = 0; k < (seen ? all.length : FEW); k++) {
      const order = all[(from + k) % all.length]!;
      if (!helps(s.line.map((q, j) => (j === i ? { ...q, order } : q)))) continue;
      s.line[i] = { ...s.line[i]!, order: { ...order } };
      ctx.tell('ponders', 7, { who: p.name, act: ACT_SAY[order.do], check: CHECK_SAY[order.if] });
      ctx.signal('ponders', `s${i}`);
      return;
    }
  }
}
/** Puts into another state of it what has been settled here since: who has been asked to put the candle out, and stands there now. */
export function settledAs(then: Skirmish, now: Skirmish): Skirmish | undefined {
  if (then.supper.friend === now.supper.friend) return undefined;
  const stays = now.people.flatMap((p, i) => (stayed(p.trait) ? [{ p, spot: now.line[i]! }] : []));
  const line = [...then.line];
  for (const { spot } of stays) { const [x, y] = clothFor(line, spot.x, spot.y); line.push({ ...spot, x, y }); }
  return { ...then, supper: now.supper, people: [...then.people, ...stays.map(({ p }) => p)], line };
}

const ALL = [{ value: 'all', say: 'all of them' }];
export const theOne = (g: Guest | undefined): string => (!g ? 'somebody' : g.banner === '' ? midway(g.name) : g.key === 'heard' ? 'the cousin' : `the one with the ${g.banner}`);
const TIMES = ['never', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'];

export const supperDeeds: Readonly<Record<string, DeedSpec<Skirmish>>> = {
  ...Object.fromEntries(([['invite', 'say that {what} are to be asked in', true], ['uninvite', 'say that {what} are not going to be asked in yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Skirmish>] => {
    const open = (s: Skirmish) => thought(s) && !laid(s) && s.supper.put !== put;
    return [key, {
      say, handOnly: true, light: true,
      slots: [{ name: 'what', options: (s) => (open(s) ? ALL : []) }],
      can: (s, { what }) => open(s) && what === 'all',
      act(s, _, ctx) {
        Object.assign(s.supper, { takes: put ? whole(s) : 0, put });
        ctx.tell(put ? 'invited' : 'uninvited', 9);
        return true;
      },
    }];
  })),
  lay: {
    say: 'ask {what} in, to sit down', handOnly: true, light: true,
    costs: (s) => `${whole(s)} ennui`,
    slots: [{ name: 'what', options: (s) => (ready(s) ? ALL : []) }],
    can: (s, { what }, ctx) => ready(s) && what === 'all' && ctx.ennui >= whole(s),
    act(s, _, ctx) {
      const n = whole(s);
      const guests = invited(s);
      // They do not come through the door in any order.
      const order = guests.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = ctx.roll(90 + i, i + 1); [order[i], order[j]] = [order[j]!, order[i]!]; }
      ctx.spend(n, 'to have them all sit down');
      Object.assign(s.supper, {
        takes: n, put: false, at: ctx.now, no: 0, course: 0, guests: order.map((i) => ({ ...guests[i]!, with: order.indexOf(guests[i]!.with) })), chairs: [AUNT + 1, ...Array<number>(guests.length + 1).fill(-1)],
      });
      // Whoever was at the edge of the light just then has been asked in as well.
      if (s.phase === 'edge') s.phase = 'quiet';
      ctx.first('rule', 'laid');
      ctx.tell('laid', 14, {}, undefined, READ);
      return true;
    },
  },
  seat: {
    say: 'have them sit down on {chair}', handOnly: true, light: true,
    slots: [{ name: 'chair', options: (s) => (seating(s) ? s.supper.chairs.flatMap((g, i) => (g === -1 ? [{ value: `h${i}`, say: `chair ${i + 1}` }] : [])) : []) }],
    can: (s, { chair = '' }) => seating(s) && s.supper.chairs[Number(chair.slice(1))] === -1,
    act(s, { chair = '' }, ctx) {
      const { supper: x } = s;
      const at = Number(chair.slice(1));
      const it = x.no;
      x.chairs[at] = it;
      x.at = ctx.now;
      x.no += 1;
      const why = beside(x.chairs, at).map((other) => trouble(x.guests, it, other)).find((y) => y !== '');
      if (why) ctx.first('failure', `beside-${why}`);
      // There was one chair too many. Nobody has asked who that was for.
      if (x.no === x.guests.length) {
        x.chairs[x.chairs.indexOf(-1)] = AUNT;
        ctx.first('place', 'aunt');
        ctx.tell('aunt', 14, cakes(x), undefined, READ);
      }
      return !why;
    },
  },
  serve: {
    say: 'let the evening go on', handOnly: true, light: true,
    can: (s) => laid(s) && !seating(s) && s.supper.course < COURSES,
    act(s, _, ctx) {
      s.supper.course += 1;
      s.supper.at = ctx.now;
      if (s.supper.course === COURSES) ctx.first('rule', 'late');
      return true;
    },
  },
  snuffs: {
    say: 'ask {who} to put the candle out', handOnly: true, light: true,
    slots: [{ name: 'who', options: (s) => (choosing(s) ? [...pleased(s.supper), 'aunt', 'nobody'].map((value) => ({ value, say: value === 'aunt' ? 'the aunt' : value === 'nobody' ? 'nobody' : `the one with the ${value}` })) : []) }],
    can: (s, { who }) => choosing(s) && (who === 'aunt' || who === 'nobody' || pleased(s.supper).includes(who as Banner)),
    act(s, { who }, ctx) {
      const { supper: x } = s;
      const friend = who as Friend;
      const glad = pleased(x);
      const clan = clanOf(s, friend as Banner);
      ctx.first('rule', `friend-${friend}`);
      ctx.tell(friend === 'aunt' ? 'snuff-aunt' : friend === 'nobody' ? 'snuff-nobody' : clan!.out > 0 ? 'snuff' : 'snuff-first', 16, { banner: friend, n: often(clan?.out ?? 0) }, undefined, READ);
      // Whoever had a good evening has not come with empty hands.
      const things = THINGS.filter((t) => s.taken[t] && (glad.includes(s.taken[t]) || s.taken[t] === friend));
      for (const t of things) delete s.taken[t];
      if (things.length > 0) ctx.tell('brought', 9, { things: things.map((t) => THING_SAY[t]).join(' and ') });
      // And whoever had one, and nothing further was said, leaves somebody at home the next time.
      if (friend === 'nobody') for (const c of s.clans) if (glad.includes(c.banner) && c.line.length > 1) c.line = c.line.slice(0, -1);
      Object.assign(x, { friend, guests: [], chairs: [], put: false, sat: 0, rest: 0, at: ctx.now });
      const been = foes(s).flatMap((c) => (c.past && !c.past.far ? [c.past] : []));
      joins(s, friend, (line) => been.filter((p) => against(s, p, line)).length);
      if (friend !== 'nobody') {
        ctx.first('place', 'seat-friend');
        ctx.tell(friend === 'aunt' ? 'stays-aunt' : 'stays-friend', 12, { banner: friend });
        // It is their own hand that puts it out, and the player’s that lights it again, or a habit’s.
        ctx.send('blow', 1);
      }
      return true;
    },
  },
};
const often = (n: number): string => (TIMES[n] ? `${TIMES[n]}, since anybody has counted` : 'more often than anybody has counted');
/** It stands on the table’s own page, and is not said over it as well. */
const READ = { way: 0, quiet: true } as const;
/** Whether they can be asked in at this moment. */
export const ready = (s: Skirmish): boolean => thought(s) && !laid(s) && s.phase !== 'fight' && s.rush.length === 0 && !s.relit;

const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());
/** What whoever stands in the door has brought along. */
export function arrives(x: Supper): string {
  const g = x.guests[x.no]!;
  const p = theOne(x.guests[g.with]);
  const it = cap(theOne(g));
  if (g.banner === '') {
    if (g.trait === 'goat') return 'The goat has sat down before it was asked, beside the tablecloth, and has begun with that. It will have to be given a chair all the same.';
    if (g.trait === 'stranger') return 'Somebody, who does not say where it is from, has become rather quiet. Half of them seem to know it. They are too polite to say so.';
    const n = x.guests.slice(0, x.no).filter((y) => y.banner === '' && y.trait !== 'goat' && y.trait !== 'stranger').length;
    return [`${g.name} has put on a clean collar, and says that one can sit anywhere. ${g.name} has never sat with any of them. They have only ever met standing up.`,
      `${g.name} would like to know whether one is to talk to them, and what about. Not about the candle, somebody says. That does not leave very much.`,
      `${g.name} has washed both hands, and is holding them away from everything. If they have come to eat, says ${g.name}, then they can also help to clear away.`][n % 3]!;
  }
  const P = cap(p);
  // The second of them who has the same trouble puts it in its own words.
  const again = x.guests.slice(0, x.no).filter((y) => y.banner !== '' && y.key === g.key && (g.key !== '' || y.got === g.got)).length;
  const says: Readonly<Record<Grudge, readonly string[]>> = {
    shoe: [`${it} has brought a shoe back. It is ${p}’s. It had come with some force. It is not to be put beside ${p}, it says, or there will be two of them.`,
      `${it} has a bump, and turns that side to the wall. It knows very well whose shoe that was. Anywhere, it says, but not beside ${p}.`,
      `${it} has asked whether everybody has got their shoes on. It means ${p}. It would like there to be somebody between them, or at least a table leg.`],
    out: [`${it} stays in the doorway until it has been asked in twice. The last time it was ${p} who showed it where the door was. It would rather not sit beside ${p}.`,
      `${it} has been here before, but not for long. It was ${p} who saw to that. It does not want to talk about it, and least of all to ${p}, on the next chair.`,
      `${it} has come in backwards. That is how it went out, it says, and it was ${p} who was holding the other end. If one could keep the two of them apart.`],
    fell: [`${it} looks at the floor before it comes in. The last time there was ${p} on it, and it fell its whole length. It would like somebody between them.`,
      `${it} walks round ${p} in a wide curve. The last time ${p} was lying down. One never knows, it says. Not on the chair beside that, please.`,
      `${it} has a plaster on its chin, and has seen ${p}. ${P} has only been lying there, says ${p}. That is what everybody says. They had better not be neighbours.`],
    candle: [`${it} says good evening to everybody but ${p}, whom it pushed into the candle the last time. It does not know how one begins. Not on the chair beside ${p}, at any rate.`,
      `${it} has brought some ointment. It is for ${p}, who was pushed into the candle, and it was only standing behind. It would be easier for both of them with somebody in between.`,
      `${it} has seen ${p}, and has looked at the candle, and then at its hands. ${P} still smells of it a little. If they do not have to sit side by side it need not be mentioned.`],
    struck: [`${it} keeps its hands where ${p} can see them. The last time there was a shoe, and ${p} still has the mark. They had better not sit side by side.`,
      `${it} has come in its socks, so that nobody need worry. ${P}, whom it hit with a shoe the last time, worries all the same. Not beside each other, if that can be done.`,
      `${it} has already said that it was not meant for ${p}. It was meant for the candle. ${P} would like to hear that from a little further away.`],
    thrown: [`${it} nods to ${p}, as one does to somebody whom one has carried out of a room. ${P} does not nod. They ought to have somebody between them.`,
      `${it} says that ${p} is lighter than one would think. It is the only one who laughs. It would be better not to have ${p} on the next chair.`,
      `${it} has held the door open for ${p}, out of habit. ${P} did not find that funny. A chair or two apart might help.`],
    shoved: [`${it} and ${p} have never been introduced. They have only pushed each other, the last time, forwards and back, for quite a while. It would be awkward to sit side by side.`,
      `${it} knows ${p}, but only from very close. They have leant on each other half the night, and neither has said a word. Not on the next chair, it says. One would not know where to put one’s hands.`,
      `${it} has looked for ${p}, and has found ${p}, and has sucked in its stomach. They have shoved each other as far as one can. There ought to be a chair between them.`],
    count: [`${it} has counted how often it has put your candle out, and has brought the list. So has ${p}. The lists do not agree. They should not be able to see each other’s.`],
    soup: [`${it} has brought your own soup, in your own pot, and says that it is an old recipe of theirs. ${P} knows that pot. It would be better if ${p} did not have to pass it.`],
    heard: [`A cousin. It was not there the last time, and has heard all about ${p}. It has been told not to mention it, and can think of nothing else. Not beside ${p}, if that can be done.`,
      `Another cousin. It has asked in the doorway which one is ${p}, quite loudly, and then said “Oh.” They had better not sit side by side.`],
    '': g.got === 'in' ? [`${it} has wiped its feet, and has gone out again to wipe them properly. It has nothing against anybody. It has always walked in past all of them, and never seen what they look like.`,
      `${it} knows the way, and goes first. It has nothing against anybody. It has asked whether one may also stay this time, or whether that would be unusual.`]
      : [`${it} has put on something clean, has brought nothing, and says so. It has nothing against anybody. It has never got near enough.`,
        `${it} looks round, and round again. So this is what it looks like from inside. It has nothing against anybody. It would only like to see the candle from its chair.`],
  };
  const all = says[g.key];
  return all[again % all.length]!;
}
/** What comes of the last chair that was given away. */
export function sits(x: Supper): string {
  if (x.no === 0) return '';
  const at = x.chairs.indexOf(x.no - 1);
  const it = theOne(x.guests[x.no - 1]);
  for (const other of beside(x.chairs, at)) {
    const why = trouble(x.guests, x.no - 1, other);
    const y = theOne(x.guests[other]);
    if (why === 'feud') return `${cap(it)} and ${y} have each moved their chair a little. There is a good deal of tablecloth between them now, and it is being looked at.`;
    if (why === 'boast') { const [a, b] = x.guests[other]!.got === 'in' ? [y, it] : [it, y]; return `${cap(a)} put your candle out the last time, and ${b} did not. It has taken one sentence to get to that.`; }
  }
  if (!beside(x.chairs, at).some((g) => g >= 0 && g < AUNT)) return `${cap(it)} sits, and looks at the ${['spoon', 'tablecloth', 'candle'][x.no % 3]!}.`;
  return `${cap(it)} sits. ${['Somebody has said something about the weather, and it was well received.', 'The neighbours have moved up a little, although there was room.', 'There has been a short talk about chairs. Everybody was in favour of them.'][x.no % 3]!}`;
}
/** The two who sit beside the aunt. */
function cakes(x: Supper): { a: string; b: string } {
  const [a, b] = beside(x.chairs, x.chairs.indexOf(AUNT)).map((g) => (x.guests[g] ? theOne(x.guests[g]) : 'you'));
  return a === 'you' ? { a: b!, b: a } : { a: a!, b: b! };
}
/** What is said as somebody puts it out, who has done that so many times before. */
export const farewell = (who: string, out: number): string =>
  supperTales[who === 'aunt' ? 'snuff-aunt' : who === 'nobody' ? 'snuff-nobody' : out > 0 ? 'snuff' : 'snuff-first']!.say[0]!({ banner: who, n: often(out) });
/** The evening, one thing after the other. */
export function evening(x: Supper): string {
  const bad = quarrels(x);
  const name = (i: number) => theOne(x.guests[i]);
  const inside = x.guests.find((g) => g.got === 'in');
  switch (x.course) {
    case 0: return supperTales.aunt!.say[0]!(cakes(x));
    case 1: return bad[0] ? `The soup goes round, and gets as far as ${name(bad[0].a)}, who holds on to it for longer than anybody needs to. ${cap(name(bad[0].b))} says that it is quite all right, one had eaten. ${bad.length > 1 ? 'There are other places at the table where it is quiet as well.' : 'The others go on eating very softly.'}`
      : 'The soup goes round, from hand to hand, all the way, and comes back to you with something left in it. That has never happened. Everybody pretends that it always does.';
    case 2: return inside ? `${cap(theOne(inside))} tells how it put the candle out, and what was going through its head. Everybody at the table was there. They listen to the end, and one of yours asks how it went on.`
      : 'One of them asks what it is like to have it burning every night. Yours think about that. One gets used to it, says one of them. They all look down at their plates, theirs and yours.';
    case 3: return 'The aunt has asked what it is that you all do together in the evenings. It has been quiet for a moment. “We see each other a good deal,” says one of them.';
    default: return 'It has got late. Nobody has said anything for some time, and they are all looking at the same thing. It is burning, as it does. One of them is sitting on its hands. Somebody will have to put it out, so that they can go home.';
  }
}

const said = (text: string): TaleSpec<Skirmish> => ({ say: [() => text] });
export const supperTales: Readonly<Record<string, TaleSpec<Skirmish>>> = {
  'table-1': said('On its way out one of them stopped at the table, and counted the chairs. It did not say what for. Then it counted them once more, with a finger.'),
  'table-2': said('One of them has asked, in passing, what you do on the other evenings. The ones on which nobody comes.'),
  asked: { stays: thought, say: [() => 'They have been here so often, and have only ever seen the one thing. Somebody by the wall says that one could ask them in for once, all of them, to sit down. Somebody would have to say who sits beside whom.'] },
  'asked-again': { stays: thought, say: [() => 'Somebody by the wall says that one could ask them all in for once, to sit down. It was done before, they say, in some other life. Somebody had worked out beforehand who was to sit where. It is still being talked about.'] },
  invited: said('You have said that they are to be asked in. Word has gone round out there. If one listens one can hear somebody ironing.'),
  uninvited: said('You have said that it cannot be this week. Out there in the dark one can hear somebody taking off a collar.'),
  laid: said('The cloth is on the table. It is the same cloth, turned over. The cards have come off the sleeves, and stand in front of the plates with a name on the back. Nobody can be sent anywhere tonight. Whoever sits, sits.'),
  aunt: { say: [(d) => `There was one chair left over, and it was not a mistake. The aunt has come, with a cake. Nobody has asked her. ${cap(String(d.a))} and ${d.b} have each been given a piece already, and another. Whoever sits beside her has their mouth full.`] },
  snuff: { say: [(d) => `You ask the one with the ${d.banner}. It looks behind itself, to see whom you mean. Then it gets up, and pulls its sleeves straight, and bends down, and asks whether you are sure. It has put this candle out ${d.n}. It has never been so careful with it.`] },
  'snuff-first': { say: [(d) => `You ask the one with the ${d.banner}. It has never once got as far as this. It gets up, and bends down, and has wanted to for so long that it takes three goes. The others look at the ceiling until it is done.`] },
  'snuff-aunt': said('The aunt does it with two fingers, in passing, on her way to the washing-up. They have all seen it. So that is how one does it. For a while nobody can think of anything to say in the dark.'),
  'snuff-nobody': said('You let it burn. They have all nodded, as if that was what they had been going to say. They thank you, one after the other, and each of them has turned round once more in the doorway, and it was not you that they looked at.'),
  'stays-friend': { say: [(d) => `In the morning two of the ones with the ${d.banner} are still there. They have stood themselves beside your people, with their own cards on their sleeves. You can tell them where to stand. The rest they have always done like that.`] },
  'stays-aunt': said('The aunt is staying for a few days. She has stood herself in front of the candle, and has asked who all these people are who keep coming in, and whether they have eaten.'),
  brought: { say: [(d) => `When they have gone ${d.things} ${/ and |shoes/.test(String(d.things)) ? 'are' : 'is'} by the wall. Nobody has mentioned it. It has been washed.`] },
  ponders: { many: 'times that somebody on your side thought again', say: [
    (d) => `${d.who} has thought about it. From now on, if ${String(d.check).replace('you', 'it')}, it is going to ${d.act}. You have not been asked.`,
    (d) => `${d.who} has turned its card over and written something else on it: to ${d.act}, if ${String(d.check).replace('you', 'it')}. It has covered that with one hand while you were looking.`,
  ] },
  'after-friend': { say: [(d) => `The ones with the ${d.banner} have hung their banner up beside yours. You had none. They have seen to that as well.`] },
  'after-aunt': said('The aunt has knitted something for the candle. Everybody has agreed to say nothing about it, and by now there is one for each of them.'),
  'after-nobody': said('They still come for it. It is only that by now they ask how everybody is, before they begin.'),
};
