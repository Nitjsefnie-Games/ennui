import { cardsIn, guess, habitCost, mind, cardsHeld, passes, refusal, tedium, watch } from './habits.ts';
import { mix } from './rand.ts';
import { closeStory, newStory, record } from './chronicle.ts';
import type { Args, Ctx, FirstKind, Habit, HabitDraft, Input, Life, Pastime, TaleData, Tick } from './types.ts';

export const VERSION = 3;
/** Signals answered in one moment before the game decides that habits are chasing each other. */
const KNOT = 64;
/** What a habit from a blank page costs. */
export const BLANK_COST = 10;

export interface Game {
  readonly pastimes: ReadonlyMap<string, Pastime>;
  begin(seed: number, deal?: readonly string[]): Life;
  /** The whole game. Never changes `life`. An input that is not possible changes nothing. */
  step(life: Life, input: Input): Life;
  /** What a hand can do now. */
  offers(life: Life): { p: string; key: string; args: Args }[];
  /** Reads a pastime's senses and amounts without changing anything. */
  look(life: Life, p: string): Ctx;
}

export function createGame(list: readonly Pastime[]): Game {
  const pastimes = new Map(list.map((p) => [p.id, p]));

  function run(life: Life) {
    const queue: { p: string; key: string; subject: string }[] = [];
    let actor: Habit | undefined;
    let actorCard = 0;
    let subject = '';
    let answered = 0;
    /** What has been read through `world` since the state last changed. */
    const gifts = new Map<string, unknown>();
    const unmet = new Map<string, string[]>();
    const heard = new Map<string, Map<string, string>>();
    let going = opened();

    function opened() {
      return life.deal.filter((id) => life.pastimes[id]).map((id) => ({
        id, place: life.pastimes[id]!, spec: pastimes.get(id)!,
      }));
    }

    const first = (kind: FirstKind, key: string): boolean => {
      const id = `${kind}:${key}`;
      if (id in life.firsts) return false;
      life.firsts[id] = life.now;
      life.wonder += 1;
      return true;
    };

    const contexts = new Map<string, Ctx>();
    const ctxOf = (id: string): Ctx => {
      let ctx = contexts.get(id);
      if (ctx) return ctx;
      const no = pastimes.get(id)!.no;
      const known: Partial<Record<FirstKind, Set<string>>> = {};
      /** `first` for this pastime, without building the full name of what is long known. */
      const meet = (kind: FirstKind, key: string): boolean => {
        const keys = (known[kind] ??= new Set());
        if (keys.has(key)) return false;
        keys.add(key);
        return first(kind, `${id}.${key}`);
      };
      ctx = {
        get now() { return life.now; },
        get here() { return life.here; },
        get folded() { return life.pastimes[id]!.folded; },
        get subject() { return subject; },
        get habit() { return actor?.id ?? 0; },
        roll: (salt, n) => mix(life.seed, no, life.now, salt) % n,
        signal: (key, about = '') => { queue.push({ p: id, key, subject: about }); },
        tell: (kind, w, d: TaleData = {}, about) => {
          meet('tale', kind);
          let h = actor?.id ?? 0;
          let card = actor ? actorCard : 0;
          if (!actor && about !== undefined) {
            const blamed = life.habits
              .filter((x) => x.on && x.when.p === id && x.when.key === about && x.last.at >= 0)
              .sort((a, b) => b.last.at - a.last.at)[0];
            if (blamed) [h, card] = [blamed.id, blamed.last.card];
          }
          record(life, { at: life.now, p: id, kind, d, w, h, card });
        },
        first: meet,
        world: <T>(key: string, otherwise: T): T => {
          const known = gifts.get(key);
          if (known !== undefined) return known as T;
          for (const { place, spec } of going) {
            const give = spec.gives?.[key];
            if (!give || place.s === undefined) continue;
            const gift = give(place.s);
            gifts.set(key, gift);
            return gift as T;
          }
          return otherwise;
        },
        send: (key, n) => {
          let taken = false;
          for (const { id: to, place, spec } of going) {
            const take = spec.takes?.[key];
            if (!take) continue;
            take(place.s, n, ctxOf(to));
            taken = true;
          }
          return taken;
        },
        crack: () => {
          const place = life.pastimes[id]!;
          if (place.folded) return;
          place.folded = true;
          const next = life.deal[life.deal.indexOf(id) + 1];
          if (next !== undefined && !life.pastimes[next]) open(next);
        },
      };
      contexts.set(id, ctx);
      return ctx;
    };

    function open(id: string) {
      const spec = pastimes.get(id)!;
      life.pastimes[id] = { v: spec.v, opened: life.now, folded: false, next: life.now + 1, s: undefined };
      first('pastime', id);
      going = opened();
      life.pastimes[id].s = spec.begin(ctxOf(id));
      noticeDeeds(id);
    }

    /** A deed is a new decision the first time it can be done. */
    function noticeDeeds(id: string) {
      const spec = pastimes.get(id)!;
      const s = life.pastimes[id]!.s;
      let keys = unmet.get(id);
      if (!keys) unmet.set(id, (keys = Object.keys(spec.deeds).filter((key) => !(`deed:${id}.${key}` in life.firsts))));
      for (const key of keys) {
        const deed = spec.deeds[key]!;
        if (!choices(deed.slots ?? [], s).some((args) => deed.can(s, args, ctxOf(id)))) continue;
        first('deed', `${id}.${key}`);
        unmet.delete(id);
      }
    }

    /** Meeting a signal, without building its name again each time it is heard. */
    function hear(p: string, key: string): string {
      const known = heard.get(p) ?? heard.set(p, new Map()).get(p)!;
      let name = known.get(key);
      if (name === undefined) {
        name = `${p}.${key}`;
        known.set(key, name);
        first('signal', name);
      }
      return name;
    }

    function act(id: string, key: string, args: Args): boolean | undefined {
      const place = life.pastimes[id];
      const deed = pastimes.get(id)?.deeds[key];
      if (!place || !deed) return undefined;
      const ctx = ctxOf(id);
      if (!deed.can(place.s, args, ctx)) return undefined;
      gifts.clear();
      return deed.act(place.s, args, ctx);
    }

    function answer(h: Habit) {
      h.heard += 1;
      h.last = { at: life.now, card: 0 };
      for (let i = 0; i < h.ifs.length; i++) {
        const card = h.ifs[i]!;
        const place = life.pastimes[card.p];
        const sense = pastimes.get(card.p)?.senses[card.key];
        const ok = !!place && !!sense && passes(card, sense.read(place.s, ctxOf(card.p)));
        wearDown(h, i, ok);
        if (!ok) {
          h.last.card = i + 1;
          return;
        }
      }
      actor = h;
      for (let i = 0; i < h.dos.length; i++) {
        const card = h.dos[i]!;
        actorCard = h.ifs.length + i + 1;
        const good = act(card.p, card.key, card.args) === true;
        wearDown(h, h.ifs.length + i, good);
        if (!good) h.last.card = actorCard;
      }
      actor = undefined;
      h.done += 1;
    }

    /** Lets the habits answer everything that has happened, in order. */
    function settle() {
      const touched = new Set<string>();
      for (let at = 0; at < queue.length; at++) {
        const { p, key, subject: about } = queue[at]!;
        touched.add(p);
        life.heard.unshift({ at: life.now, key: hear(p, key), subject: about });
        if (life.heard.length > 8) life.heard.pop();
        if (++answered > KNOT) {
          first('failure', 'mind.knot');
          break;
        }
        for (const h of life.habits) {
          if (!h.on || h.when.key !== key || h.when.p !== p) continue;
          subject = about;
          answer(h);
          for (const card of h.dos) touched.add(card.p);
        }
        subject = '';
      }
      queue.length = 0;
      answered = 0;
      for (const id of touched) if (life.pastimes[id]) noticeDeeds(id);
    }

    function pass(to: Tick) {
      for (;;) {
        let due = going[0]!;
        for (const other of going) if (other.place.next < due.place.next) due = other;
        const at = due.place.next;
        if (at > to) break;
        life.now = at;
        gifts.clear();
        due.place.next = at + Math.max(1, due.spec.beat(due.place.s, ctxOf(due.id)));
        if (queue.length > 0) settle();
      }
      life.now = Math.max(life.now, to);
    }

    return { first, open, act, settle, pass, noticeDeeds, ctxOf };
  }

  function step(old: Life, input: Input): Life {
    const life = copy(old);
    const r = run(life);
    switch (input.do) {
      case 'pass':
        if (input.here) life.here = Math.max(life.here, input.to);
        r.pass(input.to);
        break;
      case 'deed': {
        const spec = pastimes.get(input.p);
        const deed = spec?.deeds[input.key];
        const place = life.pastimes[input.p];
        const args = input.args ?? {};
        if (!spec || !deed || !place || !deed.can(place.s, args, r.ctxOf(input.p))) return old;
        const id = `${input.p}.${input.key}`;
        life.here = life.now;
        if (!deed.light) watch(life, spec, input.key, args, r.ctxOf(input.p), place.s);
        r.act(input.p, input.key, args);
        if (!deed.light) {
          const n = (life.tired[id] = (life.tired[id] ?? 0) + 1);
          life.ennui += tedium(n);
        }
        r.first('deed', id);
        r.settle();
        r.noticeDeeds(input.p);
        break;
      }
      case 'form': {
        const spec = pastimes.get(input.p);
        const id = `${input.p}.${input.key}`;
        const cost = habitCost(life, id);
        const draft = spec && guess(life, spec, input.key);
        if (!draft || cost > life.ennui || spec.deeds[input.key]?.handOnly) return old;
        // A superstition is the first thing to go when the mind is full.
        while (draft.ifs.length > 0 && cardsHeld(life) + cardsIn(draft) > mind(life)) draft.ifs.pop();
        if (cardsHeld(life) + cardsIn(draft) > mind(life)) return old;
        life.ennui -= cost;
        life.tired[id] = 0;
        life.watched[id] = [];
        r.first('habit', id);
        life.habits.push(settled(draft, life));
        break;
      }
      case 'write': {
        const draft = input.habit;
        const at = life.habits.findIndex((h) => h.id === draft.id);
        if (refusal(life, pastimes, draft)) return old;
        if (at < 0) {
          if (life.ennui < BLANK_COST) return old;
          life.ennui -= BLANK_COST;
          life.habits.push(settled(draft, life));
          r.first('habit', 'blank');
        } else {
          const was = life.habits[at]!;
          life.habits[at] = { ...settled(draft, life), id: was.id, on: was.on, made: was.made };
          r.first('habit', 'edited');
        }
        break;
      }
      case 'forget':
        life.habits = life.habits.filter((h) => h.id !== input.id);
        break;
      case 'rest': {
        const h = life.habits.find((x) => x.id === input.id);
        if (!h || (input.on && !h.on && cardsHeld(life) + cardsIn(h) > mind(life))) return old;
        h.on = input.on;
        break;
      }
      case 'return':
        closeStory(life);
        // A first life goes on into whatever has been written since it was last played.
        if (life.deal.every((id, i) => id === list[i]?.id)) {
          const last = life.deal.at(-1);
          life.deal = list.map((p) => p.id);
          const next = list[life.deal.indexOf(last ?? '') + 1];
          if (last && life.pastimes[last]?.folded && next && !life.pastimes[next.id]) r.open(next.id);
        }
        break;
    }
    return life;
  }

  return {
    pastimes,
    step,
    begin(seed, deal = list.map((p) => p.id)) {
      const life: Life = {
        v: VERSION, seed, now: 0, here: 0, deal: [...deal], pastimes: {}, habits: [], nextHabit: 1, firsts: {}, wonder: 0,
        ennui: 0, tired: {}, watched: {}, heard: [], story: newStory(0), past: [], lately: [],
      };
      const r = run(life);
      if (deal[0] !== undefined) r.open(deal[0]);
      r.settle();
      return life;
    },
    offers(life) {
      const r = run(life);
      return life.deal.flatMap((id) => {
        const place = life.pastimes[id];
        if (!place) return [];
        return Object.entries(pastimes.get(id)!.deeds).flatMap(([key, deed]) =>
          choices(deed.slots ?? [], place.s)
            .filter((args) => deed.can(place.s, args, r.ctxOf(id)))
            .map((args) => ({ p: id, key, args })));
      });
    },
    look: (life, p) => run(life).ctxOf(p),
  };
}

