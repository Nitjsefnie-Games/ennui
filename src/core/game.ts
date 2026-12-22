import { cardsIn, guess, habitCost, livedWith, mind, cardsHeld, NATURAL, natureCost, passes, refusal, tedium, watch } from './habits.ts';
import { mix } from './rand.ts';
import { closeStory, newStory, record } from './chronicle.ts';
import type { Args, Call, Ctx, DoCard, FirstKind, Habit, HabitDraft, Input, Life, Pastime, Tale, TaleData, Tick, Wear } from './types.ts';

export const VERSION = 4;
/** Signals answered in one moment before the game decides that habits are chasing each other. */
const KNOT = 64;
/** What a habit from a blank page costs. */
export const BLANK_COST = 10;

/** How often something comes up in one story before it cannot be overheard. */
export const NAGGING = 3;
/** How many of the last times it was called a habit remembers. */
const CALLS = 5;
/** Once nobody has been there for this long, everything goes this many times slower: a month away stays short to live. */
const DESERTED = 3 * 86_400;
const SLOWER = 4;

/** Watches a life being lived without having any part in it. */
export interface Witness {
  /** `did` are the deeds that could be done, whether or not they did any good. */
  call(h: Habit, call: Call, did: readonly DoCard[]): void;
  tale(t: Tale): void;
}

export interface Game {
  readonly pastimes: ReadonlyMap<string, Pastime>;
  begin(seed: number, deal?: readonly string[]): Life;
  /** The whole game. Never changes `life`. An input that is not possible changes nothing. */
  step(life: Life, input: Input, witness?: Witness): Life;
  /**
   * Time passing, with a stop at each of these moments, as cheap as one pass. It is the same life each time and goes on
   * changing: whoever wants to keep something of it copies it.
   */
  along(life: Life, stops: Iterable<Tick>, witness?: Witness): Generator<Readonly<Life>, void>;
  /** What a hand can do now. */
  offers(life: Life): { p: string; key: string; args: Args }[];
  /** Reads a pastime's senses and amounts without changing anything. */
  look(life: Life, p: string): Ctx;
}

