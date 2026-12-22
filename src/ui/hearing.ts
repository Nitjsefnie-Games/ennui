import type { Life, Pastime, Tale, Tick } from '../core/types.ts';

/** One touch of a material. Times are in seconds, pitches in hertz. */
export interface Touch {
  /** How long after the sound begins. */
  at?: number;
  pitch: number;
  /** The pitch it slides to. */
  to?: number;
  /** Air through a gap instead of a tone, and how narrow the gap is. */
  air?: number;
  /** What rings with it, as multiples of the pitch: this is what tells wood from stone. */
  of?: readonly number[];
  /** How long it takes to come up, when it is not struck. */
  up?: number;
  /** How long it takes to die away. */
  out: number;
  loud: number;
}

export type Sound = readonly Touch[];

/**
 * What a pastime sounds like: `sounds.ts` in its folder, listed in `src/pastimes/sounds.ts`. Whatever is not named here is
 * silent, and so is a pastime without the file. Two things that share a sound tire the ear together.
 */
export interface Sounds {
  /** By deed, whether a hand or a habit does it. */
  done?: Readonly<Record<string, Sound>>;
  /** By signal. */
  comes?: Readonly<Record<string, Sound>>;
  /** By tale. */
  told?: Readonly<Record<string, Sound>>;
  /** Every tale of something that went wrong and has no sound of its own. */
  wrong?: Sound;
}

export interface Heard {
  sound: Sound;
  /** How much of it is left once the ear has had its say, up to 1. */
  loud: number;
  /** It is what is on the page, and not one of the others, behind the wall. */
  near: boolean;
}

/** Longer than this between two looks, and nobody was listening. */
const GAP = 3;
/** Seconds after which the ear is half as tired of a sound. */
const REST = 75;
/** What is left of a sound each time the ear has just had it, and of any sound for each other a moment ago. */
const AGAIN = 0.7;
const AMONG = 0.85;
/** What comes through the wall is fainter, and so is sooner left out. */
const BEHIND = 0.6;
/** Seconds after which another sound is half forgotten. */
const MOMENT = 30;
/** What would be fainter than this is left out. */
const FAINT = 0.3;
/** However long something goes on, the ear is over it a few minutes after it stops. */
const SICK = 7;
/** A thing and what came of it can be told apart. Three at once cannot. */
const AT_ONCE = 2;

interface Event {
  p: string;
  sound: Sound;
  bad?: boolean;
  hand?: boolean;
}

/** Listens to a life by holding what it is now against what it was, and gets used to things. */
export class Ear {
  #was: Life | undefined;
  readonly #hand: { p: string; key: string }[] = [];
  #tired = new Map<Sound, { n: number; at: Tick }>();
  #din = { n: 0, at: 0 };
  readonly #pastimes: ReadonlyMap<string, Pastime>;
  readonly #sounds: Readonly<Record<string, Sounds>>;

  constructor(pastimes: ReadonlyMap<string, Pastime>, sounds: Readonly<Record<string, Sounds>>) {
    this.#pastimes = pastimes;
    this.#sounds = sounds;
  }

  /** A hand has done this: it is heard with the next look. */
  did(p: string, key: string): void {
    this.#hand.push({ p, key });
  }

  /** What there is to hear since the last look, in the order it happened. `shut` is a sheet lying over the page. */
  listen(life: Life, front: string, shut = false): Heard[] {
    const was = this.#was;
    this.#was = life;
    const hands = this.#hand.splice(0);
    if (!was || was === life) return [];
    if (was.seed !== life.seed || life.now < was.now) {
      this.#tired.clear();
      this.#din = { n: 0, at: 0 };
      return [];
    }
    if (shut || life.now - was.now > GAP) return [];
    // What came, what a hand did, and what came of it. A habit mostly answers what has gone wrong, unless it is what did it.
    const busy = life.habits.filter((h) => h.done > (was.habits.find((x) => x.id === h.id)?.done ?? 0));
    const tales = told(was, life);
    const mine = (t: Tale) => busy.some((h) => h.id === t.h);
    const all = [
      ...this.#comes(was, life),
      ...hands.flatMap(({ p, key }) => this.#event(p, 'done', key).map((x) => ({ ...x, hand: true }))),
      ...this.#told(tales.filter((t) => !mine(t))),
      ...busy.flatMap((h) => h.dos.flatMap(({ p, key }) => this.#event(p, 'done', key))),
      ...this.#told(tales.filter(mine)),
    ];
    const events = all.filter((x, i) => all.findIndex((y) => y.sound === x.sound) === i);
    const din = left(this.#din, life.now, MOMENT);
    const heard = events.flatMap(({ p, sound, bad, hand }) => {
      const worn = this.#tired.get(sound);
      const n = worn ? left(worn, life.now, REST) : 0;
      const near = p === front;
      // What goes wrong on the page is not lost among the rest.
      const alone = AGAIN ** n * (near ? 1 : BEHIND);
      const loud = alone * (hand || (bad && near) ? 1 : AMONG ** din);
      // Work that goes on and on is tiresome unheard. What went wrong, and was only lost among the rest, stays fresh.
      if (alone < FAINT || (loud < FAINT && !bad)) this.#tire(sound, n, life.now);
      return loud < FAINT ? [] : [{ sound, loud, near, n, worth: loud * (hand ? 3 : bad ? 2 : 1) }];
    });
    const best = [...heard].sort((a, b) => b.worth - a.worth).slice(0, AT_ONCE);
    for (const { sound, n } of best) this.#tire(sound, n, life.now);
    this.#din = { n: din + best.length, at: life.now };
    return heard.filter((x) => best.includes(x)).map(({ sound, loud, near }) => ({ sound, loud, near }));
  }

  #tire(sound: Sound, n: number, at: Tick) {
    this.#tired.set(sound, { n: Math.min(SICK, n + 1), at });
  }

  #comes(was: Life, life: Life): Event[] {
    const last = was.heard[0];
    const seen = last ? life.heard.findIndex((x) => x.at === last.at && x.key === last.key && x.subject === last.subject) : -1;
    return life.heard.slice(0, seen < 0 ? undefined : seen).reverse().flatMap(({ key }) => {
      const dot = key.indexOf('.');
      return this.#event(key.slice(0, dot), 'comes', key.slice(dot + 1));
    });
  }

  #told(tales: readonly Tale[]): Event[] {
    return tales.flatMap(({ p, kind }) => {
      const bad = this.#pastimes.get(p)?.tales[kind]?.bad ?? false;
      const own = this.#event(p, 'told', kind);
      const wrong = this.#sounds[p]?.wrong;
      return (own.length > 0 || !bad || !wrong ? own : [{ p, sound: wrong }]).map((x) => ({ ...x, bad }));
    });
  }

  #event(p: string, how: 'done' | 'comes' | 'told', key: string): Event[] {
    const sound = this.#sounds[p]?.[how]?.[key];
    return sound ? [{ p, sound }] : [];
  }
}

const left = ({ n, at }: { n: number; at: Tick }, now: Tick, half: number): number => n * 0.5 ** ((now - at) / half);

function told(was: Life, life: Life): Tale[] {
  const last = was.lately.at(-1);
  return life.lately.slice(last ? life.lately.findLastIndex((x) => x.at === last.at && x.p === last.p && x.kind === last.kind) + 1 : 0);
}
