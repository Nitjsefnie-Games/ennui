import type { Said } from '../core/evening.ts';
import { fray, type Game } from '../core/game.ts';
import { placeOf, waitsLike } from '../core/habits.ts';
import type { Ctx, Habit, Life, Tick } from '../core/types.ts';
import { points, sayChangesShort } from './again.ts';
import { MANY } from './kept.ts';
import { h } from './dom.ts';
import { sayExpected } from './odds.ts';
import type { Session } from './session.ts';
import type { Did } from './why.ts';
import { capital, sayTime } from './words.ts';
import { bookOf, isOpen, isTorn, lasting, lastingBy, sayOthersToo, sayWhere, sayWithout, type Anew, type Asked, type Book, type Worth } from './worth.ts';

/** So many at most stand out for the harm they did, for having had their first night, and for the good they did. */
const [HARM, FIRST, GOOD] = [3, 3, 2];

/** Whether the last absence has been lived without each of them, and whatever that said has been tried on a few other nights. */
export const allWeighed = (book: Book | undefined): book is Book => !!book && book.worth.size > 0 && book.worth.size === book.habits.filter((x) => x.on).length && ![...book.worth.values()].some(isOpen);
/** How many of them that is so of by now. */
export const weighedSoFar = ({ worth }: Book): number => [...worth.values()].filter((w) => !isOpen(w)).length;

const worst = (x: Habit) => Math.max(0, ...x.wear.map((_, i) => fray(x, i)));

/** The few of many that are worth a look, in the order in which somebody comes to look for them. `asks` says that one wants an answer. */
export function theFew(session: Session, book: Book | undefined, asks: (x: Habit) => boolean): Habit[] {
  const { life } = session;
  const night = session.night();
  const awake = life.habits.filter((x) => x.on);
  const since = night ? life.habits.filter((x) => x.made >= night.to) : [];
  const known = allWeighed(book) ? awake.flatMap((x) => { const w = book.worth.get(x.id); return w && lasting(w) !== 0 && !since.includes(x) ? [{ x, w }] : []; }) : [];
  known.sort((a, b) => lastingBy(b.w) - lastingBy(a.w));
  const those = (of: (k: { x: Habit; w: Worth }) => boolean, most: number) => known.filter(of).slice(0, most).map((k) => k.x);
  // The evening before the absence. On the very first one everything was new.
  const evening = night && life.past[life.past.indexOf(night) - 1];
  const worn = awake.reduce<Habit | undefined>((a, b) => (worst(b) > (a ? worst(a) : 0) ? b : a), undefined);
  return [...new Set([
    ...awake.filter(asks),
    ...those(({ w }) => lasting(w) > 0, HARM),
    ...since,
    ...(evening && evening.from > 0 ? those(({ x }) => x.made >= evening.from, FIRST) : []),
    ...(worn ? [worn] : []),
    ...those(({ w }) => lasting(w) < 0, GOOD),
  ])];
}

/** How much better or worse it is, and in what most of all. */
export const sayMuch = (game: Game, x: Habit, w: Worth): string => (w.better === 0 ? 'the same' : `${w.better > 0 ? 'better' : 'worse'} by ${w.p ? points(w.by) : 'a hair'}${sayWhere(game, x, w)}${sayChangesShort(game, w.changes, w.better, w.p, w.p)}`);
/** The same with nothing of what speaks against it, for where there is room for one reason. */
export const sayMain = (game: Game, x: Habit, w: Worth): string => sayMuch(game, x, { ...w, changes: w.changes.filter((c) => c.by * w.better > 0) });
/** What there is to know of one among many. The rest is told when it is opened. */
export const sayInShort = (game: Game, x: Habit, w: Worth | undefined, asked: Asked, since = false): string =>
  `${sayWithout(since)} ${w ? `${sayMuch(game, x, w)}.${sayOthersToo(w)}` : '….'}${asked.n === 0 ? ' Never asked.' : asked.did === 0 ? ' It never did anything.' : ''}`;
/** What can be expected of a habit that was rewritten since the last absence, once it has been tried on other nights. */
export const sayTonight = (game: Game, x: Habit, { worth: w, what }: Pick<Anew, 'worth' | 'what'>): string => (w.odds ? ` ${sayExpected(game, w, w.odds, placeOf(x), what)}` : '');
/** The same of one that has been written since: `now` is what was made of the absence by rewriting it, and what it is asked then, and `there` says that it was there. `night` is what that absence is called, and `said` what the evening has said of one that is new. */
export const sayAnew = (game: Game, x: Habit, now: Pick<Anew, 'worth' | 'asked' | 'what'> | undefined, there: boolean, { night = 'last night', said }: { night?: string; said?: Said | null | undefined } = {}): string =>
  (there ? `Rewritten since. For that ${night} goes ${now ? sayMuch(game, x, now.worth) : '…'}.${now ? sayTonight(game, x, now) : ''}${now?.asked.did === 0 ? ' Like this it never does anything.' : ''}`
    : `New. It has not seen a night yet.${said?.on === 'most' && said.by !== 0 ? ` Most nights are to go ${said.by > 0 ? 'better' : 'worse'} for it, by about ${points(said.by)}.` : ''}`);

