import { again, onlyAt, parting, type Night } from '../core/again.ts';
import { sayTale } from '../core/chronicle.ts';
import { NAGGING, type Game } from '../core/game.ts';
import { livedWith } from '../core/habits.ts';
import type { Habit, HabitDraft, Life, Tale } from '../core/types.ts';
import { alike, outcome, placeOfMatter, tryOut, type Cure, type Held, type Matter, type Outcome } from './cures.ts';
import type { Hands } from './elsewhere.ts';
import { BUDGET, inFrames, liveAll } from './frames.ts';
import type { Session } from './session.ts';
import { capital, sayDo, sayTime, sayWhen } from './words.ts';
import { times } from './worth.ts';

export { outcome, placeOfMatter, tryOut, type Held, type Matter } from './cures.ts';

/** Whoever has sat there for so long at one go has had their first hour. */
const HOUR = 3600;
/**
 * Whether any of this is shown: a habit has done something wrong with somebody there to see it, now or before. In the first hour of all
 * that waits until a night has been gone through again, which is to come first for whoever goes away at all.
 */
const isMet = ({ life, minutes }: Session) => 'rule:mind.lately' in life.firsts
  || ((life.no > 1 || life.now - life.story.from >= HOUR || 'rule:mind.again' in life.firsts) && minutes.wrongs.some((t) => t.h > 0));

/** What has just gone wrong that a habit is behind, one of each kind, that of the page first and then the worst, and what no habit has answered, nor any hand. */
export function matters(game: Game, session: Session): Matter[] {
  const { life, minutes, page } = session;
  const stretch = minutes.upTo(life);
  if (!stretch || !isMet(session)) return [];
  const mine = minutes.wrongs.filter((t) => life.habits.some((h) => h.id === t.h && h.on)).sort((a, b) => Number(b.p === page) - Number(a.p === page) || b.w - a.w || b.at - a.at);
  const byHand = new Set(stretch.did.flatMap((x) => ('input' in x && x.input.do === 'deed' ? [`${x.input.p}.${game.pastimes.get(x.input.p)?.deeds[x.input.key]?.answers}`] : [])));
  const calls = Object.entries(minutes.unanswered(life)).filter(([name, n]) => n >= NAGGING && !byHand.has(name)).sort((a, b) => b[1] - a[1]);
  return [
    ...mine.filter((t, i) => mine.findIndex((u) => u.h === t.h && alike(t, u)) === i).map((tale) => ({ stretch, tale })),
    ...calls.map(([name, n]) => ({ stretch, call: { p: name.slice(0, name.indexOf('.')), key: name.slice(name.indexOf('.') + 1), n } })),
  ];
}

/** The same for one thing that has been told, for as long as it can be asked about. */
export function matterFor(session: Session, tale: Tale): Matter | undefined {
  const { life, minutes } = session;
  const stretch = minutes.upTo(life);
  return stretch && isMet(session) && life.habits.some((h) => h.id === tale.h && h.on) && minutes.wrongs.some((t) => t.at === tale.at && alike(t, tale)) ? { stretch, tale } : undefined;
}

/** The one that this habit is behind, or that it waits for. */
export const matterOf = (game: Game, session: Session, { id, when }: Pick<HabitDraft, 'id' | 'when'>): Matter | undefined =>
  matters(game, session).find(({ tale, call }) => (tale ? tale.h === id : call.p === when.p && call.key === when.key));

/** The moment at which it happens when it goes like this, for whoever asks what had been done about it by then. None of something that nobody answered. */
export function momentOf(was: Night, now: Night, matter: Matter): number | undefined {
  const { how, by } = outcome(was, now, matter);
  return matter.tale && matter.tale.at + (how === 'later' ? by : how === 'sooner' ? -by : 0);
}

/** What it is about: in the words in which it was told, or as a story says what nobody answered. */
export const sayMatter = (game: Game, life: Life, { tale, call }: Matter): string =>
  tale ? `“${sayTale(tale, game.pastimes)}”` : `${sayWhen(game, call, life).replace(/^When (.)/, (_, x: string) => `“${x.toUpperCase()}`)}.” It came up ${call.n} times, and no habit did anything about it.`;

