import { changed, isForetold, lastNight, undoAll, type Clearly, type Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { MOVED } from '../core/again.ts';
import { OTHERS, SURE, type Odds } from '../core/odds.ts';
import type { Life } from '../core/types.ts';
import { points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { namesOf, whatChanged } from './morning.ts';
import { asTold, gainsOf, mindedOf, nightAhead, oddsBetween, moreSoFar, purposeSoFar, saidOfOdds, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { countedBy, helps, nameSubject, outweighs, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { isSameAsWish, sayMuch, sayWanted, subjectOf, wishBetween, type Wished } from './wish.ts';
import { capital } from './words.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What the only habit that was changed is for, where the change makes a difference to that, in the words of what happens more often. */
function mainly(game: Game, life: Life, x: Purpose | undefined): Often | undefined {
  return x?.differs ? { say: nameSubject(game, life, x), was: x.was, now: x.now, of: countedBy(x), ...(x.part !== undefined && { there: true }) } : undefined;
}
/** Something that is clearly another for a change, in the fewest words: “fewer births”. */
export interface Clear {
  say: string;
  /** Whether that is for the better (1) or for the worse (-1), or nobody has said. */
  way: -1 | 0 | 1;
}
const inBrief = ({ say, was, now }: Often): string => `${now > was ? 'more' : 'fewer'} ${say.charAt(0).toLowerCase()}${say.slice(1)}`;
/** What comes of an evening for what is wanted most, in the fewest words, and whether there is more of it (1) or less (-1), or for what nothing clear does (0): “more people”. */
export interface Aim {
  say: string;
  way: -1 | 0 | 1;
}
/** So many letters are two lines on any phone. What is longer than that has nothing but its end cut off, and a number stands alone rather than with half a reason. */
const LINE = 80;
/** What most nights make of everything that was changed, and how far the one of them that went furthest from that did, of 1000: tonight is one night. */
export type Evenings = Pick<Odds, 'better' | 'by'> & { apart?: number };
/**
 * What most nights make of everything that was changed in an evening, before anybody goes to bed, in two lines at most that begin with what it is about. What is behind it says the rest. `n` is how many habits that was, `aim` what comes of it for what is wanted, which goes before all else, and `clear` what is clearly
 * another for it, what counts most first. A number has beside it what speaks against it, by its name, where there is room for that, and then how far one night can be from it. Where there is no number the first thing that is clear is the answer.
 */
export function sayPromiseShort(n: number, { better, by, apart = 0 }: Evenings, clear: readonly Clear[] = [], aim?: Aim): string {
  const ways = (say: string): string => `Your ${n === 1 ? 'change' : `${n} changes`}: ${say}.`;
  const all = better === 0 ? '' : `${better > 0 ? 'better' : 'worse'} by ${points(by)}`;
  const nothing = 'much the same';
  const give = apart < MOVED ? '' : `, give or take ${points(apart)}`;
  const says = aim?.way === 0 ? [...(better === 0 && clear[0] ? [`${clear[0].say}, and nothing clear for ${aim.say}`, clear[0].say] : []), `${all || nothing}${give}, and nothing clear for ${aim.say}`, `${all || nothing}, and nothing clear for ${aim.say}`, `${all || nothing}${give}`]
    : aim ? [...(all ? [`${aim.say}, ${better === aim.way ? 'and' : 'but'} ${all}`] : []), aim.say]
    : all ? [...clear.filter((x) => x.way === -better).flatMap((x) => [`${all}${give}, but ${x.say}`, `${all}, but ${x.say}`]), `${all}${give}`]
    : [clear[0]?.say ?? `${nothing}${give}`];
  return says.map(ways).find((x) => x.length <= LINE) ?? ways(says.at(-1)!);
}
/** The same in full. What goes the other way than the nights do is said last, after what weighs more, by how much and in what: `way` is which way the first thing goes. */
export function sayPromise(game: Game, n: number, { better, by, changes }: Pick<Odds, 'better' | 'by' | 'changes'>, minded: readonly Minded[] = [], more?: Often, slept = true, first?: Often, way: -1 | 0 | 1 = 0): string {
  const what = `what you have changed since ${slept ? 'the last night' : 'you began'}`;
  const together = n === 1 ? '' : n === 2 ? ', both together' : `, all ${n} together`;
  const it = `${capital(what)}${together}`;
  const those = minded.map((x) => ({ say: `${capital(x.say)}.`, against: better !== 0 && x.good !== better > 0 }));
  const [aim, against] = [first ? sayOften(first) : '', better !== 0 && way === -better];
  const [mine, others] = [those.filter((x) => !x.against), those.filter((x) => x.against)].map((x) => x.map((y) => y.say).join(' ')) as [string, string];
  const also = !first && minded.length === 0 && more && better === 0 ? sayOften(more) : '';
  const all = better === 0 ? `${it}: most nights come to the same, all in all.`
    : `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.`;
  const said = [!against && aim, all, mine, also].filter(Boolean).join(' ');
  const but = [against && aim, others].filter(Boolean).join(' ');
  return but ? outweighs(said, but) : said;
}
/** All that is clear about an evening, what the only habit is for first, then what somebody minds, and else what happens more often. */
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
  session.promises(saidOfOdds(lastNight(session.life)?.to ?? 0, odds));
  return { ...odds, apart: Math.max(...gainsOf(seconds, ...pair, odds.nights).map((by) => Math.abs(by - odds.by))) };
}
/** What comes of the evening for what is wanted, or that it is not clear that anything does. Nothing where nothing in particular is wanted. */
export const sayAim = (game: Game, { wish }: Pick<Session, 'wish'>, x: Wished | undefined): string => {
  if (!wish) return '';
  const clear = x && asClear(game, x);
  return !x ? `For ${sayWanted(game, subjectOf(wish))} it makes no clear difference.` : clear ? sayOften(clear) : `${capital(sayMuch(game, x))}.`;
};
/** The same with its number, for the morning to answer. Of what nobody can count there is none. */
function asClear(game: Game, x: Wished): Clearly | undefined {
  const { counted } = game.pastimes.get(x.of.p)!.fares!;
  return x.part !== undefined && !counted?.[x.part] ? undefined : { say: nameSubject(game, undefined, x), of: countedBy(x), was: x.was, now: x.now, wanted: true, ...(x.part !== undefined && { there: true as const }) };
}
/** This evening as it is, without anything that was changed in it, and with that. */
function both(game: Game, session: Session): [Eve, Eve] {
  const [life, { habits }] = [tonight(game, session), session.life];
  return [{ life, habits: undoAll(habits, session.evening) }, { life, habits }];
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
  // What has been read stays so until something is changed.
  if (promise?.say) {
    all.textContent = inFull.get(promise) ?? '';
    line.tell(promise.say, all.textContent !== '' || n > 1);
    return line.el;
  }
  const [was, now] = both(game, session);
  const nights = (function* (): Generator<void, void> {
    const odds = yield* tryAll(game, session);
    const seconds = nightAhead(session);
    const wished = yield* wishBetween(game, session, was, now);
    const [minded, more] = [mindedOf(game, session.life, seconds, was, now), moreSoFar(game, session.life, seconds, was, now)];
    const [only] = n === 1 ? changed(session.life.habits, evening) : [];
    // One that is gone is known as it was.
    const habit = only && [...now.habits, ...was.habits].find((x) => x.id === only.id);
    const purpose = habit && purposeSoFar(game, seconds, was, now, habit);
    const first = purpose && !isSameAsWish(wished, countedBy(purpose)) ? mainly(game, session.life, purpose) : undefined;
    // What it is for is said once, and so is what is wanted.
    const others = minded.filter((x) => !x.of || !isSameAsWish(wished, [x.of])).filter((x) => !first || !countedBy(purpose!).includes(x.of ?? ''));
    const way = first ? helps(game, purpose!) : 0;
    const clear = promisedIn(others, more, first, wished && asClear(game, wished));
    // What is wanted is asked of more nights than all else: where the others have found it clear, nobody is told in the same breath that it is not.
    const isTold = !wished && !!session.wish && [...(first ? [first] : []), ...others.map((x) => ({ of: [x.of ?? ''] })), ...(more ? [more] : [])].some(({ of = [] }) => countedBy(subjectOf(session.wish!)).some((x) => of.includes(x)));
    all.textContent = [!isTold && sayAim(game, session, wished), sayPromise(game, n, odds, others, more, !!lastNight(session.life), first, way)].filter(Boolean).join(' ');
    const say = sayPromiseShort(n, odds, clearOf(others, more, first, way), !isTold && session.wish ? (wished ? { say: sayMuch(game, wished), way: wished.way } : { say: sayWanted(game, subjectOf(session.wish)), way: 0 }) : undefined);
    const said = { ...saidOfOdds(lastNight(session.life)?.to ?? 0, odds), ...(clear && { clear }), say };
    inFull.set(said, all.textContent);
    session.promises(said);
    line.tell(say);
  })();
  inFrames(nights, () => line.el.isConnected && session.evening === evening, BUDGET);
  return line.el;
}
