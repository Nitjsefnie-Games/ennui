import type { Tale } from '../core/types.ts';
import { TASKS } from '../twists/tasks.ts';
import { isSame, mostOf } from './worked.ts';

/** What is worth less than this is talk, and there is always more of that. */
const WORTH = 3;
/** From here on it is worth a mark on the way to the Chronicle: whoever only watches would have one there all the time for less. */
const GRAVE = 12;
/** So many of them can be read at once. */
const MOST = 5;

/** Of all that was told while somebody looked elsewhere the one thing that is said when they look up, and what is left for the Chronicle. Where something large is before them already (`busy`) only what they have worked for is said. */
export function lookingUp(all: readonly Tale[], earned: (t: Tale) => boolean, busy: boolean): { news?: Tale; left: readonly Tale[] } {
  const news = mostOf(all, earned);
  return news && (earned(news) || !busy) ? { news, left: all.filter((t) => t !== news) } : { left: all };
}

/** Seconds after a night within which it is told what somebody who had asked for it has left by the door. */
const DAWN = 60;
/** Whether the morning tells it as well: what came of a night that was asked for, which ended at `to`. */
export const isOfMorning = (t: Pick<Tale, 'p' | 'at'>, to: number | undefined): boolean => to !== undefined && t.p === TASKS && t.at >= to && t.at <= to + DAWN;

/** What was told to somebody who was there, and has not stood on the page for as long as it takes to read: something else was in the way, or came right after it. */
export class Missed {
  #all: Tale[] = [];
  #shown = false;

  add(...tales: readonly Tale[]): void {
    for (const t of tales) {
      if (t.w < WORTH || this.#all.some((x) => isSame(x, t))) continue;
      // Whoever has read them knows them by the time there is another.
      if (this.#shown) [this.#all, this.#shown] = [[], false];
      this.#all.push(t);
      if (this.#all.length > MOST) this.#all.splice(this.#all.indexOf(this.#all.reduce((a, b) => (b.w < a.w ? b : a))), 1);
    }
  }
  /** It has been read after all. */
  reads(tale: Tale): void {
    this.#all = this.#all.filter((x) => !isSame(x, tale));
  }
  /** Whether there is one among them that somebody would be sorry not to have read, and nobody has looked. */
  get isGrave(): boolean {
    return !this.#shown && this.#all.some((t) => t.w >= GRAVE);
  }
  /** They are before somebody, the last one first. */
  show(): readonly Tale[] {
    this.#shown = this.#all.length > 0;
    return this.#all.toSorted((a, b) => b.at - a.at);
  }
  forget(): void {
    this.#all = [];
  }
}
