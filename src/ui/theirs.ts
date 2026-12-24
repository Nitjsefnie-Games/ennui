import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { DoCard, Habit, HabitDraft, Life, Tale, TaleData, Tick, Touch } from '../core/types.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { isSame, REMEMBERED } from './worked.ts';

/** What is somebody's own concern stands on the page until they have seen it: whom they have promised something or paid for, and what a habit does for the first time that they have written. */

/** What is told of somebody who has been promised something is worth so much at least, or it is only talk. Of whom ennui was only paid for that is as much as a pastime gives what has to be said in any case. */
const [PROMISED, PAID] = [5, 12];
/** For so many seconds whoever has paid for somebody is thought to have them in mind. A name is given again after that. */
const LATELY = 3600;
/** So many seconds after a habit has done something that is still what comes of it. */
const COMES = 600;
/** The same thing about the same one is news again after so long. */
const AGAIN = 600;

const NAME = /(?<!\p{L})\p{Lu}\p{L}+/gu;
const namesIn = (text: string): string[] => text.match(NAME) ?? [];
const ofWhom = (d: TaleData): string[] => Object.values(d).filter((x): x is string => typeof x === 'string' && /^\p{Lu}\p{L}+$/u.test(x));

/** Whom of those in a tale the player has given their word, or put something by for (`want`, by its key), or paid for. Nothing where it is about nobody like that. */
export function concerns(life: Pick<Life, 'now' | 'spent' | 'pastimes'>, { p, d, w }: Pick<Tale, 'p' | 'd' | 'w'>): { name: string; want?: string } | undefined {
  if (w < PROMISED || !life.pastimes[p]) return undefined;
  const who = ofWhom(d);
  if (who.length === 0) return undefined;
  for (const { key, say = '', small } of wantsOf(p, life.pastimes[p].s).all) {
    const name = !small && who.find((x) => namesIn(say).includes(x));
    if (name) return { name, want: key };
  }
  const name = w >= PAID && who.find((x) => life.spent.some((y) => y.by === 0 && life.now - y.at <= LATELY && namesIn(y.what).includes(x)));
  return name ? { name } : undefined;
}

/** What a habit does, whatever it asks before that. */
const does = ({ when, dos }: Pick<HabitDraft, 'when' | 'dos'>): string => JSON.stringify([when, dos]);

/** What concerns the player, as far as somebody was there to see it happen. */
export class Theirs {
  readonly #game: Pick<Game, 'pastimes'>;
  /** Habits that have not done yet what they are for, and since when each has done something to whom. */
  readonly #new = new Map<number, Map<string, Tick>>();
  /** What has been done once by a habit of theirs is nothing new, whichever habit does it next. */
  readonly #known = new Set<string>();
  readonly #said = new Map<string, Tick>();
  #tales: { t: Tale; want?: string; by?: number }[] = [];
  /** Those that have done it for the first time, until somebody has been told. */
  first: number[] = [];

  constructor(game: Pick<Game, 'pastimes'>, { habits }: Pick<Life, 'habits'>) {
    this.#game = game;
    for (const h of habits) if (h.done > 0) this.#known.add(does(h)); else if (h.made > 0) this.#new.set(h.id, new Map());
  }

  /** A hand has written this one. */
  wrote(h: Habit): void {
    if (this.#known.has(does(h))) this.#new.delete(h.id);
    else this.#new.set(h.id, new Map());
  }
  /** The tales that show that a habit has done what it is for, where something comes of it and it does not only keep something from happening. */
  #shows({ when }: Pick<Habit, 'when'>): readonly string[] {
    const { signals, tales } = this.#game.pastimes.get(when.p)!;
    return (signals[when.key]?.shows ?? []).filter((kind) => tales[kind]?.better === 'more');
  }
  #proves(h: Pick<Habit, 'id' | 'when' | 'dos'>): void {
    this.#new.delete(h.id);
    this.#known.add(does(h));
  }
  /** A habit was called with somebody there, and did this. */
  called(h: Habit, did: readonly DoCard[], good: boolean): void {
    if (did.length === 0 || !good || !this.#new.has(h.id) || this.#shows(h).length > 0) return;
    this.#proves(h);
    this.first.push(h.id);
  }
  touched({ id }: Pick<Habit, 'id'>, at: Tick, all: readonly Touch[]): void {
    const did = this.#new.get(id);
    if (did) for (const name of all.flatMap((x) => namesIn(x.say))) if (at - (did.get(name) ?? -COMES) >= COMES) did.set(name, at);
  }
  /** Time has passed, and this was told meanwhile. `life` is as it was before that. */
  tell(life: Life, habits: readonly Habit[], told: readonly Tale[]): void {
    for (const t of told) {
      const by = [...this.#new].find(([id, did]) => {
        const h = habits.find((x) => x.id === id);
        return h?.when.p === t.p && this.#shows(h).includes(t.kind) && ofWhom(t.d).some((x) => { const at = did.get(x); return at !== undefined && t.at > at && t.at - at <= COMES; });
      })?.[0];
      const about = concerns(life, t);
      // Whoever is meant and not named is nobody that a reader could know of.
      const mine = about && namesIn(sayTale(t, this.#game.pastimes)).includes(about.name) ? about : undefined;
      if (by !== undefined) this.#proves(habits.find((x) => x.id === by)!);
      else if (!mine || !this.#isNews(`${t.p}.${t.kind} ${mine.name}`, t.at)) continue;
      this.#tales = [...this.#tales, { t, ...(mine?.want !== undefined && { want: mine.want }), ...(by !== undefined && { by }) }].slice(-REMEMBERED);
    }
  }
  #isNews(what: string, at: Tick): boolean {
    const last = this.#said.get(what);
    if (last !== undefined && at >= last && at - last < AGAIN) return false;
    this.#said.set(what, at);
    return true;
  }
  /** What makes a tale the player's own concern: what they want to do about it, by its key in `wantsOf`, or the habit that has done with it what it was written for. */
  of(t: Pick<Tale, 'at' | 'p' | 'kind' | 'd'>): { t: Tale; want?: string; by?: number } | undefined {
    return this.#tales.find((x) => isSame(x.t, t) && JSON.stringify(x.t.d) === JSON.stringify(t.d));
  }
  /** An absence has gone by, and what habits did in it the morning tells. */
  slept(habits: readonly Habit[]): void {
    this.first = [];
    for (const h of habits) if (h.done > 0 && this.#new.has(h.id)) this.#proves(h);
  }
}

/** One after the other, by the number of the habit. */
const FIRST: readonly ((name: string) => string)[] = [
  (x) => `${x} has done that for the first time. It looked round to see whether you had noticed.`,
  (x) => `That was ${x}, and not you. It was the first time, for both of you.`,
  (x) => `${x} was called, and came, and did it. That has never happened before.`,
  (x) => `${x} has done as it was told, for the first time. It did not ask why.`,
  (x) => `Somebody has just done for you what you wrote down: ${x}. It is still a little stiff.`,
  (x) => `${x} has had its first turn. It is not going to mention it, and neither need you.`,
];
/** That these have done for the first time what they are for. */
export const sayFirst = (names: readonly string[], id: number): string => (names.length === 1 ? FIRST[id % FIRST.length]!(names[0]!)
  : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!} have each done it for the first time. They did not look at each other.`);
/** After the tale that shows that one of them has. */
export const sayFor = (name: string): string => `That is what ${name} was written for.`;
