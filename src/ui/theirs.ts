import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { Sent } from '../core/save.ts';
import type { DoCard, Habit, HabitDraft, Life, Tale, Tick, Touch } from '../core/types.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { awaited, COMES, isOpen, namesIn, ofWhom, printOf, type Right } from '../twists/right.ts';
import { isSame, REMEMBERED } from './worked.ts';

/** What is somebody's own concern stands on the page until they have seen it: whom they have promised something or paid for, what came of whatever they have set going, and what a habit does for the first time that they have written. */

/** What is told of somebody who has been promised something is worth so much at least, or it is only talk. Of whom ennui was only paid for that is as much as a pastime gives what has to be said in any case. */
const [PROMISED, PAID] = [5, 12];
/** For so many seconds whoever has paid for somebody is thought to have them in mind. A name is given again after that. */
const LATELY = 3600;
/** The same thing about the same one is news again after so long. */
const AGAIN = 600;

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

/** A tale that concerns the player: `want` is what they mean to do about it, by its key in `wantsOf`, `by` the habit that has done with it what it was written for, and `out` says that it is what came of something that they have set going. */
interface Concern { t: Tale; want?: string; by?: number; out?: true }
/** What concerns the player, as far as somebody was there to see it happen. */
export class Theirs {
  readonly #game: Pick<Game, 'pastimes'>;
  /** Habits that have not done yet what they are for, as they are written now: since when each has done something to whom, and whether it was something else before. */
  readonly #new = new Map<number, { to: Map<string, Tick>; anew: boolean }>();
  /** What has been done once by a habit of theirs is nothing new, whichever habit does it next. */
  readonly #known = new Set<string>();
  readonly #said = new Map<string, Tick>();
  #tales: Concern[] = [];
  /** What a hand has set going, until somebody has read what came of it. */
  sent: readonly Sent[];
  /** Those that have done it for the first time, until somebody has been told. */
  first: { id: number; anew: boolean }[] = [];

