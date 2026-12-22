import { mix } from './rand.ts';
import type { Life, Pastime, Story, Tale, Tick } from './types.ts';

/** What a tale has to be worth for the narrator to say it aloud. The Chronicle counts the rest. */
export const ALOUD = 2;
/** What a failure has to be worth for the story to put it before what went well. */
const FAULT = 4;
const BEST = 8;
const LATELY = 24;
/** Each visit leaves two: the absence before it, and itself. */
const PAST = 40;

export const newStory = (from: Tick): Story => ({ from, to: from, counts: {}, unanswered: {}, best: [] });

/** A moment matters less each time its like has already happened. `bad` says that it was one that went wrong. */
export function record(life: Life, tale: Tale, bad = false): void {
  const { story, lately } = life;
  const key = `${tale.p}.${tale.kind}`;
  const n = (story.counts[key] = (story.counts[key] ?? 0) + 1);
  const worth = Math.floor((tale.w * 2) / (n + 1));
  lately.push({ ...tale, w: worth });
  if (lately.length > LATELY) lately.shift();
  // What goes wrong all night fades like the rest, and is the very thing to be told: the worse and the oftener, the likelier.
  if (bad && tale.h > 0 && tale.w >= FAULT) {
    const sum = (story.fault?.sum ?? 0) + tale.w;
    story.fault = mix(tale.at, sum) % sum < tale.w ? { sum, tale: { ...tale } } : { sum, tale: story.fault!.tale };
  }
  // One of each kind is kept, any of them as likely as another, so that a long absence is not told by its first hour.
  const mine = story.best.findIndex((t) => t.p === tale.p && t.kind === tale.kind);
  if (mine >= 0) {
    story.best[mine] = { ...(mix(tale.at, n) % n === 0 ? tale : story.best[mine]!), w: worth };
    return;
  }
  if (worth < 1) return;
  let least = -1;
  for (let i = 0; i < story.best.length; i++)
    if (least < 0 || story.best[i]!.w < story.best[least]!.w) least = i;
  if (story.best.length >= BEST) {
    if (story.best[least]!.w >= worth) return;
    story.best.splice(least, 1);
  }
  story.best.push({ ...tale, w: worth });
}

export function closeStory(life: Life): void {
  life.story.to = life.now;
  life.past.push(life.story);
  if (life.past.length > PAST) life.past.shift();
  life.story = newStory(life.now);
}

/**
 * The two or three moments that mattered, in the order they happened, no two of a kind. One of them is what a habit got
 * wrong, or else any habit's doing, if there was either: that is the one the player can answer. One is of the pastime
 * `p`, if it had any: that is the one they care about.
 */
export function moments(story: Story, p?: string): Tale[] {
  // Of those that are worth the same, the later: the beginning of a story is what everybody remembers anyway.
  const sorted = [...story.best].sort((a, b) => b.w - a.w || b.at - a.at);
  const mine = story.fault?.tale ?? sorted.find((t) => t.h > 0);
  const kinds = new Set<string>();
  const here = sorted.find((t) => t.p === p);
  return [...(mine ? [mine] : []), ...(here ? [here] : []), ...sorted]
    .filter((t) => !kinds.has(t.p + t.kind) && kinds.add(t.p + t.kind))
    .slice(0, 3)
    .sort((a, b) => a.at - b.at);
}

export function sayTale(tale: Tale, pastimes: ReadonlyMap<string, Pastime>): string {
  const say = pastimes.get(tale.p)?.tales[tale.kind]?.say;
  return say?.[mix(tale.at, tale.kind.length) % say.length]?.(tale.d) ?? '';
}
