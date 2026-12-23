import { changed, isForetold, lastNight, undoAll } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import type { Life } from '../core/types.ts';
import { points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { asTold, mindedOf, nightAhead, oddsBetween, moreSoFar, purposeSoFar, saidOfOdds, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { countedBy, helps, nameSubject, outweighs, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { capital } from './words.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What the only habit that was changed is for, where the change makes a difference to that, in the words of what happens more often. */
function mainly(game: Game, life: Life, x: Purpose | undefined): Often | undefined {
  return x?.differs ? { say: nameSubject(game, life, x), was: x.was, now: x.now, ...(x.part !== undefined && { there: true }) } : undefined;
}
/**
 * What most nights make of everything that was changed in an evening, before anybody goes to bed: what comes of it, short enough that no phone cuts it off. In what is behind the line. `n` is how many habits that was,
 * `minded` what it does to what matters more than the number, and `way` whether what the only one is for goes better for it, or worse.
 */
export function sayPromiseShort(n: number, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>, minded: readonly Pick<Minded, 'good'>[] = [], way: -1 | 0 | 1 = 0): string {
  const [lost, won] = [way < 0 || minded.some((x) => !x.good), way > 0 || minded.some((x) => x.good)];
  const it = better !== 0 ? `${better > 0 ? 'better' : 'worse'} by ${points(by)}${better > 0 ? (lost ? ', at a price' : '') : won ? ', with a gain' : ''}`
    : torn ? 'it goes either way' : `much the same${lost && won ? ', give and take' : lost ? ', with a loss' : won ? ', with a gain' : ''}`;
  return `Your change${n === 1 ? '' : 's'}: ${it}.`;
}
/** The same in full. What goes the other way than the nights do is said last, after what weighs more, by how much and in what: `way` is as in `sayPromiseShort`. */
export function sayPromise(game: Game, n: number, { better, by, torn, changes }: Odds, minded: readonly Minded[] = [], more?: Often, slept = true, first?: Often, way: -1 | 0 | 1 = 0): string {
  const it = `What you have changed since ${slept ? 'the last night' : 'you began'}${n === 1 ? '' : `, all ${n} together`}`;
  const all = torn ? `${it}: some nights are better for it, and some worse.` : better === 0 ? `${it}: most nights come to the same, all in all.`
    : `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.`;
  const those = minded.map((x) => ({ say: `${capital(x.say)}.`, against: better !== 0 && x.good !== better > 0 }));
  const [aim, against] = [first ? sayOften(first) : '', better !== 0 && way === -better];
  const [mine, others] = [those.filter((x) => !x.against), those.filter((x) => x.against)].map((x) => x.map((y) => y.say).join(' ')) as [string, string];
  const said = [!against && aim, all, mine, !first && minded.length === 0 && more && better === 0 && sayOften(more)].filter(Boolean).join(' ');
  const but = [against && aim, others].filter(Boolean).join(' ');
  return but ? outweighs(said, but) : said;
}

/**
 * Tries all of it on a few nights as long as the last one, whatever short breaks came after that, and keeps what they say as the promise of the evening. Before the first night a small number is not to be counted on, and is
 * neither said nor promised: see `counts`.
 */
export function* tryAll(game: Game, session: Session): Generator<void, Odds> {
  const odds = asTold(session.life, yield* oddsBetween(game, nightAhead(session), ...both(game, session)));
  session.promises(saidOfOdds(lastNight(session.life)?.to ?? 0, odds));
  return odds;
}
/** This evening as it is, without anything that was changed in it, and with that. */
function both(game: Game, session: Session): [Eve, Eve] {
  const [life, { habits }] = [tonight(game, session), session.life];
  return [{ life, habits: undoAll(habits, session.evening) }, { life, habits }];
}

/** The same, at the foot of the page of habits, in sight wherever somebody is on it. It is what the morning says that it was to be, so nothing is kept before it is read here. Nothing where nothing was changed, or where nobody has come upon that yet. */
export function ofTonight(game: Game, session: Session): HTMLElement | false {
  const { evening } = session;
  const n = changed(session.life.habits, evening).length;
  if (!isForetold(session.life) || n === 0) return false;
  const all = h('p', {});
  const line = lateFold('You try what you have changed on a few nights.', 'promise', all);
  const [was, now] = both(game, session);
  const nights = (function* (): Generator<void, void> {
    const odds = yield* tryAll(game, session);
    const seconds = nightAhead(session);
    const [minded, more] = [mindedOf(game, session.life, seconds, was, now), moreSoFar(game, session.life, seconds, was, now)];
    const [only] = n === 1 ? changed(session.life.habits, evening) : [];
    // One that is gone is known as it was.
    const habit = only && [...now.habits, ...was.habits].find((x) => x.id === only.id);
    const purpose = habit && purposeSoFar(game, seconds, was, now, habit);
    const first = mainly(game, session.life, purpose);
    // What it is for is said once.
    const others = minded.filter((x) => !first || !countedBy(purpose!).includes(x.of ?? ''));
    const way = first ? helps(game, purpose!) : 0;
    all.textContent = sayPromise(game, n, odds, others, more, !!lastNight(session.life), first, way);
    line.tell(sayPromiseShort(n, odds, others, way));
  })();
  inFrames(nights, () => line.el.isConnected && session.evening === evening, BUDGET);
  return line.el;
}
