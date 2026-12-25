import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { SLATE } from '../twists/tasks.ts';
import type { Tried } from './trial.ts';
import { capital, listed, nameIn, sayWord } from './words.ts';

/** Who else changes what the cards on a slate go by, on whichever page: found out from what habits did on the nights that were tried. */

type Word = { p: string; key: string };
const wordOf = (name: string): Word => ({ p: name.slice(0, name.indexOf('.')), key: name.slice(name.indexOf('.') + 1) });
export interface Other {
  x: Habit;
  what: Word;
  /** How often in a night. */
  n: number;
}
/** All that is not on the slate itself, those of other pages than `at` first, and of the rest whoever does it most. `none` is what nobody else changes. */
export function othersOn(tried: readonly Pick<Tried, 'watched'>[], habits: readonly Habit[], at: readonly string[]): { some: Other[]; none: Word[] } {
  const names = [...new Set(tried.flatMap((x) => [...x.watched.changes.keys()]))];
  const all = names.map((name) => ({ what: wordOf(name), by: habits.filter((x) => x.on && x.id < SLATE).map((x) => ({ x, what: wordOf(name), n: tried.reduce((n, y) => n + (y.watched.changes.get(name)?.get(x.id) ?? 0), 0) / Math.max(1, tried.length) })).filter((x) => x.n > 0) }));
  const far = ({ x }: Other) => Number(!at.includes(placeOf(x)));
  return { some: all.flatMap((x) => x.by).sort((a, b) => far(b) - far(a) || b.n - a.n).map((x) => ({ ...x, n: Math.max(1, Math.round(x.n)) })), none: all.filter((x) => x.by.length === 0).map((x) => x.what) };
}
/** Those that have a hand in it from another place, by what they do where something is made that comes from there and brings trouble with it. Nobody who stands before a page thinks of looking on another one. */
export function fromElsewhere(game: Pick<Game, 'pastimes'>, tried: readonly Pick<Tried, 'watched'>[], habits: readonly Habit[]): { p: string; say: string; all: { x: Habit; n: number }[] }[] {
  return [...new Set(tried.flatMap((x) => [...x.watched.came]))].flatMap((name) => {
    const { p, key } = wordOf(name);
    const source = game.pastimes.get(p)?.sends?.[key];
    if (!source) return [];
    const all = habits.filter((x) => x.on && x.id < SLATE).map((x) => ({ x, n: Math.round(tried.reduce((n, y) => n + (y.watched.made.get(`${p}.${source.what}`)?.get(x.id) ?? 0), 0) / tried.length) })).filter(({ n }) => n > 0).sort((a, b) => b.n - a.n);
    return all.length > 0 ? [{ p, say: source.say, all }] : [];
  });
}
/** What a card goes by, by itself. */
export const sayThing = (game: Game, what: Word, life: Life): string => game.pastimes.get(what.p)?.senses[what.key]?.thing ?? sayWord(game, 'senses', what, life) ?? 'that';
/** Of those things it is worth knowing as well that the slate has them to itself. What another habit does something about is none of them, although it may have made no difference on these few nights. */
export function sayUnmoved(game: Game, life: Life, all: readonly Word[]): string {
  const others = life.habits.filter((x) => x.on && x.id < SLATE).flatMap((x) => x.dos);
  const none = all.filter(({ p, key }) => !others.some((d) => d.p === p && (game.pastimes.get(p)?.deeds[d.key]?.about ?? []).includes(key)));
  return none.length === 0 ? '' : `No other habit changes ${listed(none.map((x) => sayThing(game, x, life))).replace(/ and ([^ ]+(?: [^ ]+)*)$/, ' or $1')}.`;
}
/** The same over the cards of one habit, about what stands on those, in one line. */
export function sayAsWell(game: Game, life: Life, it: Habit | undefined, tried: readonly Pick<Tried, 'watched'>[], habits: readonly Habit[]): string {
  if (!it) return '';
  const mine = new Set([...it.ifs, ...it.dos.filter((d) => (game.pastimes.get(d.p)?.no ?? 0) < 0)].map((c) => ('args' in c ? c.p : `${c.p}.${c.key}`)));
  return sayOthers(game, life, othersOn(tried, habits, [placeOf(it)]).some.filter(({ x, what }) => x.id !== it.id && (mine.has(what.p) || mine.has(`${what.p}.${what.key}`))));
}
/** What the first of these change, and who does so: nobody thinks of looking for that on another page. */
export function sayOthers(game: Game, life: Life, some: readonly Other[]): string {
  const [first] = some;
  if (!first) return '';
  const those = some.filter((x) => x.what.key === first.what.key && x.what.p === first.what.p);
  return `${capital(sayThing(game, first.what, life))}: ${listed(those.slice(0, NAMED).map(({ x, n }) => `“${nameIn(game, life, x)}” (${n} a night)`))}${those.length > NAMED ? ` and ${those.length - NAMED} more` : ''} ${those.length > 1 ? 'change' : 'changes'} that as well.`;
}
const NAMED = 2;
