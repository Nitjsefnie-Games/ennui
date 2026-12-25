import type { Game, Witness } from '../core/game.ts';
import { isLeave, passes } from '../core/habits.ts';
import type { Call, Ctx, DoCard, Habit, Life, Need, Tale, Tick, Touch } from '../core/types.ts';
import { SLATE } from '../twists/tasks.ts';
import { Reasons } from './why.ts';

/** What there is to know of a night that is tried, taken from the rules as they were followed in it: who changed what the cards go by, when something was over and why nobody brought it back, and how trouble got past whoever is there for it. */

type Tally<K> = Map<K, number>;
export const add = <K>(to: Tally<K>, key: K, n = 1): void => { to.set(key, (to.get(key) ?? 0) + n); };
const within = <K, V>(of: Map<K, V>, key: K, make: () => V): V => of.get(key) ?? of.set(key, make()).get(key)!;

/** What kept a habit from doing something: one of its cards, by its place on it, and in words where that was no matter of an if. */
export interface Held {
  h: number;
  card: number;
  say?: string | undefined;
}
/** How often a card held a habit back, and why the last time. */
export interface Times {
  n: number;
  say?: string | undefined;
}
/** How often somebody was called meanwhile, what held them back, and what came of it the last time that they did something and it was no good. */
export interface Asked {
  n: number;
  held: Map<number, Times>;
  vain?: string | undefined;
}
/** A stretch in which something was not as it had to be. */
export interface Gap {
  from: Tick;
  to: Tick;
  /** It was not so when the night began. */
  first?: true;
  /** It was not so any more when the night was over. */
  last?: true;
  /** What was told as it ended, and which habit had just done something. With neither it was over by itself. */
  tale?: Tale | undefined;
  h?: number | undefined;
  /** The habit that made it so again. */
  by?: number;
  /** Who was called meanwhile, how often, and by which card each was held back. */
  asked: Map<number, Asked>;
}
/** How something that goes wrong got past the habits that are there for it. */
export type Past =
  /** One of its cards said no, or what it does could not be done. */
  | ({ how: 'held' } & Held)
  /** It came with something that nobody waits for. `h` waits for something else that comes with the same trouble. */
  | { how: 'other'; when: string; h: number }
  /** It had done what it does, and `then` had done something in the same place since. */
  | { how: 'did'; h: number; then?: number }
  /** Nothing had come up that anybody could wait for. This one had done something just before. */
  | { how: 'unheard'; then?: number }
  /** It is not told what a habit could wait for, but whose doing it was. */
  | { how: 'by'; h: number }
  /** Nobody is there for it. */
  | { how: 'nobody'; when: string };
/** `after` holds how many seconds before it something had been done, of each time where something had. */
export interface Pasts { n: number; of: Past; after: number[]; }

/** Which habits have made something so, and which have put an end to it, by how often. What none of them ever does goes by itself, as the year and the sea do. */
export interface Moved {
  on: ReadonlyMap<number, number>;
  off: ReadonlyMap<number, number>;
}

export interface Watched {
  /** For each need that has to be so for some time, and each thing that it asks: whose doing that is. */
  moved: readonly (readonly Moved[])[];
  /** For each thing that cards go by, as `pastime.sense`, how often each habit has changed it. */
  changes: ReadonlyMap<string, ReadonlyMap<number, number>>;
  /** For each need about how things are, when it was not so. Empty for any other. */
  gaps: readonly (readonly Gap[])[];
  /** For each thing that went wrong, as `pastime.tale`, how it got past, each way with how often. */
  past: ReadonlyMap<string, readonly Pasts[]>;
  /** By which card each habit was held back, and how often. */
  held: ReadonlyMap<number, ReadonlyMap<number, Times>>;
  /** What has come from other places, as `pastime.key` of its `sends`, where trouble was signalled as it came. */
  came: ReadonlySet<string>;
  /** How often each habit put somebody or something where such a thing is made, as `pastime.thing`. */
  made: ReadonlyMap<string, ReadonlyMap<number, number>>;
}

