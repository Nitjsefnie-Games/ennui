import { writtenSince, type Evening } from './evening.ts';
import { VERSION } from './game.ts';
import type { Life, Pastime, Tick } from './types.ts';

/** What is kept between visits. `wall` is the caller's clock in ms, so absence can be measured. */
export interface Save {
  wall: number;
  life: Life;
  /** The life as it was at the last departure, for looking back at an absence. */
  left?: Life;
  /** Up to which moment of the life the player has looked through the words there are for habits. */
  read?: Tick;
  /** Habits that were laid to rest together, by their ids, the last of them first. */
  laid?: readonly (readonly number[])[];
  /** An absence that the player has kept, to try on it what they change. */
  kept?: Kept;
  /** The life before, for as long as its end can be taken back. */
  ended?: Ended;
  /** The player has been told that being away bores nobody. */
  unbored?: true;
  /** How often the player has been told of something that is said only once or twice. */
  said?: Readonly<Record<string, number>>;
  /** How each place was said to have gone, in the last few absences, by when they ended. */
  went?: readonly Went[];
  /** Which habits the player has changed since the last night, and which before it. None before the first one: there is nothing yet that they are changed from. */
  evening?: Evening;
  tried?: Evening;
  /** What each place lacked when somebody was last told of it, and when that was. */
  lacked?: Readonly<Record<string, Lacked>>;
}
export interface Went {
  to: Tick;
  said: Readonly<Record<string, string>>;
  /** What each habit was worth in it, as far as that was worked out: below 0 where it went better without, by so much of 1000, and 1 for a hair. */
  worth?: Readonly<Record<string, number>>;
  /** That was worked out of all of them. */
  all?: true;
  /** Signals that the player has taken a habit away from: that nobody answers them is no news to them. */
  cured?: readonly string[];
}
export interface Lacked {
  at: Tick;
  keys: readonly string[];
}
/** An absence that is as long as this is a night, and says something about habits. */
export const NIGHT = 600;
export type Ended = Pick<Save, 'life' | 'left' | 'read' | 'laid' | 'kept' | 'evening' | 'tried'>;
/** An absence, and the life as it was when it began: the same object as `left` for as long as it is the last one as well. */
export interface Kept {
  life: Life;
  to: Tick;
}

type Old = Record<string, unknown>;
type Known = ReadonlyMap<string, Pastime>;
/** `migrations[n]` turns a life of version n into version n + 1. Never edited once released. */
const migrations: Record<number, (life: Old) => Old> = {
  1: (life) => {
    for (const place of Object.values(life.pastimes as Record<string, Old>)) place.v = 1;
    for (const samples of Object.values(life.watched as Record<string, Old[]>))
      for (const sample of samples) sample.subject = '';
    return life;
  },
  // A page is saved while somebody looks at it, or as they leave.
  2: (life) => ({ ...life, here: life.now }),
  3: (life) => {
    for (const habit of life.habits as Old[]) {
      const last = habit.last as { at: number };
      habit.calls = last.at >= 0 ? [last] : [];
      delete habit.last;
    }
    for (const story of [life.story, ...(life.past as Old[])] as Old[]) story.unanswered = {};
    life.looked = '';
    return life;
  },
  4: (life) => ({ ...life, no: 1, twists: [], kept: [], known: {}, finished: {}, before: [] }),
  5: (life) => ({ ...life, quiet: [] }),
  6: (life) => ({ ...life, at: '' }),
  7: (life) => ({ ...life, rested: {} }),
};

