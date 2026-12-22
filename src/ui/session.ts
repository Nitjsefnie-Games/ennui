import type { Game } from '../core/game.ts';
import { read, write, type Save } from '../core/save.ts';
import type { Input, Life, Story, Tick } from '../core/types.ts';

const KEY = 'ennui';
/** Shorter absences than this are not worth a story. */
const ABSENCE = 60;
/** Seconds without a sign of life after which an open page is taken for a forgotten one. */
const STILL = 600;
/** Nobody is made to wait for more than this to be worked out. */
const LONGEST = 60 * 86_400;

/** Keeps the life in step with the clock and in the browser's storage. The only place that reads a clock. */
export class Session {
  life: Life;
  /** The life as it was at the last departure. */
  left: Life | undefined;
  /** Up to which moment the player has looked through the words for habits, once they have looked at all. */
  read: Tick | undefined;
  /** How long the last absence was, in seconds, until the player has been told. */
  away = 0;
  /** Time stands still while somebody reads or writes, but not for a page that was left like that. */
  held = false;
  /** An unreadable save is kept aside, never overwritten in silence. */
  trouble = '';
  private wall = Date.now();
  #stirred = Date.now();
  readonly #game: Game;

  constructor(game: Game) {
    this.#game = game;
    this.life = game.begin((Math.random() * 2 ** 32) >>> 0);
    const text = localStorage.getItem(KEY);
    if (text) {
      try {
        this.#take(read(text, this.#game.pastimes));
      } catch (error) {
        localStorage.setItem(`${KEY}-unreadable`, text);
        this.trouble = error instanceof Error ? error.message : String(error);
      }
    }
  }

  #take(save: Save) {
    this.life = save.life;
    this.left = save.left;
    this.read = save.read;
    this.wall = save.wall || Date.now();
    this.catchUp();
  }

  send(input: Input): boolean {
    const next = this.#game.step(this.life, input);
    const changed = next !== this.life;
    this.life = next;
    return changed;
  }

  /** Somebody moved: there is somebody. */
  stir(): void {
    this.#stirred = Date.now();
  }

  /** Lives through whatever time has passed. */
  catchUp(): void {
    const passed = Math.floor((Date.now() - this.wall) / 1000);
    if (passed <= 0) {
      // A clock set back costs nothing: time starts again from here.
      if (passed < -5) this.wall = Date.now();
      return;
    }
    const there = Date.now() - this.#stirred < STILL * 1000;
    if (this.held && there && passed < ABSENCE) {
      this.wall += passed * 1000;
      return;
    }
    if (passed >= ABSENCE) {
      this.send({ do: 'return' });
      this.left = this.life;
      this.away = passed;
    }
    this.send({ do: 'pass', to: this.life.now + Math.min(passed, LONGEST), here: passed < ABSENCE && there });
    this.wall += passed * 1000;
    if (passed < ABSENCE) return;
    // The absence is a story of its own, and what happens from here on another.
    this.send({ do: 'return' });
  }

  /** The last absence, for as long as the life it began with is kept. */
  night(): Story | undefined {
    return this.left && this.life.past.find((s) => s.from === this.left!.now && s.to > s.from);
  }

  text(): string {
    const save: Save = { wall: this.wall, life: this.life };
    if (this.left) save.left = this.left;
    if (this.read !== undefined) save.read = this.read;
    return write(save);
  }

  keep(): void {
    localStorage.setItem(KEY, this.text());
  }

  /** Replaces this life with one from exported text. Throws when it cannot be read, and then changes nothing. */
  bring(text: string): void {
    this.#take(read(text, this.#game.pastimes));
    this.keep();
  }

  restart(): void {
    this.life = this.#game.begin((Math.random() * 2 ** 32) >>> 0);
    this.left = undefined;
    this.read = undefined;
    this.wall = Date.now();
    this.keep();
  }
}
