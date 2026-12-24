import { again, gain, withDraft, type Change, type Night } from '../core/again.ts';
import { lastEvening, lastNight, thisEvening, type Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { livedWith, placeOf } from '../core/habits.ts';
import { counts, inAll, inBrief, isHopeless, LATER, moreOf, oddsOf, OTHERS, SURE, withChances, type Asked, type Brief, type Odds } from '../core/odds.ts';
import type { Habit, HabitDraft, Life, Tale, Tick } from '../core/types.ts';
import { variants } from '../core/vary.ts';
import { nightOf, points, saidOf } from './again.ts';
import type { Session } from './session.ts';
import { headsIn, helps, outweighs, purposeOf, sayPurpose, type Purpose } from './purpose.ts';
import { sayHadIt } from './since.ts';
import { ifSure } from './verdict.ts';
import { Reasons } from './why.ts';
import { isAgainst, sayWished, wishBetween, type Told } from './wish.ts';
import { capital, sayIf, sayTime, sayWord } from './words.ts';
import { times } from './worth.ts';

/** One night does not say much: whatever is said of one is tried on a few others, with other chances. */

/** An evening, and the habits that somebody leaves behind in it. */
export interface Eve {
  life: Life;
  habits: readonly Habit[];
}

/** What other nights came to, by the evening they began with, so that each is lived once. */
const lived = new WeakMap<Life, Map<string, Brief>>();
const nightsFrom = (life: Life) => lived.get(life) ?? lived.set(life, new Map()).get(life)!;
const keyOf = (i: number, seconds: Tick, habits: readonly Habit[]) => `${i} ${seconds} ${livedWith(habits)}`;

/** What it takes to live a night. */
type Living = Pick<Game, 'pastimes' | 'along' | 'step'>;
/** Seconds after which a page can breathe while one of them begins later. */
const BREATH = 15;
const begun = new WeakMap<Life, Map<number, Life>>();
/** The page that somebody was on as an evening ended: a place goes faster while it is looked at. */
const pageOf = new WeakMap<Life, string>();
/** The life as it is once somebody has left it from this page. */
export function leaving(game: Pick<Game, 'step'>, life: Life, page: string): Life {
  const eve = game.step(life, { do: 'leave' });
  pageOf.set(eve, page);
  return eve;
}
/**
 * The evening as the `i`th of the other nights begins with it: with other chances, and each of them a little later than the one before, with somebody on the same page until then who does nothing, or on none where that is not known. Nobody knows at which second they
 * will leave, and what is about to happen at that second weighs in the whole night. It is the same for whoever is tried on it.
 */
export function* eveOf(game: Living, life: Life, i: number): Generator<void, Life> {
  const all = begun.get(life) ?? begun.set(life, new Map()).get(life)!;
  const known = all.get(i);
  if (known) return known;
  let eve = withChances(life, i);
  const later = LATER * (i - 1);
  if (later > 0) {
    const stops = Array.from({ length: Math.ceil(later / BREATH) }, (_, k) => life.now + Math.min(later, BREATH * (k + 1)));
    for (const now of game.along(eve, stops, undefined, [{ input: { do: 'pass', to: life.now + later, here: true, at: pageOf.get(life) ?? '' }, after: 0 }])) { eve = now as Life; yield; }
    // What was told until then is no part of the night.
    eve = game.step(eve, { do: 'leave' });
  }
  all.set(i, eve);
  return eve;
}

/** So many of the other nights, each as it goes for either evening, as far as they have been lived. */
export const nightsSoFar = (seconds: Tick, was: Eve, now: Eve, n = OTHERS): [Brief, Brief][] =>
  Array.from({ length: n }, (_, i) => [was, now].map(({ life, habits }) => lived.get(life)?.get(keyOf(i + 1, seconds, habits)))).filter((x): x is [Brief, Brief] => !!x[0] && !!x[1]);

/** The only place in which habits do anything otherwise between these two, if there is one. */
function placeBetween({ habits: was }: Eve, { habits: now }: Eve): string | undefined {
  const [a, b] = [was, now].map((all) => new Map(all.filter((x) => x.on).map((x) => [livedWith([x]), x]))) as [Map<string, Habit>, Map<string, Habit>];
  const places = new Set([...[...a].filter(([key]) => !b.has(key)), ...[...b].filter(([key]) => !a.has(key))].map(([, x]) => placeOf(x)));
  return places.size === 1 ? [...places][0] : undefined;
}
/** What is known already of the one evening held against the other. Where the first few nights do not agree that is nothing before twice as many have been asked. */
export function knownOdds(seconds: Tick, was: Eve, now: Eve, n = OTHERS): Odds | undefined {
  const some = nightsSoFar(seconds, was, now, n);
  if (some.length < n) return undefined;
  const own = placeBetween(was, now);
  const odds = oddsOf(some, own);
  if (!odds?.torn || n >= SURE) return odds;
  const all = nightsSoFar(seconds, was, now, SURE);
  return all.length < SURE ? undefined : oddsOf(all, own);
}
/** Lives so many other nights after each of these evenings, a little at a time, where they are not known. */
export function* liveOthers(game: Living, seconds: Tick, all: readonly Eve[], n = OTHERS): Generator<void, void> {
  for (let i = 1; i <= n; i++) for (const { life, habits } of all) {
    const [known, key] = [nightsFrom(life), keyOf(i, seconds, habits)];
    if (known.has(key)) continue;
    const eve = yield* eveOf(game, life, i);
    const nights = again(game, eve, habits, eve.now + seconds);
    let next = nights.next();
    for (; !next.done; next = nights.next()) yield;
    known.set(key, inBrief(next.value));
  }
}
/** Lives as many other nights as it takes to say what comes of having left in the second of these evenings and not in the first. */
export function* oddsBetween(game: Living, seconds: Tick, was: Eve, now: Eve, n = OTHERS): Generator<void, Odds> {
  yield* liveOthers(game, seconds, [was, now], n);
  const odds = knownOdds(seconds, was, now, n);
  if (odds) return odds;
  yield* liveOthers(game, seconds, [was, now], SURE);
  return knownOdds(seconds, was, now, n)!;
}
/** In what the second of these evenings goes better and worse on the other nights together, however little that is: for whoever has been told that it comes to the same, and sees that one thing does not. */
export const differenceOf = (seconds: Tick, was: Eve, now: Eve): readonly Change[] => inAll(nightsSoFar(seconds, was, now), 1).changes;
/** Whether nothing can come of the others any more. */
export const isLuck = (seconds: Tick, was: Eve, now: Eve, n: number): boolean => isHopeless(nightsSoFar(seconds, was, now, n), placeBetween(was, now));
/** By how much each of the other nights goes better or worse for it. */
export const gainsOf = (seconds: Tick, was: Eve, now: Eve, n = OTHERS): number[] => nightsSoFar(seconds, was, now, n).map(([a, b]) => gain(a, b));
/** How a habit was asked on all of them together: how often, how often it did something, on how many of them it did nothing (`idle`), and on how many it was asked at all (`calling`). Of what was in its way the card that was so oftenest, and the habit that was quicker oftenest. */
export interface AskedOn {
  asked: number;
  did: number;
  nights: number;
  idle: number;
  calling: number;
  held?: { card: number; n: number };
  first?: { h: number; n: number };
}
/** Undefined where none of them has been lived. */
export function askedOn(seconds: Tick, { life, habits }: Eve, id: number, n = OTHERS): AskedOn | undefined {
  const all = Array.from({ length: n }, (_, i) => lived.get(life)?.get(keyOf(i + 1, seconds, habits))?.calls).filter((x) => x !== undefined).map((x): Asked => x[id] ?? { asked: 0, did: 0, held: {}, first: {} });
  if (all.length === 0) return undefined;
  const sum = (of: (x: Asked) => number) => all.reduce((n, x) => n + of(x), 0);
  const most = (of: (x: Asked) => Readonly<Record<number, number>>): [number, number] | undefined => [...new Set(all.flatMap((x) => Object.keys(of(x))))].map((key): [number, number] => [Number(key), sum((x) => of(x)[Number(key)] ?? 0)]).sort((a, b) => b[1] - a[1])[0];
  const [held, first] = [most((x) => x.held), most((x) => x.first)];
  return { asked: sum((x) => x.asked), did: sum((x) => x.did), nights: all.length, idle: all.filter((x) => x.did === 0).length, calling: all.filter((x) => x.asked > 0).length, ...(held && { held: { card: held[0], n: held[1] } }), ...(first && { first: { h: first[0], n: first[1] } }) };
}

/** Whether a habit does nothing on most of these nights. However much better they go for it, it is no way to do anything. */
export function isMostlyIdle(seconds: Tick, eve: Eve, id: number, n = OTHERS): boolean {
  const on = askedOn(seconds, eve, id, n);
  return !!on && on.idle * 2 > on.nights;
}

/** What became on these nights of what a habit is for, with the first evening as it is without that habit and the second with it. */
export const purposeSoFar = (game: Pick<Game, 'pastimes'>, seconds: Tick, was: Eve, now: Eve, habit: Pick<Habit, 'when' | 'dos'>, n = OTHERS): Purpose | undefined => purposeOf(game, habit, nightsSoFar(seconds, was, now, n));

/** How often something is told on these nights, or how many there are of it, on average: `of` is as in `Minded`. */
export function countOf(game: Pick<Game, 'pastimes'>, seconds: Tick, eve: Eve, of: string): number {
  const [p, key] = [of.slice(0, of.indexOf('.')), of.slice(of.indexOf('.') + 1)];
  const nights = nightsSoFar(seconds, eve, eve).map(([x]) => (game.pastimes.get(p)!.fares?.counted?.[key] ? headsIn(game, p, key, x.parts) : x.counts[of] ?? 0));
  return Math.round(nights.reduce((sum, n) => sum + n, 0) / Math.max(1, nights.length));
}

/** How often a habit did something in a night, and how often another one took that back in the very moment, by the number of that one. */
export interface Undone {
  n: number;
  by: Record<number, number>;
  /** What its place said of it for doing the same too often (`stale`), the first time, and how often that was. */
  stale?: { n: number; tale: Tale };
  /** What is told in the very moment that it does something, as `pastime.kind`: that is what it does, and nothing that comes of it. */
  acts: Set<string>;
}
const undone = new WeakMap<Life, Map<string, ReadonlyMap<number, Undone>>>();
const undoneFrom = (life: Life) => undone.get(life) ?? undone.set(life, new Map()).get(life)!;
/** Lives the first of the other nights, and knows of all of them at once who takes back what of whom. It is one of those that are lived in any case. */
export function* liveUndone(game: Living, seconds: Tick, { life, habits }: Eve): Generator<void, ReadonlyMap<number, Undone>> {
  const key = keyOf(1, seconds, habits);
  const known = undoneFrom(life).get(key);
  if (known) return known;
  const all = new Map<number, Undone>();
  /** Who was the last to do something to a thing in this moment. */
  const last = new Map<string, number>();
  let at = -1;
  const mineOf = (id: number): Undone => all.get(id) ?? all.set(id, { n: 0, by: {}, acts: new Set() }).get(id)!;
  /** What has been told in this moment of the doing of habits. */
  let now: { at: Tick; told: Tale[]; did: Set<number> } = { at: -1, told: [], did: new Set() };
  const nights = again(game, yield* eveOf(game, life, 1), habits, life.now + seconds, { tale(tale) {
    if (tale.h <= 0) return;
    if (now.at !== tale.at) now = { at: tale.at, told: [], did: new Set() };
    now.told.push(tale);
    if (now.did.has(tale.h)) mineOf(tale.h).acts.add(`${tale.p}.${tale.kind}`);
    if (!game.pastimes.get(tale.p)?.tales[tale.kind]?.stale) return;
    const mine = mineOf(tale.h);
    if (!mine.stale) mine.stale = { n: 1, tale: { ...tale } };
    else if (mine.stale.tale.kind === tale.kind) mine.stale.n += 1;
  }, touched(h, moment, p, touches) {
    if (moment !== at) last.clear();
    at = moment;
    const mine = mineOf(h.id);
    mine.n += 1;
    if (now.at !== moment) now = { at: moment, told: [], did: new Set() };
    now.did.add(h.id);
    for (const t of now.told) if (t.h === h.id) mine.acts.add(`${t.p}.${t.kind}`);
    const from = touches.map((x) => (x.less === undefined ? undefined : last.get(`${p} ${x.less}`))).find((id) => id !== undefined && id !== h.id);
    if (from !== undefined) all.get(from)!.by[h.id] = (all.get(from)!.by[h.id] ?? 0) + 1;
    for (const { what } of touches) last.set(`${p} ${what}`, h.id);
  } });
  let next = nights.next();
  for (; !next.done; next = nights.next()) yield;
  nightsFrom(life).set(key, inBrief(next.value));
  undoneFrom(life).set(key, all);
  return all;
}
/** Of what a habit does which share others take back at once: two that send the same person to and fro are of no use to anybody, whatever the numbers say. */
export function* undoneShare(game: Living, seconds: Tick, eve: Eve, id: number): Generator<void, number> {
  const mine = (yield* liveUndone(game, seconds, eve)).get(id);
  return mine?.n ? Object.values(mine.by).reduce((a, b) => a + b, 0) / mine.n : 0;
}

/** Something that somebody minds more than any number, in words, and whether it is for the good. */
export interface Minded {
  say: string;
  good: boolean;
  /** What of it is counted, as `pastime.kind` or `pastime.part`, and how often, or what is said of the same part where there was less of it, or more: what somebody has who does without the change. */
  of?: string;
  often?: Often;
  else?: string;
}
/** Whether these nights leave it open that something is clearly minded on more of them: as soon as two of them go different ways, or one is the same, it cannot be. */
export function mayMind(game: Pick<Game, 'pastimes'>, life: Life, seconds: Tick, was: Eve, now: Eve, n: number): boolean {
  const nights = nightsSoFar(seconds, was, now, n);
  return Object.keys(life.pastimes).some((p) => (game.pastimes.get(p)?.fares?.dear ?? []).some((x) => {
    const by = nights.map((pair) => { const [a, b] = pair.map(({ parts, counts: all }) => ('part' in x ? parts[p]?.[x.part]?.[0] : all[`${p}.${x.tale}`]) ?? 0) as [number, number]; return b - a; });
    const least = 'part' in x ? PART : 1;
    return by.every((y) => y >= least) || by.every((y) => y <= -least);
  }));
}
/** By such a share a tale has to be told more often, or less, to be minded. */
const HALF = 0.5;
/** So much, of 1000, there has to be more or less of a part: one more place in use for half of the night, or one thing more that they know for all of it. */
const PART = 10;
/**
 * What there is clearly more of or less of on these nights for having left in the second evening, of all that is `dear` to whoever looks after a place, the dearest first. Nearly everything moves
 * births a little on some night, and what is only a quarter more on four of them is as often less on the next. So only what goes the same way on every one of them counts, and a tale by half.
 */
export function mindedOf(game: Pick<Game, 'pastimes'>, life: Life, seconds: Tick, was: Eve, now: Eve, n = OTHERS): Minded[] {
  const nights = nightsSoFar(seconds, was, now, n);
  return Object.keys(life.pastimes).flatMap((p) => (game.pastimes.get(p)?.fares?.dear ?? []).flatMap((x): Minded[] => {
    if ('part' in x) {
      const by = nights.map(([a, b]) => (b.parts[p]?.[x.part]?.[0] ?? 0) - (a.parts[p]?.[x.part]?.[0] ?? 0));
      const good = by.every((y) => y >= PART);
      if (!good && !by.every((y) => y <= -PART)) return [];
      const { words, counted } = game.pastimes.get(p)!.fares!;
      const { many } = counted?.[x.part] ?? {};
      if (many === undefined) return [{ say: words[x.part]![good ? 0 : 1], good, of: `${p}.${x.part}`, else: words[x.part]![good ? 1 : 0] }];
      const [was, now] = [0, 1].map((k) => Math.round(nights.reduce((sum, pair) => sum + headsIn(game, p, x.part, pair[k]!.parts), 0) / nights.length)) as [number, number];
      return [{ say: `${many}, ${now === 0 ? 'none' : now} and ${was === 0 ? 'none' : was} without it`, good, of: `${p}.${x.part}`, often: { say: many, was, now, there: true } }];
    }
    const key = `${p}.${x.tale}`;
    const more = `tale:${key}` in life.firsts ? moreOf(nights, (y) => y === key, HALF) : undefined;
    return more ? [{ say: `${game.pastimes.get(p)!.tales[x.tale]!.many}, ${more.now === 0 ? 'none' : more.now} a night and ${more.was === 0 ? 'none' : more.was} without it`, good: more.now > more.was !== (x.bad ?? false), of: key, often: { say: game.pastimes.get(p)!.tales[x.tale]!.many!, was: more.was, now: more.now } }] : [];
  }));
}

/** Whether this life has had a night yet. A break in the first evening is none. */
export const hasSlept = (life: Life): boolean => lastEvening(life, undefined) !== undefined;
/** Seconds that a night is taken to last by whoever has had none. */
export const NIGHT = 8 * 3600;
/** How long the coming night is taken to be: as long as the last one, whatever short breaks came after it. */
export function nightAhead(session: Session): Tick {
  const night = lastNight(session.life);
  return night ? night.to - night.from : NIGHT;
}

/** For so many seconds the evening is taken for the same one, whatever a hand does in it, so that a habit is worth the same each time that somebody asks. */
const SAME = 1800;
const eves = new WeakMap<Session, Life>();
/** Whether that moment is still of this evening: no night has been since, nor so long a while. */
export const isEvening = (life: Life, at: Tick): boolean => life.now >= at && life.now - at <= SAME;
/** Whether something is there by now that is there for good: another place, or what a hand has settled. */
const isAnother = (game: Game, old: Life, now: Life): boolean => old.seed !== now.seed || old.no !== now.no || !isEvening(now, old.now)
  || Object.entries(now.pastimes).some(([p, { s }]) => !old.pastimes[p] || game.pastimes.get(p)?.settled?.(old.pastimes[p].s, s) !== undefined);
/** The life as somebody would leave it now: what a night can be expected to come to is asked of this one, and not of the last. */
export function tonight(game: Game, session: Session): Life {
  const { life } = session;
  const old = eves.get(session);
  if (old && !isAnother(game, old, life)) return old;
  const now = leaving(game, life, life.at || session.page);
  // After a night nobody takes it for the same one.
  if (old && lived.has(old) && isSameDay(old, life)) turned.set(session, life.now);
  if (old) over(session, old);
  eves.set(session, now);
  return now;
}
/** Whether no night has been between them, and it is one life. */
const isSameDay = (old: Life, life: Life): boolean => old.now >= (lastNight(life)?.to ?? 0) && old.seed === life.seed && old.no === life.no;
/** Of so many evenings that have given way to another since the last night it is kept what was said in them. */
const EARLIER = 3;
const gone = new WeakMap<Session, readonly Life[]>();
const over = (session: Session, eve: Life): void => { gone.set(session, [eve, ...(gone.get(session) ?? [])].slice(0, EARLIER)); };
/** Those evenings, the last of them first. */
export const earlier = (session: Session): readonly Life[] => (gone.get(session) ?? []).filter((x) => isSameDay(x, session.life));
/** The same evening with something else put into it that nobody has done: with the same page before whoever leaves. */
export function sameEve(eve: Life, as: Life): Life {
  pageOf.set(as, pageOf.get(eve) ?? '');
  return as;
}

/** When an evening of which something had been asked already gave way to another one, with somebody there. */
const turned = new WeakMap<Session, Tick>();
/** Seconds for which somebody may still have the numbers of the evening before in mind. */
const MINDED = 120;
/** So many more or fewer of those who can be counted, and such a share of them, make somebody wonder whether anybody has looked. */
const [WONDER, SHARE] = [3, 0.25];
/** Which evening is asked about, where that is not plain: things may have changed a good deal since it began (`old`), or it has only just become another one.
 * shortcut: numbers from the save of a page that was closed can be of an evening up to half an hour older than this one, and nobody says so; keep what was counted with `Judged` once somebody stumbles over it. */
export function whichEvening(game: Game, session: Session): { say: string; old: boolean } | undefined {
  const [eve, { life }] = [tonight(game, session), session];
  for (const [p, place] of Object.entries(life.pastimes)) {
    const [{ name, fares }, then] = [game.pastimes.get(p)!, eve.pastimes[p]];
    for (const [key, { each, many }] of Object.entries(fares?.counted ?? {})) {
      const [was, now] = [then!.s, place.s].map((s) => Math.round((fares!.parts(s).find((x) => x.key === key)?.n ?? 0) / each)) as [number, number];
      if (Math.abs(now - was) >= Math.max(WONDER, was * SHARE)) return { old: true, say: `All of this is asked of the evening as it was ${sayTime(life.now - eve.now)} ago. ${name}, ${many}: ${was} then, and ${now} now.` };
    }
  }
  return life.now - (turned.get(session) ?? -MINDED) < MINDED ? { old: false, say: 'It is another evening by now, and other nights are asked than a while ago.' } : undefined;
}
/** From now on it is asked of the evening as it is at this moment. */
export function askAnew(session: Session): void {
  const old = eves.get(session);
  if (old) over(session, old);
  eves.delete(session);
  session.judged = undefined;
  session.promises();
}

/** The life as somebody left it for the last night, where nothing but that night has been since: it is known how nights went from there, and whatever is advised now was not so good an idea if it had not been one then. */
export const lastEve = ({ left, life }: Pick<Session, 'left' | 'life'>): Life | undefined => (left && left.seed === life.seed && left.no === life.no && lastNight(life)?.from === left.now ? left : undefined);

const here = new WeakMap<Life, Life>();
/** The same as it is at this very moment. An evening stays the same one for a while, and what somebody has said or promised since is not in it: whoever seems to have nothing to do is asked once more here. */
export function justNow(game: Game, session: Session): Life {
  const [eve, { life }] = [tonight(game, session), session];
  if (eve.now === life.now) return eve;
  const now = here.get(life) ?? leaving(game, life, life.at || session.page);
  here.set(life, now);
  return now;
}

/** What is told of it. Before the first night a small number is not to be counted on, and is neither said nor promised: see `counts`. After it there is one measure, wherever it is told. */
export const asTold = (life: Life, odds: Odds): Odds => (hasSlept(life) || odds.torn || counts(odds) ? odds : { ...odds, better: 0, by: 0, changes: [] });

/** What can be expected of a change, for whoever is told in the morning what they had been promised. */
export const saidOfOdds = (to: Tick, { better, by, torn, changes }: Odds): Said => ({ ...(better === 0 ? { by: 0, to } : saidOf(to, by, changes)), on: torn ? 'torn' : 'most' });

/** The same of a change that has been tried, for whoever writes down what had been said of it. Most of what a hand does changes no habit. */
export function foresee(game: Game, session: Session, before: readonly Habit[], after: readonly Habit[]): Said | undefined {
  if (livedWith(before) === livedWith(after)) return undefined;
  const life = tonight(game, session);
  const odds = knownOdds(nightAhead(session), { life, habits: before }, { life, habits: after });
  return odds && saidOfOdds(lastNight(session.life)?.to ?? 0, asTold(session.life, odds));
}

/** Something that happens more often for a change, or less often, by what a lot of it is called: “births”. */
export interface Often {
  say: string;
  was: number;
  now: number;
  /** It is there, and is nothing that happens so often in a night. */
  there?: true;
  /** What is counted, as in `Clearly`. */
  of?: readonly string[];
}
/** Whichever stands out the most on all of these nights, of what this player has met. */
export function oftenOf(game: Game, life: Life, nights: readonly (readonly [Pick<Night, 'counts'>, Pick<Night, 'counts'>])[]): Often | undefined {
  const spec = (key: string) => game.pastimes.get(key.slice(0, key.indexOf('.')))?.tales[key.slice(key.indexOf('.') + 1)];
  const more = moreOf(nights, (key) => `tale:${key}` in life.firsts && !!spec(key)?.many);
  return more && { say: spec(more.key)!.many!, was: more.was, now: more.now, of: [more.key] };
}
/** `without` says what the other number is of, where that is no change. */
export const sayOften = ({ say, was, now, there }: Often, without = ''): string => `${capital(say)}: ${now === 0 ? 'none' : `${now}${there ? '' : ' a night'}`}${without && ' with it'}, and ${without ? `${was === 0 ? 'none' : was}${without}` : was === 0 ? 'none before' : `not ${was}`}.`;
/** What happens more or less often on all of the other nights. */
export const moreSoFar = (game: Game, life: Life, seconds: Tick, was: Eve, now: Eve, n = OTHERS): Often | undefined => oftenOf(game, life, nightsSoFar(seconds, was, now, n));
export function sayMoreOf(game: Game, life: Life, seconds: Tick, was: Eve, now: Eve): string {
  const more = moreSoFar(game, life, seconds, was, now);
  return more ? sayOften(more, ' without it') : '';
}
/** What a habit takes of ennui, where that is known in a number, and whether it takes any. */
export function takes(game: Game, life: Life, dos: Habit['dos']): { any: boolean; n: number } {
  const all = dos.flatMap(({ p, key, args }) => {
    const s = life.pastimes[p]?.s;
    const costs = s === undefined ? undefined : game.pastimes.get(p)?.deeds[key]?.costs?.(s, args, game.look(life, p));
    return costs?.includes('ennui') ? [Number(/^(?:about )?(\d+)(?: to \d+)? ennui/.exec(costs)?.[1] ?? 0)] : [];
  });
  return { any: all.length > 0, n: Math.max(0, ...all) };
}
/** On so many nights of how many something has called a habit. */
export type Calling = readonly [on: number, of: number];
/** That what a habit waits for does not come up with nobody there, or on few nights, and how often it has this evening: whoever pays for one is told that before. Nothing where most nights call it. */
export function sayOccasion(game: Game, life: Life, { when }: Pick<Habit, 'when'>, { called: [on, of] = [1, 1] }: { called?: Calling }): string {
  if (on * 2 >= of) return '';
  const n = thisEvening(life, `${when.p}.${when.key}`, 'unanswered');
  return `“${capital(sayWord(game, 'signals', when, life) ?? 'something')}” ${on > 0 ? `came up on ${on} of ${of}` : 'does not come up on'} nights like this one.${n > 0 ? ` This evening it has, ${times(n)}.` : ''} With you away it has ${on > 0 ? 'little' : 'nothing'} to do.`;
}
/** Why none of the other nights has anything to say of a habit, where none of them has: it never does anything, or nothing calls it with nobody there. Then the last few minutes are asked, which are known as they were. */
export function* sayUntried(game: Game, session: Pick<Session, 'life' | 'minutes'>, seconds: Tick, now: Eve, { id, when, dos }: Pick<Habit, 'id' | 'when' | 'dos'>): Generator<void, string> {
  const { life } = session;
  yield* liveOthers(game, seconds, [now]);
  const on = askedOn(seconds, now, id);
  if (!on || on.did > 0) return '';
  if (on.asked === 0) {
    const it = sayOccasion(game, life, { when }, { called: [0, 1] });
    const stretch = session.minutes.upTo(life);
    // Of what has only just been written nobody knows anything yet.
    if (!stretch || stretch.to - stretch.left.now < 60) return `${it} It can be tried once you have been here for some minutes.`;
    const minutes = again(game, stretch.left, now.habits, stretch.to, undefined, stretch.hands);
    let next = minutes.next();
    for (; !next.done; next = minutes.next()) yield;
    const mine = next.value.calls.filter((c) => c.h === id && c.by === undefined);
    const [long, acts] = [`the last ${sayTime(stretch.to - stretch.left.now)}`, mine.filter((c) => c.did.length > 0).length];
    return mine.length === 0 ? `${it} It did not come up in ${long} either: ask again when it has.` : `${it} In ${long} this would have been called ${times(mine.length)}, and ${acts === 0 ? 'could have done nothing' : `would have done something ${acts === mine.length ? 'each time' : times(acts)}`}.`;
  }
  const { n: price } = takes(game, life, dos);
  return `It is called ${times(Math.max(1, Math.round(on.asked / on.nights)))} a night, and ${price > life.ennui ? `takes ${price} ennui each time. You have ${life.ennui}.` : `never does anything. ${yield* sayHeldUp(game, session.life, seconds, now, id)}`.trim()}`;
}
/** What is in the way of a habit most often on the first of these nights, in a sentence. That night is lived once more for it, so it is for whoever has the habit before them. */
export function* sayHeldUp(game: Game, life: Life, seconds: Tick, { life: eve, habits }: Eve, id: number): Generator<void, string> {
  const why = new Reasons(game, new Set([id]));
  const nights = again(game, yield* eveOf(game, eve, 1), habits, eve.now + seconds, why);
  let next = nights.next();
  for (; !next.done; next = nights.next()) yield;
  const often = new Map<number, number>();
  for (const { h, card, by } of next.value.calls) if (h === id && by === undefined && card > 0) often.set(card, (often.get(card) ?? 0) + 1);
  const [most] = [...often].sort((a, b) => b[1] - a[1]);
  if (!most) return '';
  const check = habits.find((x) => x.id === id)?.ifs[most[0] - 1];
  return check ? `“${capital(sayIf(game, check, life))}” holds it back.` : why.mostly(id, most[0]) ?? '';
}
/** The place of a habit that had not opened yet when somebody left: the night after that has nothing to say of it. */
export function notThen(game: Game, session: Pick<Session, 'left' | 'night'>, { when, ifs, dos }: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): string {
  const [left, night] = [session.left, session.night()];
  const p = left && night && [when, ...dos, ...ifs].map((c) => c.p).find((x) => game.pastimes.get(x)!.no > 0 && !left.pastimes[x]);
  return p ? `There was no ${game.pastimes.get(p)!.name} yet ${nightOf(night!)}.` : '';
}

/** What comes of a habit on nights that begin like this evening. It is the same wherever it is said: beside an offer, over its cards, and on the page of habits. */
export function* oddsFor(game: Game, session: Session, draft: HabitDraft): Generator<void, Odds> {
  const [life, { habits }] = [tonight(game, session), session.life];
  return yield* oddsBetween(game, nightAhead(session), { life, habits }, { life, habits: withDraft(session.life, draft) });
}

/** The habit that says the same as this one would, word for word, if there is another one: awake, it is nothing new, and where it rests it can be woken. */
export const twinOf = ({ habits }: Pick<Life, 'habits'>, { id, when, ifs, dos }: Pick<HabitDraft, 'id' | 'when' | 'ifs' | 'dos'>): Habit | undefined => {
  const mine = JSON.stringify([when, ifs, dos]);
  const all = habits.filter((x) => x.id !== id && JSON.stringify([x.when, x.ifs, x.dos]) === mine);
  return all.find((x) => x.on) ?? all[0];
};

/** Something that the game offers to do about a complaint, and whoever wants to know what comes of it. */
export interface Cure {
  draft: HabitDraft;
  /** It is one that rests, and would be woken. */
  wakes?: true;
  /** Hears what most nights say of it, and what becomes of what it is for, or, where that makes no difference and there is no number, what else happens more often for it. One that is `idle` does nothing on most of them, and `against` says that what it is for goes the other way than the nights do. */
  tell(odds: Told, what: string, idle: boolean, against: boolean): void;
  /** Where it is what somebody had until the evening before the last night: that it is, and what has changed since. */
  had?: string;
  /** Hears of one that has helped, where the first one does harm or nothing, or that none has. */
  other(found?: { draft: HabitDraft; odds: Told; purpose?: Purpose | undefined; there?: HabitDraft; had?: string }): void;
  harms?: boolean;
}
/** Tries on other nights what is offered, the first of them first. More may be added on the way. Where nobody has been away yet there is no night to try it on. */
export function* tryCures(game: Game, session: Session, cures: readonly Cure[]): Generator<void, void> {
  for (let i = 0; session.night() && i < cures.length; i++) {
    const cure = cures[i]!;
    const [life, seconds, { habits }] = [tonight(game, session), nightAhead(session), session.life];
    const then = cure.wakes ? habits.map((x) => (x.id === cure.draft.id ? { ...x, on: true } : x)) : withDraft(session.life, cure.draft);
    const [was, now]: [Eve, Eve] = [{ life, habits }, { life, habits: then }];
    let odds: Told = { ...asTold(session.life, yield* oddsBetween(game, seconds, was, now)), wish: yield* wishBetween(game, session, was, now) };
    if (cure.wakes && !odds.wish && odds.better > 0) odds = yield* ifSure(game, session, habits, then, odds);
    const idle = !cure.wakes && isMostlyIdle(seconds, now, session.life.nextHabit);
    const mainly = purposeSoFar(game, seconds, was, now, cure.draft);
    // What makes no difference is no cure either, nor is what goes either way and does nothing for what it is for.
    cure.had = yield* sayHadIt(game, session, cure.draft);
    cure.harms = isAgainst(odds) || idle || (!odds.wish && odds.better === 0 && !(mainly && helps(game, mainly) > 0));
    cure.tell(odds, odds.wish ? sayWished(game, session.life, odds.wish) : mainly?.differs ? sayPurpose(game, session.life, mainly) : odds.better === 0 ? sayMoreOf(game, session.life, seconds, was, now) : '', idle, !!mainly && odds.better !== 0 && helps(game, mainly) === -odds.better);
  }
}
/** So many others are tried at most. Of many some would help on a few nights by chance alone. */
const [OTHER_WORDS, OTHER_DEEDS, OTHER_CARDS] = [4, 6, 4];
/** The same habit with one thing done otherwise: which card that is, counted from the when, and -1 for one more. */
export interface OtherWay {
  at: number;
  draft: HabitDraft;
}
/** What else comes to mind: another deed, the same with another choice, with another word or none on a card it has, and with one more card that asks for what it is about. */
export function othersLike(game: Game, life: Life, draft: HabitDraft): OtherWay[] {
  const all = variants(game.pastimes, life, draft);
  const about = new Set(draft.dos.flatMap((d) => (game.pastimes.get(d.p)?.deeds[d.key]?.about ?? []).map((key) => `${d.p}.${key}`)));
  const asks = all.filter((x) => x.card < 0 && x.draft.ifs.slice(-1).some((c) => about.has(`${c.p}.${c.key}`)));
  // One of each kind of card before a second one of any.
  const some = (of: typeof all, most: number) => of.filter((_, i) => i % Math.ceil(of.length / most) === 0).slice(0, most);
  const deeds = draft.dos.length > 1 ? [] : Object.entries(game.pastimes.get(draft.when.p)!.deeds).flatMap(([key, d]) => (d.answers === draft.when.key && !d.handOnly && !d.slots && `deed:${draft.when.p}.${key}` in life.firsts && key !== draft.dos[0]?.key ? [{ at: draft.ifs.length + 1, draft: { ...draft, dos: [{ p: draft.when.p, key, args: {} }] } }] : []));
  const ways = [...some(all.filter((x) => x.card > 0 && x.card <= draft.ifs.length), OTHER_WORDS), ...some(all.filter((x) => x.card > draft.ifs.length), OTHER_DEEDS), ...some(asks, OTHER_CARDS)];
  return [...deeds, ...ways.map((x) => ({ at: x.card, draft: x.draft }))].filter((x) => !twinOf(life, x.draft)?.on).slice(0, OTHER_WORDS + OTHER_DEEDS + OTHER_CARDS);
}
/** What came of trying to wake one that rests, or several of them together. Where it does something for what is wanted, or against it, `what` is that, and has the first word. What is to be done comes first: where there is no room for all of it, that is there. Where nights do not agree and something counted (`what`) is clear, that is all that is said. */
export function sayWaking({ better, by, torn, wish }: Pick<Told, 'better' | 'by' | 'torn' | 'wish'>, what = '', it: 'it' | 'them' = 'it', against = false): string {
  const they = it === 'it' ? it : 'they';
  if (wish) return `${wish.way > 0 ? `Wake ${it}.` : `Let ${it} rest on.`} ${what}${better === 0 ? '' : ` All in all ${they} would make most nights ${better > 0 ? 'better' : 'worse'}, by about ${points(by)}.`}`;
  if (torn && what) return `Awake, ${they} would make a difference to one thing. ${what}`;
  if (better === 0 && !torn && !what) return `It makes no odds whether ${they} ${it === 'it' ? 'rests' : 'rest'}.`;
  const said = better < 0 ? `Let ${it} rest on: awake, ${they} would make most nights worse, by about ${points(by)}.`
    : better > 0 ? `Wake ${it}: ${they} would make most nights better, by about ${points(by)}.` : `${capital(they)} can rest on: awake, ${they} would ${torn ? 'help on some nights, and do harm on others' : 'make little difference'}.`;
  return against && what ? outweighs(said, what) : `${said}${what && ` ${what}`}`;
}
/** What came of trying something that is offered, by its `name`, which nobody has yet and which is called a suggestion for that, in a line or two, the verdict before anything that may be cut off. `what` is what it is for, or what happens more often for it. */
export function sayCure(name: string, { better, by, torn, wish }: Pick<Told, 'better' | 'by' | 'torn' | 'wish'>, what = '', against = false): string {
  if (wish && wish.way > 0) return `${what} That comes of a suggestion, ${name}.${better === 0 ? '' : ` All in all most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}.`}`;
  if (wish) return `No good comes of one suggestion, ${name}. ${what} The page looks for another.`;
  if (better < 0) return `No good comes of one suggestion, ${name}. The page looks for another.`;
  if (torn && what) return `${what} That comes of a suggestion, ${name}.`;
  const said = better > 0 ? `Most nights go better by about ${points(by)} with a suggestion, ${name}.` : torn ? `A suggestion that helps on some nights, and does harm on others: ${name}.` : `A suggestion that changes little${what && ' else'}: ${name}.`;
  return against && what ? outweighs(said, what) : `${said}${what && ` ${what}`}`;
}