export function createGame(list: readonly Pastime[]): Game {
  const pastimes = new Map(list.map((p) => [p.id, p]));
  const firstDeal = list.filter((p) => !p.later).map((p) => p.id);

  function run(life: Life, witness?: Witness) {
    const queue: { p: string; key: string; subject: string }[] = [];
    let actor: Habit | undefined;
    let actorCard = 0;
    let subject = '';
    let answered = 0;
    /** What has been read through `world` since the state last changed. */
    const gifts = new Map<string, unknown>();
    const unmet = new Map<string, string[]>();
    const heard = new Map<string, Map<string, string>>();

    function opened() {
      return life.deal.filter((id) => life.pastimes[id]).map((id) => ({
        id, place: life.pastimes[id]!, spec: pastimes.get(id)!, ctx: ctxOf(id),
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
        get written() { return life.habits.reduce((at, h) => Math.max(at, h.made), -1); },
        get folded() { return life.pastimes[id]!.folded; },
        again: 0,
        before: [],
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
              .filter((x) => x.on && x.when.p === id && x.when.key === about && x.calls.length > 0)
              .sort((a, b) => b.calls.at(-1)!.at - a.calls.at(-1)!.at)[0];
            if (blamed) [h, card] = [blamed.id, blamed.calls.at(-1)!.card];
          }
          const tale = { at: life.now, p: id, kind, d, w, h, card };
          witness?.tale(tale);
          record(life, tale, pastimes.get(id)!.tales[kind]?.bad);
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
    let going = opened();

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
      const call: Call = { at: life.now, card: 0 };
      if (h.calls.length >= CALLS) h.calls.shift();
      h.calls.push(call);
      const did = carryOut(h, call);
      witness?.call(h, call, did);
      return did.length > 0;
    }

    /** Returns the deeds that could be done. */
    function carryOut(h: Habit, call: Call): DoCard[] {
      const did: DoCard[] = [];
      for (let i = 0; i < h.ifs.length; i++) {
        const card = h.ifs[i]!;
        const place = life.pastimes[card.p];
        const sense = pastimes.get(card.p)?.senses[card.key];
        const saw = place && sense?.read(place.s, ctxOf(card.p));
        const ok = saw !== undefined && passes(card, saw);
        wearDown(h, i, ok);
        if (!ok) {
          call.card = i + 1;
          if (saw !== undefined) call.saw = saw;
          return did;
        }
      }
      actor = h;
      for (let i = 0; i < h.dos.length; i++) {
        const card = h.dos[i]!;
        actorCard = h.ifs.length + i + 1;
        const done = act(card.p, card.key, card.args);
        if (done !== undefined) did.push(card);
        const good = done === true;
        wearDown(h, h.ifs.length + i, good);
        if (!good) call.card = actorCard;
      }
      actor = undefined;
      if (did.length > 0) h.done += 1;
      return did;
    }

    /** Lets the habits answer everything that has happened, in order. */
    function settle() {
      const touched = new Set<string>();
      for (let at = 0; at < queue.length; at++) {
        const { p, key, subject: about } = queue[at]!;
        touched.add(p);
        const name = hear(p, key);
        life.heard.unshift({ at: life.now, key: name, subject: about });
        if (life.heard.length > 8) life.heard.pop();
        if (++answered > KNOT) {
          first('failure', 'mind.knot');
          break;
        }
        let answers = false;
        for (const h of life.habits) {
          if (!h.on || h.when.key !== key || h.when.p !== p) continue;
          subject = about;
          answers = answer(h) || answers;
          for (const card of h.dos) touched.add(card.p);
        }
        subject = '';
        if (!answers) life.story.unanswered[name] = (life.story.unanswered[name] ?? 0) + 1;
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
        if (gifts.size > 0) gifts.clear();
        const beat = Math.max(1, due.spec.beat(due.place.s, due.ctx));
        due.place.next = at + (at - life.here > DESERTED ? SLOWER * beat : beat);
        if (queue.length > 0) settle();
      }
      life.now = Math.max(life.now, to);
    }

    return { first, open, act, settle, pass, noticeDeeds, ctxOf };
  }

  function step(old: Life, input: Input, witness?: Witness): Life {
    const life = copy(old);
    const r = run(life, witness);
    switch (input.do) {
      case 'pass':
        if (input.here) {
          wake(life);
          life.here = Math.max(life.here, input.to);
        }
        r.pass(input.to);
        break;
      case 'deed': {
        const spec = pastimes.get(input.p);
        const deed = spec?.deeds[input.key];
        const place = life.pastimes[input.p];
        const args = input.args ?? {};
        if (!spec || !deed || !place || !deed.can(place.s, args, r.ctxOf(input.p))) return old;
        const id = `${input.p}.${input.key}`;
        wake(life);
        life.here = life.now;
        const tires = !deed.light && watch(life, spec, input.key, args, r.ctxOf(input.p), place.s);
        r.act(input.p, input.key, args);
        if (tires) {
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
        const cost = habitCost(life, id, spec?.deeds[input.key]?.tires);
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
          life.habits[at] = { ...settled(draft, life), id: was.id, on: was.on };
          r.first('habit', 'edited');
        }
        break;
      }
      case 'forget':
        life.habits = life.habits.filter((h) => h.id !== input.id);
        break;
      case 'rest': {
        const h = life.habits.find((x) => x.id === input.id);
        if (!h || h.nature || (input.on && !h.on && cardsHeld(life) + cardsIn(h) > mind(life))) return old;
        h.on = input.on;
        break;
      }
      case 'nature': {
        const h = life.habits.find((x) => x.id === input.id);
        if (!h || !h.on || input.on === !!h.nature) return old;
        if (input.on) {
          const cost = natureCost(life);
          if (h.done < NATURAL || life.ennui < cost) return old;
          life.ennui -= cost;
          h.nature = true;
          r.first('rule', 'mind.nature');
        } else {
          delete h.nature;
          // There may be no room for it any more.
          h.on = cardsHeld(life) <= mind(life);
        }
        break;
      }
      case 'lookBack':
        r.first('rule', 'mind.again');
        if (input.unanswered && life.looked !== livedWith(life.habits)) {
          life.looked = livedWith(life.habits);
          nag(life, input.unanswered);
        }
        break;
      case 'leave':
        closeStory(life);
        break;
      case 'return':
        wake(life);
        if (life.here <= life.story.from) nag(life, life.story.unanswered);
        life.here = life.now;
        closeStory(life);
        // A first life goes on into whatever has been written since it was last played.
        if (life.deal.every((id) => firstDeal.includes(id) || life.pastimes[id])) {
          const last = life.deal.findLast((id) => life.pastimes[id]);
          life.deal = list.map((p) => p.id).filter((id) => firstDeal.includes(id) || life.pastimes[id]);
          const next = life.deal.find((id) => !life.pastimes[id]);
          if (last && life.pastimes[last]!.folded && next) r.open(next);
        }
        break;
    }
    return life;
  }

  return {
    pastimes,
    step,
    begin(seed, deal = firstDeal) {
      const life: Life = {
        v: VERSION, seed, now: 0, here: 0, deal: [...deal], pastimes: {}, habits: [], nextHabit: 1, firsts: {}, wonder: 0,
        ennui: 0, tired: {}, watched: {}, heard: [], story: newStory(0), past: [], looked: '', lately: [],
      };
      const r = run(life);
      if (deal[0] !== undefined) r.open(deal[0]);
      r.settle();
      return life;
    },
    *along(old, stops, witness) {
      const life = copy(old);
      const { pass } = run(life, witness);
      for (const stop of stops) {
        pass(stop);
        yield life;
      }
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

/** Whoever comes back after long does not sit through the rest of a slow beat. */
function wake(life: Life) {
  if (life.now - life.here <= DESERTED) return;
  for (const place of Object.values(life.pastimes)) place.next = Math.min(place.next, life.now + 1);
}

function choices(slots: NonNullable<Pastime['deeds'][string]['slots']>, s: unknown): Args[] {
  let all: Args[] = [{}];
  for (const slot of slots)
    all = all.flatMap((args) => slot.options(s, false).map((o) => ({ ...args, [slot.name]: o.value })));
  return all;
}

/** Whatever kept coming up with nobody to answer it is tiresome enough to write a habit about. */
function nag(life: Life, unanswered: Readonly<Record<string, number>>) {
  if (Object.values(unanswered).some((n) => n >= NAGGING)) life.ennui = Math.max(life.ennui, BLANK_COST);
}

const settled = (draft: HabitDraft, life: Life): Habit => fresh(draft, life.nextHabit++, life.now);

/** A habit as it is before anything has called it. */
export function fresh(draft: HabitDraft, id: number, made: Tick): Habit {
  return {
    id, name: draft.name, on: true, made, when: draft.when, ifs: draft.ifs, dos: draft.dos,
    wear: [...draft.ifs, ...draft.dos].map(() => ({ n: 0, base: 0, now: 0 })),
    heard: 0, done: 0, calls: [],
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

/** What a card that has been asked often has answered every single time, if it has only ever had one answer. */
export const always = (w: Wear): boolean | undefined =>
  w.n < LEARNING ? undefined : w.now === 1024 ? true : w.now === 0 ? false : undefined;

/** 0 sound, 1 frayed, 2 worn through. A deed that comes to more than it used to is not worn. */
export function fray({ ifs, wear }: Pick<Habit, 'ifs' | 'wear'>, i: number): number {
  const w = wear[i]!;
  const off = i < ifs.length ? Math.abs(w.now - w.base) : w.base - w.now;
  return off < 256 ? 0 : off < 512 ? 1 : 2;
}
