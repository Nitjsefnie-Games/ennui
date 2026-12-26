import type { Night } from '../core/again.ts';
import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { but } from '../core/habits.ts';
import type { DoCard, Habit, HabitDraft, Life, Tale, Tick } from '../core/types.ts';
import { NO_COST_THEN, placeOfMatter, sayTried, stops, tryOut, type Held, type How, type Matter, type Search, type Wording } from './moment.ts';
import { sayDo, sayIf, saySeen, sayTime, sayWord } from './words.ts';

/** Where to look when no word of the habit that did it would have stopped something. */

/** So many seconds before it a hand is tried, the last moment first. */
const BEFORE = [5, 15, 30, 60, 90, 120, 180, 240, 300];
/** A deed that can be done in more ways than this is left out: nobody waits for a whole shore. */
const WAYS = 100;

/** Something that a hand could still have done so many seconds before. */
export interface ByHand {
  before: Tick;
  card: DoCard;
  say: string;
  /** What of the choice a habit can say as well, best first, as in `DeedSpec.fits`. */
  fits: readonly string[];
  /** What goes wrong instead. */
  brings?: Tale;
}
export interface Hands {
  hand?: ByHand;
  /** There were more ways than could be tried, or it took too long. */
  short?: boolean;
  /** What had been so in that place from the beginning of the minutes until it happened. */
  began?: string;
}

/** The life as it was so many seconds into those minutes. */
const lifeAt = (game: Game, { stretch: { left, did } }: Matter, at: Tick): Readonly<Life> => {
  let life: Readonly<Life> = left;
  for (life of game.along(left, [left.now + at], undefined, did));
  return life;
};

/** What a hand could do in that place at this moment that has been met: first what is done to one of those it is `about`. */
function inReach(game: Game, life: Readonly<Life>, p: string, about: readonly string[]): { cards: DoCard[]; short: boolean } {
  const spec = game.pastimes.get(p)!;
  const all = game.offers(life).filter((o) => o.p === p && `deed:${p}.${o.key}` in life.firsts && !spec.deeds[o.key]!.handOnly);
  const few = all.filter((o) => all.filter((x) => x.key === o.key).length <= WAYS);
  const cards = few.map((card) => {
    const said = sayDo(game, card, life.pastimes[p]!.s, false);
    return { card, names: about.some((x) => said.includes(x)) };
  });
  return { cards: [...cards.filter((x) => x.names), ...cards.filter((x) => !x.names)].map((x) => x.card), short: few.length < all.length };
}

/** The last moment at which a hand could have stopped it, and how. `late` says that it has taken long enough. */
export function* byHand(game: Game, matter: Matter, held: Held, habits: readonly Habit[], id: number, late: () => boolean): Generator<Hands, Hands> {
  const found: Hands = {};
  const { stretch, tale } = matter;
  if (!tale) return found;
  const p = placeOfMatter(matter);
  const then = tale.at - stretch.left.now;
  const about = Object.values(tale.d).filter((x): x is string => typeof x === 'string' && /^\p{Lu}/u.test(x));
  for (const before of [...BEFORE.filter((x) => x < then), then]) {
    const life = lifeAt(game, matter, then - before);
    yield found;
    // It may have opened in those minutes.
    if (!life.pastimes[p]) return found;
    const { cards, short } = inReach(game, life, p, about);
    found.short ||= short;
    let best: { card: DoCard; brings?: Tale | undefined } | undefined;
    for (const card of cards) {
      if (late()) return { ...found, short: true };
      yield found;
      // Nothing is said of what costs more than the doing. Each is asked in its turn, since there may be hundreds.
      if (game.step(life, { do: 'deed', ...card }).ennui < life.ennui) continue;
      const cure = yield* tryOut(game, matter, held, habits, found, [...stretch.hands, { input: { do: 'deed', ...card }, after: then - before }]);
      if (!cure || (best && cure.instead)) continue;
      const { instead } = cure;
      best = { card, brings: instead };
      // One that brings on something else will do only where there is none that does not.
      if (!instead) break;
    }
    if (!best) continue;
    const { card, brings } = best;
    const { s } = life.pastimes[p];
    const ctx = but(game.look(life, p), { subject: '' });
    return { ...found, hand: { before, card, say: sayDo(game, card, s, false), fits: game.pastimes.get(p)!.deeds[card.key]!.fits?.(s, card.args, ctx) ?? [], ...(brings && { brings }) } };
  }
  return { ...found, began: sayBegan(game, matter, habits.find((h) => h.id === id)) };
}