/** Counts what is folded away, and says what it did. `whole` says that it is all there is of the place. */
export function sayOthers(name: string, all: readonly Habit[], book: Book | undefined, whole = false): string {
  const said = `${name}: ${all.length}${whole ? '' : ' more'}`;
  if (!allWeighed(book)) return `${said}.`;
  const count = (of: (w: Worth) => boolean) => all.filter((x) => { const w = x.on && book.worth.get(x.id); return w && of(w); }).length;
  const [good, harm, torn, same, rest] = [count((w) => lasting(w) < 0), count((w) => lasting(w) > 0), count(isTorn), count((w) => lasting(w) === 0 && !isTorn(w)), all.filter((x) => !x.on).length];
  if (same === all.length) return `${said}, and ${same === 1 ? 'it made no' : 'none of them made a'} difference to speak of.`;
  const some = (n: number, did: string) => (n > 0 ? [`${n} ${did}`] : []);
  const parts = [...some(good, good === 1 ? 'does some good' : 'do some good'), ...some(harm, harm === 1 ? 'does some harm' : 'do some harm'), ...(torn > 0 ? [`of ${torn} nobody can say`] : []), ...some(same, 'made no difference to speak of'), ...some(rest, rest === 1 ? 'is resting' : 'are resting')];
  return `${said}.${parts.length > 0 ? ` ${capital(parts.join(', '))}.` : ''}`;
}

/** Those that wait for the same thing, each lot in the order in which it is asked, and before them whoever has nobody to share with. */
export function byOccasion(all: readonly Habit[]): { alone: Habit[]; groups: Habit[][] } {
  const lots = all.filter((x, i) => all.findIndex((y) => waitsLike(x, y)) === i).map((x) => all.filter((y) => waitsLike(x, y)));
  return { alone: lots.filter((x) => x.length === 1).flat(), groups: lots.filter((x) => x.length > 1) };
}

/** A thing of a pastime that was pressed, by its name in `DeedSpec.touches`, and what it is called. */
export interface Thing {
  p: string;
  what: string;
  name: string;
}
/** A habit that has a hand in a thing: `did` is what it did in the last absence or since, and `still` whether it did so as it is written now, or would at this moment. */
export interface Hand {
  x: Habit;
  did?: Did | undefined;
  /** What it would have done after that, but for what the player had decided. */
  yielded?: { at: Tick; say: string } | undefined;
  still: boolean;
}
/** What each habit did to a thing with somebody there, by its number, as far as the life itself remembers: also from before the page was opened. */
function remembered({ hands }: Life, { p, what }: Pick<Thing, 'p' | 'what'>): Map<number, Did> {
  const all = new Map<number, Did>();
  hands.all.forEach((x, i) => { if (x.p === p && x.what === what) all.set(x.by, { n: 1, at: x.at, say: x.say, no: i - hands.all.length }); });
  return all;
}
/** Since when it is known what habits did. */
const knownSince = ({ life, listens }: Session): Tick => Math.min(listens, life.hands.since);
/** The habits that have a hand in a thing, in the order in which they are asked. */
export function handsIn(game: Game, session: Session, { p, what }: Pick<Thing, 'p' | 'what'>): Hand[] {
  const { life } = session;
  const back = session.night()?.to ?? 0;
  const [since, before, then] = [session.why.did(p, what), remembered(life, { p, what }), bookOf(session)?.why.did(p, what)];
  const [s, look, { deeds }] = [life.pastimes[p]!.s, game.look(life, p), game.pastimes.get(p)!];
  const would = (x: Habit) => x.on && x.dos.some((c) => c.p === p && deeds[c.key]?.touches?.(s, c.args, Object.create(look, { habit: { value: x.id } }) as Ctx).some((t) => t.what === what));
  return life.habits.flatMap((x) => {
    const lately = since?.get(x.id) ?? before.get(x.id);
    const did = lately && lately.at >= back ? lately : then?.get(x.id);
    const still = (!!did && x.on && x.made <= did.at) || would(x);
    const last = session.why.yielded(p, what)?.get(x.id);
    const yielded = last && last.at >= Math.max(back, x.made, did?.at ?? 0) ? last : undefined;
    return did || still || yielded ? [{ x, did, still, yielded }] : [];
  });
}
/** Whether it is known who did what in the last absence. It has to be lived again for that. */
export const isKnown = (session: Session): boolean => !session.night() || !!bookOf(session)?.was;
/** Whoever did something to it last. */
export const latestOf = (all: readonly Hand[]): Hand | undefined => all.reduce<Hand | undefined>((a, b) => (b.did && (!a?.did || b.did.at > a.did.at || (b.did.at === a.did.at && b.did.no > a.did.no)) ? b : a), undefined);
/** So many of them are seen at once. */
const HANDS = 4;
/**
 * Of many, those with the most to answer for, in the order in which they are asked: whoever did something to it last, whoever has the last word of those who
 * wait for the same, and then by turns whoever did the most to it and without whom the last absence would have been the most different.
 */
