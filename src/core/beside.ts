import { again, judge, parting } from './again.ts';
import { newStory } from './chronicle.ts';
import type { Game } from './game.ts';
import { fresh } from './habits.ts';
import { sayDo, sayIf, sayWhen } from './say.ts';
import type { Beside, Ctx, DoCard, Habit, HabitDraft, House, IfCard, Life, Lived, Plan, SenseSpec, Tick, Value, WhenCard } from './types.ts';
import { variants } from './vary.ts';

/** How many nights are at hand, over or not. Whoever looks for a better card holds up to a hundred in a beat against the same few, and begins again without those. */
const AT_HAND = 128;

/** Seconds that a house is lived in at one go before the night begins. */
const STRETCH = 3600;

/** A night, as far as it has been lived. */
interface Stay {
  /** Each step says how many seconds have been lived. */
  going: Generator<Tick, void>;
  lived: Tick;
  /** Both go on changing until it is over. */
  night?: Lived;
  life?: Readonly<Life>;
}

/** A house that others have looked after until the night: who has it now, and all such houses as they were handed over. */
interface Handed {
  habits: Habit[];
  ready: Map<string, Readonly<Life>>;
  key: string;
}

/** Keeps something among the last few that were asked for. */
function atHand<T>(all: Map<string, T>, key: string, it: T): T {
  all.delete(key);
  all.set(key, it);
  if (all.size > AT_HAND) all.delete(all.keys().next().value!);
  return it;
}

interface Core extends Pick<Game, 'pastimes' | 'along' | 'offers' | 'look'> {
  /** For whoever looks at one life again and again while it goes on: what `look` gives at each moment, for as long as nothing more opens in it. */
  onlook(life: Life): (p: string) => Ctx;
  /** Rooms that nobody has to find. */
  always: readonly string[];
  house(life: Life, house: House, habits: readonly Habit[], rules: readonly string[]): Life;
  turn(life: Life, to: string): void;
}

/** What has been is of no use for what will be, and is the larger part of a long life. */
export const withoutPast = (life: Life): Life => ({ ...life, past: [], watched: {}, lately: [] });

const cardsOf = ({ when, ifs, dos }: HabitDraft) => JSON.stringify([when, ifs, dos]);

/** The number of the next habit that is written. */
const after = (habits: readonly Habit[], least = 1) => Math.max(least, ...habits.map((h) => h.id + 1));

/** The habits of a plan, as they are before anything has called them. Whoever is in force as they stand stays as they are. */
function settledIn(habits: NonNullable<Plan['habits']>, had: readonly Habit[], now: Tick): Habit[] {
  let spare = Math.max(0, ...[...habits, ...had].map((h) => h.id ?? 0));
  return habits.filter((h) => !('on' in h) || h.on)
    .map((h) => had.find((x) => x.on && x.id === h.id && cardsOf(x) === cardsOf(h)) ?? fresh(h, h.id ?? ++spare, now));
}

/**
 * Nights in houses are remembered, so that asking for more of one goes on where it was. Nobody can tell, except by the time it
 * takes: what is given back depends on the plan and never on what was asked before. This life may change within a moment, so
 * a night in it is lived each time.
 */
