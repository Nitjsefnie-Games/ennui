import { arrange, standing, type Arranged, type Stood } from '../core/byhand.ts';
import type { Game, Witness } from '../core/game.ts';
import { actedBy, isForetold, LONG, isNightNow, lastNight, touch, type Evening, type Said, type Told } from '../core/evening.ts';
import { read, write, type Begun, type Beside, type Ended, type Judged, type Kept, type Lacked, type Save, type Sheet, type Went, type Wish } from '../core/save.ts';
import type { DoCard, Habit, Input, Keepsake, Lack, Life, Story, Tale, Tick, Touch } from '../core/types.ts';
import { canPromise, promisedBy, type Vow } from './inname.ts';
import { rightOf } from '../twists/right.ts';
import { asNow, isBare } from '../twists/tasks.ts';
import { LARGE } from './large.ts';
import { Minutes } from './minutes.ts';
import { Theirs } from './theirs.ts';
import { foretoldIn } from './verdict.ts';
import { Reasons } from './why.ts';
import { EARNED, isSame, REMEMBERED, Worked } from './worked.ts';

const KEY = 'ennui';
/** Which lives this browser has seen, by their seeds, the latest last: whoever brings one of them has had it before. */
const [SEEN, MANY] = [`${KEY}-seen`, 50];
/** Shorter absences than this are not worth a story. */
const ABSENCE = 60;
/** Seconds without a sign of life after which an open page is taken for a forgotten one. */
const STILL = 600;
/** Nobody is made to wait for more than this to be worked out. */
const LONGEST = 60 * 86_400;

/** Of so many absences it is remembered how each place went: the night before is still among them after a few short breaks. */
const WENT = 6;
/** All that a place lacks, in a sentence for each of them (`say`) and one by one. */
export interface Lacks {
  p: string;
  say: string;
  all: readonly Lack[];
}
/** After so long somebody is told once more of what a place still lacks. */
const DAYS = 3 * 86_400;
/** More often than anything is said. */
export const KNOWN = 99;
/** What `said` keeps of a life that somebody else has lived: 1 while it has only just been brought, and `KNOWN` once they have been met there. */
export const BROUGHT = 'brought';

/** So many drafts are kept for whoever comes back to them. */
const DRAFTS = 3;
const NOTHING: Beside = { drafts: [], struck: [] };

type Known = Pick<Ended, 'arranged' | 'stood' | 'stayed' | 'stayedAt' | 'promise' | 'promised' | 'foretold' | 'acted' | 'earned'>;

/** Several habits, by their ids in a row. */
const key = (some: readonly Pick<Habit, 'id'>[]): string => some.map((x) => x.id).join();
/** What happens without anybody doing anything. */
const PASSING: readonly Input['do'][] = ['pass', 'leave', 'return'];

