import type { Game } from '../core/game.ts';
import { but, waitsLike } from '../core/habits.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import type { Cause, Habit, HabitDraft, Life, Tale, Tick, Touched } from '../core/types.ts';
import { points, sayFor } from './again.ts';
import { closelyNow, sayShort, shortagesIn } from './cause.ts';
import { beginning } from './habits.ts';
import { MANY } from './kept.ts';
import type { Session } from './session.ts';
import { complaintsIn, harms, idleOnes, isGood, isSameKind, knownWithout, saySplit, sparedOnes, toDo, weightOf, lotsInTheWay, verdictOf, type Verdict, type Without } from './verdict.ts';
import type { Did } from './why.ts';
import { capital, sayTime, sayWhen, sentencesOf } from './words.ts';
import { isSameAsWish, sayWanted, sayWished, subjectOf } from './wish.ts';
import { bookOf } from './worth.ts';

/** So many stand out for the good they do. */
const GOOD = 2;

/** For so many seconds somebody has in mind what a habit has undone of what their own hand had done. */
const MINDED = 1800;
/** The last of that, with whose doing it was. */
export const undoesHands = ({ life, worked }: Pick<Session, 'life' | 'worked'>): Touched | undefined => [...worked.against(life).values()].filter((x) => life.now - x.at <= MINDED).sort((a, b) => b.at - a.at)[0];
/** The few of many that are worth a look, in the order in which somebody comes to look for them: whoever wants an answer, those that something is to be done about or has been said against, and the best. What was changed last has its line at the foot of the page. */
export function theFew(session: Session, verdict: (x: Habit) => Verdict | undefined, asks: (x: Habit) => boolean): Habit[] {
  const awake = session.life.habits.filter((x) => x.on);
  const [undone, against] = [undoesHands(session), session.worked.against(session.life)];
  const known = awake.flatMap((x) => { const v = verdict(x); return v ? [{ x, v }] : []; });
  return [...new Set([
    ...awake.filter(asks),
    ...toDo(awake, verdict),
    ...awake.filter((x) => verdict(x)?.blamed),
    ...awake.filter((x) => undone?.by === x.id),
    // Which are the best is known once all of them are.
    ...(known.length === awake.length ? known.filter(({ x, v }) => weightOf(v) > 0 && !against.has(x.id)).sort((a, b) => weightOf(b.v) - weightOf(a.v)).slice(0, GOOD).map(({ x }) => x) : []),
  ])];
}

/** So many things stand on the first screen of a phone beside the way to write one. */
export const FIRST = 2;
/** From so many habits on no place is laid out before somebody opens it: with fewer they find their way among those of the page that they come from. */
const CROWD = 30;
export const isCrowd = ({ habits }: Pick<Life, 'habits'>): boolean => habits.length >= CROWD;
/** Whether one of those that stand out wants something of the player: an answer, or that something is done about it. That one may do harm is told once it is known what is to be done about that, since most times it is nothing. Those that only do the most good want nothing. */
export const wants = (x: Habit, verdict: (x: Habit) => Verdict | undefined, asks: (x: Habit) => boolean): boolean => { const v = verdict(x); return asks(x) || !!v?.blamed || ['rest', 'change', 'redo'].includes(v?.word ?? ''); };
/** What stands over those that want something and have no room on the first screen. */
export const sayMore = (more: number): string => `${more} more ${more === 1 ? 'wants' : 'want'} something of you`;

