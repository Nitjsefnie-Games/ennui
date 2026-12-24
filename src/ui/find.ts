import type { Game } from '../core/game.ts';
import { cardsIn, placeOf } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { sayCard } from './habits.ts';
import { handsIn, sayHand, type Thing } from './many.ts';
import type { Session } from './session.ts';
import { nameIn } from './words.ts';

/** One that was looked for. `did` says what it has done with whoever or whatever goes by that name, where that is why it is here. */
export interface Found {
  x: Habit;
  did?: string;
}

const wordsIn = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Whether each word that was written begins one of the text. */
const says = (text: string, sought: readonly string[]): boolean => { const all = wordsIn(text); return sought.every((w) => all.some((x) => x.startsWith(w))); };

/** Whoever and whatever in the places goes by that name: what a hand can choose from there. */
export function named(game: Pick<Game, 'pastimes'>, life: Life, sought: readonly string[]): Thing[] {
  const all = new Map<string, Thing>();
  for (const [p, { s }] of Object.entries(life.pastimes)) for (const { slots = [], touches } of Object.values(game.pastimes.get(p)?.deeds ?? {})) {
    if (touches) for (const { value, say } of slots.flatMap((x) => x.options(s, false))) if (says(say, sought)) all.set(`${p} ${value}`, { p, what: value, name: say });
  }
  return [...all.values()];
}

/** The habits that say what somebody has written, on their cards, in their name or by the place they are for, and after them those that have done something with whoever or whatever goes by that name, the last of them first. */
export function find(game: Game, session: Session, text: string): Found[] {
  const { life } = session;
  const sought = wordsIn(text);
  if (sought.length === 0) return [];
  const all = life.habits.filter((x) => says([nameIn(game, life, x), ...Array.from({ length: cardsIn(x) }, (_, at) => sayCard(game, life, x, at)), game.pastimes.get(placeOf(x))?.name ?? ''].join(' '), sought));
  const hands = named(game, life, sought).flatMap((thing) => handsIn(game, session, thing)).filter(({ x, did }) => did && !all.includes(x)).sort((a, b) => b.did!.at - a.did!.at || b.did!.no - a.did!.no);
  return [...all.map((x) => ({ x })), ...hands.filter(({ x }, i) => hands.findIndex((y) => y.x === x) === i).map(({ x, did }) => ({ x, did: sayHand(session, x, did) }))];
}
