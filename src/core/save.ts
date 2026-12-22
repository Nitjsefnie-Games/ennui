import { VERSION } from './game.ts';
import type { Life } from './types.ts';

/** What is kept between visits. `wall` is the caller's clock in ms, so absence can be measured. */
export interface Save {
  wall: number;
  life: Life;
  /** The life as it was at the last departure, for looking back at an absence. */
  left?: Life;
}

type Old = Record<string, unknown>;
/** `migrations[n]` turns a life of version n into version n + 1. Never edited once released. */
const migrations: Record<number, (life: Old) => Old> = {};

export function migrate(life: Old): Life {
  let now = life;
  for (let v = Number(now.v); v < VERSION; v = Number(now.v)) {
    const up = migrations[v];
    if (!up) throw new Error(`No way forward from save version ${v}.`);
    now = { ...up(now), v: v + 1 };
  }
  if (now.v !== VERSION) throw new Error('This save is from a later version of the game.');
  return now as unknown as Life;
}

export function read(text: string): Save {
  const raw = JSON.parse(text) as { wall?: unknown; life?: Old; left?: Old };
  if (!raw || typeof raw !== 'object' || typeof raw.life !== 'object' || !raw.life) throw new Error('This is not a save.');
  const save: Save = { wall: Number(raw.wall) || 0, life: migrate(raw.life) };
  if (raw.left) save.left = migrate(raw.left);
  return save;
}

export const write = (save: Save): string => JSON.stringify(save);