export function migrate(life: Old, pastimes: Known): Life {
  let now = life;
  for (let v = Number(now.v); v < VERSION; v = Number(now.v)) {
    const up = migrations[v];
    if (!up) throw new Error(`No way forward from save version ${v}.`);
    now = { ...up(now), v: v + 1 };
  }
  if (now.v !== VERSION) throw new Error('This save is from a later version of the game.');
  const ready = now as unknown as Life;
  for (const [id, place] of Object.entries(ready.pastimes)) {
    const spec = pastimes.get(id);
    if (!spec || place.v > spec.v) throw new Error('This save is from a later version of the game.');
    for (; place.v < spec.v; place.v++) {
      const up = spec.migrations?.[place.v];
      if (!up) throw new Error(`No way forward from version ${place.v} of pastime ${spec.no}.`);
      place.s = up(place.s, ready);
    }
  }
  return ready;
}

/** A kept life without what the life itself still knows of it, and what makes no difference to one. */
function slim({ known, before, firsts, watched, past, lately, ...rest }: Life): Old {
  return rest;
}
/** The whole of it again, from a life of the same version. */
function whole(kept: Old, life: Old): Old {
  // A copy: a migration may change what it is given.
  const { known, before, firsts } = JSON.parse(JSON.stringify(life)) as Life;
  return { ...kept, known, before, firsts: Object.fromEntries(Object.entries(firsts).filter(([, at]) => at <= Number(kept.now))), watched: {}, past: [], lately: [] };
}

/** Of a save from before anybody took note of what is changed, the evening is known by when its habits were written. Whoever saves is there, so the last story that is over was an absence. */
function lastEvening({ habits, past }: Life): Evening | undefined {
  const night = past.findLast((x, i) => (past.length - i) % 2 === 1 && x.to - x.from >= NIGHT);
  return night && writtenSince(habits, night.to);
}

interface Raw {
  evening?: unknown;
  tried?: unknown;
  life?: Old;
  left?: Old;
  kept?: { life?: Old; to: Tick };
  read?: unknown;
  laid?: unknown;
}

export function read(text: string, pastimes: Known): Save {
  const raw = JSON.parse(text) as Raw & { wall?: unknown; ended?: Raw; unbored?: unknown; said?: unknown; went?: unknown; lacked?: unknown };
  if (!raw || typeof raw !== 'object' || typeof raw.life !== 'object' || !raw.life) throw new Error('This is not a save.');
  const isRecord = (x: unknown): x is Record<string, never> => typeof x === 'object' && x !== null && !Array.isArray(x);
  const one = ({ life, left, kept, read: looked, laid, evening, tried }: Raw): Ended => {
    // Before the life moves on to another version.
    const apart = kept?.life && whole(kept.life, life!);
    const last = left && migrate(left, pastimes);
    const night = apart ? migrate(apart, pastimes) : last;
    const now = migrate(life!, pastimes);
    const since = isRecord(evening) ? evening : lastEvening(now);
    return {
      life: now, ...(since && { evening: since }), ...(isRecord(tried) && { tried }), ...(last && { left: last }), ...(kept && night && { kept: { life: night, to: kept.to } }), ...(typeof looked === 'number' && { read: looked }),
      ...(Array.isArray(laid) && { laid: laid.filter((ids) => Array.isArray(ids)) as number[][] }),
    };
  };
  return { wall: Number(raw.wall) || 0, ...one(raw), ...(raw.ended && { ended: one(raw.ended) }), ...(raw.unbored === true && { unbored: true as const }),
    ...(typeof raw.said === 'object' && raw.said !== null ? { said: Object.fromEntries(Object.entries(raw.said).filter(([, n]) => typeof n === 'number')) as Record<string, number> } : {}),
    ...(Array.isArray(raw.went) ? { went: raw.went.filter((x) => typeof x?.to === 'number' && typeof x?.said === 'object' && x.said !== null) as Went[] } : {}),
    ...(isRecord(raw.lacked) && { lacked: raw.lacked }) };
}

export function write(save: Save): string {
  const one = <T extends Ended>(of: T) => (of.kept ? { ...of, kept: { to: of.kept.to, ...(of.kept.life !== of.left && { life: slim(of.kept.life) }) } } : of);
  return JSON.stringify({ ...one(save), ...(save.ended && { ended: one(save.ended) }) });
}
