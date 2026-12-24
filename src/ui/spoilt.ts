import type { Habit } from '../core/types.ts';
import { h } from './dom.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';

/** Milliseconds of each frame for what is read beside something else. */
export const SPARE = 3;
/** That what is suggested here spoils the night that the player is working at, in a line of its own that is not there where it does not. */
export function spoilt(session: Pick<Session, 'spoils'>): { el: HTMLElement; asks(habits: readonly Habit[] | undefined, ways?: readonly [now: string, was: string]): Generator<void, void>; ask(habits: readonly Habit[] | undefined, ways?: readonly [now: string, was: string]): void } {
  const el = h('p', { class: 'spoils', role: 'status' });
  let turn = 0;
  const asks = function* (habits: readonly Habit[] | undefined, ways?: readonly [string, string]): Generator<void, void> {
    const mine = ++turn;
    el.textContent = '';
    const say = habits ? yield* session.spoils(habits, ways) : '';
    if (mine === turn) el.textContent = say;
  };
  let asked = 0;
  return { el, asks, ask(habits, ways) {
    const mine = ++asked;
    el.textContent = '';
    inFrames(asks(habits, ways), () => mine === asked && el.isConnected, SPARE);
  } };
}