const nameOf = ({ p, key }: { p: string; key: string }): string => `${p}.${key}`;
const taleOf = ({ p, kind }: Tale): string => `${p}.${kind}`;
/** Whether a place is one that nothing goes on in by itself: whatever is there has been put there by a habit. */
const isRoom = (game: Pick<Game, 'pastimes'>, p: string): boolean => (game.pastimes.get(p)?.no ?? 0) < 0;
/** Whether it stands for all that nobody else sees to: that goes by nothing which there is in its room. */
const isElse = (game: Pick<Game, 'pastimes'>, { p, key }: { p: string; key: string }): boolean => !!game.pastimes.get(p)?.signals[key]?.otherwise;
/** What the slate goes by: whatever its cards ask, and what can be asked of a room in which it does something. */
export function goesBy(game: Pick<Game, 'pastimes'>, habits: readonly Habit[]): { p: string; key: string }[] {
  const all = habits.filter((x) => x.on && x.id >= SLATE).flatMap((x) => [...x.ifs, ...[...(isElse(game, x.when) ? [] : [x.when]), ...x.dos].filter((c) => isRoom(game, c.p)).flatMap((c) => Object.keys(game.pastimes.get(c.p)!.senses).map((key) => ({ p: c.p, key })))]);
  return [...new Map(all.map(({ p, key }) => [`${p}.${key}`, { p, key }])).values()];
}

/** Which plain fields and lists of a state a sense reads: one that sets a timer anew changes what it goes by, although that says “running” before and after. */
function fieldsOf(read: (s: unknown) => unknown, s: unknown): string[] {
  const seen = new Set<string>();
  read(new Proxy(s as object, { get(of, key) { const v = Reflect.get(of, key) as unknown; if (typeof key === 'string' && (typeof v !== 'object' || Array.isArray(v))) seen.add(key); return v; } }));
  return [...seen];
}

/** What a lot of something that goes wrong is called where that says what happened: “times that a draught put it out”. Anything else goes by who or what was there. */
export const HAPPENS = /^times (?:that )?(.+)$/;

/** Watches one night as it is lived. */
export class Watch implements Pick<Witness, 'asks' | 'call' | 'tale' | 'signal' | 'stuck' | 'sent' | 'touched'> {
  readonly #game: Game;
  readonly #needs: readonly Need[];
  readonly #habits: ReadonlyMap<number, Habit>;
  readonly #reasons: Reasons;
  /** Set once the night has begun: it is the same life all night, and goes on changing. */
  #life: Life | undefined;
  #look: ((p: string) => Ctx) | undefined;
  readonly #goes: { p: string; key: string; fields?: string[] }[];
  readonly #changes = new Map<string, Tally<number>>();
  readonly #held = new Map<number, Map<number, Times>>();
  #before: string[] = [];
  /** What the slate waits for in a room, each with what that goes by. */
  readonly #waited: ReadonlyMap<string, Set<string>>;
  readonly #so: (boolean | undefined)[];
  readonly #gaps: Gap[][];
  /** For each need, how often each thing went wrong while it was so and stayed so. */
  readonly #stood: Tally<string>[];
  readonly #moved: { so?: boolean; on: Tally<number>; off: Tally<number> }[][];
  /** The last thing that has gone wrong in each place since anybody looked. */
  #wrong: Record<string, Tale> = {};
  /** What has come up last, for whatever can go wrong with it, with who was asked and who has done something since. All of it is counted in one row. */
  readonly #shows = new Map<string, string[]>();
  readonly #shown: ReadonlySet<string>;
  readonly #heard = new Map<string, { at: Tick; no: number; asked: { h: number; at: Tick; card: number; did: boolean }[]; since: number[] }>();
  readonly #last = new Map<string, number>();
  readonly #doer = new Map<string, { h: number; at: Tick }>();
  /** Who has done something in a place last, by what they wait for. */
  readonly #doerFor = new Map<string, number>();
  readonly #past = new Map<string, Map<string, Pasts>>();
  #no = 0;
  /** What one place has sent to another last, and from where each thing that comes up has come so far. */
  #sent: { at: Tick; from: string; key: string; to: string } | undefined;
  readonly #from = new Map<string, Set<string>>();
  readonly #came = new Set<string>();
  /** Where other places make what they send. */
  readonly #sources: ReadonlySet<string>;
  readonly #made = new Map<string, Tally<number>>();
  /** Who has been asked, and has not been heard of yet: whatever is told meanwhile is their doing. */
  acting: number | undefined;

