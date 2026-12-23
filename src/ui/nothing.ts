import { capital } from './words.ts';

/** Milliseconds within which a second press belongs to the first one, as when a thing is tapped twice. */
const ONE_PRESS = 400;
/** For a page that has no words of its own for it. */
const PLAIN = ['Nothing comes of it.', 'Nothing comes of that either.'];

/** Answers whoever has pressed something that neither did nor said anything: with what was in the way, where that is known, or else in the words of the place. */
export class Nothing {
  #last = '';
  #turn = 0;
  #pressed = -ONE_PRESS;

  /** Whether this is a press of its own. */
  press(ms: number): boolean {
    const own = ms - this.#pressed >= ONE_PRESS;
    this.#pressed = ms;
    return own;
  }

  /** `because` completes “It could not be done, because …”. Nothing is said in the same words twice in a row. */
  say(place: readonly string[] | undefined, because?: string): string {
    const why = because ? `${capital(because)}.` : '';
    const words = place ?? PLAIN;
    let said = why;
    while (said === '' || said === this.#last) said = words[this.#turn++ % words.length]!;
    return (this.#last = said);
  }
}