/** Every answer that says what would have helped says what it would have cost. The same comparison that found the one has looked for the other, in that place. */
export const NO_COST = ', and nothing else goes wrong there for it';
/** The same of what was not done. */
export const NO_COST_THEN = ', and nothing else would have gone wrong there';
/** `against` is as in `outcome`, and `vain` says why what has been changed did nothing about it, where it happens all the same. */
export function sayOutcome(game: Game, life: Life, was: Night, now: Night, matter: Matter, against = was, vain = ''): string {
  const { how, by, instead } = outcome(was, now, matter, against);
  const said = matter.tale ? { gone: `This time it does not happen${instead ? '' : NO_COST}.`, same: 'It happens all the same.', later: `It happens all the same, ${sayTime(by)} later.`, sooner: `It happens all the same, and ${sayTime(by)} sooner.`, fewer: '' }[how]
    : how === 'gone' ? `This time it is seen to${instead ? '' : NO_COST}.` : how === 'fewer' ? `It is still left so ${times(by)}, and not ${matter.call!.n}.` : 'It comes up all the same, and nothing is done about it.';
  // What a hand could not do somewhere else has nothing to do with it.
  const late = now.late.find((x) => x.card.p === placeOfMatter(matter));
  return [said, instead && `${how === 'gone' ? 'But this does' : 'And so does this'}: “${sayTale(instead, game.pastimes)}”`, how !== 'gone' && how !== 'fewer' && vain,
    late && `This time your own hand could not ${sayDo(game, late.card, life.pastimes[late.card.p]?.s)}${late.because ? `: ${late.because}` : ''}.`].filter(Boolean).join(' ');
}

/** A habit with one other word: the place of the card it is on, or -1 where a card is added. */
export interface Wording { card: number; draft: HabitDraft }
/** What other words on a card would have come to, as far as they have been tried. */
export interface Found {
  /** One of them would have stopped it, and nothing else would have gone wrong instead. */
  stops: boolean;
  /** One of them would have stopped it, and brought on this. */
  brings?: Tale;
  /** The best of them: one that brings on nothing before one that does, and then the one that those minutes go best with. */
  best: { draft: HabitDraft; brings?: Tale | undefined; by: number };
}
export interface Search {
  tried: number;
  of: number;
  cards: Map<number, Found>;
  /** Whether it does not happen without the habit. */
  without?: boolean;
  /** Those minutes with the habits as they are now, and what became of it in them: some may have been changed since. */
  now?: Night;
  since?: Outcome;
  /** Whether what was changed since makes any difference to those minutes. */
  counted?: boolean;
  /** What goes wrong instead where the habit rests. */
  withoutBrings?: Tale | undefined;
}

const piled = <T, K>(all: Iterable<T>, of: (x: T) => K): Map<K, T[]> => { const piles = new Map<K, T[]>(); for (const x of all) piles.set(of(x), [...piles.get(of(x)) ?? [], x]); return piles; };
/** One of each pile before the second of any. */
const dealt = <T>(piles: Iterable<readonly T[]>): T[] => [...piles].flatMap((pile, i) => pile.map((x, n) => ({ x, n, i }))).sort((a, b) => a.n - b.n || a.i - b.i).map(({ x }) => x);
/**
 * The places of these words in the order in which they are tried, since not all of them may be: one on each card before the second on any, and the first of all on the card that comes first.
 * Of one more card it is one with each question before another with any, and first what the deeds of the habit are about.
 */
export function inTurn(game: Pick<Game, 'pastimes'>, words: readonly Wording[]): number[] {
  // Whoever adds a card has changed none of the deeds.
  const about = new Set(words.find((x) => x.card === -1)?.draft.dos.flatMap((d) => (game.pastimes.get(d.p)?.deeds[d.key]?.about ?? []).map((key) => `${d.p}.${key}`)));
  const asks = (i: number) => { const { p, key } = words[i]!.draft.ifs.at(-1)!; return `${p}.${key}`; };
  const cards = piled(words.keys(), (i) => words[i]!.card);
  return dealt([...cards].map(([card, all]) => (card === -1 ? dealt([...piled(all, asks)].sort(([a], [b]) => Number(about.has(b)) - Number(about.has(a))).map(([, of]) => of)) : all)));
}

