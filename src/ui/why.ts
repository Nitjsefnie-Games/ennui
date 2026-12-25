import { sayTale } from '../core/chronicle.ts';
import type { Game, Witness } from '../core/game.ts';
import { but, isLeave } from '../core/habits.ts';
import type { Ctx, DoCard, Habit, HabitDraft, IfCard, Life, Option, SlotSpec, Tale, Tick, Touch } from '../core/types.ts';
import { possible } from '../core/vary.ts';
import { capital, sayChoice, sayDo, sayWord } from './words.ts';

/** What a tale has to be worth to say why something did no good: a match that is struck says so every time. */
const REASON = 3;
/** What is said of what was done where nobody knows why it did no good. */
export const IN_VAIN = 'It was done, and nothing came of it.';
/** How many of the last times a habit remembers why, but all of them where only a few are listened to. */
const LAST = 5;

/** A choice that names somebody or something, and is not a way of finding them. */
const plain = (v: string | undefined): v is string => !!v && !v.startsWith('@');
const quote = (text: string) => `“${capital(text.replace(/^“(.*)”$/, '$1'))}”`;

/** The choices on a card with which it could be done at this moment, if one of them were another one. */
function instead(game: Pick<Game, 'pastimes'>, { p, key, args }: DoCard, s: unknown, ctx: Ctx): { slot: SlotSpec<unknown>; option?: Option } | undefined {
  const deed = game.pastimes.get(p)!.deeds[key]!;
  for (const slot of deed.slots ?? []) {
    const fit = slot.options(s, true).filter((o) => o.value !== args[slot.name] && deed.can(s, { ...args, [slot.name]: o.value }, ctx));
    // Only a way of finding somebody is as good on another day.
    const option = fit.find((o) => !plain(o.value));
    if (fit.length > 0) return { slot, ...(option && { option }) };
  }
  return undefined;
}

const missing = (value: string, options: readonly { value: string }[]) => plain(value) && options.length > 0 && !options.some((o) => o.value === value);

/** What was in the way of a deed at this moment, in the words of its pastime. */
const because = (game: Pick<Game, 'pastimes'>, { p, key, args }: DoCard, s: unknown, ctx: Ctx): string => {
  const say = game.pastimes.get(p)!.deeds[key]!.because?.(s, args, ctx);
  return say ? `, because ${say}` : '';
};
/** What would have done it at that moment in the place of what the card says. */
export interface Would {
  slot: string;
  value: string;
  say: string;
}
const sayWould = ({ say }: Would): string => ` ${quote(say)} would have.`;
/** What kept a deed from being done, at the moment it was asked for. */
function stuckOn(game: Pick<Game, 'pastimes'>, card: DoCard, s: unknown, ctx: Ctx): { say: string; would?: Would } {
  if (isLeave(card)) return { say: 'Somebody was there.' };
  const spec = game.pastimes.get(card.p);
  const deed = spec?.deeds[card.key];
  if (!spec || !deed || s === undefined) return { say: 'There was nowhere to do it.' };
  const why = because(game, card, s, ctx);
  const other = instead(game, card, s, ctx);
  if (other) {
    const { value, say } = other.option ?? {};
    return { say: `${quote(sayChoice(game, card, other.slot.name, s))} would not do just then${why}.`, ...(value !== undefined && { would: { slot: other.slot.name, value, say: say! } }) };
  }
  // What is not there any more is named, where its place has nothing better to say.
  const gone = why ? undefined : deed.slots?.find((slot) => missing(card.args[slot.name] ?? '', slot.options(s, true)));
  return { say: gone ? `${quote(sayChoice(game, card, gone.name, s))} was not there to be had.` : `It could not be done${why || ' just then'}.` };
}

/** What a habit did to a thing: how often, and when and what the last time. */
export interface Did {
  n: number;
  at: Tick;
  say: string;
  /** Several do something within a second: a later deed has a higher number. */
  no: number;
  /** The same of what it took from there alone (`Touch.less`), and what that was the last time: whoever only brings something is not behind there being too little of it. */
  took?: { n: number; say: string; less: string };
}

type Often = Map<string, { n: number; say: string; would?: Would | undefined }>;
/** All that has been heard, for whoever takes it over from a night that was lived elsewhere. */
export interface Remembered {
  last: Map<number, { at: number; say: string }[]>;
  often: Map<string, Often>;
  things: Map<string, Map<number, Did>>;
  yielded: Map<string, Map<number, { at: Tick; say: string }>>;
  paid: Map<number, { n: number; what: string }[]>;
  deeds: number;
}