export function createBeside({ pastimes, always, along, offers, look, onlook, house, turn }: Core): (life: Life, id: string) => Beside {
  /** By what was known when the life began, which all copies of a life share. */
  const remembered = new WeakMap<Life['known'], Map<string, Stay>>();
  /** Houses as they are when the night begins, for whoever holds many habits against each other in the same one. */
  const handedOver = new WeakMap<Life['known'], Map<string, Readonly<Life>>>();

  function* stay(it: Stay, begin: () => Life, { house: place, seconds, doings = [], closely }: Plan, handed?: Handed): Generator<Tick, void> {
    const known = handed?.ready.get(handed.key);
    let left: Readonly<Life> = known ?? begin();
    const age = place?.age ?? 0;
    const from = known ? known.now - age : left.now;
    if (known) yield age;
    else if (age > 0) {
      const stops = Array.from({ length: Math.ceil(age / STRETCH) }, (_, i) => from + Math.min(age, (i + 1) * STRETCH));
      for (const life of along(left, stops, undefined, [])) {
        left = life;
        yield life.now - from;
      }
      if (handed) atHand(handed.ready, handed.key, left);
    }
    const { now } = left;
    const habits = handed?.habits ?? left.habits;
    const kept: Required<Pick<Lived, 'seen' | 'heard'>> = { seen: {}, heard: [] };
    const see = seeing(kept.seen);
    const watched: Core['along'] = function* (life, stops, witness, asked) {
      const close = closely && witness && { ...witness, signal: (at: Tick, p: string, key: string, s: unknown, ctx: Ctx, name: string) => {
        witness.signal?.(at, p, key, s, ctx, name);
        const { senses } = pastimes.get(p)!;
        const saw: Record<string, Value> = {};
        for (const k in senses) saw[k] = senses[k]!.read(s, ctx);
        kept.heard.push({ at, p, key, saw });
      } };
      for (it.life of along(life, stops, close || witness, asked)) {
        if (closely) see(it.life);
        yield it.life;
      }
    };
    // Somebody was there until now, or a house that is old would be taken for one that nobody has been in for days.
    const evening = { ...withoutPast(left), habits, nextHabit: after(habits), story: newStory(now), here: Math.max(left.here, age > 0 ? now : 0) };
    for (const night of again({ pastimes, along: watched }, evening, habits, now + seconds, undefined, doings)) {
      it.night ??= closely ? Object.assign(night, kept) : night;
      yield it.life!.now - from;
    }
  }

  /** Writes down what every sense says at each look at a life. */
  function seeing(seen: NonNullable<Lived['seen']>): (life: Life) => void {
    let open: { p: string; senses: { read: SenseSpec<unknown>['read']; all: Value[] }[] }[] = [];
    let many = 0;
    let at: ReturnType<Core['onlook']>;
    return (life) => {
      const now = Object.keys(life.pastimes).length;
      if (now > many) {
        [at, many] = [onlook(life), now];
        open = life.deal.filter((p) => life.pastimes[p]).map((p) => ({ p, senses: Object.entries(pastimes.get(p)!.senses).map(([key, { read }]) => ({ read, all: (seen[`${p}.${key}`] ??= []) })) }));
      }
      for (const { p, senses } of open) {
        const [ctx, { s }] = [at(p), life.pastimes[p]!];
        for (const { read, all } of senses) all.push(read(s, ctx));
      }
    };
  }

  return (life, id) => {
    const { finished } = life;
    const others = (list: readonly string[]) => list.filter((x) => x !== id);

    /** This life, as it is at this moment. */
    function fromHere({ habits, twists = [] }: Plan): Life {
      const rules = life.twists.filter((x) => twists.includes(x));
      const mine = habits ? settledIn(habits, life.habits, life.now) : life.habits;
      const night: Life = {
        ...withoutPast(life), deal: others(life.deal), twists: rules,
        pastimes: Object.fromEntries([...others(life.deal), ...rules, ...always].flatMap((x) => (life.pastimes[x] ? [[x, { ...life.pastimes[x] }]] : []))),
        habits: mine, nextHabit: after(mine, life.nextHabit),
      };
      // Whatever page the player is looking at, nobody looks at a night that never was.
      turn(night, '');
      return night;
    }

    /** The night of a plan as far as it is at hand, or not begun yet. */
    function found(plan: Plan): Stay {
      const begun = (begin: () => Life, theirs?: Handed) => {
        const it = { lived: 0 } as Stay;
        it.going = stay(it, begin, plan, theirs);
        return it;
      };
      const { house: place, habits = [], ...rest } = plan;
      if (!place) return begun(() => fromHere(plan));
      const mine = settledIn(habits, [], 0);
      const stays = remembered.get(life.known) ?? remembered.set(life.known, new Map()).get(life.known)!;
      const key = JSON.stringify([place, rest, mine.map((h) => [h.id, h.name, h.when, h.ifs, h.dos]), finished, id]);
      const open = (by: Habit[]) => () => ({ ...house(life, { ...place, deal: others(place.deal) }, by, plan.twists ?? []), nextHabit: after(by) });
      const until = place.until && settledIn(place.until, [], 0);
      const ready = handedOver.get(life.known) ?? handedOver.set(life.known, new Map()).get(life.known)!;
      return atHand(stays, key, stays.get(key) ?? (until ? begun(open(until), { habits: mine, ready, key: JSON.stringify([place, plan.twists, finished, id]) }) : begun(open(mine))));
    }

    function lived(plan: Plan, upTo = Infinity): Stay {
      const it = found(plan);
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
        return upTo >= (plan.house?.age ?? 0) + plan.seconds ? night : undefined;
      },
      offers(plan) {
        const end = lived(plan).life!;
        const sent = end.deal.flatMap((p) => Object.entries(pastimes.get(p)!.visits ?? {})
          .filter(([, { can }]) => end.pastimes[p] && can(end.pastimes[p].s, look(end, p))).map(([visit, { say }]) => ({ p, visit, say })));
        return [...offers(end).map((card) => ({ ...card, say: sayDo({ pastimes }, card, end.pastimes[card.p]!.s, false) })), ...sent];
      },
      variants: (plan, h) => variants(pastimes, lived(plan).life!, h),
      judge, parting,
      say(card: WhenCard | IfCard | DoCard) {
        if ('op' in card) return sayIf({ pastimes }, card, life);
        return 'args' in card ? sayDo({ pastimes }, card, life.pastimes[card.p]?.s) : sayWhen({ pastimes }, card, life);
      },
    };
  };
}