/**
 * What a place had lacked or had too much of all the while, by what the player can hold a card against, and first by what the habit does or
 * asks. It has to have been so from the beginning until it happened. What comes and goes is not it, and nor is what is about somebody.
 */
function sayBegan(game: Game, matter: Matter, habit: Habit | undefined): string {
  const p = placeOfMatter(matter);
  const { senses, deeds } = game.pastimes.get(p)!;
  const near = new Set((habit ? [...habit.dos.filter((c) => c.p === p).flatMap((c) => deeds[c.key]?.about ?? []), ...habit.ifs.filter((c) => c.p === p).map((c) => c.key)] : []));
  const then = matter.tale!.at - matter.stretch.left.now;
  const lives = [0, 0.25, 0.5, 0.75].map((x) => lifeAt(game, matter, Math.floor(then * x)));
  lives.push(lifeAt(game, matter, Math.max(0, then - 1)));
  for (const key of [...near, ...Object.keys(senses).filter((x) => !near.has(x))]) {
    const sense = senses[key];
    if (!sense?.steps || !(`sense:${p}.${key}` in lives[0]!.firsts)) continue;
    let ofSomebody = false;
    const seen = lives.map((life) => {
      const ctx = but(game.look(life, p), { get subject() { ofSomebody = true; return ''; } });
      return Number(sense.read(life.pastimes[p]!.s, ctx));
    });
    // Of what the habit is not about only what was lacking is worth a word.
    if (ofSomebody || !(seen.every((v) => v < sense.steps![0]!) || (near.has(key) && seen.every((v) => v >= sense.steps!.at(-1)!)))) continue;
    return `${sayWord(game, 'senses', { p, key }, lives[0])} was ${saySeen(game, { p, key, op: 'is', v: seen[0]! })}`;
  }
  return '';
}

/** Another habit that would have stopped it, by resting or with one other word, and what that would have brought on. */
export interface Others {
  rests?: Habit;
  worded?: Habit;
  brings?: Tale | undefined;
  short?: boolean;
}
/** Goes through the other habits that were called before it, whoever did something last first, and whoever was held back after them. */
export function* byOthers(game: Game, matter: Matter, held: Held, habits: readonly Habit[], id: number, wordsOf: (h: Habit) => readonly Wording[], as: (draft: HabitDraft) => readonly Habit[], late: () => boolean): Generator<Others, Others> {
  const { stretch, tale } = matter;
  const [acted, called] = [new Map<number, Tick>(), new Map<number, Tick>()];
  for (const c of held.now.calls) if (c.at <= (tale?.at ?? stretch.to)) (c.did.length > 0 ? acted : called).set(c.h, c.at);
  const those = (of: ReadonlyMap<number, Tick>) => habits.filter((h) => h.on && h.id !== id && of.has(h.id)).sort((a, b) => of.get(b.id)! - of.get(a.id)!);
  const did = those(acted);
  let best: Others | undefined;
  for (const h of did) {
    const cure = yield* tryOut(game, matter, held, habits.filter((x) => x !== h), {});
    if (!cure || (best && cure.instead)) continue;
    const { instead } = cure;
    best = { rests: h, brings: instead };
    if (!instead) return best;
  }
  if (best) return best;
  for (const h of [...did, ...those(called).filter((x) => !acted.has(x.id))]) {
    for (const { draft } of wordsOf(h)) {
      if (late()) return best ?? { short: true };
      const cure = yield* tryOut(game, matter, held, as(draft), {});
      if (!cure || (best && cure.instead)) continue;
      const { instead } = cure;
      best = { worded: h, brings: instead };
      if (!instead) return best;
    }
    if (best) return best;
  }
  return {};
}