/** Listens while a life is lived, and remembers what kept each habit from doing any good, and what it has done to which thing. */
export class Reasons implements Pick<Witness, 'tale' | 'stuck' | 'touched' | 'spent'> {
  readonly #game: Pick<Game, 'pastimes'>;
  /** The habits it is about, where it is not about all of them: a reason takes time to find. */
  readonly of: ReadonlySet<number> | undefined;
  #tales: Tale[] = [];
  readonly #last: Remembered['last'];
  /** For each card, and for what was done in vain apart from what could not be done, how often each kind of reason came up, and what it was the last time. */
  readonly #often: Remembered['often'];
  /** For each thing of a pastime, by the habits that did something to it. */
  readonly #things: Remembered['things'];
  /** The same of what a habit would have done to it if it had been a hand: what the player has decided kept it from that. */
  readonly #yielded: Remembered['yielded'];
  /** What each habit has used up ennui for, by its number, and how much each time. */
  readonly paid: Remembered['paid'];
  #deeds: number;
  constructor(game: Pick<Game, 'pastimes'>, of?: ReadonlySet<number>, { last, often, things, yielded, paid, deeds }: Remembered = { last: new Map(), often: new Map(), things: new Map(), yielded: new Map(), paid: new Map(), deeds: 0 }) {
    [this.#game, this.of] = [game, of];
    [this.#last, this.#often, this.#things, this.#yielded, this.paid, this.#deeds] = [last, often, things, yielded, paid, deeds];
  }

  remembered(): Remembered {
    return { last: this.#last, often: this.#often, things: this.#things, yielded: this.#yielded, paid: this.paid, deeds: this.#deeds };
  }

  tale(t: Tale): void {
    if (t.h <= 0) return;
    if (this.#tales[0]?.at !== t.at) this.#tales = [];
    this.#tales.push(t);
  }

  stuck(h: Habit, card: number, tried: boolean, s: unknown, ctx: Ctx): void {
    if (this.of && !this.of.has(h.id)) return;
    const tale = tried ? this.#tales.findLast((t) => t.at === ctx.now && t.h === h.id && t.card === card && (t.w >= REASON || this.#game.pastimes.get(t.p)?.tales[t.kind]?.bad)) : undefined;
    const on = tried ? undefined : stuckOn(this.#game, h.dos[card - h.ifs.length - 1]!, s, ctx);
    const say = tale ? sayTale(tale, this.#game.pastimes) : on ? `${on.say}${on.would ? sayWould(on.would) : ''}` : IN_VAIN;
    if (!tried) this.#yields(h, h.dos[card - h.ifs.length - 1]!, s, ctx);
    const last = this.#last.get(h.id) ?? [];
    this.#last.set(h.id, [...last.filter((x) => x.at !== ctx.now), { at: ctx.now, say }].slice(this.of ? 0 : -LAST));
    // What differs only in whom it names is the same reason.
    const kind = tale ? tale.kind : say.replace(/(?<!\p{L})\p{Lu}\p{Ll}+/gu, '');
    const of = `${h.id} ${card} ${tried}`;
    const often: Often = this.#often.get(of) ?? new Map();
    often.set(kind, { n: (often.get(kind)?.n ?? 0) + 1, say, would: on?.would });
    this.#often.set(of, often);
  }

  #yields(h: Habit, { p, key, args }: DoCard, s: unknown, ctx: Ctx): void {
    const deed = this.#game.pastimes.get(p)?.deeds[key];
    if (!deed?.touches || !deed.because || s === undefined || !deed.can(s, args, but(ctx, { habit: 0 }))) return;
    const why = deed.because(s, args, ctx);
    for (const { what, say } of deed.touches(s, args, ctx)) {
      const thing = this.#yielded.get(`${p} ${what}`) ?? new Map<number, { at: Tick; say: string }>();
      thing.set(h.id, { at: ctx.now, say: `${say}, but ${why}` });
      this.#yielded.set(`${p} ${what}`, thing);
    }
  }

  touched(h: Habit, at: Tick, p: string, all: readonly Touch[]): void {
    this.#deeds += 1;
    for (const { what, say, less } of all) {
      const thing = this.#things.get(`${p} ${what}`) ?? new Map<number, Did>();
      const did = thing.get(h.id);
      // One deed may do two things to it, such as bring two of the same.
      const took = less === undefined ? did?.took : { n: (did?.took?.n ?? 0) + 1, say, less };
      thing.set(h.id, { n: (did?.n ?? 0) + (did?.no === this.#deeds ? 0 : 1), at, say, no: this.#deeds, ...(took && { took }) });
      this.#things.set(`${p} ${what}`, thing);
    }
  }

  spent({ id }: Habit, n: number, what: string): void {
    this.paid.set(id, [...(this.paid.get(id) ?? []), { n, what }]);
  }

  /** What each habit did to a thing, by its number. */
  did(p: string, what: string): ReadonlyMap<number, Did> | undefined {
    return this.#things.get(`${p} ${what}`);
  }
  /** What one of them did oftenest to anything there. */
  mostAt(id: number, p: string): Did | undefined {
    return [...this.#things].flatMap(([key, all]) => (key.startsWith(`${p} `) && all.get(id)) || []).sort((a, b) => b.n - a.n)[0];
  }
  /** What each would have done to it, but for what a hand had decided. */
  yielded(p: string, what: string): ReadonlyMap<number, { at: Tick; say: string }> | undefined {
    return this.#yielded.get(`${p} ${what}`);
  }
  /** Whether it has listened to all of these, or to everybody where nobody is named. */
  covers(those?: ReadonlySet<number>): boolean {
    return !this.of || (!!those && [...those].every((id) => this.of!.has(id)));
  }

  /** Why it did no good at that moment, for whoever was listening then. */
  at(h: number, at: number): string | undefined {
    return this.#last.get(h)?.find((x) => x.at === at)?.say;
  }
  /** What most often kept a card from doing any good: when it was done (`tried`), when it could not be, or either way. */
  mostly(h: number, card: number, tried?: boolean): string | undefined {
    return this.#most(h, card, tried)?.say;
  }
  /** The same without what would have done it, and that by itself. */
  would(h: number, card: number): { say: string; would: Would } | undefined {
    const { say, would } = this.#most(h, card) ?? {};
    return would && { say: say!.slice(0, -sayWould(would).length), would };
  }
  #most(h: number, card: number, tried?: boolean): { n: number; say: string; would?: Would | undefined } | undefined {
    return [true, false].filter((x) => tried === undefined || x === tried).flatMap((x) => [...(this.#often.get(`${h} ${card} ${x}`)?.values() ?? [])]).reduce<{ n: number; say: string; would?: Would | undefined } | undefined>((a, b) => (a && a.n >= b.n ? a : b), undefined);
  }
}

/** Whether a card goes on about something that is not there: a line that was struck out, somebody who has left. */
export function lost(game: Game, life: Life, card: IfCard | DoCard, habit = 0): boolean {
  const s = life.pastimes[card.p]?.s;
  const spec = game.pastimes.get(card.p);
  if (s === undefined || !spec) return false;
  const ctx = but(game.look(life, card.p), { habit });
  if ('args' in card) {
    const deed = spec.deeds[card.key];
    return !!deed && (deed.slots ?? []).some((slot) => missing(card.args[slot.name] ?? '', slot.options(s, true))) && !deed.can(s, card.args, ctx);
  }
  const sense = spec.senses[card.key];
  return !!sense?.options && card.op === 'is' && missing(String(card.v), sense.options(s)) && sense.read(s, ctx) !== card.v;
}

/** Its cards, by their places, that go on about something that is not there. */
export const lostCards = (game: Game, life: Life, h: Pick<HabitDraft, 'id' | 'ifs' | 'dos'>): number[] =>
  [...h.ifs, ...h.dos].flatMap((c, i) => (lost(game, life, c, h.id ?? life.nextHabit) ? [i + 1] : []));

/** That a habit needs something that is not there, where that would be, and what comes of it: for whoever has not seen it for a week. */
export function sayLost(game: Game, life: Life, h: Pick<HabitDraft, 'id' | 'ifs' | 'dos'>, who = 'It'): string {
  const at = lostCards(game, life, h);
  const place = game.pastimes.get([...h.ifs, ...h.dos][at[0]! - 1]?.p ?? '');
  const idle = at.some((i) => i <= h.ifs.length) || at.length === h.dos.length;
  return `${who} needs something that is not ${place && place.no > 0 ? `in the ${place.name}` : 'here'} now, ${idle ? 'so it does nothing' : 'and passes over that card'}.`;
}

/** Whether a deed of a habit could be done at this moment, and what is in its way: that is still to be known once nobody knows any more what was. */
export function sayNow(game: Game, life: Life, { id }: Pick<Habit, 'id'>, card: DoCard): string {
  const [s, deed] = [life.pastimes[card.p]?.s, game.pastimes.get(card.p)?.deeds[card.key]];
  // Whom it is about, and whom it would find, is known only once it is called.
  if (isLeave(card) || !deed || s === undefined || !Object.values(card.args).every(plain)) return '';
  const ctx = but(game.look(life, card.p), { habit: id });
  return deed.can(s, card.args, ctx) ? 'At this moment it could be done.' : `At this moment it could not be done${because(game, card, s, ctx) || ' either'}.`;
}

/** One thing among others of its kind, by its number, such as one habit: that does not come back. A kind of thing does, such as what is on a stone for as long as nobody knows it. */
const isOne = (value: string): boolean => /^[a-z]\d+$/.test(value);
/**
 * Whether it has done what it is there for, so that what it needs and what is not there now is no fault of its cards: it did as it was told the last time that it was called, or has done something and goes on about
 * nothing that is gone for good.
 */
export function hasDone(game: Game, life: Life, x: Habit): boolean {
  const cards = [...x.ifs, ...x.dos];
  return x.calls.findLast((c) => c.by === undefined && !c.asked)?.card === 0
    || (x.done > 0 && lostCards(game, life, x).every((at) => { const c = cards[at - 1]!; return !('args' in c ? Object.values(c.args) : [String(c.v)]).some(isOne); }));
}
/** What it waits for, in a sentence: that is not over for good because it is over now. */
export const sayWaits = (game: Game, life: Life, { when }: Pick<Habit, 'when'>): string => `It waits for the next time ${sayWord(game, 'signals', when, life) ?? 'it is called'}.`;

/** Why a habit that is being written could do nothing, as far as that is known before anything has called it. */
export function sayIdle(game: Game, life: Life, draft: HabitDraft): string {
  // Doing the same thing twice may be meant.
  if (!possible({ ifs: draft.ifs, dos: [] })) return 'It could never do anything: two of its cards cannot both be so.';
  if (game.pastimes.get(draft.when.p)?.signals[draft.when.key]?.once && draft.dos.some((d) => isLeave(d) && d.args.long !== 'now'))
    return 'This comes once, and then waits. It can be left be for the moment and no longer, or nobody would ask about it again.';
  if (lostCards(game, life, draft).length > 0) {
    const had = life.habits.find((x) => x.id === draft.id);
    return had && hasDone(game, life, had) ? `What it is about is not there now. ${sayWaits(game, life, draft)}` : sayLost(game, life, draft);
  }
  if (draft.id !== undefined) return '';
  for (const card of draft.dos) {
    const deed = game.pastimes.get(card.p)!.deeds[card.key]!;
    const s = life.pastimes[card.p]?.s;
    // Whom it would find is known only once it is called. What it names itself is known now.
    if (!deed.slots || s === undefined || !Object.values(card.args).every(plain)) continue;
    const ctx = but(game.look(life, card.p), { habit: life.nextHabit });
    if (!deed.can(s, card.args, ctx)) return `Asked at this moment it could not have done anything: “${sayDo(game, card, s)}” would not do${because(game, card, s, ctx) || ' just now'}.`;
  }
  return '';
}

/** Whoever is named in a line about somewhere else need not be known here, and is introduced, once for each `met`. */
const CERTAIN = ['a certain', 'somebody called'];
/** Whoever has one of these before their name is introduced by that: “Another Ibb”, “There is an Ibb now”. */
const HAS_ONE = /(?<!\p{L})(an?|the|another|other|this|that|same|no|every|old|late|little|earlier) $/iu;
export function introduced({ d, at }: Tale, text: string, met = new Set<string>()): string {
  let said = text;
  let n = at;
  for (const name of new Set(Object.values(d).filter((v): v is string => typeof v === 'string' && /^\p{Lu}\p{Ll}+$/u.test(v)))) {
    const i = said.search(new RegExp(`(?<![\\p{L}“‘-])${name}(?!\\p{L})`, 'u'));
    if (i < 0 || met.has(name)) continue;
    met.add(name);
    if (HAS_ONE.test(said.slice(0, i))) continue;
    const how = CERTAIN[n++ % CERTAIN.length]!;
    const begins = /(^|[.?!:]\s)$/.test(said.slice(0, i));
    said = `${said.slice(0, i)}${begins ? how[0]!.toUpperCase() + how.slice(1) : how} ${said.slice(i)}`;
  }
  return said;
}