/** So many words go to one of those who live nights elsewhere at a time: each time costs the page something, and the first answers are not to wait for the last of many. */
const AT_ONCE = 6;
/** Several troubles are of the same minutes, and each search has answers of its own. */
let searches = 0;
/** Tries every one of these words on those minutes, several side by side where that is possible. What it gives back goes on growing until it is over, and is the same whichever comes first. Where it does not happen any more as things are, nothing is tried. */
export function* search(game: Game, matter: Matter, was: Night, habits: readonly Habit[], id: number, words: readonly Wording[], as: (draft: HabitDraft) => readonly Habit[]): Generator<Search, Search> {
  const all: Search = { tried: 0, of: words.length, cards: new Map() };
  const { stretch: { left, to, hands }, ...trouble } = matter;
  const nights = again(game, left, habits, to, undefined, hands);
  let next = nights.next();
  for (; !next.done; next = nights.next()) yield all;
  const now = (all.now = onlyAt(next.value, placeOfMatter(matter)));
  all.since = outcome(was, now, matter);
  all.counted = parting(was, now) !== undefined;
  if (all.since.how === 'gone') return all;
  const rested = yield* tryOut(game, matter, { was, now }, habits.filter((h) => h.id !== id), all);
  [all.without, all.withoutBrings] = [!!rested, rested?.instead];
  const came = new Map<number, Cure>();
  const [turns, mine] = [inTurn(game, words), ++searches];
  // What nobody asks for there is not sent along.
  const held: Held = { was: { wrongs: was.wrongs, unanswered: was.unanswered }, now: { wrongs: now.wrongs, fared: now.fared, parts: {}, calls: [] } };
  const tries = liveAll(game, Array.from({ length: Math.ceil(turns.length / AT_ONCE) }, (_, i) => {
    const those = turns.slice(i * AT_ONCE, (i + 1) * AT_ONCE);
    return {
      key: `${mine} ${i}`,
      asked: { what: 'cures' as const, life: left, habits: [], seconds: to - left.now, sought: { trouble, held, hands, id, tries: those.map((x) => as(words[x]!.draft)) } },
      then(some: readonly (Cure | undefined)[]) {
        all.tried += some.length;
        // Where it does not happen without the habit, one that no longer does anything is no news.
        some.forEach((cure, k) => { if (cure && !(all.without && !cure.acts)) came.set(those[k]!, cure); });
        all.cards = foundIn(words, came);
      },
    };
  }));
  while (!tries.next().done) yield all;
  return all;
}
/** What there is on each card, as if the words had been tried in their order. */
function foundIn(words: readonly Wording[], came: ReadonlyMap<number, Cure>): Search['cards'] {
  const cards: Search['cards'] = new Map();
  words.forEach(({ card, draft }, i) => {
    const cure = came.get(i);
    if (!cure) return;
    const { instead, much } = cure;
    const found = cards.get(card) ?? { stops: false, best: { draft, brings: instead, by: much } };
    if (instead ? found.best.brings && much > found.best.by : found.best.brings || much > found.best.by) found.best = { draft, brings: instead, by: much };
    if (!instead) found.stops = true;
    else if (!found.brings || found.brings.w < instead.w) found.brings = instead;
    cards.set(card, found);
  });
  return cards;
}

/** Goes on with a search a little in each frame, for as long as `alive`, and not while something else is being lived. `tell` hears of it in every frame, and `clock` of the milliseconds it has worked. */
export const slowly = <T>(work: Generator<T, T>, alive: () => boolean, busy: () => boolean, tell: (all: T, over: boolean) => void, clock?: { ms: number }): void => inFrames(work, alive, BUDGET, { each: tell, busy, ...(clock && { clock }) });

/** After so many milliseconds a search waits for somebody to say that it is worth going on: with the minutes that are lived before it there is something to be read within ten seconds, on whatever machine. */
export const WAIT = 7000;
/** What would be over in so many more, at the pace that it has gone at so far, is not worth a press. */
export const NEARLY = 2000;
/**
 * How it stands with a search: it `looks` for that long, has `stopped`, `goes` on until it is through because somebody wants it to, or is `over`. Where no word has been found by the time it ends,
 * now or for good, it looks first for what a `hand` could have done.
 */
