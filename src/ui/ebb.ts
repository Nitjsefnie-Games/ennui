import { withDraft } from '../core/again.ts';
import { copy, type Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import { withChances } from '../core/odds.ts';
import type { Chosen, Habit, HabitDraft, IfCard, Life, Tick } from '../core/types.ts';
import { variants } from '../core/vary.ts';

/**
 * Whose doing it is that there are fewer and fewer of those whom somebody looks after. Nobody dies of a habit: what it does comes out years later, in children who were not born. So nobody is suspected, and it is tried: the time to come is
 * lived with other chances, as it is and without each habit and each thing that was won or chosen, and the one without which there are clearly more of them is behind it.
 */

/** A habit, or something that the player has won or chosen. */
export interface Suspect {
  h?: Habit;
  c?: Chosen;
}
export interface Behind {
  /** Nobody where it goes on like that without any of them, and several where it takes them together. */
  who: readonly Suspect[];
  /** How many more of them there would be without, on average. */
  more: number;
  /** Where the one that is behind it takes them away from most, by its name in `fares.moves`. */
  from?: string;
  /** The same habit with one more card on it, that does no harm like that and goes on doing what it is for: with how many more of them there would be then, and what share of what it does it would still do. */
  gentler?: { draft: HabitDraft; more: number; still: number };
}
/** A place and the part of it that is counted. */
export interface Counted {
  p: string;
  part: string;
}

/** Seconds that are lived each time: what is done today is seen in the children of the next year. */
const AHEAD = 960;
const LOOKS = 24;
/** With so many chances each is tried, and those that did well are asked once more with so many others: the best of many is the luckiest as well. Whoever makes next to no difference is let go on the way. */
const FIRST = 4;
const THEN = [8, 16, 32];
/** So many are tried one by one, those that move most people first, and the others all together: a village has a dozen habits, and an old one has forty. So many of those are asked once more. */
const [ALONE, ASKED] = [12, 4];
/** So many more of them there have to be, and by so many times what chance makes of it. In 26 villages of seven saves somebody was named in sixteen, and there were more of them without in each of the sixteen, with 24 chances that had not been asked: 0.8 on average, as had been said. */
const [LEAST, SURE] = [0.5, 2.5];
/** A gentler way has to do so much of the good that it does to leave the habit out, and the habit so much of what it did. */
const [GOOD, STILL] = [0.6, 0.3];

const mean = (all: readonly number[]): number => all.reduce((sum, n) => sum + n, 0) / Math.max(1, all.length);
const isClear = (all: readonly number[], least = LEAST) => { const m = mean(all); return m >= least && m >= SURE * Math.sqrt(mean(all.map((x) => (x - m) ** 2)) / (all.length - 1)); };

/** What has to stay as it is for an answer to hold. */
export const askedOf = (game: Pick<Game, 'pastimes'>, { habits, pastimes }: Pick<Life, 'habits' | 'pastimes'>, p: string): string =>
  `${livedWith(habits)} ${(game.pastimes.get(p)?.chosen?.(pastimes[p]!.s) ?? []).map((c) => c.key).join()}`;

/** Those of whom there are fewer and fewer just now, on this page. */
export function waning(game: Pick<Game, 'pastimes'>, life: Pick<Life, 'pastimes'>, p: string): Counted | undefined {
  const s = life.pastimes[p]?.s;
  const part = s === undefined ? undefined : Object.entries(game.pastimes.get(p)?.fares?.counted ?? {}).find(([, x]) => x.wanes?.(s))?.[0];
  return part === undefined ? undefined : { p, part };
}

/** A life without some of these. */
export function spared(life: Life, p: string, out: readonly Suspect[]): Life {
  const s = copy(life.pastimes[p]!.s);
  for (const { c } of out) c?.without(s);
  return { ...life, habits: life.habits.filter((h) => !out.some((x) => x.h?.id === h.id)), pastimes: { ...life.pastimes, [p]: { ...life.pastimes[p]!, s } } };
}

/** What is noted of a habit while the time to come is lived as it is. */
interface Did { here: number; from: Map<string, number> }

export function* whoseEbb(game: Pick<Game, 'pastimes' | 'along' | 'look'>, life: Life, { p, part }: Counted): Generator<undefined, Behind> {
  const spec = game.pastimes.get(p)!;
  const { each } = spec.fares!.counted![part]!;
  const did = new Map<number, Did>();
  const noteOf = (all: Map<number, Did>, { id }: Pick<Habit, 'id'>): Did => all.get(id) ?? all.set(id, { here: 0, from: new Map() }).get(id)!;
  const didOf = (h: Pick<Habit, 'id'>) => noteOf(did, h);
  /** How many there are on average with the `i`th of other chances. */
  function* live(from: Life, i: number, noted?: Map<number, Did>): Generator<undefined, number> {
    const stops = Array.from({ length: LOOKS }, (_, k): Tick => life.now + (AHEAD * (k + 1)) / LOOKS);
    const moves = spec.fares!.moves ?? {};
    const witness = noted && {
      tale() {},
      call(h: Habit, _: unknown, deeds: readonly { p: string }[]) { if (deeds.length > 0) noteOf(noted, h).here += Number(deeds.some((d) => d.p === p)); },
      touched(h: Habit, _: Tick, at: string, all: readonly { what: string; less?: string }[]) {
        for (const { what, less } of all) if (at === p && less !== undefined && moves[what]?.is(less)) { const { from } = noteOf(noted, h); from.set(what, (from.get(what) ?? 0) + 1); }
      },
    };
    let sum = 0;
    for (const at of game.along(withChances(from, i), stops, witness, [{ input: { do: 'pass', to: life.now + AHEAD, here: true, at: p }, after: 0 }])) {
      sum += (spec.fares!.parts(at.pastimes[p]!.s).find((x) => x.key === part)?.n ?? 0) / each;
      yield undefined;
    }
    return sum / LOOKS;
  }
  const asItIs: number[] = [];
  /** By how many there are more in another life, for each of these chances. */
  function* more(other: Life, from: number, to: number): Generator<undefined, number[]> {
    const all: number[] = [];
    for (let i = from; i <= to; i++) all.push((yield* live(other, i)) - (asItIs[i] ??= yield* live(life, i)));
    return all;
  }
  /** What other chances say of it, if they say that it is so. */
  function* asked(other: Life, least = LEAST): Generator<undefined, number | undefined> {
    const all: number[] = [];
    for (const n of THEN) {
      all.push(...(yield* more(other, FIRST + all.length + 1, FIRST + n)));
      if (mean(all) < least * (n === THEN.at(-1) ? 1 : 0.6)) return undefined;
    }
    return isClear(all, least) ? mean(all) : undefined;
  }

  for (let i = 1; i <= FIRST; i++) asItIs[i] = yield* live(life, i, did);
  // What habits do elsewhere seldom matters here.
  const much = ({ id }: Habit) => { const { here, from } = didOf({ id }); return here > 0 ? 1 + [...from.values()].reduce((sum, n) => sum + n, 0) : 0; };
  const byTurn = life.habits.filter((h) => did.has(h.id)).sort((a, b) => much(b) - much(a)).map((h): Suspect => ({ h }));
  const first = byTurn.filter(({ h }) => much(h!) > 0).slice(0, ALONE);
  const others = byTurn.filter((x) => !first.includes(x));
  const tried: { x: Suspect; by: number }[] = [];
  const oneByOne = function* (all: readonly Suspect[]): Generator<undefined, void> { for (const x of all) tried.push({ x, by: mean(yield* more(spared(life, p, [x]), 1, FIRST)) }); };
  yield* oneByOne([...(spec.chosen?.(life.pastimes[p]!.s) ?? []).map((c): Suspect => ({ c })), ...first]);
  if (others.length > 0 && mean(yield* more(spared(life, p, others), 1, FIRST)) >= LEAST) yield* oneByOne(others);
  const good = tried.filter(({ by }) => by >= LEAST / 2).sort((a, b) => b.by - a.by).slice(0, ASKED).map(({ x }) => x);

  let most: Pick<Behind, 'who' | 'more'> = { who: [], more: 0 };
  // Several that each do a little are only found together, and before it is said that it is nobody all of them have been left out.
  for (const who of [...good.map((x) => [x]), ...(good.length > 1 ? [good] : []), ...(byTurn.length > good.length && byTurn.length > 1 ? [byTurn] : [])]) {
    // Where one of them makes it alone nobody has to know what they do together.
    if (who.length > 1 && most.who.length > 0) break;
    const n = yield* asked(spared(life, p, who));
    if (n !== undefined && n > most.more) most = { who, more: n };
  }
  const h = most.who.length === 1 ? most.who[0]!.h : undefined;
  if (!h) return most;
  const [from] = [...didOf(h).from].sort((a, b) => b[1] - a[1])[0] ?? [];

  // The same with one more card, that asks how many there are of something, and would hold it back just now.
  const [ctx, { s }, was] = [game.look(life, p), life.pastimes[p]!, didOf(h).here];
  const bites = ({ p: at, key, op, v }: IfCard) => {
    const { steps, read } = game.pastimes.get(at)!.senses[key]!;
    const now = at === p && steps ? Number(read(s, ctx)) : NaN;
    return op === 'atLeast' ? v === steps?.find((x) => x > now) : op === 'under' && v === steps?.findLast((x) => x <= now);
  };
  const ways = variants(game.pastimes, life, h).filter((v) => v.card === -1 && bites(v.draft.ifs.at(-1)!));
  let best: Behind['gentler'];
  const promising: { draft: HabitDraft; other: Life; by: number; still: number }[] = [];
  for (const { draft } of ways) {
    const other = { ...life, habits: withDraft(life, draft) };
    const mine = new Map<number, Did>();
    let by = 0;
    for (let i = 1; i <= FIRST; i++) by += ((yield* live(other, i, mine)) - asItIs[i]!) / FIRST;
    promising.push({ draft, other, by, still: (mine.get(h.id)?.here ?? 0) / Math.max(1, was) });
  }
  for (const { draft, other, still } of promising.filter((x) => x.still >= STILL && x.by >= most.more * GOOD).sort((a, b) => b.by * b.still - a.by * a.still).slice(0, ASKED)) {
    const n = yield* asked(other, most.more * GOOD);
    if (n !== undefined && (!best || n * still > best.more * best.still)) best = { draft, more: n, still };
  }
  return { ...most, ...(from !== undefined && { from }), ...(best && { gentler: best }) };
}

/** For so many seconds an answer holds, and for so many it is kept where it stops for a moment: whoever goes and comes back by one is no other village. */
const [HOLDS, WELL] = [480, 240];
interface Known { key: string; at: Tick; seen: Tick; found?: Behind }
/** Remembers what has been found out, so that it is asked once for as long as it goes on and the habits are what they are. */
export class Ebbs {
  #known: Known | undefined;
  readonly #ask: (life: Life, of: Counted, alive: () => boolean, tell: (found: Behind) => void) => void;
  /** `ask` finds it out for as long as it is `alive`, and tells it later. */
  constructor(ask: (life: Life, of: Counted, alive: () => boolean, tell: (found: Behind) => void) => void) {
    this.#ask = ask;
  }

  /** Whose doing it is on this page, for as long as there are fewer and fewer of them and it is known. */
  now(game: Pick<Game, 'pastimes'>, life: Life, p: string): Behind | undefined {
    const of = waning(game, life, p);
    const known = this.#known;
    if (known && (life.now < known.at || life.now - known.seen > WELL)) this.#known = undefined;
    // For whoever asks why there are fewer it is still so for a while.
    if (!of) return this.#known?.key.endsWith(askedOf(game, life, p)) && this.#known.key.startsWith(`${p}.`) ? this.#known.found : undefined;
    const key = `${p}.${of.part} ${askedOf(game, life, p)}`;
    if (this.#known?.key !== key || life.now - this.#known.at > HOLDS) {
      const old = this.#known?.key === key ? this.#known.found : undefined;
      const next: Known = { key, at: life.now, seen: life.now, ...(old && { found: old }) };
      this.#known = next;
      this.#ask(life, of, () => this.#known === next, (found) => { next.found = found; });
    }
    this.#known.seen = life.now;
    return this.#known.found;
  }
}

/** So many are named, and the others counted. */
export const NAMED = 2;
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** About how many that is, and never none of them. */
const about = (more: number): string => COUNT[Math.max(1, Math.round(more))] ?? 'many';
/** What comes after those that are behind it: what the one of them does, and what it costs. Nobody is told that they have done anything wrong. */
export function sayBehind({ pastimes }: Pick<Game, 'pastimes'>, p: string, { who, more, from }: Behind): string {
  const [one, take] = [who.length === 1 ? who[0]! : undefined, from && pastimes.get(p)?.fares?.moves?.[from]?.take];
  const without = `without ${one ? 'it' : 'them'} there would be about ${about(more)} more of them.`;
  if (!one) return `have a hand in it together: ${without}`;
  return one.c ? `has a hand in it. ${one.c.does} ${without.replace(/^w/, 'W')}` : take ? `takes ${take}, and ${without}` : `has a hand in it: ${without}`;
}
/** Where it is none of theirs. It says what was tried, and no more: a habit can take somebody from where they are missed, as the morning says, and there be no more of them without it. What a hand has done nobody has tried, so nothing is said of that. */
export const sayNobody = (habits: readonly Pick<Habit, 'on'>[]): string => (habits.some((h) => h.on) ? 'There would be no more of them without your habits.' : 'No habit is behind it.');
/** From such a share on it is nearly the same. */
const NEARLY = 0.85;
/** For whoever has come to one of them from there: what the page has tried, and what it would be like with one more card (`card`). */
export const sayTried = ({ more, gentler }: Pick<Behind, 'more' | 'gentler'>, card = ''): string =>
  `There are fewer of them than there were, and this has a hand in it: the page has tried two years to come, with you there, and without it there were about ${about(more)} more of them. ${gentler ? `“${card}” on it as well does ${gentler.more >= more * NEARLY ? 'nearly the same' : 'most of that'}, and it still acts ${gentler.still >= 0.65 ? 'most of the time' : gentler.still >= 0.42 ? 'about half as often' : 'about a third as often'}.` : 'No further card on it did as much.'} What else it is good for stands below.`;
