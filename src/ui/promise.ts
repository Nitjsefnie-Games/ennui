import { changed, isForetold, lastNight, undoAll } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import { points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { asTold, mindedOf, nightAhead, oddsBetween, moreSoFar, saidOfOdds, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { capital } from './words.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What most nights make of everything that was changed in an evening, before anybody goes to bed, in a line of a phone. `n` is how many habits that was, `minded` what it does to what matters more than the number, and `more` what happens more often for it. */
export function sayPromiseShort(n: number, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>, minded: readonly Minded[] = [], more?: Often): string {
  const lost = minded.find((x) => !x.good) ?? (better === 0 ? minded[0] : undefined);
  const how = better !== 0 ? `${better > 0 ? 'better' : 'worse'} by ${points(by)}` : '';
  // Both of them are to fit on a phone, so that nobody reads only the half of it.
  const number = better !== 0 ? `, ${better > 0 ? 'but +' : 'and −'}${points(by)}` : '';
  return `Your change${n === 1 ? '' : 's'}: ${lost ? `${lost.say}${number}` : how ? how : more ? `${more.say}, ${more.now === 0 ? 'none' : more.now} and not ${more.was}` : torn ? 'it goes either way' : 'mostly the same'}.`;
}
/** The same in full. */
export function sayPromise(game: Game, n: number, { better, by, torn, changes }: Odds, minded: readonly Minded[] = [], more?: Often, slept = true): string {
  const it = `What you have changed since ${slept ? 'the last night' : 'you began'}${n === 1 ? '' : `, all ${n} together`}`;
  const what = minded.length > 0 ? ` ${minded.map((x) => `${capital(x.say)}.`).join(' ')}` : more && better === 0 ? ` ${sayOften(more)}` : '';
  if (torn) return `${it}: some nights are better for it, and some worse.${what}`;
  if (better === 0) return `${it}: most nights come to the same, all in all.${what}`;
  return `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.${what}`;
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
    all.textContent = sayPromise(game, n, odds, minded, more, !!lastNight(session.life));
    line.tell(sayPromiseShort(n, odds, minded, more));
  })();
  inFrames(nights, () => line.el.isConnected && session.evening === evening, BUDGET);
  return line.el;
}
