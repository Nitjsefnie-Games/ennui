import type { Game } from '../core/game.ts';
import type { Life, Waiting } from '../core/types.ts';

/** Somebody who waits for an answer, and on which page. */
export type Waits = Waiting & { p: string };

/** Who waits somewhere else for whoever is on this page. Somebody who waits only for so long is named until it is over, and whoever waits for as long as anybody likes until their page has been looked at. */
export class Elsewhere {
  readonly #game: Pick<Game, 'pastimes' | 'look'>;
  /** Those that had been there when somebody looked, by their page. */
  readonly #seen = new Map<string, readonly string[]>();
  constructor(game: Pick<Game, 'pastimes' | 'look'>) { this.#game = game; }

  /** The one whose time is over first comes first. `open` are the pages that there is a way to. */
  all(life: Life, shown: string, open: readonly string[]): Waits[] {
    const at = (p: string): readonly Waiting[] => { const [spec, place] = [this.#game.pastimes.get(p), life.pastimes[p]]; return (place && spec?.waits?.(place.s, this.#game.look(life, p))) || []; };
    if (open.includes(shown)) this.#seen.set(shown, at(shown).map((x) => x.key));
    return open.filter((p) => p !== shown).flatMap((p) => at(p).filter((x) => x.left !== undefined || !this.#seen.get(p)?.includes(x.key)).map((x) => ({ ...x, p })))
      .sort((a, b) => Number(a.left === undefined) - Number(b.left === undefined) || (a.within ?? Infinity) - (b.within ?? Infinity) || 0);
  }
}

/** “Una would like your word, 8 days”. */
export const sayWaits = ({ say, left }: Pick<Waiting, 'say' | 'left'>): string => (left === undefined ? say : `${say}, ${left}`);
