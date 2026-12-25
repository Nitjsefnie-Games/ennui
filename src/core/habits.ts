import { sayWord } from './say.ts';
import type { Args, Ctx, DeedSpec, DoCard, Habit, HabitDraft, IfCard, Life, Op, Pastime, Sample, SenseSpec, Tick, Value } from './types.ts';

/** What belongs to no pastime, but to how habits stand to each other. It never opens, has no state, and a hand does none of it. */
export const MIND = 'mind';
const LONG = { now: 'just now', back: 'until somebody is back' };
export const mindful: Pastime = {
  id: MIND, no: 0, name: 'Nothing', v: 1, begin: () => ({}), beat: () => 3600, signals: {}, senses: {}, tales: {},
  // Whoever does this has settled what was called: no habit after it is asked. The core does it, see `leaveBe` in game.ts.
  deeds: {
    leave: {
      say: 'leave it be {long}', called: ({ long }) => `leave it be${long === 'back' ? ` ${LONG.back}` : ''}`,
      slots: [{ name: 'long', options: () => Object.entries(LONG).map(([value, say]) => ({ value, say })) }],
      can: () => true, act: () => true,
    },
  },
};
/** Whether there is any leaving it be: until somebody is back means nothing to whoever is there. */
export const canLeave = (c: DoCard, { now, here }: { now: Tick; here: Tick }): boolean => c.args.long !== 'back' || now > here;
/**
 * What a pastime has before it when it is asked something, but for this. It is a copy: a context that another one has for its prototype is one of a kind to the engine from then on, and after a few of those whatever reads
 * any context takes several times as long, for as long as the page is open.
 */
export const but = (ctx: Ctx, other: Partial<Ctx>): Ctx =>
  Object.create(Object.getPrototypeOf(ctx) as object, { ...Object.getOwnPropertyDescriptors(ctx), ...Object.getOwnPropertyDescriptors(other) }) as Ctx;

export const isLeave = (c: Pick<DoCard, 'p' | 'key'>): boolean => c.p === MIND && c.key === 'leave';
export function leaves({ dos }: { dos: readonly DoCard[] }): boolean {
  for (const d of dos) if (isLeave(d)) return true;
  return false;
}
/** The buttons that are the player's own belong to no pastime either: see `src/twists/own.ts`. */
export const OWN = 'own';
/** Nor does what is known by heart: see `src/twists/heart.ts`. */
export const HEART = 'heart';
/** The pastime a habit is for: where it does something, or where it leaves something be or presses something. */
export function placeOf({ when, dos }: Pick<Habit, 'when' | 'dos'>): string {
  // Written out, since it is asked of every habit at every call where a rule goes by places.
  for (const d of dos) if (d.p !== MIND && d.p !== OWN && d.p !== HEART) return d.p;
  return when.p;
}

export const waitsLike = (a: Pick<Habit, 'when'>, b: Pick<Habit, 'when'>) => a.when.p === b.when.p && a.when.key === b.when.key;
/** The habits in the order in which they are asked, with this one directly before another, or last. */
export function inTurn(habits: readonly Habit[], h: Habit, before: Habit | undefined): Habit[] {
  const others = habits.filter((x) => x !== h);
  return others.toSpliced(before ? others.indexOf(before) : others.length, 0, h);
}
/** The habits with this one written, in the place of `old` if it was one of them. Whoever begins to leave something be is asked first, or nobody would be held back by it. */
export function written(habits: readonly Habit[], h: Habit, old?: Habit): Habit[] {
  const all = old ? habits.map((x) => (x === old ? h : x)) : [...habits, h];
  const first = all.find((x) => x !== h && waitsLike(x, h));
  return first && leaves(h) && !(old && leaves(old) && waitsLike(old, h)) && all.indexOf(first) < all.indexOf(h) ? inTurn(all, h, first) : all;
}

export const MOST_CARDS = 7;
const SAMPLES = 6;
const ANSWER_WINDOW = 20;
/** Seconds between two deeds of one go, at most. */
const GO = 1;

