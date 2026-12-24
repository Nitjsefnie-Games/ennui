import { again, gain, onlyAt, parting, type Night } from '../core/again.ts';
import { sayTale } from '../core/chronicle.ts';
import { NAGGING, type Game } from '../core/game.ts';
import type { Done, Habit, HabitDraft, Life, Tale, WhenCard } from '../core/types.ts';
import { BUDGET } from './again.ts';
import type { Stretch } from './minutes.ts';
import type { Session } from './session.ts';
import { capital, sayDo, sayTime, sayWhen } from './words.ts';
import { times } from './worth.ts';

/** One thing that has just gone wrong, with the minutes it did so in: something that is told, or something that came up and that no habit did anything about. */
export type Matter = { stretch: Stretch } & ({ tale: Tale; call?: undefined } | { call: WhenCard & { n: number }; tale?: undefined });

const nameOf = (c: WhenCard) => `${c.p}.${c.key}`;
const alike = (a: Tale, b: Tale) => a.p === b.p && a.kind === b.kind;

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

/** Where it happened. What is said of it is said of that place, and of no other. */
export const placeOfMatter = ({ tale, call }: Matter): string => (tale ?? call).p;

/** The one that this habit is behind, or that it waits for. */
export const matterOf = (game: Game, session: Session, { id, when }: Pick<HabitDraft, 'id' | 'when'>): Matter | undefined =>
  matters(game, session).find(({ tale, call }) => (tale ? tale.h === id : call.p === when.p && call.key === when.key));

/** What became of it. */
export interface Outcome {
  how: 'gone' | 'same' | 'later' | 'sooner' | 'fewer';
  /** By how many seconds it was another time, or how often it still came up. */
  by: number;
  /** Something of which more goes wrong instead. */
  instead?: Tale | undefined;
}
/** What it brings on is held against other minutes than those that `was`, where something has been changed since: that is not put down to it. */
export function outcome(was: Night, now: Night, { tale, call }: Matter, against = was): Outcome {
  const kinds = now.wrongs.filter((t) => !(tale && alike(t, tale)) && now.wrongs.filter((u) => alike(t, u)).length > against.wrongs.filter((u) => alike(t, u)).length);
  const instead = kinds.filter((t) => !against.wrongs.some((u) => u.at === t.at && alike(t, u))).reduce<Tale | undefined>((a, b) => (a && a.w >= b.w ? a : b), undefined);
  if (call) {
    const [had, has] = [was.unanswered[nameOf(call)] ?? 0, now.unanswered[nameOf(call)] ?? 0];
    return { how: has === 0 ? 'gone' : has < had ? 'fewer' : 'same', by: has, instead };
  }
  const has = now.wrongs.filter((t) => alike(t, tale));
  if (has.some((t) => t.at === tale.at)) return { how: 'same', by: 0, instead };
  // One that had happened as well at another moment is not this one.
  const [moved] = has.filter((t) => !was.wrongs.some((u) => u.at === t.at && alike(t, u))).sort((a, b) => Math.abs(a.at - tale.at) - Math.abs(b.at - tale.at));
  return moved ? { how: moved.at > tale.at ? 'later' : 'sooner', by: Math.abs(moved.at - tale.at), instead } : { how: 'gone', by: 0, instead };
}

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

/** Those minutes as they were, which say whether it happened, and as they are with today's habits, which say what else goes wrong anyway. */
export interface Held { was: Night; now: Night }

/** Lives those minutes with these habits, a look at a time, and says what became of it, and which of them did anything. It gives back `so` meanwhile. */
export function* tryOut<T>(game: Game, matter: Matter, { was, now }: Held, habits: readonly Habit[], so: T, hands: readonly Done[] = matter.stretch.hands): Generator<T, Outcome & { much: number; acts(id: number): boolean }> {
  const { stretch: { left, to }, tale } = matter;
  const nights = again(game, left, habits, to, undefined, hands);
  for (;;) {
    const { done, value } = nights.next();
    const mine = done && onlyAt(value, placeOfMatter(matter));
    if (mine) return { ...outcome(was, mine, matter, now), much: gain(now, mine), acts: (id) => value.calls.some((c) => c.h === id && c.did.length > 0) };
    // Once it has happened all the same there is nothing more to know.
    if (tale && value.wrongs.some((t) => t.at === tale.at && alike(t, tale))) return { how: 'same', by: 0, much: 0, acts: () => true };
    yield so;
  }
}