/** Keeps the life in step with the clock and in the browser's storage. The only place that reads a clock. */
export class Session {
  life: Life;
  /** The life as it was at the last departure. */
  left: Life | undefined;
  /** An absence that the player has kept, for as long as this life lasts. */
  kept: Kept | undefined;
  /** The one that has just given way to it, for as long as the page is open. */
  #older: Kept | undefined;
  /** Up to which moment the player has looked through the words for habits, once they have looked at all. */
  read: Tick | undefined;
  /** Habits that were laid to rest together, by their ids, the last of them first. */
  laid: readonly (readonly number[])[] = [];
  #awake: Readonly<Record<string, Said>> = {};
  /** The life before this one, until something has been done in this one. */
  ended: Ended | undefined;
  /** How long the last absence was, in seconds, until the player has been told. */
  away = 0;
  /** How much ennui was used up in it, beside what it made. */
  used = 0;
  /** Whether that was a long one that made no ennui, for as long as nobody has been told that it does not. */
  unbored = false;
  #told = false;
  /** How often the player has been told of something that is said only once or twice, in whichever life. */
  said: Readonly<Record<string, number>> = {};
  /** How each place was said to have gone, in the last absences somebody was told of. */
  #went: readonly Went[] = [];
  /** What the player has changed since the last night, or since they began, and what they had changed before it. */
  #evening: Evening = {};
  tried: Evening | undefined;
  /** What has been said to come of all of that together, as it is now, and what had been said of what was changed before the last night: `null` where nobody has, and nothing where nobody could. */
  #promise: Said | null | undefined;
  promised: Said | null | undefined;
  /** What had been said of each habit before it. */
  foretold: Readonly<Record<string, Told>> | undefined;
  /** What the player's own hands have arranged since then, and what they had arranged before it that still stood when they left. */
  #arranged: Arranged = {};
  stood: Stood = {};
  /** For how long somebody has looked at each place since then, and where they had been longest before it. */
  #stayed: Readonly<Record<string, Tick>> = {};
  stayedAt: string | undefined;
  /** How often each habit had done something when the last evening ended, by its number: whoever has done something since is not told that it never does. */
  #acted: Readonly<Record<string, number>> | undefined;
  /** What a hand is working with, and what came of that, with whatever else was large. */
  worked = new Worked();
  /** What is their own concern: whom they have promised something, and what habits do for the first time. */
  theirs: Theirs;
  earned: readonly Tale[] = [];
  /** What waits on the page of its place until somebody has read it there. The page knows. */
  waits: readonly Tale[] = [];
  #lacked: Readonly<Record<string, Lacked>> = {};
  /** What the player wants most, if they have said so, and what they wanted when they left for the last night. */
  wish: Wish | undefined;
  wished: Wish | undefined;
  /** What they were writing and have not kept, the last of them last. */
  #begun: readonly Begun[] = [];
  /** What they try together, and have paid for none of. */
  #beside: Beside = NOTHING;
  /** What the page has found out about the habits this evening. */
  judged: Judged | undefined;
  /** What comes of having these habits instead of those, where somebody has tried that. The page knows. */
  foresee: (before: readonly Habit[], after: readonly Habit[]) => Said | undefined = () => undefined;
  /** What becomes with these habits of the night that somebody has asked for and the player works at, in a sentence, where that is worse than with those there are. The page knows. */
  spoils: (habits: readonly Habit[], ways?: readonly [now: string, was: string]) => Generator<void, string> = function* () { return ''; };
  /** The page that is on the screen. */
  page = '';
  /** Time stands still while somebody reads or writes, but not for a page that was left like that. */
  held = false;
  /** An unreadable save is kept aside, never overwritten in silence. */
  trouble = '';
  /** Who was called when something was last done, and which of their deeds could be done. */
  called: { h: Habit; did: readonly DoCard[] }[] = [];
  /** What habits have promised in the player's name, until they have been told. */
  vows: Vow[] = [];
  /** Why habits did no good, as far as somebody was there to see it. */
  why: Reasons;
  /** Since when anybody has listened: what habits did before that is known only of the last absence, which can be lived again. */
  listens: Tick = 0;
  /** What has just been lived, for as long as the page is open and somebody is there. */
  readonly minutes = new Minutes();
  private wall = Date.now();
  #stirred = Date.now();
  readonly #game: Game;

  constructor(game: Game) {
    this.#game = game;
    this.why = new Reasons(game);
    this.life = game.begin((Math.random() * 2 ** 32) >>> 0);
    this.theirs = new Theirs(game, this.life);
    const text = localStorage.getItem(KEY);
    if (text) {
      try {
        this.#take(read(text, this.#game.pastimes));
      } catch (error) {
        localStorage.setItem(`${KEY}-unreadable`, text);
        this.trouble = error instanceof Error ? error.message : String(error);
      }
    }
  }