/** A habit as it is before anything has called it. */
export function fresh(draft: HabitDraft, id: number, made: Tick): Habit {
  return {
    id, name: draft.name, on: true, made, when: draft.when, ifs: draft.ifs, dos: draft.dos,
    wear: [...draft.ifs, ...draft.dos].map(() => ({ n: 0, base: 0, now: 0 })),
    heard: 0, done: 0, calls: [],
  };
}

export const cardsIn = (h: Pick<Habit, 'ifs' | 'dos'>): number => 1 + h.ifs.length + h.dos.length;

/** The words on the cards, each once: what they ask for and do, and whom and what they choose. A number is none, whatever it is. */
export function wordsOn({ when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string[] {
  return [...new Set([`when ${when.p}.${when.key}`, ...ifs.map(({ p, key, op, v }) => `if ${p}.${key} ${op}${typeof v === 'number' ? '' : ` ${v}`}`),
    ...dos.flatMap(({ p, key, args }) => [`do ${p}.${key}`, ...Object.entries(args).map(([slot, value]) => `do ${p}.${key} ${slot}=${value}`)])])];
}
/** What is owed for a habit with these cards, on which the page had put these words. */
export const owing = (h: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>, page: readonly string[]): NonNullable<Habit['owed']> => ({ page, own: wordsOn(h).some((w) => !page.includes(w)) });

/** How many cards can be kept in mind at once. It grows by meeting things. */
export const mind = (life: Life): number => 6 + Math.floor(life.wonder / 4);

/** How much of that a habit takes: a word that was kept from the life before is not thought about any more, nor is what a rule of this life has everybody ask and do. */
export function roomFor(life: Life, h: Pick<Habit, 'when' | 'ifs' | 'dos'>): number {
  let n = cardsIn(h);
  if (isKept(life, 'signal', h.when)) n -= 1;
  for (const c of h.ifs) if (life.twists.includes(c.p) || isKept(life, 'sense', c)) n -= 1;
  for (const c of h.dos) if (life.twists.includes(c.p) || isKept(life, 'deed', c)) n -= 1;
  return n;
}
type Word = 'signal' | 'sense' | 'deed';
function isKept({ kept }: Life, kind: Word, c: { p: string; key: string }): boolean {
  for (const k of kept) if (k.kind === 'word' && k.key === nameIn(kind, c)) return true;
  return false;
}
const names: Record<Word, Map<string, Map<string, string>>> = { signal: new Map(), sense: new Map(), deed: new Map() };
/** What a word is called in `firsts`. Whoever tries every card of every habit asks for the same few hundred over and over, so each is put together once. */
function nameIn(kind: Word, { p, key }: { p: string; key: string }): string {
  let mine = names[kind].get(p);
  if (!mine) names[kind].set(p, (mine = new Map()));
  let name = mine.get(key);
  if (name === undefined) mine.set(key, (name = `${kind}:${p}.${key}`));
  return name;
}

export const cardsHeld = (life: Life): number =>
  life.habits.reduce((n, h) => n + (h.on && !h.nature ? roomFor(life, h) : 0), 0);

/** How often a habit has to have acted, as it stands, before it can become second nature. */
export const NATURAL = 30;

/** The one that has acted most of those that could become second nature now. */
export const natural = (life: Life): Habit | undefined =>
  life.habits.reduce<Habit | undefined>((a, h) => (h.on && !h.nature && h.done >= NATURAL && h.done > (a?.done ?? 0) ? h : a), undefined);

/** Each one that is second nature already makes the next twice as dear. */
export const natureCost = (life: Life): number =>
  50 * 2 ** life.habits.filter((h) => h.nature && !life.kept.some((k) => k.kind === 'habit' && k.data === h.id)).length;

/** What of the habits decides how time is lived with them. */
export const livedWith = (habits: readonly Habit[]): string =>
  JSON.stringify(habits.filter((h) => h.on).map(({ id, when, ifs, dos }) => [id, when, ifs, dos]));

/**
 * The more tired of a deed, the cheaper its habit. Below three times there is nothing to turn into one,
 * and the first may take longer: see `DeedSpec.tires`.
 */
export function habitCost(life: Life, deed: string, tires = 3): number {
  const n = weary(life, deed);
  if (known(life, deed)) tires = 3;
  const first = !life.habits.some((h) => h.dos.some((d) => `${d.p}.${d.key}` === deed));
  return n < (first ? tires : 3) ? Infinity : Math.max(3, Math.ceil(24 / n));
}

/** What any habit takes that does nothing a hand is tired of. */
export const BLANK_COST = 10;
/** What a habit takes as it stands. Where that is less than for any other it is so `by` a deed that a hand is tired of, whichever card that stands on. */
export interface Price { n: number; by?: string }
/** What it takes to have it like that. One that somebody has already takes nothing, unless it was cheap for the sake of what it would not do any more. */
export function priceOf(life: Life, pastimes: ReadonlyMap<string, Pastime>, { id, dos }: Pick<HabitDraft, 'id' | 'dos'>): Price {
  const does = new Set(dos.map((d) => `${d.p}.${d.key}`));
  const old = id === undefined ? undefined : life.habits.find((h) => h.id === id);
  if (old && !old.paid?.by.every((x) => !does.has(x))) return { n: 0 };
  let price: Price = { n: BLANK_COST };
  for (const { p, key } of dos) {
    const n = habitCost(life, `${p}.${key}`, pastimes.get(p)?.deeds[key]?.tires);
    if (n < price.n) price = { n, by: `${p}.${key}` };
  }
  return old ? { ...price, n: Math.max(0, price.n - old.paid!.n) } : price;
}
/** Takes that, and says what of it is to be kept with the habit. The hand begins anew with whatever that was so cheap for. */
export function pay(life: Life, { n, by }: Price, old?: Pick<Habit, 'paid'>): Pick<Habit, 'paid'> {
  life.ennui -= n;
  if (by !== undefined) {
    life.tired[by] = life.rested[by] = 0;
    life.watched = { ...life.watched, [by]: [] };
  }
  const paid = { n: (old?.paid?.n ?? 0) + n, by: [...(old?.paid?.by ?? []), ...(by === undefined ? [] : [by])] };
  return paid.n < BLANK_COST ? { paid } : {};
}

const known = (life: Life, deed: string) => `habit:${deed}` in life.known;
/** Whoever was sick of it in another life is soon sick of it again: once is like the fourth time. */
export const weary = (life: Life, deed: string): number => {
  const n = life.tired[deed] ?? 0;
  return n > 0 && known(life, deed) ? n + 3 : n;
};

/** What is made of ennui by habits that give their work back to the hand, one after the other, until it has rested. */
const BACK = [12, 6, 3];
const GIVEN = `${MIND}.back`;
export const backFor = (life: Life): number => BACK[life.tired[GIVEN] ?? 0] ?? 0;
/** Only one that has done something for long has anything to give back. */
export const givesBack = (h: Pick<Habit, 'on' | 'nature' | 'done'>): boolean => h.on && !h.nature && h.done >= NATURAL;
export function giveBack(life: Life): void {
  life.ennui += backFor(life);
  life.tired[GIVEN] = (life.tired[GIVEN] ?? 0) + 1;
}

/** How often a deed is more tiresome each time. After that a hand goes numb, until a habit is made of it: nobody lives on moving one thing to and fro. */
const NUMB = 7;
/** Seconds of being away that rest a hand. */
export const REST = 3600;
/** After that whatever it had gone numb with feels as it did the third time. Its habit is on offer as it was, for no more than it was. */
export function rest(life: Life): void {
  delete life.tired[GIVEN];
  delete life.tired[UNASKED];
  for (const id of Object.keys(life.tired)) if (id.startsWith(HAD) || id.startsWith(SPOILT)) delete life.tired[id];
  for (const id of Object.keys(life.tired)) if (felt(life, id) > NUMB) life.rested[id] = weary(life, id) - 3;
}
/** How often a hand feels that it has done it. */
export const felt = (life: Life, deed: string): number => weary(life, deed) - (life.rested[deed] ?? 0);
/** Ennui gained by doing a deed for the nth time. */
export const tedium = (n: number): number => (n <= NUMB ? n - 1 : Math.max(1, 2 * NUMB - 1 - n));

/** So much ennui is in all that a hand does without having been asked, whatever that is. An hour away brings all of it back, and each thing that is met for the first time in any life one. */
const IDLE = 20;
/** What of it has been had, among how often a hand has done each deed. */
const UNASKED = `${MIND}.unasked`;
export const idle = (life: Life): number => IDLE - (life.tired[UNASKED] ?? 0);
export function meetsNews(life: Life): void {
  const had = life.tired[UNASKED];
  if (had) life.tired[UNASKED] = had - 1;
}
/**
 * Whether what a deed is the answer to has come since a hand last did it, or anything about whomever it is done to since it was last done to them, and not of what that hand did.
 * shortcut: a hand remembers only its last few deeds, so somebody who has dropped out of them can have asked once more, until eight other things have been signalled.
 */
export function isAsked({ heard, watched }: Life, p: string, key: string, answers: string | undefined, args: Args = {}): boolean {
  const [mine, about] = [watched[`${p}.${key}`] ?? [], Object.values(args)];
  const last = mine.at(-1)?.at ?? -1;
  const lastTo = (whom: string) => mine.findLast((x) => Object.values(x.args).includes(whom))?.at ?? -1;
  return heard.some((x) => !x.own && ((x.at > last && x.key === `${p}.${answers}`)
    || (x.subject !== '' && about.includes(x.subject) && x.key.startsWith(`${p}.`) && x.at > lastTo(x.subject))));
}
/** So much ennui can be had from one page at one go. After that there is half as much in everything there, and after twice as much none, until so many seconds have gone by for each. It is so once there are so many pages to choose from: before that nobody has anywhere else to go. */
const [AT_ONCE, EACH, SEVERAL] = [10, 15, 3];
/** What has been had from a page, among how often a hand has done each deed: when all of it will have gone by. */
const HAD = `${MIND}.had `;
export const hadFrom = (life: Life, p: string): number => Math.max(0, Math.ceil(((life.tired[HAD + p] ?? 0) - life.now) / EACH));
/** How tired somebody is of a whole page: not at all, of half of it, or of all of it. */
export function fedUp(life: Life, p: string): 0 | 1 | 2 {
  const had = hadFrom(life, p);
  if (had < AT_ONCE || life.deal.filter((id) => life.pastimes[id]).length < SEVERAL) return 0;
  return had < 2 * AT_ONCE ? 1 : 2;
}
/** Whoever spoils something on one page for a habit to put right is bored by that so many times, and then no more until so many seconds have gone by for each. */
const [SPOILS, FORGIVES] = [2, 240];
const SPOILT = `${MIND}.spoilt `;
/** Whether they have done so too often of late. */
export const isSpoiling = (life: Life, p: string): boolean => (life.tired[SPOILT + p] ?? 0) - life.now > (SPOILS - 1) * FORGIVES;
/** A hand has done something that did no good, and a habit has put it right at once. */
export function spoils(life: Life, p: string): void {
  life.tired[SPOILT + p] = Math.min(Math.max(life.tired[SPOILT + p] ?? 0, life.now) + FORGIVES, life.now + SPOILS * FORGIVES);
}
/** Ennui that there is in doing this now, for the nth time, on this page. */
export function boredom(life: Life, n: number, asked: boolean, p: string): number {
  const all = asked ? tedium(n) : Math.min(tedium(n), idle(life));
  return [all, Math.ceil(all / 2), 0][fedUp(life, p)]!;
}
/** So much is in having been right with a deed that takes a thought: less than in a habit that was, since there is always another. */
export const THOUGHT = 3;
/** A hand was right. It is no more of that than of anything else that there is at one go on a page. */
export function wasRight(life: Life, p: string): void {
  has(life, p, [THOUGHT, Math.ceil(THOUGHT / 2), 0][fedUp(life, p)]!);
}
function has(life: Life, p: string, n: number): void {
  life.ennui += n;
  life.tired[HAD + p] = Math.max(life.tired[HAD + p] ?? 0, life.now) + n * EACH;
}
/** A hand has done something once more, and is bored by it. Whoever pays for something with ennui is `not`. */
export function bores(life: Life, id: string, asked: boolean, not: boolean): void {
  life.tired[id] = (life.tired[id] ?? 0) + 1;
  if (not) return;
  const p = id.slice(0, id.indexOf('.'));
  const n = boredom(life, felt(life, id), asked, p);
  has(life, p, n);
  if (!asked) life.tired[UNASKED] = (life.tired[UNASKED] ?? 0) + n;
}

export const OPS: Record<Op, string> = { atLeast: 'is at least', under: 'is under', is: 'is', isNot: 'is not' };

export function passes(card: IfCard, seen: Value): boolean {
  switch (card.op) {
    case 'atLeast':
      return (seen as number) >= (card.v as number);
    case 'under':
      return (seen as number) < (card.v as number);
    case 'is':
      return seen === card.v;
    case 'isNot':
      return seen !== card.v;
  }
}

/** Remembers what a hand did and what it saw. False when that was only more of the same go. */
export function watch(life: Life, p: Pastime, deed: string, args: Args, ctx: Ctx, s: unknown): boolean {
  const heard = life.heard.filter((x) => life.now - x.at <= ANSWER_WINDOW && x.key.startsWith(p.id + '.'));
  const usual = p.deeds[deed]?.answers;
  const match = heard.find((x) => x.key === `${p.id}.${usual}`) ?? heard[0];
  const list = [...(life.watched[`${p.id}.${deed}`] ?? [])];
  // Another list, since all copies of a life share the one there was.
  life.watched = { ...life.watched, [`${p.id}.${deed}`]: list };
  const last = list.at(-1);
  if (p.deeds[deed]?.goes && last && life.now - last.at <= GO) {
    // What a go is about is whatever it touched on its way.
    const more = p.deeds[deed].fits?.(s, args, but(ctx, { subject: last.subject })) ?? [];
    list[list.length - 1] = { ...last, at: life.now, fits: [...new Set([...(last.fits ?? []), ...more])] };
    return false;
  }
  const sees: Record<string, Value> = {};
  for (const [key, sense] of Object.entries(p.senses))
    if (`sense:${p.id}.${key}` in life.firsts) sees[key] = sense.read(s, ctx);
  const sample: Sample = { at: life.now, when: match?.key ?? '', subject: match?.subject ?? '', args, sees };
  const fits = p.deeds[deed]?.fits?.(s, args, but(ctx, { subject: sample.subject }));
  if (fits) sample.fits = fits;
  list.push(sample);
  if (list.length > SAMPLES) list.shift();
  return true;
}

function commonest<T>(items: readonly T[]): T | undefined {
  const count = new Map<string, number>();
  let best: T | undefined;
  let most = 0;
  for (const item of items) {
    const key = JSON.stringify(item);
    const n = (count.get(key) ?? 0) + 1;
    count.set(key, n);
    if (n > most) [best, most] = [item, n];
  }
  return best;
}

/** What a hand has done oftenest where it did this, or last where that is no more than anything else, and which selectors that would have answered to, the commonest first. */
export function usual(life: Life, p: string, key: string): { card: DoCard; fits: readonly string[] } {
  const samples = life.watched[`${p}.${key}`]?.toReversed() ?? [];
  const fits = samples.flatMap((x) => x.fits ?? []);
  const often = (fit: string) => fits.filter((x) => x === fit).length;
  return { card: { p, key, args: { ...(commonest(samples.map((x) => x.args)) ?? {}) } }, fits: [...new Set(fits)].sort((a, b) => often(b) - often(a)) };
}

/** Writes the habit a hand has been following, coincidences included. */
export function guess(life: Life, p: Pastime, deed: string): HabitDraft | undefined {
  const spec = p.deeds[deed];
  const samples = life.watched[`${p.id}.${deed}`] ?? [];
  if (!spec || samples.length === 0) return undefined;
  const when = commonest(samples.map((x) => x.when).filter((x) => x !== ''))
    ?? (spec.answers ? `${p.id}.${spec.answers}` : undefined);
  if (!when) return undefined;
  const heard = samples.filter((x) => x.when === when);
  const alike = heard.length > 0 ? heard : samples;
  const args = { ...(commonest(alike.map((x) => x.args)) ?? {}) };
  for (const { name } of spec.slots ?? []) {
    const fit = commonest(alike.flatMap((x) => (x.fits ?? []).filter((f) => f.startsWith(name + '='))));
    if (fit) args[name] = fit.slice(name.length + 1);
  }
  const dot = when.indexOf('.');
  const superstition = coincidence(p, spec.about ?? [], samples);
  const draft: HabitDraft = {
    name: '',
    when: { p: when.slice(0, dot), key: when.slice(dot + 1) },
    ifs: superstition ? [superstition] : [],
    dos: [{ p: p.id, key: deed, args }],
  };
  return { ...draft, name: nameOf(new Map([[p.id, p]]), draft) };
}

/** The habit a hand would get for a deed as things stand. A superstition is the first thing to go when the mind is full. */
export function forming(life: Life, p: Pastime, deed: string): HabitDraft | undefined {
  const draft = guess(life, p, deed);
  while (draft && draft.ifs.length > 0 && cardsHeld(life) + roomFor(life, draft) > mind(life)) draft.ifs.pop();
  return draft;
}

/** What a deed is called whatever it is done with: “put …”. */
const openly = (deed: Pick<DeedSpec<unknown>, 'say'> | undefined): string => deed?.say.replace(/( ?\{\w+\})+/g, ' …') ?? '';

/** What a habit is called until somebody finds a better name for it: to be shown in this `life`, or without one to be kept. */
export function nameOf(pastimes: ReadonlyMap<string, Pastime>, { when, dos }: Pick<HabitDraft, 'when' | 'dos'>, life?: Life): string {
  const [first] = dos;
  const deed = first && pastimes.get(first.p)?.deeds[first.key];
  // With something still to be chosen on it nobody can say yet what it does.
  const isOpen = !!first && Object.values(first.args).includes('');
  const say = !isOpen && first && deed?.called?.(first.args, life?.pastimes[first.p]?.s) || isOpen && openly(deed) || (deed && !deed.slots ? deed.say : sayWord({ pastimes }, 'signals', when, life)) || openly(deed) || '';
  return say.charAt(0).toUpperCase() + say.slice(1);
}

/** What a habit is called while it is written from nothing. */
export const UNNAMED = 'A new habit';
/** The heading in a list of choices for whatever nobody would be found by at this moment. It stands last. */
export const NOBODY_NOW = 'Nobody, at the moment';

/**
 * What to call it among others: one that goes by what it waits for shares that with many, so it goes by what it does. A name that
 * nobody chose, and what was added to one, goes by those who are there in this `life`.
 */
export function titleOf(pastimes: ReadonlyMap<string, Pastime>, h: Pick<HabitDraft, 'name' | 'when' | 'dos'>, life?: Life): string {
  const waits = pastimes.get(h.when.p)?.signals[h.when.key]?.say ?? '';
  // Most are not even as long.
  if (h.name === UNNAMED || (h.name.length === waits.length && h.name.toLowerCase() === waits.toLowerCase())) return nameOf(pastimes, h, life);
  const kept = nameOf(pastimes, h);
  return h.name.startsWith(kept) ? nameOf(pastimes, h, life) + h.name.slice(kept.length) : h.name;
}
/** Whether it still goes by what its deed would be called with other choices: nobody gave it that name, and a card has been changed since. It goes through all of them, so it is nothing for every beat. */
export function isOutdated(pastimes: ReadonlyMap<string, Pastime>, { name, when, dos: [first] }: Pick<HabitDraft, 'name' | 'when' | 'dos'>, life: Life): boolean {
  if (!first) return false;
  const [deed, s] = [pastimes.get(first.p)?.deeds[first.key], life.pastimes[first.p]?.s];
  if (!deed?.called || !deed.slots || s === undefined || name.startsWith(nameOf(pastimes, { when, dos: [first] }))) return false;
  const all = deed.slots.reduce<Args[]>((some, slot) => some.flatMap((args) => slot.options(s, true).map(({ value }) => ({ ...args, [slot.name]: value }))), [{}]);
  return all.some((args) => name.startsWith(nameOf(pastimes, { when, dos: [{ ...first, args }] })));
}

/** The narrowest thing that happened to be true every time. */
function coincidence(p: Pastime, about: readonly string[], samples: readonly Sample[]): IfCard | undefined {
  let best: IfCard | undefined;
  let narrowest = 450;
  for (const [key, sense] of Object.entries(p.senses) as [string, SenseSpec<unknown>][]) {
    if (about.includes(key) || !sense.steps || sense.steps.length < 3) continue;
    const seen = samples.map((x) => x.sees[key]).filter((v) => typeof v === 'number');
    if (seen.length < 3) continue;
    const [low, high] = [Math.min(...seen), Math.max(...seen)];
    const first = sense.steps[0]!;
    const last = sense.steps[sense.steps.length - 1]!;
    const width = Math.floor(((high - low) * 1000) / (last - first));
    if (width >= narrowest) continue;
    const floor = sense.steps.filter((x) => x <= low).at(-1);
    const ceiling = sense.steps.find((x) => x > high);
    const roomBelow = floor === undefined ? 0 : floor - first;
    const roomAbove = ceiling === undefined ? 0 : last - ceiling;
    if (Math.max(roomBelow, roomAbove) * 5 < last - first) continue;
    narrowest = width;
    best = roomBelow >= roomAbove
      ? { p: p.id, key, op: 'atLeast', v: floor! }
      : { p: p.id, key, op: 'under', v: ceiling! };
  }
  return best;
}

/** Whether something is still to be chosen on one of its cards. */
export const hasGap = (life: Life, pastimes: ReadonlyMap<string, Pastime>, { ifs, dos }: Pick<HabitDraft, 'ifs' | 'dos'>): boolean =>
  ifs.some((c) => c.v === '' && !pastimes.get(c.p)?.senses[c.key]?.options?.(life.pastimes[c.p]?.s).some((o) => o.value === '')) || dos.some((c) => Object.values(c.args).includes(''));

/** Why a habit cannot be written as it stands, or undefined when it can. Whoever asks about many at once counts the cards that are held only once. */
export function refusal(life: Life, pastimes: ReadonlyMap<string, Pastime>, draft: HabitDraft, held = cardsHeld(life)): string | undefined {
  let old: Habit | undefined;
  for (const h of life.habits) if (h.id === draft.id) {
    old = h;
    break;
  }
  // What stands on its cards already has been met, wherever that was.
  const own = old ? { signal: [old.when], sense: old.ifs, deed: old.dos } : undefined;
  // That is asked first: most cards of whoever changes one are still the old ones, and the names of all that has been met take longer.
  const met = (kind: Word, c: { p: string; key: string }) =>
    !!own?.[kind].some((x) => x.p === c.p && x.key === c.key) || nameIn(kind, c) in life.firsts;
  if (draft.dos.every((c) => pastimes.get(c.p)?.deeds[c.key]?.aside)) return 'It has to do something.';
  if (cardsIn(draft) > MOST_CARDS) return `A habit holds ${MOST_CARDS} cards at most.`;
  if (!met('signal', draft.when)) return 'You have not met that yet.';
  if (!draft.ifs.every((c) => met('sense', c)) || !draft.dos.every((c) => met('deed', c)))
    return 'You have not met that yet.';
  if (hasGap(life, pastimes, draft)) return 'There is a gap on one of the cards.';
  if (draft.dos.some((c: DoCard) => pastimes.get(c.p)?.deeds[c.key]?.handOnly)) return 'Only a hand can do that.';
  if (old?.nature) return 'You no longer notice doing it. Break the habit first.';
  const others = held - (old?.on ? roomFor(life, old) : 0);
  if ((old?.on ?? true) && others + roomFor(life, draft) > mind(life)) return 'That is more than you can keep in mind.';
  return undefined;
}
