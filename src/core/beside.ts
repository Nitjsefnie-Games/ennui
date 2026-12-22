import { again, judge, parting, type Night } from './again.ts';
import { newStory } from './chronicle.ts';
import type { Game } from './game.ts';
import { fresh } from './habits.ts';
import { sayDo, sayIf, sayWhen } from './say.ts';
import type { Beside, DoCard, Habit, HabitDraft, House, IfCard, Life, Plan, Tick, WhenCard } from './types.ts';
import { variants } from './vary.ts';

/** How many nights are at hand, over or not. Whoever looks for a better card holds one after the other against the same two. */
const AT_HAND = 8;

/** A night, as far as it has been lived. */
interface Stay {
  /** Each step says how many seconds have been lived. */
  going: Generator<Tick, void>;
  lived: Tick;
  /** Both go on changing until it is over. */
  night?: Night;
  life?: Readonly<Life>;
}

interface Core extends Pick<Game, 'pastimes' | 'along' | 'offers'> {
  house(life: Life, house: House, habits: readonly Habit[], rules: readonly string[]): Life;
}

/** What has been is of no use for what will be, and is the larger part of a long life. */
export const withoutPast = (life: Life): Life => ({ ...life, past: [], watched: {}, lately: [] });

const cardsOf = ({ when, ifs, dos }: HabitDraft) => JSON.stringify([when, ifs, dos]);

/** The habits of a plan, as they are before anything has called them. Whoever has not been rewritten stays as they are. */
function settledIn(habits: NonNullable<Plan['habits']>, had: readonly Habit[], now: Tick): Habit[] {
  let spare = Math.max(0, ...habits.map((h) => h.id ?? 0));
  return habits.filter((h) => !('on' in h) || h.on)
    .map((h) => had.find((x) => x.id === h.id && cardsOf(x) === cardsOf(h)) ?? fresh(h, h.id ?? ++spare, now));
}

/**
 * Nights are remembered, so that asking for more of one goes on where it was. Nobody can tell, except by the time it takes:
 * what is given back depends on the plan and never on what was asked before.
 */
export function createBeside({ pastimes, along, offers, house }: Core): (life: Life, id: string) => Beside {
  /** By what was known when the life began, which all copies of a life share, and by the life itself for the nights lived in it. */
  const inHouses = new WeakMap<Life['known'], Map<string, Stay>>();
  const here = new WeakMap<Life, { now: Tick; stays: Map<string, Stay> }>();

  function* stay(it: Stay, begin: () => Life, { seconds, doings = [] }: Plan): Generator<Tick, void> {
    const left = begin();
    const seen: Core['along'] = function* (...asked) {
      for (it.life of along(...asked)) yield it.life;
    };
    for (it.night of again({ pastimes, along: seen }, { ...left, story: newStory(left.now) }, left.habits, left.now + seconds, undefined, doings)) yield it.life!.now - left.now;
  }

  return (life, id) => {
    const { finished } = life;
    const others = (list: readonly string[]) => list.filter((x) => x !== id);

    /** This life, as it is at this moment. */
    function fromHere({ habits, twists = [] }: Plan): Life {
      const rules = life.twists.filter((x) => twists.includes(x));
      return {
        ...withoutPast(life), deal: others(life.deal), twists: rules,
        pastimes: Object.fromEntries([...others(life.deal), ...rules].flatMap((x) => (life.pastimes[x] ? [[x, life.pastimes[x]]] : []))),
        habits: habits ? settledIn(habits, life.habits, life.now) : life.habits,
      };
    }

    function shelf(plan: Plan): Map<string, Stay> {
      if (plan.house) return inHouses.get(life.known) ?? inHouses.set(life.known, new Map()).get(life.known)!;
      let at = here.get(life);
      if (at?.now !== life.now) here.set(life, (at = { now: life.now, stays: new Map() }));
      return at.stays;
    }

    function lived(plan: Plan, upTo = Infinity): Stay {
      const stays = shelf(plan);
      const { habits = [], ...rest } = plan;
      const key = JSON.stringify([rest, plan.habits && settledIn(habits, [], 0).map((h) => [h.id, h.when, h.ifs, h.dos]), finished, id]);
      let it = stays.get(key);
      if (!it) {
        it = { lived: 0 } as Stay;
        const begin = () => (plan.house
          ? house(life, { ...plan.house, deal: others(plan.house.deal) }, settledIn(habits, [], 0), plan.twists ?? [])
          : fromHere(plan));
        it.going = stay(it, begin, plan);
      }
      // Whoever was asked for last goes last.
      stays.delete(key);
      stays.set(key, it);
      if (stays.size > AT_HAND) stays.delete(stays.keys().next().value!);
      while (it.lived < upTo) {
        const next = it.going.next();
        if (next.done) break;
        it.lived = next.value;
      }
      return it;
    }

    return {
      deal: others(life.deal),
      live(plan, upTo = Infinity) {
        if (!plan.house) upTo = Infinity;
        const { night } = lived(plan, upTo);
        return upTo >= plan.seconds ? night : undefined;
      },
      offers(plan) {
        const end = lived(plan).life!;
        return offers(end).map((card) => ({ ...card, say: sayDo({ pastimes }, card, end.pastimes[card.p]!.s, false) }));
      },
      variants: (plan, h) => variants(pastimes, lived(plan).life!, h),
      judge, parting,
      say(card: WhenCard | IfCard | DoCard) {
        if ('op' in card) return sayIf({ pastimes }, card);
        return 'args' in card ? sayDo({ pastimes }, card, life.pastimes[card.p]?.s) : sayWhen({ pastimes }, card);
      },
    };
  };
}
