import { changed, isForetold, lastNight, undoAll } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { counts, type Odds } from '../core/odds.ts';
import { points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { nightAhead, oddsBetween, saidOfOdds, tonight } from './odds.ts';
import type { Session } from './session.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What most nights make of everything that was changed in an evening, before anybody goes to bed, in a line of a phone. `n` is how many habits that was. */
export const sayPromiseShort = (n: number, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string =>
  `${n === 1 ? 'What you changed' : 'All that you changed'}: ${torn ? 'it goes either way' : better === 0 ? 'mostly the same' : `${better > 0 ? 'better' : 'worse'} by about ${points(by)}`}.`;
/** The same in full. */
export function sayPromise(game: Game, n: number, { better, by, torn, changes }: Odds, slept = true): string {
  const it = `What you have changed since ${slept ? 'the last night' : 'you began'}${n === 1 ? '' : `, all ${n} together`}`;
  if (torn) return `${it}: other nights go either way.`;
  if (better === 0) return `${it}: most nights come to the same.`;
  return `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.`;
}

/**
 * Tries all of it on a few nights as long as the last one, whatever short breaks came after that, and keeps what they say as the promise of the evening. Before the first night a small number is not to be counted on, and is
 * neither said nor promised: see `counts`.
 */
export function* tryAll(game: Game, session: Session): Generator<void, Odds> {
  const [night, { habits }, eve] = [lastNight(session.life), session.life, tonight(game, session)];
  const all = yield* oddsBetween(game, night ? night.to - night.from : nightAhead(session), { life: eve, habits: undoAll(habits, session.evening) }, { life: eve, habits });
  const odds: Odds = night || all.torn || counts(all) ? all : { better: 0, by: 0, changes: [] };
  session.promises(saidOfOdds(night?.to ?? 0, odds));
  return odds;
}

/** The same, at the foot of the page of habits, in sight wherever somebody is on it. It is what the morning says that it was to be, so nothing is kept before it is read here. Nothing where nothing was changed, or where nobody has come upon that yet. */
export function ofTonight(game: Game, session: Session): HTMLElement | false {
  const { evening } = session;
  const n = changed(session.life.habits, evening).length;
  if (!isForetold(session.life) || n === 0) return false;
  const all = h('p', {});
  const line = lateFold('You try what you have changed on a few nights.', 'promise', all);
  const nights = tryAll(game, session);
  const frame = () => {
    if (!line.el.isConnected || session.evening !== evening) return;
    const until = performance.now() + BUDGET;
    while (performance.now() < until) {
      const next = nights.next();
      if (!next.done) continue;
      all.textContent = sayPromise(game, n, next.value, !!lastNight(session.life));
      return line.tell(sayPromiseShort(n, next.value));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return line.el;
}
