import { changed, isForetold, lastNight, undoAll, type Clearly, type Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { MOVED } from '../core/again.ts';
import { OTHERS, SURE, type Odds } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { lentTonight, withSlate } from '../twists/tasks.ts';
import { points, sayChangesShort } from './again.ts';
import { sayPoints } from './bench.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { namesOf, whatChanged } from './morning.ts';
import { isOutdatedPromise, sayOutdated, asTold, gainsOf, mindedOf, nightAhead, oddsBetween, moreOn, purposeSoFar, saidOfOdds, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { asClearly, countedBy, helps, isSameCount, nameSubject, sayBut, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { inFrames } from './frames.ts';
import { isSameAsWish, sayMuch, sayWanted, subjectOf, wishBetween, type Wished } from './wish.ts';
import { capital } from './words.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What a habit that was changed is for, where that is clearly another thing for all that was, in the words of what happens more often. */
function mainly(game: Game, life: Life, x: Purpose | undefined): Often | undefined {
  return x?.differs ? { say: nameSubject(game, life, x), was: x.was, now: x.now, of: countedBy(x), ...(x.part !== undefined && { there: true }) } : undefined;
}
/** The same as something that somebody minds and that has become worse. */
const asMinded = (x: Often): Minded => ({ say: `${x.say.charAt(0).toLowerCase()}${x.say.slice(1)}, ${x.now === 0 ? 'none' : x.now}${x.there ? '' : ' a night'} and ${x.was === 0 ? 'none' : x.was} without it`, good: false, often: x, ...(x.of?.[0] !== undefined && { of: x.of[0] }) });
/** Something that is clearly another for a change, in the fewest words: “fewer births”. */
export interface Clear {
  say: string;
  /** Whether that is for the better (1) or for the worse (-1), or nobody has said. */
  way: -1 | 0 | 1;
}
/** So many more of something, or fewer, in the words that the evening and the morning have for it alike: “24 fewer days without bread”. */
export function sayMore(by: number, say: string): string {
  const [n, what] = [Math.abs(by), `${by > 0 ? 'more' : 'fewer'} ${say.charAt(0).toLowerCase()}${say.slice(1)}`];
  // What a lot of them are called is no name for one of them.
  return n === 1 ? `${what}, by 1` : `${n} ${what}`;
}
const inBrief = ({ say, was, now }: Often): string => sayMore(now - was, say);
/** What nights come to for something, by how much of 1000. */
const sayNights = (by: number): string => (Math.abs(by) < MOVED ? 'much the same' : `${by > 0 ? 'better' : 'worse'} by ${points(by)}`);
/** What an evening's changes come to, with the same beginning in the evening and in the morning. */
const ofChanges = (n: number, say: string): string => `Your ${n === 1 ? 'change' : `${n} changes`}: ${say}.`;
/** What comes of an evening for what is wanted most, in the fewest words, and whether there is more of it (1) or less (-1), or for what nothing clear does (0): “more people”. */
export interface Aim {
  say: string;
  way: -1 | 0 | 1;
}
/** So many letters are two lines on any phone. What is longer than that has nothing but its end cut off, and a number stands alone rather than with half a reason. */
const LINE = 80;
/** What most nights make of everything that was changed, how far the one of them that went furthest from that did, of 1000, since tonight is one night, and on how many of them it is so. */
export type Evenings = Pick<Odds, 'better' | 'by' | 'nights'> & { apart?: number; agree?: number };
/**
 * What most nights make of everything that was changed in an evening, before anybody goes to bed, in two lines at most that begin with what it is about. What is behind it says the rest. `n` is how many habits that was, `aim` what comes of it for what is wanted, which goes before all else, and `clear` what is clearly
 * another for it, what counts most first. A number has beside it what speaks against it, by its name, where there is room for that, and then how far one night can be from it, or, where that is as far as nothing at all, on how many it is so. Where there is no number the first thing that is clear is the answer.
 */
export function sayPromiseShort(n: number, { better, by, apart = 0, agree, nights }: Evenings, clear: readonly Clear[] = [], aim?: Aim): string {
  const ways = (say: string): string => ofChanges(n, say);
  const all = better === 0 ? '' : sayNights(by);
  const nothing = sayNights(0);
  const give = apart < MOVED ? '' : better !== 0 && apart >= Math.abs(by) && agree !== undefined ? `, on ${agree} of ${nights} nights` : `, give or take ${points(apart)}`;
  // What is wanted has its name there: in a friend's life it was somebody else who has said so.
  const none = aim?.way === 0 ? `, and no clear sign of ${aim.say}` : '';
  const says = none ? [...(better === 0 && clear[0] ? [`${clear[0].say}${none}`, clear[0].say] : []), `${all || nothing}${give}${none}`, `${all || nothing}${none}`, `${all || nothing}${give}`]
    : aim ? [...(all ? [`${aim.say}, ${better === aim.way ? 'and' : 'but'} ${all}`] : []), aim.say]
    : all ? [...clear.filter((x) => x.way === -better).flatMap((x) => [`${all}${give}, but ${x.say}`, `${all}, but ${x.say}`]), `${all}${give}`]
    // Of what nobody can say whether more of it is better it is said that it is all there is.
    : clear[0] ? [...(clear[0].way === 0 ? [`${nothing}, but for ${clear[0].say}`] : []), clear[0].say] : [`${nothing}${give}`];
  return says.map(ways).find((x) => x.length <= LINE) ?? ways(says.at(-1)!);
}
/** What the night came to for all that was changed: by how much it was better, of 1000, and how much there was with that, and without it, of what the evening had put first. */
export interface Came {
  by: number;
  has?: number;
  without?: number;
}
/** So far something counted can be from what had been told of it, or half of that, before it is said why. */
const SOME = 3;
/** Why there was so much less of what had been told of `them`, or more: either the night was another one also without them, or it went otherwise with them. Nothing where it was as told, by and large. */
function sayOther({ was, now }: Clearly, has: number, without: number, them: string): string {
  const is = now - was;
  if (Math.abs(has - without - is) < Math.max(SOME, Math.abs(is) / 2)) return '';
  const often = (n: number) => (n === 0 ? 'none' : String(n));
  const itself = Math.abs(without - was) >= Math.abs(has - now);
  const [came, told] = itself ? [without, was] : [has, now];
  return `${itself ? is < 0 && came < told ? 'Even without' : 'Without' : 'With'} ${them} the night had ${often(came)}, not ${often(told)}.`;
}
/** What the evening had put first, where that has a number of its own: nights have none then, or somebody wanted just that. */
export const ledBy = (said: Said | null | undefined): Clearly | undefined => (said?.clear && (said.clear.wanted || said.on === 'torn' || Math.abs(said.by) < MOVED) ? said.clear : undefined);
/** What the evening had said that is not what it had put first. */
const others = (said: Said): Said | undefined => { const { clear, ...nights } = said; return !clear ? undefined : ledBy(said) ? (Math.abs(said.by) < MOVED || said.on === 'torn' ? undefined : nights) : { ...said, by: 0 }; };
/**
 * The line of the evening again in the morning after it, and what came of it in the same measure: “Your 18 changes: 23 fewer days without bread, and you had been told 24. 10 with them, and 33 without.” Before that is known only what had been said. `further` is about
 * what the evening had said beside that, and is nothing where that was all.
 */
export function sayKept(n: number, said: Said | null | undefined, came?: Came, further = false, lent = false): string {
  if (further) { const more = said && others(said); return more ? sayKept(n, more, came) : ''; }
  // What was lent has made another night of it than the one that this was said of, and there is no need for another reason.
  const why = lent && came && said && !said.lent ? ' That was said without what was lent to you.' : '';
  const clear = ledBy(said);
  const them = n === 1 ? 'it' : 'them';
  const told = clear ? sayMore(clear.now - clear.was, clear.say) : said && said.on !== 'torn' ? sayNights(said.by) : '';
  const nobody = said === null ? ` Nobody had said what would come of ${them}.` : said && !told ? ` Nobody could have said what would come of ${them}.` : '';
  if (!came) return told ? `${ofChanges(n, `${told}, you had been told`)} The page goes through the night once more.` : 'The page goes through the night once more.';
  if (clear) {
    const [has, without, is] = [came.has ?? 0, came.without ?? 0, clear.now - clear.was];
    const by = has - without;
    const often = (x: number) => (x === 0 ? 'None' : String(x));
    const other = why ? '' : sayOther(clear, has, without, them);
    if (by === 0) return `${ofChanges(n, `no difference to ${clear.say.charAt(0).toLowerCase()}${clear.say.slice(1)}, and you had been told ${Math.abs(is)} ${is > 0 ? 'more' : 'fewer'}`)} ${other || `${often(has)} with ${them} or without.`}${why}`;
    return `${ofChanges(n, `${sayMore(by, clear.say)}, ${by === is ? 'as you had been told' : `and you had been told ${Math.abs(is)}${by > 0 === is > 0 ? '' : is > 0 ? ' more' : ' fewer'}`}`)} ${other || `${often(has)} with ${them}, and ${often(without).toLowerCase()} without.`}${why}`;
  }
  const is = sayNights(came.by);
  if (!told) return ofChanges(n, is) + nobody + why;
  const alike = Math.abs(came.by) >= MOVED && Math.abs(said!.by) >= MOVED && came.by > 0 === said!.by > 0;
  return ofChanges(n, `${is}, ${is === told ? 'as you had been told' : `and you had been told ${alike ? points(said!.by) : told}`}`) + why;
}
/** So far one night can be from what most are, of 1000, or half of that number, before anybody asks why. */
const FAR = 50;
export const isKept = (said: number, came: number): boolean => Math.abs(came - said) <= Math.max(FAR, Math.abs(said) / 2);
/** Why a night was not what had been said: by what eight others that begin as somebody left come to. Either it was that one night, or what had been said was so no longer. */
export const sayMissed = (said: number, others: number): string => (isKept(said, others) ? `That was one night. Eight others from that evening are ${sayNights(others)}, on average.`
  : `That was not so any more as you left: eight other nights that begin at that moment are ${sayNights(others)}, on average.`);
/** The same for the line itself, in a few words: `more` is what other nights have for it that this one had not, “more light”. Nothing where the night was better than had been said. */
export const sayMissedShort = (n: number, said: number, came: number, others: number, more = ''): string => (!isKept(said, others) ? 'That was no longer so as you left.'
  : came > said ? '' : more ? `On other nights ${n === 1 ? 'it brings' : 'they bring'} ${more}.` : 'Other nights are as you had been told.');
/** The same in full, what one of them was written for before all else: `way` is which way that goes. Whatever else goes the other way than the nights do is said last. */
export function sayPromise(game: Game, n: number, { better, by, changes }: Pick<Odds, 'better' | 'by' | 'changes'>, minded: readonly Minded[] = [], more?: Often, slept = true, first?: Often, way: -1 | 0 | 1 = 0): string {
  const what = `what you have changed since ${slept ? 'the last night' : 'you began'}`;
  const together = n === 1 ? '' : n === 2 ? ', both together' : `, all ${n} together`;
  const it = `${capital(what)}${together}`;
  const those = minded.map((x) => ({ say: `${capital(x.say)}.`, against: better !== 0 && x.good !== better > 0 }));
  const aim = first ? sayOften(first) : '';
  const [mine, others] = [those.filter((x) => !x.against), those.filter((x) => x.against)].map((x) => x.map((y) => y.say).join(' ')) as [string, string];
  const also = !first && minded.length === 0 && more && better === 0 ? sayOften(more) : '';
  const all = better === 0 ? `${it}: most nights come to the same, all in all.`
    : `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.`;
  const nights = [all, mine, also].filter(Boolean).join(' ');
  const said = aim && better !== 0 && way === -better ? sayBut(aim, nights) : [aim, nights].filter(Boolean).join(' ');
  return others ? sayBut(said, others) : said;
}
/** All that is clear about an evening, what one of the habits is for first, then what somebody minds, and else what happens more often. */
export const clearOf = (minded: readonly Minded[], more?: Often, first?: Often, way: -1 | 0 | 1 = 0): Clear[] => [
  ...(first ? [{ say: inBrief(first), way }] : []), ...minded.map((x): Clear => ({ say: x.often ? inBrief(x.often) : x.say, way: x.good ? 1 : -1 })),
  ...(!first && minded.length === 0 && more ? [{ say: inBrief(more), way: 0 as const }] : []),
];
/** The first of that which had a number: the morning gives it another one. */
export const promisedIn = (minded: readonly Minded[], more?: Often, first?: Often, wanted?: Clearly): Clearly | undefined =>
  wanted ?? [first, ...minded.map((x) => x.often && { ...x.often, of: [x.of!] }), minded.length === 0 ? more : undefined].flatMap((x) => (x?.of ? [{ say: x.say, of: x.of, was: x.was, now: x.now, ...(x.there && { there: true as const }) }] : []))[0];

/**
 * Tries all of it on a few nights as long as the last one, whatever short breaks came after that, and keeps what they say as the promise of the evening. Before the first night a small number is not to be counted on, and is
 * neither said nor promised: see `counts`. Of several habits together nights go far apart, and four that agree do so by chance as often as not: in an old village the same eleven changes came to 7 better on four nights and to 1 worse on
 * twelve. So those are asked of eight, and where these do not agree it comes to the same.
 */
export function* tryAll(game: Game, session: Session): Generator<void, Odds & Evenings> {
  const [seconds, pair] = [nightAhead(session), both(game, session)];
  const { torn, split, unsure, ...odds } = asTold(session.life, yield* oddsBetween(game, seconds, ...pair, changed(session.life.habits, session.evening).length > 1 ? SURE : OTHERS));
  session.promises(promiseOf(session, odds));
  const gains = gainsOf(seconds, ...pair, odds.nights);
  return { ...odds, apart: Math.max(...gains.map((by) => Math.abs(by - odds.by))), agree: gains.filter((by) => by * odds.better >= MOVED).length };
}
const promiseOf = ({ life }: Pick<Session, 'life'>, odds: Odds): Said => ({ ...saidOfOdds(lastNight(life)?.to ?? 0, odds), ...(lentTonight(life) && { lent: true as const }) });
/** What comes of the evening for what is wanted, or that it is not clear that anything does. Nothing where nothing in particular is wanted. */
export const sayAim = (game: Game, { wish }: Pick<Session, 'wish'>, x: Wished | undefined): string => {
  if (!wish) return '';
  const clear = x && asClear(game, x);
  return !x ? `For ${sayWanted(game, subjectOf(wish))} it makes no clear difference.` : clear ? sayOften(clear) : `${capital(sayMuch(game, x))}.`;
};
/** The same with its number, for the morning to answer. Of what nobody can count there is none. */
function asClear(game: Game, x: Wished): Clearly | undefined {
  const { counted } = game.pastimes.get(x.of.p)!.fares!;
  return x.part !== undefined && !counted?.[x.part] ? undefined : { ...asClearly(game, x), wanted: true };
}
/** This evening as it is, without anything that was changed in it, and with that. What is lent for the night is in both: it is the night that comes that somebody is told of, and the same changes can come to half as much beside that. */
function both(game: Game, session: Session): [Eve, Eve] {
  const [life, { habits, now }, slate] = [tonight(game, session), session.life, lentTonight(session.life)];
  const eve = (all: readonly Habit[]): Eve => ({ life, habits: slate ? withSlate(all, slate, now) : all });
  return [eve(undoAll(habits, session.evening)), eve(habits)];
}

/** All that there was to say of what has been read, for as long as the page is open. */
const inFull = new WeakMap<Said, string>();
/** The same, at the foot of the page of habits, in sight wherever somebody is on it. It is what the morning says that it was to be, so nothing is kept before it is read here. Nothing where nothing was changed, or where nobody has come upon that yet. */
export function ofTonight(game: Game, session: Session): HTMLElement | false {
  const { evening } = session;
  const n = changed(session.life.habits, evening).length;
  if (!isForetold(session.life) || n === 0) return false;
  const all = h('p', {});
  const inside = h('div', {}, all, n > 1 && whatChanged(namesOf(game, session.life, session.life.habits, evening)));
  const line = lateFold('The page tries what you have changed on a few nights.', 'promise two', inside);
  const { promise } = session;
  /** Once it has been read it is asked again by itself where a place has become another one: see `moveOn`. */
  const watch = () => {
    const at = setInterval(() => {
      if (!line.el.isConnected || session.evening !== evening) return clearInterval(at);
      if (document.hidden || !isOutdatedPromise(session)) return;
      clearInterval(at);
      line.tell(`${sayOutdated(session)} The page tries what you have changed once more.`.trim());
      ask();
    }, 1000);
  };
  // What has been read stays so until something is changed, or lent.
  if (promise?.say && !isOutdatedPromise(session) && !!promise.lent === !!lentTonight(session.life)) {
    all.textContent = inFull.get(promise) ?? '';
    line.tell(promise.say, all.textContent !== '' || n > 1);
    watch();
    return line.el;
  }
  const nights = function* (): Generator<void, void> {
    const [was, now] = both(game, session);
    const odds = yield* tryAll(game, session);
    const seconds = nightAhead(session);
    const wished = yield* wishBetween(game, session, was, now);
    // Whatever is counted is counted on as many nights as the number is of.
    const [minded, more] = [mindedOf(game, session.life, seconds, was, now, odds.nights), yield* moreOn(game, session.life, seconds, was, now, odds.nights)];
    // What any of them was written for and does comes before what it spoils. One that is gone is known as it was.
    const purposes = changed(session.life.habits, evening).flatMap(({ id }) => { const x = [...now.habits, ...was.habits].find((y) => y.id === id); return (x && purposeSoFar(game, seconds, was, now, x, odds.nights)) ?? []; }).filter((x) => x.differs);
    const purpose = purposes.find((x) => helps(game, x) > 0) ?? purposes[0];
    const first = purpose && !isSameAsWish(wished, countedBy(purpose)) ? mainly(game, session.life, purpose) : undefined;
    // What it is for is said once, and so is what is wanted.
    const mine = minded.filter((x) => !x.of || !isSameAsWish(wished, [x.of])).filter((x) => !first || !countedBy(purpose!).includes(x.of ?? ''));
    // Where another of them has made worse what it was written for, that is told with whatever else there is against it.
    const worse = purposes.find((x) => helps(game, x) < 0 && !isSameCount(x, purpose!) && !isSameAsWish(wished, countedBy(x)) && !mine.some((y) => countedBy(x).includes(y.of ?? '')));
    const others = worse ? [...mine, asMinded(mainly(game, session.life, worse)!)] : mine;
    const way = first ? helps(game, purpose!) : 0;
    const clear = promisedIn(others, more, first, wished && asClear(game, wished));
    // What is wanted is asked of more nights than all else: where the others have found it clear, nobody is told in the same breath that it is not.
    const isTold = !wished && !!session.wish && [...(first ? [first] : []), ...others.map((x) => ({ of: [x.of ?? ''] })), ...(more ? [more] : [])].some(({ of = [] }) => countedBy(subjectOf(session.wish!)).some((x) => of.includes(x)));
    all.textContent = [!isTold && sayAim(game, session, wished), sayPromise(game, n, odds, others, more, !!lastNight(session.life), first, way), odds.better !== 0 && sayPoints(game, odds)].filter(Boolean).join(' ');
    const say = sayPromiseShort(n, odds, clearOf(others, more, first, way), !isTold && session.wish ? (wished ? { say: sayMuch(game, wished), way: wished.way } : { say: sayWanted(game, subjectOf(session.wish)), way: 0 }) : undefined);
    const said = { ...promiseOf(session, odds), ...(clear && { clear }), say };
    inFull.set(said, all.textContent);
    session.promises(said);
    line.tell(say);
    watch();
  };
  const ask = () => inFrames(nights(), () => line.el.isConnected && session.evening === evening, BUDGET);
  ask();
  return line.el;
}
