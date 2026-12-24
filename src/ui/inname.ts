import { quoted, sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { waitsLike } from '../core/habits.ts';
import type { DoCard, Habit, Life, Tale } from '../core/types.ts';
import { listed, nameIn, sayWhen } from './words.ts';

/** What habits do in the player's name: what they give and promise, and what nobody would do without them. It is said before several are woken or laid to rest with one press, and as a promise is given. */

/** What a deed takes, by its place, in a few words: “about 34 ennui, later”. Whatever that depends on is on its card. */
export function priceOf(game: Game, life: Life, { p, key, args }: DoCard): string | undefined {
  const s = life.pastimes[p]?.s;
  const costs = s === undefined ? undefined : game.pastimes.get(p)?.deeds[key]?.costs?.(s, args, game.look(life, p));
  return costs && `${costs.split(/[,.]| whenever /)[0]!}${isLater(costs) ? ', later' : ''}`;
}
const isLater = (price: string): boolean => price.endsWith(', later');

/** A habit that takes something, and all that it takes. */
export interface Giver { x: Habit; prices: readonly string[] }
/** Those that take something, and first those that only promise it: that is seen nowhere until it is owed. */
export function giversIn(game: Game, life: Life, all: readonly Habit[]): Giver[] {
  const those = all.flatMap((x) => { const prices = [...new Set(x.dos.flatMap((c) => priceOf(game, life, c) ?? []))]; return prices.length > 0 ? [{ x, prices }] : []; });
  const order = ({ prices }: Giver) => (prices.some(isLater) ? 0 : prices.some((y) => y.includes('ennui')) ? 1 : 2);
  return those.sort((a, b) => order(a) - order(b));
}
/** What they will take once they are awake, by their names. */
export function sayGivers(game: Game, life: Life, all: readonly Giver[]): string {
  return all.length === 0 ? '' : quoted(`Awake, ${all.map(({ x, prices }) => `“${nameIn(game, life, x)}” takes ${listed(prices)}`).join('; ')}.`);
}

/** What is done by several for the same reason: one of them is named, and the others are counted. */
export type Only = readonly [Habit, ...Habit[]];
/** Whether another card does what this one does. Whom the occasion is about is not seen to by somebody who does something with anybody else just then. */
const does = (c: DoCard, d: DoCard): boolean => c.p === d.p && c.key === d.key && Object.entries(c.args).every(([slot, v]) => v !== IT || d.args[slot] === v);
/** The one it is about, on any card. */
const IT = '@it';
/** Those among these that do something, on its occasion, that no habit would do there without all of these. One that never did anything is not missed. */
export function onlyOnes({ habits }: Pick<Life, 'habits'>, all: readonly Habit[]): Only[] {
  const stay = habits.filter((x) => x.on && !all.some((y) => y.id === x.id));
  const mine = all.filter((x) => x.on && x.done > 0).flatMap((x) => { const c = x.dos.find((d) => !stay.some((y) => waitsLike(x, y) && y.dos.some((e) => does(d, e)))); return c ? [{ x, c }] : []; });
  const lots: (typeof mine)[] = [];
  for (const one of mine) {
    const lot = lots.find(([y]) => waitsLike(y!.x, one.x) && does(one.c, y!.c));
    if (lot) lot.push(one);
    else lots.push([one]);
  }
  return lots.map((lot) => lot.map(({ x }) => x) as unknown as Only);
}
/** So many things are named, and the others counted. */
const NAMED = 3;
/** What would be left undone, by the names of those who do it, or '' where others do all of it as well. */
export function sayOnly(game: Game, life: Life, all: readonly Only[]): string {
  const more = all.length - NAMED;
  const say = ([x, ...others]: Only) => {
    const [name, when] = [nameIn(game, life, x), sayWhen(game, x.when, life).replace(/^W/, 'w')];
    return `“${name}”${others.length > 0 ? ` and ${others.length} like it` : ''}${name.includes(when) ? '' : `, ${when}`}`;
  };
  return all.length === 0 ? '' : quoted(`No other habit does this: ${[...all.slice(0, NAMED).map(say), ...(more > 0 ? [`and ${more} more ${more === 1 ? 'thing' : 'things'}`] : [])].join('; ')}.`);
}

/** Something that a habit has promised: whose doing it was, how often, and what it is going to take. `told` is what was told of it just then, which a night does not know any more. */
export interface Vow { h: number; n: number; price: string; told?: Tale }
/** What it takes later, if a habit has promised anything by doing these. */
export const promisedBy = (game: Game, life: Life, did: readonly DoCard[]): string | undefined => did.map((c) => priceOf(game, life, c)).find((x) => x !== undefined && isLater(x));
/** Whether one of these can promise anything: a night is listened to for those alone. */
export const canPromise = (game: Game, life: Life): boolean => life.habits.some((x) => x.on && promisedBy(game, life, x.dos) !== undefined);
/** That it has been promised, by whom, and what it takes. */
export function sayVow(game: Game, life: Life, { h, n, price, told }: Vow): { text: string; of?: Habit } {
  const of = life.habits.find((x) => x.id === h);
  const who = of ? `“${nameIn(game, life, of)}”` : 'A habit since forgotten';
  const what = told ? `${who} has promised that in your name.` : `${who} has promised something in your name while you were gone${n === 1 ? '' : `, ${n} times`}.`;
  return { text: `${told ? `${sayTale(told, game.pastimes)} ` : ''}${what} It takes ${price}.`, ...(of && { of }) };
}