/** Tries every one of these words on those minutes, a look at a time. What it gives back goes on growing until it is over. Where it does not happen any more as things are, nothing is tried. */
export function* search(game: Game, matter: Matter, was: Night, habits: readonly Habit[], id: number, words: readonly Wording[], as: (draft: HabitDraft) => readonly Habit[]): Generator<Search, Search> {
  const all: Search = { tried: 0, of: words.length, cards: new Map() };
  const { left, to, hands } = matter.stretch;
  const nights = again(game, left, habits, to, undefined, hands);
  let next = nights.next();
  for (; !next.done; next = nights.next()) yield all;
  all.now = onlyAt(next.value, placeOfMatter(matter));
  all.since = outcome(was, all.now, matter);
  all.counted = parting(was, all.now) !== undefined;
  if (all.since.how === 'gone') return all;
  const held: Held = { was, now: all.now };
  const rested = yield* tryOut(game, matter, held, habits.filter((h) => h.id !== id), all);
  [all.without, all.withoutBrings] = [rested.how === 'gone', rested.instead];
  for (const { card, draft } of words) {
    const { how, instead, much, acts } = yield* tryOut(game, matter, held, as(draft), all);
    all.tried += 1;
    // Where it does not happen without the habit, one that no longer does anything is no news.
    if (how !== 'gone' || (all.without && !acts(id))) continue;
    const found = all.cards.get(card) ?? { stops: false, best: { draft, brings: instead, by: much } };
    if (instead ? found.best.brings && much > found.best.by : found.best.brings || much > found.best.by) found.best = { draft, brings: instead, by: much };
    if (!instead) found.stops = true;
    else if (!found.brings || found.brings.w < instead.w) found.brings = instead;
    all.cards.set(card, found);
  }
  return all;
}

/** Goes on with a search a little in each frame, for as long as `alive`, and not while something else is being lived. `tell` hears of it in every frame, and `clock` of the milliseconds it has worked. */
export function slowly<T>(work: Generator<T, T>, alive: () => boolean, busy: () => boolean, tell: (all: T, over: boolean) => void, clock = { ms: 0 }): void {
  const frame = () => {
    if (!alive()) return;
    const begun = performance.now();
    const until = begun + BUDGET;
    let next: IteratorResult<T, T> | undefined;
    while (!busy() && performance.now() < until) if ((next = work.next()).done) return tell(next.value, true);
    if (next) tell(next.value, false);
    clock.ms += performance.now() - begun;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const STOPS = { tale: 'stopped it', call: 'seen to it' };
const ofKind = ({ tale }: Matter) => (tale ? 'tale' : 'call');
export const stops = (matter: Matter): string => STOPS[ofKind(matter)];
export function sayFound(game: Game, matter: Matter, { stops, brings }: Found, what = 'One other word here'): string {
  const more = brings && `“${sayTale(brings, game.pastimes)}”`;
  return `${what} would have ${STOPS[ofKind(matter)]}${stops ? `${NO_COST_THEN}.${more ? ` Another would have as well, and brought on this: ${more}` : ''}` : `, and brought on this: ${more}`}`;
}

const cardsOf = ({ when, ifs, dos }: HabitDraft): readonly object[] => [when, ...ifs, ...dos];
/** The one card that is not as it `was`, -1 for one that was added at the end of the ifs, and nothing where there are several or none, or where one is gone. */
export function changedAt(was: HabitDraft, is: HabitDraft): number | undefined {
  const more = is.ifs.length - was.ifs.length;
  if (is.dos.length !== was.dos.length || more < 0 || more > 1) return undefined;
  const old = cardsOf(was);
  const off = cardsOf({ ...is, ifs: is.ifs.slice(0, was.ifs.length) }).flatMap((c, i) => (JSON.stringify(c) === JSON.stringify(old[i]) ? [] : [i]));
  return more === 1 ? (off.length === 0 ? -1 : undefined) : off.length === 1 ? off[0] : undefined;
}
/** The card at this place as somebody has written it, to tell one word they have tried from another. */
export const wordAt = (is: HabitDraft, at: number): string => JSON.stringify(cardsOf(is)[at < 0 ? is.ifs.length : at]);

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

/** What came of trying them all, for the habit as a whole. */
export function sayTried(game: Game, matter: Matter, { of, cards, without, withoutBrings, since }: Search, over: boolean): string {
  if (since?.how === 'gone') return saySeen(game, matter, since.instead);
  if (!over) return since ? `The page tries ${of} other words on it.` : 'You go through these minutes once more.';
  const [all, stops, happens] = [`The page tried ${of} other words on it`, STOPS[ofKind(matter)], matter.tale ? 'It happens' : 'Nobody sees to it'];
  if (cards.size === 0) return `${all}. ${happens} with ${matter.tale ? 'every one' : 'any'} of them${without ? ', but for those that keep it from doing anything' : matter.tale ? ', and without this habit as well' : ''}.`;
  return `${all}${cards.size === 1 && cards.has(-1) ? `, and none would have ${stops}. One more card would have.` : `. Where one would have ${stops}, the card says so.`}${without ? ` Without this habit it does not happen${withoutBrings ? ', but this does' : ''}${cost(game, withoutBrings, NO_COST)}` : ''}`;
}
