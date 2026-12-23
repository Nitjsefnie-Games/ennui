import { MOVED } from '../core/again.ts';
import { changed, isForetold, lastNight, undoAll, wasNight } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import { foreseen, points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { allOthers, asTold, nightAhead, oddsBetween, moreSoFar, saidOfOdds, sayOften, tonight, type Eve, type Often } from './odds.ts';
import type { Session } from './session.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What most nights make of everything that was changed in an evening, before anybody goes to bed, in a line of a phone. `n` is how many habits that was, and `more` what happens more often for it. */
export const sayPromiseShort = (n: number, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>, more?: Often): string =>
  `${n === 1 ? 'What you changed' : 'All you changed'}: ${better !== 0 ? `mostly ${better > 0 ? 'better' : 'worse'} by ${points(by)}` : more ? `${more.say}, ${more.now === 0 ? 'none' : more.now} and not ${more.was}` : torn ? 'it goes either way' : 'mostly the same'}.`;
/** The same in full, with what the last night by itself says, where that is known and is something else. */
export function sayPromise(game: Game, n: number, { better, by, torn, changes }: Odds, { slept = true, more, last }: { slept?: boolean; more?: Often | undefined; last?: number | undefined } = {}): string {
  const it = `What you have changed since ${slept ? 'the last night' : 'you began'}${n === 1 ? '' : `, all ${n} together`}`;
  const what = more ? ` ${sayOften(more)}` : '';
  const way = last === undefined || Math.abs(last) < MOVED ? 0 : Math.sign(last);
  const luck = way === 0 || way === better ? '' : ` The last one by itself would have gone ${way > 0 ? 'better' : 'worse'}, by ${points(last!)}.`;
  if (torn) return `${it}: other nights go either way.${what}${luck}`;
  if (better === 0) return `${it}: most nights come to the same, all in all.${what}${luck}`;
  return `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.${luck}`;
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
    let more: Often | undefined;
    if (odds.better === 0) {
      yield* allOthers(game, nightAhead(session), [was, now]);
      more = moreSoFar(game, session.life, nightAhead(session), was, now);
    }
    // A short break after it is not the last night.
    const last = wasNight(session.life) ? foreseen(session.left, 0, was.habits, now.habits)?.by : undefined;
    all.textContent = sayPromise(game, n, odds, { slept: !!lastNight(session.life), more, last });
    line.tell(sayPromiseShort(n, odds, more));
  })();
  const frame = () => {
    if (!line.el.isConnected || session.evening !== evening) return;
    const until = performance.now() + BUDGET;
    while (performance.now() < until) if (nights.next().done) return;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return line.el;
}