export function theHands(all: readonly Hand[], book: Book | undefined): readonly Hand[] {
  if (all.length < MANY) return all;
  const by = (of: (y: Hand) => number) => all.filter((y) => of(y) > 0).sort((a, b) => of(b) - of(a));
  const [busy, missed] = [by((y) => y.did?.n ?? 0), by((y) => Math.abs(book?.worth.get(y.x.id)?.by ?? 0))];
  const latest = latestOf(all);
  const few = new Set([...all.filter((y) => y.yielded).sort((a, b) => b.yielded!.at - a.yielded!.at).slice(0, 1), latest, latest && all.findLast((y) => y.still && waitsLike(y.x, latest.x)), ...busy.flatMap((y, i) => [y, missed[i]]), ...missed, ...all].filter((y) => y !== undefined));
  const chosen = [...few].slice(0, HANDS);
  return all.filter((y) => chosen.includes(y));
}
/** How long ago it was, or how long before somebody was back. */
export function sayWhenDid(session: Session, { at }: Did): string {
  const night = session.night();
  return night && at < night.to ? `${sayTime(night.to - at)} before you came back` : `${sayTime(session.life.now - at)} ago`;
}
/** For how long it is known what habits did, in words. Nothing where that is from the beginning, and '' where it is from now on. */
function knownFor(session: Session): string | undefined {
  const from = knownSince(session);
  return from === 0 ? undefined : session.life.now - from < 60 ? '' : sayTime(session.life.now - from);
}
/** What one of them did to it the last time, and how often it did anything to it in the last absence. What it did before it was written as it is now is not its cards' doing. */
export function sayHand(session: Session, x: Pick<Habit, 'made'>, did: Did | undefined): string {
  const night = session.night();
  if (!did) {
    const long = knownFor(session);
    // Where it is known from now on only, that has been said above them.
    return !isKnown(session) ? '…' : night ? 'It did nothing here while you were gone.' : long === undefined ? 'It has done nothing here yet.' : long && `It did nothing here in the last ${long}.`;
  }
  const often = night && did.at < night.to && did.n > 1 ? `, the last of ${did.n} times it had a hand in this` : '';
  return `${x.made > did.at ? `As it was written then, it ${did.say}` : capital(did.say)}${often}.`;
}
/** What was done, as something that would have been: a `Touch` says “took Osk from the Watch”. Any other of its words is the same in both. */
const DONE: Readonly<Record<string, string>> = { took: 'taken', gave: 'given', wrote: 'written' };
/** What one of them would have done to it, and why it did not. */
export const sayYielded = ({ life }: Pick<Session, 'life'>, { at, say }: NonNullable<Hand['yielded']>): string => `${capital(sayTime(life.now - at))} ago it would have ${say.replace(/^\w+/, (x) => DONE[x] ?? x)}.`;
/** Who did something to it last, before their name. What happened between the last absence and the opening of this page is not known any more. */
export function sayLatest(session: Session, latest: Hand | undefined): string {
  const night = session.night();
  if (!isKnown(session)) return 'You go through your last absence again.';
  if (!latest?.did) {
    const long = knownFor(session);
    return night ? 'None of them did anything here while you were gone.' : long === undefined ? 'None of them has done anything here yet.'
      : `${long && `None of them did anything here in the last ${long}. `}What any of them did here before ${long ? 'that' : 'now'} was not written down.`;
  }
  const { x, did } = latest;
  const from = knownSince(session);
  const gap = from > (night?.to ?? 0) && did.at < from;
  return `${gap ? 'As far as anybody remembers, the' : 'The'} last of them to do anything, ${sayWhenDid(session, did)}${x.made > did.at ? ' and as it was written then' : ''}, was `;
}

/** Every habit as a mark, place by place: up for the good it did, and down for the harm. It is only for the eye: the words are below it. */
export function skyline(places: readonly { all: readonly Habit[] }[]): { el: HTMLElement; tell(book: Book): void } {
  const marks = new Map(places.flatMap(({ all }) => all.map((x) => [x.id, h('i', { class: x.on ? '' : 'rests' })] as const)));
  return {
    el: h('div', { class: 'skyline', 'aria-hidden': 'true' }, ...places.map(({ all }) => h('div', { style: `flex-grow:${all.length};max-width:${all.length * 14}px` }, ...all.map((x) => marks.get(x.id))))),
    tell(book) {
      const top = Math.max(1, ...[...book.worth.values()].map(lastingBy));
      for (const [id, el] of marks) {
        const w = book.worth.get(id);
        if (!w) continue;
        const so = lasting(w);
        // What was luck shrinks again once that is known.
        el.classList.remove('good', 'harm', 'same');
        el.classList.add(so < 0 ? 'good' : so > 0 ? 'harm' : 'same');
        el.classList.toggle('one-night', isOpen(w));
        // Most of them are small beside the best, and are to be seen all the same.
        el.style.setProperty('--much', String(Math.sqrt(lastingBy(w) / top)));
      }
    },
  };
}