/**
 * A deep copy of plain data. Unlike `structuredClone` it shares the strings, so comparing them stays a comparison of
 * pointers, and thirty days away stay cheap.
 */
function copy<T>(value: T): T {
  if (typeof value !== 'object' || value === null) return value;
  if (Array.isArray(value)) return value.map(copy) as T;
  const twin = { ...value };
  for (const key in twin) if (typeof twin[key] === 'object') twin[key] = copy(twin[key]);
  return twin;
}

function choices(slots: NonNullable<Pastime['deeds'][string]['slots']>, s: unknown): Args[] {
  let all: Args[] = [{}];
  for (const slot of slots)
    all = all.flatMap((args) => slot.options(s, false).map((o) => ({ ...args, [slot.name]: o.value })));
  return all;
}

function settled(draft: HabitDraft, life: Life): Habit {
  return {
    id: life.nextHabit++, name: draft.name, on: true, made: life.now, when: draft.when, ifs: draft.ifs, dos: draft.dos,
    wear: [...draft.ifs, ...draft.dos].map(() => ({ n: 0, base: 0, now: 0 })),
    heard: 0, done: 0, last: { at: -1, card: 0 },
  };
}

const LEARNING = 12;

/** Remembers how a card answered when it was young, to compare with how it answers now. */
function wearDown(h: Habit, i: number, ok: boolean) {
  const w = h.wear[i]!;
  const v = ok ? 1024 : 0;
  if (w.n < LEARNING) {
    w.n += 1;
    w.base += Math.trunc((v - w.base) / w.n);
    w.now = w.base;
  } else {
    w.now += Math.trunc((v - w.now) / 16);
  }
}

/** 0 sound, 1 frayed, 2 worn through. */
export const fray = (w: { base: number; now: number }): number =>
  Math.abs(w.now - w.base) < 256 ? 0 : Math.abs(w.now - w.base) < 512 ? 1 : 2;
