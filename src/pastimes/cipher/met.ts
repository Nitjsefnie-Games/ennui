import type { Meeting } from '../meet.ts';
import type { Cipher } from './rules.ts';
import type { Body } from './yard.ts';

/** Whom somebody meets here who knows nobody. */

const say = (who: Body, does: string) => [{ key: 'speak', args: { who, does, whom: '' } }];
/** What each of them is like on its way back. */
const BACK: Partial<Record<Body, string>> = { cat: 'It has sat down with its back to you, so that nobody thinks that it had been called.', bird: 'It has looked round the yard, and has said something about the state of it.', moon: 'It has been up there all along, it says, and nobody had looked.', fire: 'It has asked what there is to eat.' };

/** Somebody who has left, or has dozed off, since nobody has said a word to them, and one word is enough. */
export function met(s: Cipher): Meeting[] {
  const { yard } = s;
  const rather = ['cat', 'bird', 'fire', 'moon', 'tree', 'water', 'wind'] as const satisfies readonly Body[];
  return [
    ...rather.filter((w) => s.seen.includes(w) && yard[w].n === 0).map((w): Meeting => ({
      w: 2, who: [], say: `Where the ${w} was there is only a hollow in the wall. The ${w} has left, since nobody ever spoke to it. Whatever is said aloud here happens.`,
      does: { say: `Say “${w}, come”`, deeds: say(w, 'come') },
      came: (now) => ((now as Cipher).yard[w].n > 0 ? { well: true, say: `There is the ${w}. ${BACK[w] ?? 'It has taken its old place, as if it had only been to fetch something.'}` } : undefined),
    })),
    ...rather.filter((w) => yard[w].n > 0 && !yard[w].awake).map((w): Meeting => ({
      w: 1, who: [], say: `The ${w} has dozed off, since nobody has said a word to it. Whatever is said aloud here happens.`,
      does: { say: `Say “${w}”`, deeds: say(w, 'name') },
      came: (now) => ((now as Cipher).yard[w].awake ? { well: true, say: `The ${w} has opened one eye, and then the other, and there are colours in it again. It would like to know what it was that you wanted.` } : undefined),
    })),
    ...rather.filter((w) => yard[w].n > 0 && yard[w].awake && yard[w].big < 2 && w !== 'fire').map((w): Meeting => ({
      w: 1, who: [], say: `The ${w} is looking at you, and nobody has said anything yet. Whatever is said aloud here happens.`,
      does: { say: `Say “${w}, grow”`, deeds: say(w, 'grow') },
      came: (now) => ((now as Cipher).yard[w].big > yard[w].big ? { well: true, say: `The ${w} is larger. It has looked down at itself, and then at you, and is waiting for what else you can think of.` } : undefined),
    })),
  ];
}
