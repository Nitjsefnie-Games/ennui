import type { Way } from './law.ts';
import type { Want } from './wants.ts';
import { KINDS } from './words.ts';

/** What has stayed in the street of a quarrel, by the quarrel and whichever of the two got what they were after. */
export interface Stays {
  /** Completes “Since then …”, and “If … gets there, …”. */
  say: string;
  /** Words of what nobody thinks of any more: whom somebody would send for no one at all, and an hour for nobody who means no good. */
  never?: readonly string[];
  /** Words of what nobody is the worse for. */
  kind?: readonly string[];
  /** Asking comes to mind before nearly anything else. */
  asks?: true;
  /** What they are after that nobody is after any more. */
  gone?: readonly string[];
}
export const STAYS: Readonly<Record<string, Stays>> = {
  'night.a': { say: 'nobody gets up after dark for anything that is not theirs', never: ['when:night'] },
  'night.b': { say: 'nobody is the worse for a noise, at any hour', kind: ['thing:bell', 'thing:pan', 'thing:door'] },
  'asking.a': { say: 'whoever wants something thinks of asking first', asks: true },
  'asking.b': { say: 'what somebody says is theirs is theirs', kind: ['why:claim'] },
  'sending.a': { say: 'nobody sends a child or a goat any more', never: ['who:child', 'who:goat'] },
  'sending.b': { say: 'nobody does anything in twos any more, or asleep', never: ['who:two', 'who:asleep'] },
  'memory.a': { say: 'no word loses its meaning by itself' },
  'memory.b': { say: 'whoever goes without sleeps on it, and thinks no further' },
  'board.a': { say: 'there is room for one line more' },
  'board.b': { say: 'there is room for one thing more that nobody minds' },
  'table.a': { say: 'no grown person is after anybody else’s supper, unless somebody waits for that', gone: ['bird', 'pie'] },
  'table.b': { say: 'no grown person is after anybody else’s fence or chair, unless somebody waits for that', gone: ['fence', 'seat'] },
};

export interface Street { /** The words in `never`, joined: what is remembered of a street goes by it. */ id: string; never: ReadonlySet<string>; kind: ReadonlySet<string>; asks: boolean; gone: ReadonlySet<string> }
const NONE: Street = { id: '', never: new Set(), kind: new Set(), asks: false, gone: new Set() };
const known = new WeakMap<readonly string[], Street>();
/** Everything that has stayed, taken together. Whoever adds to it makes a new list. */
export function streetOf(all: readonly string[] | undefined): Street {
  if (!all?.length) return NONE;
  let it = known.get(all);
  if (!it) {
    const of = (what: 'never' | 'kind' | 'gone') => new Set(all.flatMap((x) => STAYS[x]?.[what] ?? []));
    known.set(all, (it = { id: [...of('never')].join(), never: of('never'), kind: of('kind'), asks: all.some((x) => STAYS[x]?.asks), gone: of('gone') }));
  }
  return it;
}
/** Whoever is a child or a goat themselves is sent by nobody. */
export const thinkable = (street: Street, way: Way, { nice, self }: Pick<Want, 'nice' | 'self'> = {}): boolean =>
  street.never.size === 0 || !KINDS.some((k) => street.never.has(way[k]) && (k === 'who' ? way.who !== `who:${self}` : !nice));
/** What has stayed because of which nobody thinks of this any more: its name in `STAYS`. */
export const closes = (all: readonly string[], way: Way, want?: Pick<Want, 'nice' | 'self'>): string | undefined => all.find((x) => !thinkable(streetOf([x]), way, want));
/** What somebody waits for: a few words, all of which have to be so of one thing that is done. */
export const fits = (wish: readonly string[], way: Way): boolean => wish.length > 0 && wish.every((a) => way[a.slice(0, a.indexOf(':')) as (typeof KINDS)[number]] === a);
