import type { Game } from '../core/game.ts';
import type { Break, DoCard, Habit, Life, Tick, Touch } from '../core/types.ts';
import type { Session } from './session.ts';
import { listed, sayChoice, sayDo, sayTime } from './words.ts';

/** What a habit would do in the minutes to come if whoever writes it stays where they are and does nothing, by name: a night is a number, and this is somebody they know. */

/** So many seconds of the evening are looked at. */
const MINUTES = 600;
/** After so many it is seen who is who: somebody can be born, or go, on the way. */
const LOOK = 10;
/** So many of its deeds are named. */
const NAMED = 2;

/** Something that it would do, in words, and in how many seconds. */
export interface Soon {
  after: Tick;
  say: string;
  /** What it breaks off by that, and at which thing of which place. */
  breaks?: Pick<Break, 'say'> & { p: string; what: string };
}

/** A card with whomever and whatever it came to in the place of the ways of finding them: “put Wen at the School”, and not “put the youngest at the emptiest place”. */
export function byName(game: Game, card: DoCard, touches: readonly Touch[], s: unknown): string {
  const args = { ...card.args };
  const found = new Set<string>();
  const deed = game.pastimes.get(card.p)?.deeds[card.key];
  for (const { name, options } of deed?.slots ?? []) {
    if (!args[name]?.startsWith('@')) continue;
    const all = options(s, false);
    const it = touches.find(({ what }) => all.some((o) => o.value === what));
    if (!it) continue;
    args[name] = it.what;
    found.add(name);
  }
  return deed && found.size > 0 ? deed.say.replace(/\{(\w+)\}/g, (_, name: string) => sayChoice(game, { ...card, args }, name, s, !found.has(name))) : sayDo(game, card, s);
}

/** Lives those minutes with these habits, a little at a time, on the page that is open. They are the ones to come and no others like them, and a habit that is new is as new in them as it will be, so that it comes true for whoever keeps it and waits. */
export function* soonOf(game: Game, { life, page }: Pick<Session, 'life' | 'page'>, habits: readonly Habit[], id: number): Generator<void, readonly Soon[]> {
  const all: Soon[] = [];
  let [touches, did]: [{ at: Tick; p: string; all: readonly Touch[] }[], { at: Tick; cards: readonly DoCard[] }[]] = [[], []];
  const nextHabit = habits.reduce((n, h) => Math.max(n, h.id + 1), life.nextHabit);
  const stops = Array.from({ length: MINUTES / LOOK }, (_, i) => life.now + LOOK * (i + 1));
  const minutes = game.along({ ...life, habits: [...habits], nextHabit }, stops, {
    tale() {}, touched(h, at, p, those) { if (h.id === id) touches.push({ at, p, all: those }); },
    call(h, { at }, cards) { if (h.id === id && cards.length > 0) did.push({ at, cards }); },
  }, [{ input: { do: 'pass', to: life.now + MINUTES, here: true, at: page }, after: 0 }]);
  for (const now of minutes) {
    for (const { at, cards } of did) for (const card of cards) {
      const mine = touches.filter((x) => x.at === at && x.p === card.p).flatMap((x) => x.all);
      const s = (life.pastimes[card.p] ? [now, life] : [now]).map((x: Pick<Life, 'pastimes'>) => x.pastimes[card.p]?.s).find((x) => x !== undefined);
      // Whoever stands there already is put there as well, and nobody sees it.
      if (mine.length > 0 || !Object.values(card.args).some((x) => x.startsWith('@'))) {
        const from = mine.find((x) => x.breaks);
        all.push({ after: at - life.now, say: byName(game, card, mine, s), ...(from && { breaks: { say: from.breaks!.say, p: card.p, what: from.what } }) });
      }
    }
    [touches, did] = [[], []];
    yield;
  }
  return all;
}

/** “If you wait: put Wen at the School in 2 minutes and put Ibb at the Hill in 4 minutes.” */
export function saySoon(all: readonly Soon[]): string {
  // Whoever does the same again and again is told of it once, and how often.
  const some = all.filter((x, i) => all.findIndex((y) => y.say === x.say) === i);
  if (some.length === 0) return `In the next ${sayTime(MINUTES)} it would have nothing to do.`;
  const at = (n: Tick) => (n < 60 ? 'in a moment' : `in ${sayTime(n)}`);
  const more = all.length - Math.min(some.length, NAMED);
  return `If you wait: ${listed(some.slice(0, NAMED).map((x) => `${x.say} ${at(x.after)}`))}${more > 0 ? `, and ${more === 1 ? 'one more' : `${more} more`} in the next ${sayTime(MINUTES)}` : ''}.`;
}