  #seen(): number[] {
    try { return JSON.parse(localStorage.getItem(SEEN) ?? '[]') as number[]; } catch { return []; }
  }
  /** This life gives way to another one, and is known if it is ever brought back. */
  #sees(): void {
    const [all, { seed }] = [this.#seen(), this.life];
    if (!all.includes(seed)) localStorage.setItem(SEEN, JSON.stringify([...all, seed].slice(-MANY)));
  }

  #take(save: Save) {
    this.minutes.forget();
    this.vows = [];
    this.life = save.life;
    this.left = save.left;
    this.kept = save.kept;
    this.#older = undefined;
    this.read = save.read;
    this.laid = save.laid ?? [];
    this.#awake = save.awake ?? {};
    this.ended = save.ended;
    this.#told = save.unbored === true;
    this.said = save.said ?? {};
    this.#went = save.went ?? [];
    this.#evening = save.evening ?? {};
    this.tried = save.tried;
    this.#remember(save);
    this.#lacked = save.lacked ?? {};
    [this.wish, this.wished] = [save.wish, save.wished];
    this.#begun = save.begun ?? [];
    this.#beside = save.beside ?? NOTHING;
    this.judged = save.judged;
    this.wall = save.wall || Date.now();
    this.waits = save.waits ?? [];
    this.theirs = new Theirs(this.#game, this.life, save.sent, this.left?.habits);
    this.catchUp();
    this.#listen(this.theirs);
  }

  /** An evening begins, and nothing has been done in it. */
  #anew() {
    [this.#evening, this.#promise, this.#arranged, this.#stayed, this.#acted] = [{}, undefined, {}, {}, actedBy(this.life)];
  }
  /** What there is to know of an evening beside its habits. */
  #remember({ arranged = {}, stood = {}, stayed = {}, stayedAt, promise, promised, foretold, acted, earned = [] }: Known) {
    [this.#arranged, this.stood, this.#stayed, this.stayedAt, this.#promise, this.promised, this.foretold, this.#acted, this.earned] = [arranged, stood, stayed, stayedAt, promise, promised, foretold, acted, earned];
    this.worked = new Worked();
  }
  #remembered(): Known {
    const some = (x: object) => Object.keys(x).length > 0;
    return {
      ...(some(this.#arranged) && { arranged: this.#arranged }), ...(some(this.stood) && { stood: this.stood }),
      ...(some(this.#stayed) && { stayed: this.#stayed }), ...(this.stayedAt !== undefined && { stayedAt: this.stayedAt }),
      ...(this.#promise !== undefined && { promise: this.#promise }), ...(this.promised !== undefined && { promised: this.promised }),
      ...(this.foretold && { foretold: this.foretold }),
      ...(this.#acted && { acted: this.#acted }), ...(this.earned.length > 0 && { earned: this.earned }),
    };
  }

  #wanted(): Pick<Save, 'wish' | 'wished'> {
    return { ...(this.wish && { wish: this.wish }), ...(this.wished && { wished: this.wished }) };
  }
  /** From now on this is what the player wants most, or nothing in particular. What had been said to come of the evening was said of something else. */
  wants(wish: Wish | undefined): void {
    this.wish = wish;
    if (this.#promise) this.#promise = null;
    this.keep();
  }

  /** What they were writing and can go on with: a habit that is gone, or that nobody can change any more, has no other words. */
  get begun(): readonly Begun[] {
    return this.#begun.filter(({ draft: { id } }) => id === undefined || this.life.habits.some((x) => x.id === id && !x.nature));
  }
  /** Takes note of how far they have got (`now`) in the place of what it was before (`was`), or of nothing once it has been kept or let go. */
  writes(was: Begun | undefined, now?: Begun): void {
    const id = now?.draft.id;
    this.#begun = [...this.begun.filter((x) => x !== was && (id === undefined || x.draft.id !== id)), ...(now ? [now] : [])].slice(-DRAFTS);
  }

  /** What there is still to be tried of what they have put together: what is theirs by now is there anyway, and whoever has gone since has nobody in their place. */
  get beside(): Beside { return asNow(this.#beside, this.life.habits); }
  triesTogether(now: Beside = NOTHING): void {
    this.#beside = now;
    this.keep();
  }

  /** What is known of habits is of this life, and begins now. */
  #listen(theirs = new Theirs(this.#game, this.life)) {
    if (theirs !== this.theirs) [this.vows, this.waits] = [[], []];
    [this.why, this.listens, this.theirs] = [new Reasons(this.#game), this.life.now, theirs];
  }

  send(input: Input): boolean {
    // An absence is looked into only if somebody asks.
    const alone = input.do === 'pass' && !input.here && input.to - this.life.now >= ABSENCE;
    this.called = [];
    if (input.do === 'deed') this.worked.hand(input.p, this.touches(input), this.life.now);
    const told: Tale[] = [];
    /** Habits that have had the last word in what a hand was working with, and when. */
    const last: { h: number; at: Tick }[] = [];
    /** What habits did that may have promised something, with what was told of it: what that takes is known once it is done. */
    const gave: { h: number; did: readonly DoCard[]; told?: Tale }[] = [];
    const listens = alone && canPromise(this.#game, this.life);
    const gives = (h: Habit, did: readonly DoCard[]) => { if (did.some((c) => this.#game.pastimes.get(c.p)?.deeds[c.key]?.costs)) gave.push({ h: h.id, did, ...(!alone && { told: told.findLast((t) => t.h === h.id) }) }); };
    const witness: Witness = { call: (h, call, did) => {
      gives(h, did);
      if (input.do === 'deed') this.called.push({ h, did });
      this.theirs.called(this.life, h, did, call.card === 0);
    }, tale: (t, w) => {
      this.why.tale(t);
      told.push({ ...t, w });
      if (this.#game.pastimes.get(t.p)?.tales[t.kind]?.bad) this.minutes.tell(t);
    }, stuck: (...at) => this.why.stuck(...at), touched: (h, at, p, all) => {
      this.why.touched(h, at, p, all);
      this.theirs.touched(h, at, all);
      if (this.worked.habit(p, all, at)) last.push({ h: h.id, at });
    } };
    // What came of something that they have set going is all that is asked of an absence, and nothing once that is known.
    const waits: Witness = { call: (h, _, did) => gives(h, did), tale: (t, w) => { if (this.theirs.awaits) this.theirs.comes([{ ...t, w }]); } };
    const next = this.#game.step(this.life, input, !alone ? witness : this.theirs.awaits || listens ? waits : undefined);
    for (const { h, did, told } of gave) {
      const price = promisedBy(this.#game, next, did);
      if (price === undefined) continue;
      // Of a night each habit is told of once.
      const same = alone ? this.vows.find((x) => x.h === h && !x.told) : undefined;
      if (same) Object.assign(same, { n: same.n + 1, price });
      else this.vows.push({ h, n: 1, price, ...(told && { told }) });
    }
    const changed = next !== this.life;
    if (changed && !PASSING.includes(input.do)) this.ended = undefined;
    if (changed) this.minutes.note(this.life, input, next);
    if (changed && (input.do === 'form' || input.do === 'write')) {
      const id = (input.do === 'write' ? input.habit.id : undefined) ?? this.life.nextHabit;
      const old = this.life.habits.find((x) => x.id === id);
      // Its cards are the same ones for as long as nobody has written others.
      for (const h of next.habits) if (h.id === id && h.when !== old?.when) this.theirs.wrote(h, !!old);
    }
    // What a hand has just done is answered in any case.
    if (alone) this.theirs.slept(next.habits, next.now - this.life.now >= 3600);
    else {
      // It may be over with the very press that is the last of it.
      if (changed && input.do === 'deed') this.theirs.waits(input.p, this.#game.pastimes.get(input.p)!.deeds[input.key]!.comes?.(input.args ?? {}) ?? [], next.now);
      this.theirs.comes(told);
      if (input.do === 'pass') this.theirs.tell(this.life, next.habits, told, rightOf(next)?.last);
    }
    // What habits do to each other while time passes is not the player's doing.
    if (changed && !PASSING.includes(input.do) && input.do !== 'end') {
      const old = this.#evening;
      this.#evening = touch(this.#evening, this.life.habits, next.habits, input.do === 'turn' ? input.id : input.do === 'write' ? input.habit.id : undefined,
        this.foresee(this.life.habits, next.habits));
      // What had been said was said of something else.
      if (JSON.stringify(old) !== JSON.stringify(this.#evening)) this.#promise = isForetold(next) ? null : undefined;
    }
    if (changed && input.do === 'deed') this.#arranged = arrange(this.#arranged, this.#game.pastimes, input, this.life, next);
    if (input.do === 'pass' && input.here && input.at && (this.#game.pastimes.get(input.at)?.no ?? 0) > 0) this.#stayed = { ...this.#stayed, [input.at]: (this.#stayed[input.at] ?? 0) + next.now - this.life.now };
    this.life = next;
    const earned = told.filter((t) => t.w >= EARNED && this.#game.pastimes.get(t.p)!.no > 0 && (t.w >= LARGE || (t.h > 0 ? last.some((x) => x.h === t.h && x.at === t.at) : input.do === 'deed' && t.p === input.p)));
    if (earned.length > 0) this.earned = [...this.earned, ...earned].slice(-REMEMBERED);
    if (changed && input.do === 'deed') this.#settle(input.p);
    return changed;
  }

  /** What a hand is about to do something to. */
  touches({ p, key, args = {} }: Extract<Input, { do: 'deed' }>): readonly Touch[] {
    const [deed, place] = [this.#game.pastimes.get(p)?.deeds[key], this.life.pastimes[p]];
    const ctx = deed?.touches && place && this.#game.look(this.life, p);
    return ctx && deed.can(place.s, args, ctx) ? deed.touches!(place.s, args, ctx) : [];
  }
  /** The same tale, as it is remembered, where it is what came of something that a hand had worked for. */
  earnedAs(t: Tale): Tale | undefined {
    return this.earned.find((x) => isSame(x, t));
  }

  /** A night from before something was settled for good is lived again with that in it. What was told of it stays as it was. */
  #settle(p: string): void {
    const { settled } = this.#game.pastimes.get(p) ?? {};
    const now = this.life.pastimes[p]?.s;
    if (!settled || now === undefined) return;
    const anew = (life: Life): Life => {
      const place = life.pastimes[p];
      const s = place && settled(place.s, now);
      return s === undefined ? life : { ...life, pastimes: { ...life.pastimes, [p]: { ...place!, s } } };
    };
    const left = this.left && anew(this.left);
    const keep = (kept: Kept | undefined) => kept && { ...kept, life: kept.life === this.left ? left! : anew(kept.life) };
    [this.kept, this.#older, this.left] = [keep(this.kept), keep(this.#older), left];
  }

  /** How often a habit has done something as it is written now since the last evening ended. Undefined where nobody took note of that evening. */
  since({ id, made, done }: Pick<Habit, 'id' | 'made' | 'done'>): number | undefined {
    const night = lastNight(this.life);
    return made >= (night?.from ?? 0) ? done : this.#acted && done - (this.#acted[id] ?? 0);
  }

  /** What has been changed since the last night, or since they began. */
  get evening(): Evening {
    return this.#evening;
  }
  /** Somebody has been told what is to come of all of that together. That is what they are told in the morning that it was to be. */
  promises(said?: Said): void {
    this.#promise = said;
  }
  /** What they have been told, for as long as nothing has been changed since. */
  get promise(): Said | null | undefined {
    return this.#promise;
  }

  /** Lays habits to rest, all at once. */
  lay(ids: readonly number[]): void {
    this.#forgets();
    const now = ids.filter((id) => this.send({ do: 'rest', id, on: false }));
    this.laid = [now, ...this.asleep().map((all) => all.map((x) => x.id).filter((id) => !now.includes(id)))].filter((all) => all.length > 0);
  }

  /** Those that rest still, by when they were laid to rest: some may have been woken or forgotten since. */
  asleep(): Habit[][] {
    return this.laid.map((ids) => this.life.habits.filter((x) => !x.on && ids.includes(x.id))).filter((all) => all.length > 0);
  }

  /** Takes note of what comes of waking these, and gives back what had been said of that when it was first tried. */
  wakes(all: readonly Habit[], said: Said): Said {
    this.#forgets();
    const first = this.#awake[key(all)] ?? said;
    this.#awake = { ...this.#awake, [key(all)]: first };
    return first;
  }

  /** Of what is awake or gone by now nobody need know what had been said of waking it. */
  #forgets(): void {
    const resting = new Set(this.asleep().map(key));
    this.#awake = Object.fromEntries(Object.entries(this.#awake).filter(([x]) => resting.has(x)));
  }

  /** Wakes habits again, or as many of them as there is room for. */
  wake(all: readonly Habit[]): void {
    for (const { id } of all) this.send({ do: 'rest', id, on: true });
    this.laid = this.asleep().map((rest) => rest.map((x) => x.id));
  }

  /** Ends this life. The next one begins now, and can be taken back until something has been done in it. */
  end(keep: readonly Keepsake[]): void {
    const { life, left, kept, read: looked, laid, tried } = this;
    const [evening, went, lacked, { sent }] = [this.#evening, this.#went, this.#lacked, this.theirs];
    this.#sees();
    if (!this.send({ do: 'end', keep })) return;
    this.ended = { life, ...this.#remembered(), evening, ...(tried && { tried }), went, lacked, ...this.#wanted(), begun: this.#begun, beside: this.#beside, ...(left && { left }), ...(kept && { kept }), ...(looked !== undefined && { read: looked }), ...(sent.length > 0 && { sent }), laid };
    this.left = undefined;
    this.judged = undefined;
    [this.wish, this.wished] = [undefined, undefined];
    this.#begun = [];
    this.#beside = NOTHING;
    this.kept = undefined;
    this.read = undefined;
    [this.laid, this.#awake] = [[], {}];
    this.#went = [];
    [this.#evening, this.tried, this.#lacked] = [{}, undefined, {}];
    this.#remember({});
    // Whatever was still to be told is of the life before.
    this.away = 0;
    this.#listen();
    this.keep();
  }

  takeBack(): void {
    if (!this.ended) return;
    this.#remember(this.ended);
    const { sent } = this.ended;
    [this.wish, this.wished] = [this.ended.wish, this.ended.wished];
    this.#begun = this.ended.begun ?? [];
    this.#beside = this.ended.beside ?? NOTHING;
    ({ life: this.life, left: this.left, kept: this.kept, read: this.read, laid: this.laid, evening: this.#evening = {}, tried: this.tried, went: this.#went = [], lacked: this.#lacked = {} } = { left: undefined, kept: undefined, read: undefined, laid: [], evening: undefined, tried: undefined, ...this.ended });
    this.ended = undefined;
    this.#awake = {};
    this.judged = undefined;
    this.minutes.forget();
    this.#listen(new Theirs(this.#game, this.life, sent, this.left?.habits));
    this.keep();
  }

  /** Somebody moved: there is somebody. */
  stir(): void {
    this.#stirred = Date.now();
  }

  /** For how many seconds nobody has moved. */
  get still(): number {
    return (Date.now() - this.#stirred) / 1000;
  }

  /** Lives through whatever time has passed. */
  catchUp(): void {
    const passed = Math.floor((Date.now() - this.wall) / 1000);
    if (passed <= 0) {
      // A clock set back costs nothing: time starts again from here.
      if (passed < -5) this.wall = Date.now();
      // By a clock that is hours behind it nobody knows how long they were gone, and what was changed before is not of this evening.
      if (passed <= -LONG) this.#anew();
      return;
    }
    const still = Math.floor((Date.now() - this.#stirred) / 1000);
    const there = still < STILL;
    if (this.held && there && passed < ABSENCE) {
      this.wall += passed * 1000;
      return;
    }
    const { ennui } = this.life;
    if (passed >= ABSENCE) {
      const night = isNightNow(this.life, Math.min(passed, LONGEST));
      this.send({ do: 'leave' });
      this.left = this.life;
      this.#older = undefined;
      this.away = passed;
      // A short break says nothing about habits, and is still part of the evening.
      this.tried = night ? this.#evening : undefined;
      this.stood = night ? standing(this.#arranged, this.#game.pastimes, this.life) : {};
      const [most] = Object.entries(this.#stayed).sort((a, b) => b[1] - a[1]);
      this.stayedAt = night ? most?.[0] : undefined;
      this.promised = night ? this.#promise : undefined;
      this.foretold = night ? foretoldIn(this.#game, this) : undefined;
      this.wished = night ? this.wish : undefined;
      if (night) this.#anew();
    }
    this.send({ do: 'pass', to: this.life.now + Math.min(passed, LONGEST), here: passed < ABSENCE && there, at: this.page, still });
    this.wall += passed * 1000;
    if (passed < ABSENCE) return;
    // The absence is a story of its own, and what happens from here on another.
    this.used = ennui - this.life.ennui;
    this.send({ do: 'return' });
    // What nobody answered can be tiresome to hear of, and then it is no time to say so.
    this.unbored = !this.#told && this.life.no === 1 && passed >= 3600 && this.life.ennui === ennui;
  }

  /** The player has been told that being away bores nobody, and is not told again. */
  told(): void {
    [this.unbored, this.#told] = [false, true];
  }

  /** The player has been told of this once more. */
  saying(what: string): void {
    this.said = { ...this.said, [what]: (this.said[what] ?? 0) + 1 };
  }

  /** Whoever has done it by themselves need not be told of it any more. */
  knows(what: string): void {
    this.said = { ...this.said, [what]: KNOWN };
  }

  /** Remembers how each place went in an absence, and gives back how it went in the one that ended at `than`, as far as somebody was told. */
  went(to: Tick, said: Readonly<Record<string, string>>, than?: Tick): Readonly<Record<string, string>> {
    this.#note(to, { said });
    return this.wentAt(than)?.said ?? {};
  }
  /** What is remembered of the absence that ended then. */
  wentAt(to: Tick | undefined): Went | undefined {
    return this.#went.find((x) => x.to === to);
  }
  /** What the first sheet about the absence that ended then said, which any other says after it. */
  sheet(to: Tick, found: () => Sheet): Sheet {
    const sheet = this.wentAt(to)?.sheet ?? found();
    if (!this.wentAt(to)?.sheet) this.#note(to, { sheet });
    return sheet;
  }
  #note(to: Tick, more: Partial<Went>): void {
    this.#went = [...this.#went.filter((x) => x.to < to), { said: {}, ...this.wentAt(to), ...more, to }].slice(-WENT);
  }
  /**
   * The signals that nobody need be told of who comes back from the absence that ended at `to`: in the evening before it, or longer ago, they have had a habit wait
   * for something else instead.
   */
  cured(to: Tick): readonly string[] {
    const waits = (h: Pick<Habit, 'when'>) => `${h.when.p}.${h.when.key}`;
    const habits = this.left?.habits.filter((x) => x.on) ?? [];
    const old = this.#went.findLast((x) => x.to < to)?.cured ?? [];
    // A short break is still part of the evening.
    const moved = Object.entries(this.tried ?? this.#evening).flatMap(([id, { was }]) => (was?.on && habits.some((x) => x.id === Number(id) && waits(x) !== waits(was)) ? [waits(was)] : []));
    const cured = [...new Set([...old, ...moved])].filter((x) => !habits.some((y) => waits(y) === x));
    this.#note(to, { cured });
    return cured;
  }
  /** What places lack that somebody who comes back now is told of: what is new, or worse than it was, or has gone on for days. */
  lacks(): Lacks[] {
    const { now, pastimes } = this.life;
    const was = this.#lacked;
    const all = Object.entries(pastimes).flatMap(([p, { s }]) => {
      const lacks = this.#game.pastimes.get(p)?.fares?.lacks?.(s) ?? [];
      return lacks.length > 0 ? [{ p, keys: lacks.map((x) => x.key), say: lacks.map((x) => x.say).join(' '), all: lacks }] : [];
    });
    const told = all.filter(({ p, keys }) => !was[p] || now - was[p].at >= DAYS || keys.some((x) => !was[p]!.keys.includes(x)));
    // What it does not lack any more is news when it does again.
    this.#lacked = Object.fromEntries(all.map((x) => [x.p, told.includes(x) ? { at: now, keys: x.keys } : { ...was[x.p]!, keys: x.keys }]));
    return told;
  }

  /** The last absence, for as long as the life it began with is kept. */
  night(): Story | undefined {
    return this.left && this.life.past.find((s) => s.from === this.left!.now && s.to > s.from);
  }

  /** Keeps the last absence, in the place of one that was kept before. */
  keepNight(): void {
    const night = this.night();
    if (!night || this.kept?.life === this.left) return;
    [this.#older, this.kept] = [this.kept, { life: this.left!, to: night.to }];
    this.keep();
  }

  /** Lets go of the night that was kept. If that was the last one, whichever gave way to it is back. */
  letGo(): void {
    this.kept = this.kept?.life === this.left ? this.#older : undefined;
    this.#older = undefined;
    this.keep();
  }

  text(): string {
    const save: Save = { wall: this.wall, life: this.life };
    if (this.left) save.left = this.left;
    if (this.kept) save.kept = this.kept;
    if (this.read !== undefined) save.read = this.read;
    if (this.laid.length > 0) save.laid = this.laid;
    if (this.laid.length > 0 && Object.keys(this.#awake).length > 0) save.awake = this.#awake;
    if (this.ended) save.ended = this.ended;
    if (this.#told) save.unbored = true;
    if (Object.keys(this.said).length > 0) save.said = this.said;
    if (this.#went.length > 0) save.went = this.#went;
    save.evening = this.#evening;
    if (this.tried) save.tried = this.tried;
    Object.assign(save, this.#remembered());
    if (Object.keys(this.#lacked).length > 0) save.lacked = this.#lacked;
    if (this.#begun.length > 0) save.begun = this.#begun;
    if (!isBare(this.#beside)) save.beside = this.#beside;
    if (this.judged) save.judged = this.judged;
    if (this.theirs.sent.length > 0) save.sent = this.theirs.sent;
    if (this.waits.length > 0) save.waits = this.waits;
    Object.assign(save, this.#wanted());
    return write(save);
  }

  keep(): void {
    this.#keeping = '';
    localStorage.setItem(KEY, this.text());
  }
  /** What is about to be written down, for as long as nothing newer has been. */
  #keeping = '';
  /** The same while somebody is there and nobody is about to leave: to put a long life into words takes a page as long as to write them down, and so it draws once in between. */
  keepSoon(): void {
    const text = (this.#keeping = this.text());
    // What a frame asks for comes before it is drawn, and what that asks for in turn after it.
    requestAnimationFrame(() => setTimeout(() => {
      if (this.#keeping === text) localStorage.setItem(KEY, text);
    }));
  }

  /** Replaces this life with one from exported text. Throws when it cannot be read, and then changes nothing. */
  bring(text: string): void {
    const save = read(text, this.#game.pastimes);
    this.#sees();
    // What was done in it this evening somebody else may have done, or the same one elsewhere: here nobody has changed anything yet.
    for (const key of ['promise', 'arranged', 'stayed', 'stayedAt', 'tried', 'promised', 'foretold', 'stood', 'wished'] as const) delete save[key];
    // Nor has a hand here set anything going, whatever came of it.
    delete save.sent;
    delete save.waits;
    // Nor has whoever brings it been told what ennui is.
    const { ennui: _, ...said } = save.said ?? {};
    // One that somebody else has lived begins with whom there is to meet in it (`met.ts`).
    const isTheirs = !this.#seen().includes(save.life.seed) && save.life.habits.some((x) => x.on);
    const all = isTheirs ? { ...Object.fromEntries(Object.entries(said).filter(([key]) => !key.startsWith('about '))), [BROUGHT]: 1 } : said;
    this.#take({ ...save, said: all, evening: {} });
    this.keep();
  }

  restart(): void {
    this.#sees();
    this.minutes.forget();
    this.life = this.#game.begin((Math.random() * 2 ** 32) >>> 0);
    this.left = undefined;
    this.judged = undefined;
    [this.wish, this.wished] = [undefined, undefined];
    this.#begun = [];
    this.#beside = NOTHING;
    this.kept = undefined;
    this.read = undefined;
    [this.laid, this.#awake] = [[], {}];
    this.ended = undefined;
    this.#told = false;
    this.said = {};
    this.#listen();
    this.#went = [];
    [this.#evening, this.tried, this.#lacked] = [{}, undefined, {}];
    this.#remember({});
    this.wall = Date.now();
    this.keep();
  }
}
