import { below, mix } from './rand.ts';
import type { Life, Pastime, Story, Tale, Tick } from './types.ts';

/** What a tale has to be worth for the narrator to say it aloud. The Chronicle counts the rest. */
export const ALOUD = 2;
/** So many times one telling is said aloud in one story. After that its like is only counted. */
const TWICE = 2;
/** What a tale has to be worth to be said however often its like has been. */
const GRAVE = 12;
/** What a failure has to be worth for the story to put it before what went well. */
const FAULT = 4;
const BEST = 8;
export const LATELY = 24;
/** Each visit leaves two: the absence before it, and itself. */
const PAST = 40;

export const newStory = (from: Tick): Story => ({ from, to: from, counts: {}, unanswered: {}, best: [] });

/** Adds to a list that keeps only so many, the oldest first. Written out, since `shift` is slow for so few. */
export function keepLast<T>(list: T[], x: T, most: number): void {
  if (list.length < most) {
    list.push(x);
    return;
  }
  for (let i = 1; i < list.length; i++) list[i - 1] = list[i]!;
  list[list.length - 1] = x;
}

/**
 * A moment matters less each time its like has already happened. `bad` says that it was one that went wrong, and `key` is
 * the full name of its kind, for whoever has it at hand. Returns the tale as it is
 * to be remembered `lately`: a copy, unless the caller has no more use for this one and says so with `own`. `ways` are its
 * tellings, if it has several: once each has been heard twice, there is no more to be heard, and it only goes into the story. With 0 the pastime
 * itself sees to it that nobody hears one too often, and what it has to say is worth as much as it says.
 * `n` is how many of its kind there are with this one, for whoever has counted them: nothing of the kind may be told between counting and this call.
 * `known` is where its like stood in that story when this was last called for one, for whoever keeps that: most tales are of a kind that is there already, or is worth too little to get there.
 */
export function record({ story }: Pick<Life, 'story'>, tale: Tale, bad = false, key = `${tale.p}.${tale.kind}`, own = false, ways = 1, n = (story.counts[key] ?? 0) + 1, known?: Stood): Tale {
  story.counts[key] = n;
  const worth = Math.floor((tale.w * 2) / (n + 1));
  // What goes wrong all night fades like the rest, and is the very thing to be told: the worse and the oftener, the likelier.
  if (bad && tale.h > 0 && tale.w >= FAULT) {
    const sum = (story.fault?.sum ?? 0) + tale.w;
    if (below(sum, tale.at, sum) < tale.w) story.fault = { sum, tale: { ...tale } };
    else story.fault!.sum = sum;
  }
  const last = own ? tale : { ...tale };
  last.w = ways === 0 ? tale.w : ways > 1 && n > TWICE * ways && tale.w < GRAVE ? Math.min(worth, ALOUD - 1) : worth;
  // One of each kind is kept, any of them as likely as another, so that a long absence is not told by its first hour.
  const at = standsAt(story, tale, known);
  if (at >= 0) {
    if (below(n, tale.at, n) === 0) story.best[at] = { ...tale, w: worth };
    else story.best[at]!.w = worth;
    return last;
  }
  if (worth < 1) return last;
  let least = -1;
  for (let i = 0; i < story.best.length; i++)
    if (least < 0 || story.best[i]!.w < story.best[least]!.w) least = i;
  if (story.best.length >= BEST) {
    if (story.best[least]!.w >= worth) return last;
    story.best.splice(least, 1);
  }
  story.best.push({ ...tale, w: worth });
  if (known) known.at = story.best.length - 1;
  return last;
}
/** Where one of a kind stood in a story, or -1 where there was none: only another of its kind can put one there. */
export interface Stood { story: Story | undefined; at: number }
function standsAt(story: Story, { kind, p }: Tale, known: Stood | undefined): number {
  const { best } = story;
  const isLike = (x: Tale | undefined): boolean => x !== undefined && x.kind === kind && x.p === p;
  if (known && known.story?.best === best && (known.at < 0 || isLike(best[known.at]))) return known.at;
  const at = best.findIndex(isLike);
  if (known) Object.assign(known, { story, at });
  return at;
}

export function closeStory(life: Life): void {
  life.past.push({ ...life.story, to: life.now });
  if (life.past.length > PAST) life.past.shift();
  life.story = newStory(life.now);
}

/**
 * The two or three moments that mattered, in the order they happened, no two of a kind. One of them is what a habit got
 * wrong, or else any habit's doing, if there was either: that is the one the player can answer. One is of the pastime
 * `p`, if it had any: that is the one they care about. What was heard only just now in the same words is not among them, unless a habit got it wrong.
 */
export function moments(story: Story, p?: string): Tale[] {
  // Of those that are worth the same, the later: the beginning of a story is what everybody remembers anyway.
  const sorted = story.best.filter((t) => !t.quiet).sort((a, b) => b.w - a.w || b.at - a.at);
  const mine = story.fault?.tale ?? sorted.find((t) => t.h > 0);
  const kinds = new Set<string>();
  const here = sorted.find((t) => t.p === p);
  return [...(mine ? [mine] : []), ...(here ? [here] : []), ...sorted]
    .filter((t) => !kinds.has(t.p + t.kind) && kinds.add(t.p + t.kind))
    .slice(0, 3)
    .sort((a, b) => a.at - b.at);
}

/** What is quoted inside something quoted gets the other marks: “Say ‘fire’”. */
export function quoted(text: string): string {
  let deep = 0;
  return text.replace(/[“”]/g, (mark) => {
    if (mark === '“') return deep++ > 0 ? '‘' : mark;
    deep = Math.max(0, deep - 1);
    return deep > 0 ? '’' : mark;
  });
}

/** What a tale says, in the same words whichever of its tellings it was told in: two are about the same thing when this is the same. */
export const gist = (tale: Tale, pastimes: ReadonlyMap<string, Pastime>): string => sayTale({ ...tale, way: 0 }, pastimes);

/** What is said in the place of something that nobody has written down. */
const UNKNOWN = /\b(?:[Uu]ndefined|[Nn]ull|NaN)\b/;
export function sayTale(tale: Tale, pastimes: ReadonlyMap<string, Pastime>): string {
  const say = pastimes.get(tale.p)?.tales[tale.kind]?.say;
  const text = say?.[(tale.way ?? mix(tale.at, tale.kind.length)) % say.length]?.(tale.d) ?? '';
  if (!UNKNOWN.test(text)) return quoted(text);
  // One from an older save does not know all that its words ask for by now, or stood elsewhere among them then: it has others that are so on any occasion, or goes without the sentences that ask.
  return quoted(say!.filter((x) => !('fits' in x)).map((x) => x(tale.d)).find((x) => x !== '' && !UNKNOWN.test(x)) ?? text.split(/(?<=[.!?]”?) /).filter((x) => !UNKNOWN.test(x)).join(' '));
}
