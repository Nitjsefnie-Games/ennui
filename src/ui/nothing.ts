import { quoted } from '../core/chronicle.ts';
import { begun, capital } from './words.ts';

/** Milliseconds within which a second press belongs to the first one, as when a thing is tapped twice. */
const ONE_PRESS = 400;
/** For a page that has no words of its own for it. */
const PLAIN = ['Nothing comes of it.', 'Nothing comes of that either.'];

/** What is so of whatever is chosen already, where the page has no words of its own for it. */
const HELD = 'you have that before you already';

/** So many words of what was pressed are enough to know it by. */
const FEW = 6;
/** What a thing that was pressed is called, by what stands on it or is read out for it: without what is said of it. */
export function called(label: string): string {
  const all = label.replace(/^[^\p{L}\d“]+/u, '');
  // What stands in quotes is one name, whatever is in it.
  const name = /^(?:“[^”]*”|[^,.:;()\n“]|“)*/.exec(all)![0].trim();
  const words = name.split(/\s+/);
  return capital(words.length > FEW ? begun(words, FEW) : name);
}

/** What was pressed, after the answer to that: a name before it, with a colon, is somebody who speaks, and nobody has ever heard a button say a word. Nothing where the answer has the name in it. */
export const sayPressed = (name: string, text: string): string => (name === '' || text.includes(name) ? '' : quoted(`You pressed “${name}”.`));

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

  /** `because` completes “It could not be done, because …”, or is a sentence. Nothing is said of the thing with this `name` in the same words twice in a row. */
  say(place: readonly string[] | undefined, because?: string, name = ''): string {
    const why = because ? `${capital(because).replace(/\.$/, '')}.` : '';
    const words = place ?? PLAIN;
    let said = why;
    // What is in the way of one thing is news when it is in the way of another.
    while (said === '' || said === this.#last || name + said === this.#last) said = words[this.#turn++ % words.length]!;
    this.#last = said === why ? name + said : said;
    return said;
  }

  /** The same of what is chosen already and stays so. `held` are the words of the place for that. */
  again(place: readonly string[] | undefined, held = HELD, name = ''): string {
    return this.say(place, held, name);
  }
}