/** Several with which the same is wrong. It is said once, and one press settles it for all of them. */
export interface Lot {
  key: string;
  say: string;
  /** Those that can be laid to rest for it. */
  all: readonly Habit[];
  /** Those of whom the same is said, and that do good all the same, or would be missed on nights to come: they stand in their own places, and nothing that is said of the others is said of them. */
  good: readonly Habit[];
  /** It stands where somebody looks first: a place has something to say about it. */
  loud: boolean;
  /** Each of them stands where it would stand without that, and is only named here. */
  named?: true;
  /** Whom “them” means where it says what nights are without them, if others have been spoken of as well. */
  who?: string;
  /** Others that have to do with it and stay, and what each of all of them does. */
  also?: readonly Habit[];
  does?: ReadonlyMap<number, string>;
  /** What a habit for it would begin with. */
  write?: HabitDraft;
}
const LOUD = 2;
/** Those that have done the same too often for one and the same place, by what it says to that. One alone says so itself. */
export function wornLots(game: Game, session: Session, verdict: (x: Habit) => Verdict | undefined): Lot[] {
  const told = complaintsIn(game, session);
  const kinds = [...told.values()].filter((t, i, all) => all.findIndex((u) => isSameKind(t, u)) === i);
  return kinds.flatMap((kind): Lot[] => {
    const mine = session.life.habits.filter((x) => { const t = told.get(x.id); return !!t && isSameKind(t, kind); });
    const could = mine.filter((x) => ['rest', 'redo'].includes(verdict(x)?.word ?? ''));
    // Where all of them had better not rest the lot is of those that can.
    const part = knownWithout(game, session, could)?.part ?? [];
    const all = part.length > 0 ? could.filter((x) => part.includes(x.id)) : could;
    const good = mine.filter((x) => verdict(x)?.blamed || (could.includes(x) && !all.includes(x)));
    // What was really said of one comes before what would be said of another.
    const tale = all.map((x) => told.get(x.id)!).reduce<Tale | undefined>((a, b) => (!a || (b.at <= session.life.now && (a.at > session.life.now || b.at > a.at)) ? b : a), undefined);
    return all.length < LOUD ? [] : [{ key: `${kind.p}.${kind.kind}`, all, good, loud: true, say: `${all.length} of your habits do the same too often for the ${game.pastimes.get(kind.p)!.name}: “${sayTale(tale!, game.pastimes)}”` }];
  });
}
/** Those that wait for the same thing and are together in the way of what is wanted, but for those of which something else is said already (`but`). */
export function wishLots(game: Game, session: Session, but: readonly Habit[]): Lot[] {
  const { wish, life } = session;
  if (!wish) return [];
  return lotsInTheWay(game, session).filter(({ all }) => !all.some((x) => but.some((y) => y.id === x.id))).slice(0, WAYS)
    .map(({ all }) => ({ key: `wish ${all[0]!.when.p}.${all[0]!.when.key}`, all, good: [], loud: true, named: true as const, say: `${all.length} habits wait for the same thing, “${sayWhen(game, all[0]!.when, life).replace(/^When /, '')}”, and are together in the way of ${sayWanted(game, subjectOf(wish))}.` }));
}
/** For so many seconds after it was first said that stands where somebody looks first. After that it takes one line among all that is folded up: hardly a village is without it. */
const NEWS = 4 * 86_400;
function isLoud(session: Session): boolean {
  const { said, life: { now } } = session;
  if (said.short === undefined) session.said = { ...said, short: now };
  return now - (said.short ?? now) < NEWS;
}
/** Those that together take the most from where something is lacking for longest, with what the others do there. What each of them does is true of it alone, and none says what all of them come to. */
export function shortLots(game: Game, session: Session): Lot[] {
  const { life } = session;
  return shortagesIn(game, life, closelyNow(game, session)).slice(0, 1).map((x) => {
    const takers = x.takes.map((y) => y.x);
    // Of those that can rest there have to be several, or nobody is told what comes of leaving them out together. One that its own line says is to be kept is none of them.
    const can = takers.filter((y) => { const v = verdictOf(game, session, y); return !y.nature && !(v && isGood(game, v)); });
    const all = can.length > 1 ? can : [];
    return { key: `short ${x.p}.${x.what}`, all, good: [], loud: isLoud(session), named: true as const, say: sayShort(game, x),
      who: 'those that take from there', also: [...new Set([...takers, ...x.puts.map((y) => y.x)])].filter((y) => !all.includes(y)), does: new Map([...x.takes, ...x.puts].map(({ x: { id } }) => [id, [...x.takes.filter((y) => y.x.id === id).map((y) => `takes ${y.n} a night`), ...x.puts.filter((y) => y.x.id === id).map((y) => `puts ${y.n} there`)].join(', ')])),
      ...beginning(life, x.when) };
  });
}
/** So many of those lots are named. */
const WAYS = 2;
/** Of the others those whose work another one takes back at once, and those that never do anything on nights like this one. */
export function quietLots(game: Game, session: Session, quiet: readonly Habit[], verdict: (x: Habit) => Verdict | undefined): Lot[] {
  const crossed = sparedOnes(game, session, verdict).filter((x) => quiet.includes(x));
  const some = idleOnes(quiet, verdict);
  const idle = harms(knownWithout(game, session, some)) ? [] : some;
  return [
    { key: 'crossed', all: crossed, good: [], loud: false, say: `${crossed.length} ${crossed.length === 1 ? 'habit does' : 'habits do'} what another one takes back in the same moment.` },
    { key: 'idle', all: idle, good: [], loud: false, say: `${idle.length} ${idle.length === 1 ? 'does' : 'do'} nothing on nights like this one, and ${idle.length === 1 ? 'takes' : 'take'} up room.` },
  ];
}
const sayStay = (n: number): string => (n === 2 ? 'One of them has to stay.' : 'Some of them have to stay.');
/** What nights are without all of them, and what is to be done for it. Nothing is known of one alone but what it says itself. */
export function sayLot(game: Game, { all }: Pick<Lot, 'all'>, x: Without | undefined, life?: Life): string {
  if (all.length === 0) return '';
  if (all.length < 2) return 'It can rest.';
  if (!x) return 'The page goes through a few nights without them.';
  const { odds, lost, wish } = x;
  // What is wanted comes first, and what else it costs is said with it.
  if (wish && life) {
    const [other] = sayFor(game, odds.changes.filter((c) => c.p !== wish.of.p || c.key !== wish.part), odds.better);
    const nights = odds.better === 0 ? '' : ` All in all most nights are ${odds.better > 0 ? 'better' : 'worse'} without them, by ${points(odds.by)}${other ? `: ${other}` : ''}.`;
    const missed = lost.find((y) => !y.of || !isSameAsWish(wish, [y.of]));
    return `${sayWished(game, life, wish, true)}${missed ? ` Something would be missed without them: ${missed.else ?? missed.say.replace(/it$/, 'them')}.` : ''}${nights} ${harms(x) ? sayStay(all.length) : odds.better < 0 || missed ? 'Which of them can rest is for you to say.' : 'They can all rest.'}`;
  }
  const why = lost.length > 0 ? lost.slice(0, 1).map((y) => y.else ?? y.say.replace(/it$/, 'them')) : sayFor(game, odds.changes, odds.better);
  if (harms(x)) return `${odds.better < 0 ? `Without all of them most nights are worse, by ${points(odds.by)}${why.length > 0 ? `: ${why.join(', ')}` : ''}.` : lost.length > 0 ? `Without all of them something would be missed: ${why.join(', ')}.` : x.others ? `Nights like this one come to the same without all of them, and others are worse, by ${points(x.others)}.` : saySplit(game, odds, undefined, 'without all of them')} ${sayStay(all.length)}`;
  return `${odds.torn ? 'Without them some nights are better, and some worse.' : odds.better > 0 ? `Without them most nights are better, by ${points(odds.by)}${why.length > 0 ? `: ${why.join(', ')}` : ''}.` : 'Without them it comes to the same.'} They can all rest.`;
}
/** Those of whom the same is said, and who are not meant. */
export const sayGoodOnes = ({ good }: Pick<Lot, 'good'>): string => (good.length === 0 ? '' : good.length === 1 ? 'Another one does so as well, and stays, since it would be missed.' : `${good.length} others do so as well, and stay, since they would be missed.`);
/** All that is said of such a lot: what is the matter (`say`), and right after it what is to be done, or of something that is lacking for how long it is, and what else there is to know. */
export function tellLot(game: Game, life: Life, lot: Lot, x: Without | undefined): { say: string; does: string; more: string } {
  const without = lot.who ? sayLot(game, lot, x, life).replace(/^Without( all of)? them\b/, `Without ${lot.who},`).replace(/\b(with|without|miss)( all of)? them\b/, `$1 ${lot.who}`) : sayLot(game, lot, x, life);
  const [[say = '', ...rest], about] = [sentencesOf(lot.say), sentencesOf(without)];
  const does = (lot.who ? rest.shift() : about.pop()) ?? '';
  return { say: quoted(say), does: quoted(does), more: quoted([...rest, ...about, sayGoodOnes(lot)].filter(Boolean).join(' ')) };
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
  const would = (x: Habit) => x.on && x.dos.some((c) => c.p === p && deeds[c.key]?.touches?.(s, c.args, but(look, { habit: x.id })).some((t) => t.what === what));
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
 * wait for the same, and then by turns whoever did the most to it and whoever makes the most difference to most nights.
 */
export function theHands(all: readonly Hand[], much: (x: Habit) => number): readonly Hand[] {
  if (all.length < MANY) return all;
  const by = (of: (y: Hand) => number) => all.filter((y) => of(y) > 0).sort((a, b) => of(b) - of(a));
  const [busy, missed] = [by((y) => y.did?.n ?? 0), by((y) => much(y.x))];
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
  if (!isKnown(session)) return 'The page goes through your last absence again.';
  if (!latest?.did) {
    const long = knownFor(session);
    return night ? 'None of your habits did anything here while you were gone.' : long === undefined ? 'None of your habits has done anything here yet.'
      : `${long && `None of your habits did anything here in the last ${long}. `}What any of them did here before ${long ? 'that' : 'now'} was not written down.`;
  }
  const { x, did } = latest;
  const from = knownSince(session);
  const gap = from > (night?.to ?? 0) && did.at < from;
  return `${gap ? 'As far as anybody remembers, the' : 'The'} last of your habits to do anything here, ${sayWhenDid(session, did)}${x.made > did.at ? ' and as it was written then' : ''}, was `;
}
/** What its place knows of how a thing came to be where it is, in two parts with the name of the habit between them, where it was one (`h`, unless it has been forgotten since). `latest` is the last that is remembered to have done anything there. */
export function sayCause(session: Session, { by, say, until }: Cause, latest: Hand | undefined): { h?: Habit; before: string; after: string } {
  if (by === undefined) return { before: say, after: '' };
  if (by === 0) return { before: `You ${say} yourself.`, after: '' };
  if (by < 0) return { before: `Your hand ${say}, and nobody had told it to.`, after: '' };
  const h = session.life.habits.find((x) => x.id === by);
  const did = isLatest({ by, say }, latest) ? latest!.did : undefined;
  return { ...(h && { h }), before: h ? '' : 'A habit since forgotten', after: ` ${say}${did ? `, ${sayWhenDid(session, did)}` : ''}${h && h.made > (did?.at ?? until ?? Infinity) ? ', as it was written then' : ''}.` };
}
/** Whether that was the last that any habit has done there, so that it need not be said twice. */
export const isLatest = ({ by, say }: Cause, latest: Hand | undefined): boolean => by === latest?.x.id && say === latest?.did?.say;
/** What a hand did there last, as far as the page has seen it, where it is not what has just been said. */
export function sayOwn({ life, worked }: Pick<Session, 'life' | 'worked'>, { p, what }: Pick<Thing, 'p' | 'what'>, cause: Cause | undefined): string {
  const last = worked.last(p, what);
  if (!last || (cause ? cause.by === 0 : !worked.isMine(p, what))) return '';
  return `${cause ? 'The last that your own hand did here was' : 'Your own hand did something here last,'} ${sayTime(life.now - last.at)} ago: it ${last.say}.`;
}