  constructor(game: Game, needs: readonly Need[], places: readonly string[], habits: readonly Habit[]) {
    this.#game = game;
    this.#needs = needs;
    this.#habits = new Map(habits.filter((x) => x.on).map((x) => [x.id, x]));
    this.#goes = goesBy(game, habits);
    this.#waited = new Map(habits.filter((x) => x.on && x.id >= SLATE && isRoom(game, x.when.p) && !isElse(game, x.when)).map((x) => [nameOf(x.when), new Set<string>()]));
    this.#sources = new Set([...game.pastimes].flatMap(([p, { sends = {} }]) => (places.includes(p) ? [] : Object.values(sends).map((x) => `${p}.${x.what}`))));
    this.#so = needs.map(() => undefined);
    this.#gaps = needs.map(() => []);
    this.#stood = needs.map(() => new Map());
    this.#moved = needs.map((need) => (need.of === 'time' ? need.so.map(() => ({ on: new Map(), off: new Map() })) : []));
    for (const p of places) for (const [key, { shows = [] }] of Object.entries(game.pastimes.get(p)?.signals ?? {})) for (const kind of shows) within(this.#shows, `${p}.${kind}`, () => []).push(`${p}.${key}`);
    this.#shown = new Set([...this.#shows.values()].flat());
    // Whoever helps from another place has reasons of their own.
    this.#reasons = new Reasons(game, new Set(habits.filter((x) => this.#shown.has(nameOf(x.when)) || x.dos.some((d) => places.includes(d.p))).map((x) => x.id)));
  }

  /** The night begins, or goes on: what is so at this moment. */
  look(life: Life): void {
    this.#life = life;
    this.#look ??= (p) => this.#game.look(life, p);
    if (this.#before.length === 0) this.#before = this.#now();
    this.#sees();
  }
  #read({ p, key }: { p: string; key: string }): unknown {
    const place = this.#life!.pastimes[p];
    return place && this.#game.pastimes.get(p)?.senses[key]?.read(place.s, this.#look!(p));
  }
  /** What each thing is that the slate goes by, with the fields behind it. */
  #now(): string[] {
    return this.#goes.map((x) => {
      const s = this.#life!.pastimes[x.p]?.s as Record<string, unknown> | undefined;
      if (!s) return '';
      const { read } = this.#game.pastimes.get(x.p)!.senses[x.key]!;
      x.fields ??= isRoom(this.#game, x.p) ? fieldsOf((y) => read(y, this.#look!(x.p)), s) : [];
      return JSON.stringify([this.#read(x), ...x.fields.map((key) => s[key])]);
    });
  }
  /** Whether each need is so by now, and who has changed that, if it was a habit. */
  #sees(h?: number): void {
    const life = this.#life;
    if (!life) return;
    this.#needs.forEach((need, i) => {
      if (need.of !== 'time' && need.of !== 'morning') return;
      const cards = need.of === 'time' ? need.so : [need.so];
      const each = cards.map((c) => { const v = this.#read(c); return v !== undefined && passes(c, v as string); });
      this.#moved[i]!.forEach((x, k) => {
        const now = each[k]!;
        if (h !== undefined && x.so !== undefined && now !== x.so) add(now ? x.on : x.off, h);
        x.so = now;
      });
      // Of what counts only each so many-th time nothing is over in between.
      if (need.of === 'time' && need.every) return;
      const so = each.every(Boolean);
      const [was, gaps] = [this.#so[i], this.#gaps[i]!];
      this.#so[i] = so;
      if (so && was) for (const p of new Set(cards.map((c) => c.p))) if (this.#wrong[p]) add(this.#stood[i]!, taleOf(this.#wrong[p]));
      if (so === was || (so && was === undefined)) return;
      if (!so) {
        const told = cards.flatMap((c, k) => (each[k] ? [] : this.#wrong[c.p] ?? []))[0];
        // Beside a habit that has just done something only that is a cause which says what happened: whatever else was told in the same moment came of the same deed.
        const tale = h !== undefined && told && !HAPPENS.test(this.#game.pastimes.get(told.p)!.tales[told.kind]!.many!) ? undefined : told;
        gaps.push({ from: told?.at ?? life.now, to: life.now, asked: new Map(), ...(was === undefined ? { first: true as const } : { tale, h }) });
      } else Object.assign(gaps.at(-1)!, { to: life.now, ...(h !== undefined && { by: h }) });
    });
    this.#wrong = {};
  }

  asks({ id }: Habit, look: (p: string) => Ctx): void {
    this.acting = id;
    if (!this.#life) return;
    this.#look = look;
    this.#sees();
    this.#before = this.#now();
  }
  stuck(h: Habit, card: number, tried: boolean, s: unknown, ctx: Ctx): void { this.#reasons.stuck(h, card, tried, s, ctx); }
  sent(at: Tick, from: string, key: string, to: string): void { this.#sent = { at, from, key, to }; }
  touched({ id }: Habit, _: Tick, p: string, all: readonly Touch[]): void {
    for (const { what, less } of all) if (less === undefined && this.#sources.has(`${p}.${what}`)) add(within(this.#made, `${p}.${what}`, () => new Map<number, number>()), id);
  }
  signal(at: Tick, p: string, key: string): void {
    const name = `${p}.${key}`;
    if (this.#sent?.at === at && this.#sent.to === p) {
      within(this.#from, name, () => new Set<string>()).add(this.#sent.from);
      if (this.#shown.has(name)) this.#came.add(`${this.#sent.from}.${this.#sent.key}`);
    }
    // What has become another in the moment in which it comes up is what it goes by: a timer that has run out.
    if (this.#life && this.#waited.has(name)) {
      const now = this.#now();
      this.#goes.forEach((x, i) => { if (x.p === p && now[i] !== this.#before[i]) this.#waited.get(name)!.add(nameOf(x)); });
      this.#before = now;
    }
    if (this.#shown.has(name)) this.#heard.set(name, { at, no: ++this.#no, asked: [], since: [] });
  }
  call(h: Habit, call: Call, did: readonly DoCard[]): void {
    this.acting = undefined;
    if (!this.#life || call.by !== undefined) return;
    const done = did.filter((d) => !isLeave(d));
    if (done.length > 0) {
      const now = this.#now();
      this.#goes.forEach((x, i) => { if (now[i] !== this.#before[i]) add(within(this.#changes, nameOf(x), () => new Map<number, number>()), h.id); });
      this.#before = now;
    }
    // Whoever has done something was not held back, whatever came of it.
    const isHeld = call.card > 0 && done.length === 0;
    if (isHeld) this.#holds(within(this.#held, h.id, () => new Map()), h, call);
    this.#gaps.forEach((gaps, i) => {
      if (this.#so[i] !== false) return;
      const mine = within(gaps.at(-1)!.asked, h.id, (): Asked => ({ n: 0, held: new Map() }));
      mine.n += 1;
      if (isHeld) this.#holds(mine.held, h, call);
      else if (call.card > h.ifs.length) mine.vain = this.#reasons.at(h.id, call.at);
    });
    this.#sees(done.length > 0 ? h.id : undefined);
    const mine = this.#heard.get(nameOf(h.when));
    const acts = [...new Set(done.map((d) => d.p))];
    for (const [name, x] of this.#heard) if (x !== mine && acts.some((p) => name.startsWith(`${p}.`))) x.since.push(h.id);
    if (mine) {
      if (mine.at === call.at && !call.asked) mine.asked.push({ h: h.id, at: call.at, card: call.card, did: done.length > 0 });
      else if (acts.includes(h.when.p)) mine.since.push(h.id);
    }
    for (const p of acts) {
      this.#doer.set(p, { h: h.id, at: call.at });
      this.#doerFor.set(`${p} ${nameOf(h.when)}`, h.id);
    }
  }
  #holds(to: Map<number, Times>, h: Habit, { at, card }: Call): void {
    const mine = within(to, card, (): Times => ({ n: 0 }));
    mine.n += 1;
    if (card > h.ifs.length) mine.say = this.#reasons.at(h.id, at) ?? mine.say;
  }
  tale(t: Tale): void {
    this.#reasons.tale(t);
    const spec = this.#game.pastimes.get(t.p)?.tales[t.kind];
    if (!spec?.bad || !spec.many) return;
    this.#wrong[t.p] = t;
    const name = `${t.p}.${t.kind}`;
    const signals = this.#shows.get(name);
    // The tale names whoever was called last for that, and that may have been somebody who did something elsewhere.
    const blamed = this.#habits.get(t.h);
    const by = signals || !blamed ? undefined : t.h === this.acting ? t.h : this.#doerFor.get(`${t.p} ${nameOf(blamed.when)}`);
    if (!signals && by === undefined) return;
    const [of, after]: [Past, Tick?] = !signals ? [{ how: 'by', h: by! }] : this.#gotPast(t, signals, this.#last.get(name) ?? 0);
    this.#last.set(name, ++this.#no);
    // Whom it was about is another each time, and the same way all the same.
    const { say: _, ...way } = of as Past & { say?: string };
    const mine = within(within(this.#past, name, () => new Map<string, Pasts>()), JSON.stringify(way), (): Pasts => ({ n: 0, of, after: [] }));
    mine.n += 1;
    if (after !== undefined) mine.after.push(after);
  }
  /** Whether a habit is there for such trouble: it waits for what comes with it, and does something in that place, or, where nobody does anything there, in the one that it has come from. Whoever does something else on the same occasion has nothing to do with it. */
  #isThere(p: string, signals: readonly string[]): Habit[] {
    const all = [...this.#habits.values()].filter((x) => signals.includes(nameOf(x.when)) && x.dos.some((d) => !isLeave(d)));
    const near = all.filter((x) => x.dos.some((d) => d.p === p));
    return near.length > 0 ? near : all.filter((x) => x.dos.some((d) => this.#from.get(nameOf(x.when))?.has(d.p)));
  }
  #gotPast({ p, at }: Tale, signals: readonly string[], since: number): [Past, Tick?] {
    const heard = signals.flatMap((name) => { const x = this.#heard.get(name); return x && x.no > since ? [{ name, ...x }] : []; }).sort((a, b) => b.no - a.no);
    const there = this.#isThere(p, signals);
    const [last] = heard;
    const doer = this.#doer.get(p);
    if (!last) return [{ how: 'unheard', ...(doer && at - doer.at <= JUST && { then: doer.h }) }];
    if (there.length === 0) return [{ how: 'nobody', when: last.name }];
    const mine = last.asked.filter((x) => there.some((y) => y.id === x.h));
    const did = mine.find((x) => x.did);
    if (did) { const then = last.since.at(-1); return [{ how: 'did', h: did.h, ...(then !== undefined && { then }) }, at - last.at]; }
    // What came just before that was the time to do something as well, and something held them back then. What is longer ago has nothing to do with this.
    const near = heard.filter((x) => at - x.at <= NEAR);
    const no = mine[0] ?? near.flatMap((x) => (x.asked.some((y) => y.did) ? [] : x.asked)).find((x) => x.card > 0 && there.some((y) => y.id === x.h));
    if (no && no.card > 0) return [{ how: 'held', h: no.h, card: no.card, ...(no.card > this.#habits.get(no.h)!.ifs.length && { say: this.#reasons.at(no.h, no.at) }) }];
    const earlier = near.find((x) => x.asked.some((y) => y.did && there.some((z) => z.id === y.h)));
    const h = earlier?.asked.find((y) => y.did && there.some((z) => z.id === y.h))!.h ?? there.find((x) => nameOf(x.when) !== last.name)?.id;
    return h === undefined ? [{ how: 'unheard' }] : [{ how: 'other', when: last.name, h }, earlier && at - earlier.at];
  }

  /** The night is over. */
  ends(): Watched {
    const now = this.#life?.now ?? 0;
    this.#gaps.forEach((gaps, i) => { if (this.#so[i] === false) Object.assign(gaps.at(-1)!, { to: now, last: true }); });
    // What is told as often while it goes on being so has only been told in the same moment.
    this.#gaps.forEach((gaps, i) => {
      const ended: Tally<string> = new Map();
      for (const { tale } of gaps) if (tale) add(ended, taleOf(tale));
      for (const x of gaps) if (x.tale && (this.#stood[i]!.get(taleOf(x.tale)) ?? 0) >= ended.get(taleOf(x.tale))!) x.tale = undefined;
    });
    // What somebody could ask of a room, and nobody on the slate asks or changes, is no concern of theirs.
    const asked = new Set([...this.#habits.values()].filter((x) => x.id >= SLATE).flatMap((x) => x.ifs.map(nameOf)));
    // What never came up all night may be just what somebody else keeps from coming, and nobody knows by which of these.
    for (const [name, by] of this.#waited) for (const x of by.size > 0 ? by : this.#goes.map(nameOf).filter((y) => y.startsWith(name.slice(0, name.indexOf('.') + 1)))) asked.add(x);
    const theirs = new Map(this.#goes.map(nameOf).filter((x) => asked.has(x) || [...(this.#changes.get(x)?.keys() ?? [])].some((id) => id >= SLATE)).map((x) => [x, this.#changes.get(x) ?? new Map<number, number>()]));
    return { moved: this.#moved, changes: theirs, gaps: this.#gaps, held: this.#held, past: new Map([...this.#past].map(([name, x]) => [name, [...x.values()]])), came: this.#came, made: this.#made };
  }
}
/** Seconds in which somebody who has done something has only just done so, and in which one sign of trouble belongs to the next. */
const [JUST, NEAR] = [60, 90];