export type How = 'looks' | 'hand' | 'stopped' | 'goes' | 'over';
type Hears = (all: Search, how: How, far: number) => void;
/** So many times at most it is said how far it is: whoever has it read out hears each of them. */
const SAID = 10;
/** A search that somebody can stop, and leave, and come back to. What it has found stays. */
export class Looking {
  how: How = 'stopped';
  /** What a hand could have done, once that has been looked for: it is the same however many words have been tried. */
  hands: Hands | undefined;
  #work: Generator<Search, Search>;
  #byHand: ((all: Search, clock: { ms: number }) => Generator<Hands, Hands>) | undefined;
  #now: () => number;
  #frames: typeof slowly;
  #all: Search | undefined;
  #through = false;
  /** How many words had been tried when that was last said. */
  #far = 0;
  #turn = 0;
  #page: { alive(): boolean; busy(): boolean; tell: Hears } = { alive: () => false, busy: () => false, tell: () => {} };
  /** `byHand` looks for what a hand could have done, where there is anything of that kind to be looked for, and `clock` counts what that takes. */
  constructor(work: Generator<Search, Search>, byHand?: (all: Search, clock: { ms: number }) => Generator<Hands, Hands>, now = () => performance.now(), frames = slowly) {
    [this.#work, this.#byHand, this.#now, this.#frames] = [work, byHand, now, frames];
  }
  /** Goes on with it while somebody is there, for so long as they wait or else for all the `rest`. */
  on(alive: () => boolean, busy: () => boolean, tell: Hears, rest = false): void {
    this.#page = { alive, busy, tell };
    if (this.#through) return this.#ends();
    const [mine, begun, had] = [++this.#turn, this.#now(), this.#all?.tried ?? 0];
    this.how = rest ? 'goes' : 'looks';
    if (this.#all) this.#says(this.how);
    this.#frames(this.#work, () => mine === this.#turn && alive(), busy, (all, over) => {
      this.#all = all;
      this.#through = over;
      const [took, n] = [this.#now() - begun, all.tried - had];
      // Something has always been tried once it stops.
      if (over || (!rest && took >= WAIT && all.tried > 0 && (all.of - all.tried) * took > NEARLY * n)) this.#ends();
      else this.#says(this.how);
    });
  }
  stop(): void { this.#ends(); }
  #ends(): void {
    const [mine, all, how] = [++this.#turn, this.#all!, this.#through ? 'over' as const : 'stopped' as const];
    if (this.hands || !this.#byHand || all.cards.size > 0 || all.since?.how === 'gone') return this.#says(how);
    this.#says('hand');
    const clock = { ms: 0 };
    this.#frames(this.#byHand(all, clock), () => mine === this.#turn && this.#page.alive(), this.#page.busy, (hands, over) => {
      if (!over) return;
      this.hands = hands;
      this.#says(how);
    }, clock);
  }
  #says(how: How): void {
    const all = this.#all!;
    if (how !== this.how || how !== 'goes' || (all.tried - this.#far) * SAID >= all.of) this.#far = all.tried;
    this.how = how;
    this.#page.tell(all, how, this.#far);
  }
}
/** A question that somebody has asked, and how far the page has got with it. */
export interface Asked { matter: Matter; looking?: Looking }
/** The last of them, with all that they were about. */
const lately = new WeakMap<Session, { key: string; asked: Asked }[]>();
const LATELY = 3;
/** The same question where it has been asked before of the same minutes, of the same cards and beside the same habits, with all that was found, and else a new one. */
export function askedBefore(session: Session, matter: Matter, { id, when, ifs, dos }: Omit<HabitDraft, 'name'>): Asked {
  const { stretch: { left }, ...trouble } = matter;
  const all = lately.get(session) ?? [];
  const key = JSON.stringify([id, when, ifs, dos, trouble, left.now, livedWith(session.life.habits)]);
  const mine = all.find((x) => x.key === key) ?? { key, asked: { matter } };
  lately.set(session, [mine, ...all.filter((x) => x !== mine)].slice(0, LATELY));
  return mine.asked;
}

const STOPS = { tale: 'stopped it', call: 'seen to it' };
const ofKind = ({ tale }: Matter) => (tale ? 'tale' : 'call');
export const stops = (matter: Matter): string => STOPS[ofKind(matter)];

const cardsOf = ({ when, ifs, dos }: HabitDraft): readonly object[] => [when, ...ifs, ...dos];
/** The one card that is not as it `was`, -1 for one that was added at the end of the ifs, and nothing where there are several or none, or where one is gone. */
export function changedAt(was: HabitDraft, is: HabitDraft): number | undefined {
  const more = is.ifs.length - was.ifs.length;
  if (is.dos.length !== was.dos.length || more < 0 || more > 1) return undefined;
  const old = cardsOf(was);
  const off = cardsOf({ ...is, ifs: is.ifs.slice(0, was.ifs.length) }).flatMap((c, i) => (JSON.stringify(c) === JSON.stringify(old[i]) ? [] : [i]));
  return more === 1 ? (off.length === 0 ? -1 : undefined) : off.length === 1 ? off[0] : undefined;
}
/** Which word on the card at this place it is, for whoever has looked for it. It may be none at all, and then it is the card that was in the way. `say` says a card of a habit. */
export function sayWhich(game: Game, matter: Matter, was: HabitDraft, at: number, { best }: Found, say: (h: HabitDraft, at: number) => string): string {
  const { draft, brings } = best;
  const what = draft.ifs.length < was.ifs.length ? 'Throwing this card away' : `“${capital(say(draft, at < 0 ? draft.ifs.length : at))}”`;
  return `${what} would have ${stops(matter)}${brings ? `, and brought on this: “${sayTale(brings, game.pastimes)}”` : `${NO_COST_THEN}.`}`;
}

/** What the key says that asks about it. */
export const sayAsk = (matter: Matter): string => `what would have ${STOPS[ofKind(matter)]}?`;

const cost = (game: Game, brings: Tale | undefined, none: string) => (brings ? `: “${sayTale(brings, game.pastimes)}”` : `${none}.`);
/**
 * What there is to say where it does not happen any more as the habits are now. Only what was written after it was done about it: what was written
 * in those minutes before it is there from their beginning in this, and came too late in truth.
 */
function saySeen(game: Game, { stretch, tale }: Matter, instead: Tale | undefined): string {
  const early = !!tale && stretch.hands.some((x) => 'cost' in x && stretch.left.now + x.after < tale.at);
  const said = early ? 'It would not have happened, had your habits been as they are now from the beginning of these minutes'
    : `You have seen to that. With what you have changed since, ${tale ? 'it does not happen any more' : 'it is not left so any more'}`;
  return `${said}${instead ? (early ? ', but this would have' : ', but this does') : ''}${cost(game, instead, early ? NO_COST_THEN : NO_COST)}`;
}

/** What came of trying them, for the habit as a whole. As long as not all of them have been tried it says how many have: `far`. */
export function sayTried(game: Game, matter: Matter, { of, cards, without, withoutBrings, since }: Search, how: Exclude<How, 'hand'>, far = of): string {
  if (since?.how === 'gone') return saySeen(game, matter, since.instead);
  if (how === 'looks') return since ? `The page tries ${of} other words on it.` : 'You go through these minutes once more.';
  if (how === 'goes') return `The page has tried ${far} of ${of} other words on it, and goes on.`;
  const [stops, happens] = [STOPS[ofKind(matter)], matter.tale ? 'It happens' : 'Nobody sees to it'];
  const [all, them] = how === 'over' ? [`The page tried ${of} other words on it`, 'them'] : [`The page has tried ${far} of ${of} other words on it so far`, 'those'];
  if (cards.size === 0) return `${all}. ${happens} with ${matter.tale ? 'every one' : 'any'} of ${them}${without ? ', but for those that keep it from doing anything' : matter.tale ? ', and without this habit as well' : ''}.`;
  return `${all}${cards.size === 1 && cards.has(-1) ? `, and none would have ${stops}. One more card would have.` : `. Where one would have ${stops}, the card says so.`}${without ? ` Without this habit it does not happen${withoutBrings ? ', but this does' : ''}${cost(game, withoutBrings, NO_COST)}` : ''}`;
}