  /** `then` are the habits of the evening before: one that has been rewritten since had done it as well. */
  constructor(game: Pick<Game, 'pastimes'>, { habits }: Pick<Life, 'habits'>, sent: readonly Sent[] = [], then: readonly Habit[] = []) {
    [this.#game, this.sent] = [game, sent];
    this.#tales = sent.flatMap(({ told: t }) => (t ? [{ t, out: true as const }] : []));
    for (const h of [...then, ...habits]) if (h.done > 0) this.#known.add(does(h));
    for (const h of habits) if (h.made > 0 && !this.#known.has(does(h))) this.#new.set(h.id, { to: new Map(), anew: h.before !== undefined });
  }

  /** A hand has written this one, or has written it `anew`. */
  wrote(h: Habit, anew: boolean): void {
    // What it had done in its old words, and nobody has been told of yet, is not said of the new ones.
    this.first = this.first.filter((x) => x.id !== h.id);
    if (this.#known.has(does(h))) this.#new.delete(h.id);
    else this.#new.set(h.id, { to: new Map(), anew });
  }
  #proves(h: Pick<Habit, 'id' | 'when' | 'dos'>): void {
    this.#new.delete(h.id);
    this.#known.add(does(h));
  }
  /** A habit was called with somebody there, and did this. Of one in which there is ennui yet its own story tells. */
  called(life: Pick<Life, 'pastimes'>, h: Habit, did: readonly DoCard[], good: boolean): void {
    const mine = this.#new.get(h.id);
    // Of what comes to somebody it is known whether it has come. Where it is about nobody, to have done it is all that it could do.
    if (did.length === 0 || !good || !mine || (mine.to.size > 0 && awaited(this.#game, h).length > 0)) return;
    this.#proves(h);
    if (!isOpen(life, h)) this.first.push({ id: h.id, anew: mine.anew });
  }
  touched({ id }: Pick<Habit, 'id'>, at: Tick, all: readonly Touch[]): void {
    const did = this.#new.get(id)?.to;
    if (did) for (const name of all.flatMap((x) => namesIn(x.say))) if (at - (did.get(name) ?? -COMES) >= COMES) did.set(name, at);
  }
  /** A hand has set something going, and one of these will tell what came of it. Done once more before that it is still the same thing. */
  waits(p: string, kinds: readonly string[], at: Tick): void {
    if (kinds.length > 0 && !this.sent.some((x) => !x.told && x.p === p && x.kinds.join() === kinds.join())) this.sent = [...this.sent, { p, at, kinds }].slice(-REMEMBERED);
  }
  /** Those of these that tell what came of something that a hand had set going. Several who went together come back together. */
  comes(told: readonly Tale[]): void {
    for (const t of told) {
      const mine = this.sent.filter((x) => !x.told && x.p === t.p && t.at >= x.at && x.kinds.includes(t.kind));
      if (mine.length === 0) continue;
      this.sent = [...this.sent.filter((x) => !mine.includes(x)), { ...mine[0]!, told: t }];
      this.#keeps({ t, out: true });
    }
  }
  /** Whether anything is out of which nobody has heard yet. */
  get awaits(): boolean { return this.sent.some((x) => !x.told); }
  /** What has come of any of it, and nobody has read. */
  get unread(): Tale[] { return this.sent.flatMap((x) => (x.told && !x.stood ? [x.told] : [])); }
  /** This has stood on the page for as long as it takes to read. */
  stands(t: Tale): void {
    if (this.sent.some((x) => x.told && !x.stood && isSame(x.told, t))) this.sent = this.sent.map((x) => (x.told && isSame(x.told, t) ? { ...x, stood: true } : x));
  }
  /** A night is over that began then. What had stood there before it is no greeting for the morning. */
  wakes(from: Tick): void {
    if (this.sent.some((x) => x.stood && x.told!.at <= from)) this.sent = this.sent.filter((x) => !x.stood || x.told!.at > from);
  }
  /** Somebody has read this. */
  reads(t: Tale): void {
    this.sent = this.sent.filter((x) => !x.told || !isSame(x.told, t));
  }
  #keeps(it: Concern): void {
    this.#tales = [...this.#tales, it].slice(-REMEMBERED);
  }
  /** Time has passed, and this was told meanwhile. `life` is as it was before that, and `right` who was right the last time. */
  tell(life: Life, habits: readonly Habit[], told: readonly Tale[], right?: Right['last']): void {
    for (const t of told) {
      // The core knows it also of one that had begun before the page was opened.
      const by = (right && right.at === t.at && right.tale === printOf(t) ? right.all.at(-1)!.id : undefined) ?? [...this.#new].find(([id, { to: did }]) => {
        const h = habits.find((x) => x.id === id);
        return h?.when.p === t.p && awaited(this.#game, h).includes(t.kind) && ofWhom(t.d).some((x) => { const at = did.get(x); return at !== undefined && t.at > at && t.at - at <= COMES; });
      })?.[0];
      const about = concerns(life, t);
      // Whoever is meant and not named is nobody that a reader could know of.
      const mine = about && namesIn(sayTale(t, this.#game.pastimes)).includes(about.name) ? about : undefined;
      if (by !== undefined) this.#proves(habits.find((x) => x.id === by)!);
      else if (!mine || !this.#isNews(`${t.p}.${t.kind} ${mine.name}`, t.at)) continue;
      if (!this.of(t)) this.#keeps({ t, ...(mine?.want !== undefined && { want: mine.want }), ...(by !== undefined && { by }) });
    }
  }
  #isNews(what: string, at: Tick): boolean {
    const last = this.#said.get(what);
    if (last !== undefined && at >= last && at - last < AGAIN) return false;
    this.#said.set(what, at);
    return true;
  }
  /** What makes a tale the player's own concern. */
  of(t: Pick<Tale, 'at' | 'p' | 'kind' | 'd'>): Concern | undefined {
    return this.#tales.find((x) => isSame(x.t, t) && JSON.stringify(x.t.d) === JSON.stringify(t.d));
  }
  /** An absence has gone by, and what habits did in it is told by whoever tells of it. After a `long` one the evening before is over as well. */
  slept(habits: readonly Habit[], long: boolean): void {
    if (long) this.first = [];
    for (const h of habits) if (h.done > 0 && this.#new.has(h.id)) this.#proves(h);
  }
}

/** One after the other, by the number of the habit. */
const FIRST: readonly ((name: string) => string)[] = [
  (x) => `${x} has done that for the first time. It looked round to see whether you had noticed.`,
  (x) => `That was ${x}, and not you. You can leave your hands where they are.`,
  (x) => `${x} was called, and came, and did it. One gets used to that sooner than one thinks.`,
  (x) => `${x} has done as it was told, for the first time. It did not ask why.`,
  (x) => `Somebody has just done for you what you wrote down: ${x}. It is still a little stiff.`,
  (x) => `${x} has had its first turn. It is not going to mention it, and neither need you.`,
];
/** The same of one that has been written anew, and may have done something of the kind before. */
const ANEW: typeof FIRST = [
  (x) => `${x} has done it the way you have it now, for the first time. It kept looking at its cards.`,
  (x) => `That was ${x}, as you have written it now. It goes about it like somebody in new shoes.`,
  (x) => `${x} was called by its new words, and came. It says that it was always like this.`,
];
/** That these have done for the first time what they are for, as they are written now. */
export function sayFirst(names: readonly string[], { id, anew }: Theirs['first'][number]): string {
  const ways = anew ? ANEW : FIRST;
  return names.length === 1 ? ways[id % ways.length]!(names[0]!) : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!} have each done it for the first time${anew ? ' as you have them now' : ''}. They did not look at each other.`;
}
/** After the tale that shows that one of them has. */
export const sayFor = (name: string): string => `That is what ${name} was written for.`;
