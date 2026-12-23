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
  /** The life before, for as long as its end can be taken back. */
  ended?: Ended;
  /** The player has been told that being away bores nobody. */
  unbored?: true;
}
export type Ended = Pick<Save, 'life' | 'left' | 'read' | 'laid'>;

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

interface Raw {
  life?: Old;
  left?: Old;
  read?: unknown;
  laid?: unknown;
}

export function read(text: string, pastimes: Known): Save {
  const raw = JSON.parse(text) as Raw & { wall?: unknown; ended?: Raw; unbored?: unknown };
  if (!raw || typeof raw !== 'object' || typeof raw.life !== 'object' || !raw.life) throw new Error('This is not a save.');
  const one = ({ life, left, read: looked, laid }: Raw): Ended => ({
    life: migrate(life!, pastimes), ...(left && { left: migrate(left, pastimes) }), ...(typeof looked === 'number' && { read: looked }),
    ...(Array.isArray(laid) && { laid: laid.filter((ids) => Array.isArray(ids)) as number[][] }),
  });
  return { wall: Number(raw.wall) || 0, ...one(raw), ...(raw.ended && { ended: one(raw.ended) }), ...(raw.unbored === true && { unbored: true as const }) };
}

export const write = (save: Save): string => JSON.stringify(save);