const last = (before: Tick) => (before < 54 ? 'a moment before' : `as late as ${sayTime(before)} before`);
const broughtOn = (game: Game, brings: Tale | undefined) => (brings ? `, and brought on this: “${sayTale(brings, game.pastimes)}”` : `${NO_COST_THEN}.`);
/** What came of the habit's own words, and of resting it, before anything else is looked at. As long as not `all` of them have been tried nothing is said of the habit. */
export const sayNone = (game: Game, matter: Matter, { without, withoutBrings }: Pick<Search, 'without' | 'withoutBrings'>, all = true): string =>
  without ? `${all ? 'Only' : 'So far only'} resting it would have ${stops(matter)}${broughtOn(game, withoutBrings)}` : `${all ? 'This habit could not' : 'So far no other word would'} have ${stops(matter)}.`;
/** What came of trying a hand, with that. When it would have had to be is of use only where a habit can be had that does it: `habit`. */
export function sayHands(game: Game, matter: Matter, rested: Pick<Search, 'without' | 'withoutBrings'>, { hand, short, began }: Hands, habit = true, all = true): string {
  const none = sayNone(game, matter, rested, all);
  // What resting it costs is said before anything is said of a hand.
  const so = rested.without ? `${none} ` : `${none.slice(0, -1)}, `;
  if (hand) return `${so}${rested.without ? 'A hand could have as well' : 'but a hand could have'}${habit ? `, ${last(hand.before)}` : ''}: “${hand.say}”${broughtOn(game, hand.brings)}`;
  const nor = `${so}${rested.without ? 'No hand could have' : 'nor could a hand'}`;
  return short ? `${nor}, as far as you got.` : `${nor}: it was too late already when these minutes began${began ? `, and ${began}` : ''}.`;
}
/** What is said of a search, and of what a hand could have done where no word has been found. */
export function sayLooked(game: Game, matter: Matter, tried: Search, how: How, far: number, hands?: Hands, habit = true): string {
  const all = tried.tried === tried.of;
  if (how === 'hand') return `${all ? sayNone(game, matter, tried) : sayTried(game, matter, tried, 'stopped', far)} The page looks for what a hand could have done.`;
  return hands && tried.cards.size === 0 && (how === 'stopped' || how === 'over') ? sayHands(game, matter, tried, hands, habit, all) : sayTried(game, matter, tried, how, far);
}
export const sayAnother = (game: Game, matter: Matter, name: (h: Habit) => string, { rests, worded, brings, short }: Others): string => {
  const did = stops(matter);
  return rests ? `“${name(rests)}” would have ${did} by resting${broughtOn(game, brings)}` : worded ? `“${name(worded)}” would have ${did} with one other word${broughtOn(game, brings)}`
    : `None of your other habits that were called in those minutes would have ${did}${short ? ', as far as you got' : ''}.`;
};

/** The habit there is already that does this, if there is one: one that is awake before one that rests. */
export const doesIt = (life: Life, card: DoCard): Habit | undefined =>
  life.habits.filter((h) => h.dos.some((d) => d.p === card.p && d.key === card.key && JSON.stringify(Object.entries(d.args).sort()) === JSON.stringify(Object.entries(card.args).sort()))).sort((a, b) => Number(b.on) - Number(a.on))[0];

/** That it is there, and why it did not do it in time, where those minutes say so. `now` is how they go with the habits as they are. */
export function sayThere(game: Game, life: Life, { tale }: Matter, now: Night | undefined, h: Habit, name: (h: Pick<Habit, 'id' | 'name'>) => string): string {
  const does = `“${name(h)}” does that`;
  if (!h.on) return `${does}, and is resting.`;
  if (!tale || !now) return `${does} already.`;
  const last = now.calls.filter((c) => c.h === h.id && c.at < tale.at).at(-1);
  if (!last) return `${does} already, and was not asked in these minutes before it happened.`;
  const by = last.by !== undefined && last.by !== h.id && life.habits.find((x) => x.id === last.by);
  if (by) return `${does} already, and “${name(by)}” had left it be.`;
  const held = last.did.length === 0 && h.ifs[last.card - 1];
  return held ? `${does} already, and “${sayIf(game, held, life)}” held it back.` : `${does} already.`;
}
