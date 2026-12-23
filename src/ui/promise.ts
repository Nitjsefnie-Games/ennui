import { changed, undoAll } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import { points, sayChangesShort } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { oddsBetween, saidOfOdds, tonight } from './odds.ts';
import type { Session } from './session.ts';

/** Milliseconds of each frame: the page that this stands on goes through the habits one by one meanwhile. */
const BUDGET = 6;

/** What most nights make of everything that was changed in an evening, before anybody goes to bed, in a line of a phone. `n` is how many habits that was. */
export const sayPromiseShort = (n: number, { better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string =>
  `${n === 1 ? 'What you changed' : 'All that you changed'}: ${torn ? 'it goes either way' : better === 0 ? 'mostly the same' : `${better > 0 ? 'better' : 'worse'} by about ${points(by)}`}.`;
/** The same in full. */
export function sayPromise(game: Game, n: number, { better, by, torn, changes }: Odds): string {
  const it = `What you have changed since the last night${n === 1 ? '' : `, all ${n} together`}`;
  if (torn) return `${it}: other nights go either way.`;
  if (better === 0) return `${it}: most nights come to the same.`;
  return `${it}: most nights go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}${sayChangesShort(game, changes, better, changes[0]?.p)}.`;
}

/** The same, at the foot of the page of habits, in sight wherever somebody is on it. It is what the morning says that it was to be, so it is kept once it has been read here, and not before. Nothing where nothing was changed, or no night has been. */
export function ofTonight(game: Game, session: Session): HTMLElement | false {
  const [night, { habits }, { evening }] = [session.night(), session.life, session];
  const n = changed(habits, evening).length;
  if (!night || n === 0) return false;
  const eve = tonight(game, session);
  const all = h('p', {});
  const line = lateFold('You try what you have changed on a few nights.', 'promise', all);
  const nights = oddsBetween(game, night.to - session.left!.now, { life: eve, habits: undoAll(habits, evening) }, { life: eve, habits });
  const frame = () => {
    if (!line.el.isConnected || session.evening !== evening) return;
    const until = performance.now() + BUDGET;
    while (performance.now() < until) {
      const next = nights.next();
      if (!next.done) continue;
      session.promises(saidOfOdds(night.to, next.value));
      all.textContent = sayPromise(game, n, next.value);
      return line.tell(sayPromiseShort(n, next.value));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return line.el;
}
