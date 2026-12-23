import type { Night } from '../core/again.ts';
import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { Ctx, DoCard, Habit, HabitDraft, Life, Tale, Tick } from '../core/types.ts';
import { placeOfMatter, stops, tryOut, type Matter, type Wording } from './moment.ts';
import { sayDo, saySeen, sayTime, sayWord } from './words.ts';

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
export function* byHand(game: Game, matter: Matter, was: Night, habits: readonly Habit[], id: number, late: () => boolean): Generator<Hands, Hands> {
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
      const { how, instead } = yield* tryOut(game, matter, was, habits, found, [...stretch.hands, { input: { do: 'deed', ...card }, after: then - before }]);
      if (how !== 'gone' || (best && instead)) continue;
      best = { card, brings: instead };
      // One that brings on something else will do only where there is none that does not.
      if (!instead) break;
    }
    if (!best) continue;
    const { card, brings } = best;
    const { s } = life.pastimes[p];
    const ctx = Object.create(game.look(life, p), { subject: { value: '' } }) as Ctx;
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
      const ctx = Object.create(game.look(life, p), { subject: { get: () => { ofSomebody = true; return ''; } } }) as Ctx;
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
export function* byOthers(game: Game, matter: Matter, was: Night, habits: readonly Habit[], id: number, wordsOf: (h: Habit) => readonly Wording[], as: (draft: HabitDraft) => readonly Habit[], late: () => boolean): Generator<Others, Others> {
  const { stretch, tale } = matter;
  const [acted, called] = [new Map<number, Tick>(), new Map<number, Tick>()];
  for (const c of was.calls) if (c.at <= (tale?.at ?? stretch.to)) (c.did.length > 0 ? acted : called).set(c.h, c.at);
  const those = (of: ReadonlyMap<number, Tick>) => habits.filter((h) => h.on && h.id !== id && of.has(h.id)).sort((a, b) => of.get(b.id)! - of.get(a.id)!);
  const did = those(acted);
  let best: Others | undefined;
  for (const h of did) {
    const { how, instead } = yield* tryOut(game, matter, was, habits.filter((x) => x !== h), {});
    if (how !== 'gone' || (best && instead)) continue;
    best = { rests: h, brings: instead };
    if (!instead) return best;
  }
  if (best) return best;
  for (const h of [...did, ...those(called).filter((x) => !acted.has(x.id))]) {
    for (const { draft } of wordsOf(h)) {
      if (late()) return best ?? { short: true };
      const { how, instead } = yield* tryOut(game, matter, was, as(draft), {});
      if (how !== 'gone' || (best && instead)) continue;
      best = { worded: h, brings: instead };
      if (!instead) return best;
    }
    if (best) return best;
  }
  return {};
}

const last = (before: Tick) => (before < 54 ? 'a moment before' : `as late as ${sayTime(before)} before`);
const broughtOn = (game: Game, brings: Tale | undefined) => (brings ? `, and brought on this: “${sayTale(brings, game.pastimes)}”` : '.');
/** What came of the habit's own words, before anything else is looked at. `without` says that it does not happen without the habit. */
export const sayNone = (matter: Matter, without: boolean | undefined): string =>
  without ? `Only resting it would have ${stops(matter)}` : `This habit could not have ${stops(matter)}`;
/** What came of trying a hand, in one sentence with that. */
export function sayHands(game: Game, matter: Matter, without: boolean | undefined, { hand, short, began }: Hands): string {
  const none = sayNone(matter, without);
  if (hand) return `${none}${without ? ', or a hand' : ', but a hand could have'}, ${last(hand.before)}: “${hand.say}”${broughtOn(game, hand.brings)}`;
  const nor = `${none}${without ? ', and no hand could have' : ', nor could a hand'}`;
  return short ? `${nor}, as far as you got.` : `${nor}: it was too late already when these minutes began${began ? `, and ${began}` : ''}.`;
}
export const sayAnother = (game: Game, matter: Matter, name: (h: Habit) => string, { rests, worded, brings, short }: Others): string => {
  const did = stops(matter);
  return rests ? `“${name(rests)}” would have ${did} by resting${broughtOn(game, brings)}` : worded ? `“${name(worded)}” would have ${did} with one other word${broughtOn(game, brings)}`
    : `None of your other habits that were called in those minutes would have ${did}${short ? ', as far as you got' : ''}.`;
};
