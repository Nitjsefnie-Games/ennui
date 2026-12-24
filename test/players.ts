import { existsSync } from 'node:fs';
import { moments } from '../src/core/chronicle.ts';
import { BLANK_COST, fray, type Game } from '../src/core/game.ts';
import { cardsHeld, guess, habitCost, mind, refusal, roomFor } from '../src/core/habits.ts';
import { isDone, isOver } from '../src/core/lives.ts';
import { mix } from '../src/core/rand.ts';
import type { Args, DeedSpec, Habit, HabitDraft, Input, Keepsake, Life, Option, Pastime, Story, Tick } from '../src/core/types.ts';
import { variants, wordsIn, type Variant } from '../src/core/vary.ts';
import { athome } from '../src/twists/past.ts';
import type { Hint } from '../src/pastimes/hint.ts';
import { pastimes } from '../src/pastimes/index.ts';

/** The players of the boredom test. They know the contract and no pastime: what one needs to be told is in its hint. */

const DAY = 86_400;

/** A pastime by itself, which only later lives may be dealt. One that asks about lives beside its own has the first there as well: to be lived in, and not dealt. */
export const alone = (spec: Pastime): Pastime[] => [...(spec.asks ? pastimes.slice(0, 1) : []), { ...spec, later: false }];
/** Seconds a hand needs for one deed. */
const HAND = 2;
/** The longest a player looks without blinking. Nothing changes between beats, so most looks end at the next one. */
const LOOK = 20;
/** Seconds after a return in which something new to decide has to turn up. */
const SETTLING = 30;
/** A call nobody has answered for this long is forgotten. */
const STALE = 45;
/** Seconds after a deed for which a player goes on looking at where it was done. */
const STAYS = 30;
/** Seconds in one pastime after which a player leaves it to its habits, whatever they are like. */
const TRUST = 1500;

export interface Manner {
  name: string;
  /** Seconds before it bothers to answer a call. */
  patience: number;
  /** Seconds without anything new before it does what nothing called for: a crack, or a deed never tried. */
  curiosity: number;
  /** Lets every other call of a kind go by. */
  idle?: boolean;
  /** Cuts the superstition out of a habit it has just formed. */
  tidy?: boolean;
  /** Seconds between two rewrites of its habits. */
  rewrites?: number;
  /** Leaves after this many seconds, every time, for this long. */
  visit?: { stays: number; away: number };
  /** Leaves once in every pastime, when no hand has been needed there for a while, for this long. */
  leaves?: number;
}

export const MANNERS: readonly Manner[] = [
  { name: 'greedy', patience: 0, curiosity: 0, tidy: true },
  { name: 'lazy', patience: 16, curiosity: 150, idle: true },
  { name: 'tinkerer', patience: 0, curiosity: 60, rewrites: 45 },
  { name: 'twice a day', patience: 0, curiosity: 20, tidy: true, visit: { stays: 300, away: DAY / 2 - 300 } },
  { name: 'a week away', patience: 0, curiosity: 150, tidy: true, leaves: 7 * DAY },
];

export interface First {
  key: string;
  /** Seconds of attention: time away does not count, and what happened then is met on returning. */
  at: number;
  /** The newest pastime at the time. */
  p: string;
}

/** What a player keeps of a life: the habits that did most, or one of everything, or nothing at all. */
export function keeps(game: Game, manner: Manner, life: Life): Keepsake[] {
  if (manner.idle) return [];
  const all = game.keepable(life);
  const done = (k: Keepsake) => life.habits.find((h) => k.kind === 'habit' && String(h.id) === k.key)?.done ?? 0;
  const habits = all.filter((k) => k.kind === 'habit').sort((a, b) => done(b) - done(a));
  if (manner.name === 'greedy') return habits.slice(0, 3);
  const one = (kind: Keepsake['kind']) => all.filter((k) => k.kind === kind).slice(0, 1);
  return [...habits.slice(0, 1), ...one('person'), ...one('word'), ...one('law')].slice(0, 3);
}

export interface Doing {
  at: number;
  what: string;
}

export interface Return {
  at: number;
  /** The moment of the life, to find it again. */
  now: Tick;
  /** Decisions met on settling down again that were not there at any moment of the last visit. */
  news: string[];
  /** Cards, rules and places met with nobody there: something to read, which is less than something to decide. */
  met: number;
  /** Whether the Chronicle had anything to tell. */
  told: boolean;
  /** Firsts that happened with nobody there. */
  missed: number;
}

export interface Run {
  life: Life;
  attention: number;
  firsts: First[];
  doings: Doing[];
  returns: Return[];
  /** Attention at which each pastime opened and folded. */
  spans: Record<string, { from: number; to?: number }>;
  /** Deeds that were on offer and never done by hand. */
  undone: string[];
  /** The life just before each pastime folded, when its habits are as good as they got. */
  before: Record<string, Life>;
}

const hints = new Map<string, Hint<unknown>>();
for (const { id } of pastimes)
  if (existsSync(new URL(`../src/pastimes/${id}/hint.ts`, import.meta.url)))
    hints.set(id, ((await import(`../src/pastimes/${id}/hint.ts`)) as { hint: Hint<unknown> }).hint);

/** How many things went wrong in a story. */
export const wrongs = (game: Game, story: Story): number =>
  Object.entries(story.counts).reduce((n, [key, times]) => {
    const dot = key.indexOf('.');
    return n + (game.pastimes.get(key.slice(0, dot))?.tales[key.slice(dot + 1)]?.bad ? times : 0);
  }, 0);

const draftOf = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
/** What has been met, by its kind: there are a thousand things, and whoever meets one more has another list of them. */
const mets = new WeakMap<Life['firsts'], Map<string, { p: string; key: string }[]>>();
function met({ firsts }: Life, kind: string): readonly { p: string; key: string }[] {
  let kinds = mets.get(firsts);
  if (!kinds) mets.set(firsts, (kinds = new Map()));
  let all = kinds.get(kind);
  if (!all) kinds.set(kind, (all = Object.keys(firsts).flatMap((k) => {
    if (!k.startsWith(`${kind}:`)) return [];
    const dot = k.indexOf('.');
    return dot < 0 ? [] : [{ p: k.slice(kind.length + 1, dot), key: k.slice(dot + 1) }];
  })));
  return all;
}

/** What an edit is called. There are ten thousand of them, and few are ever told of. */
export const sayEdit = ({ say, draft }: Variant): string => `“${draft.name}”: ${say}`;

/** Whether two edits of a habit have the same words on the same cards, and differ only in a number or a choice: the editor allows both or neither, unless there is a gap. They come one after the other, and to ask about each takes longer than to find them. */
function alike(a: Variant, b: Variant): boolean {
  if (a.card !== b.card || a.card === 0 || a.draft.ifs.length !== b.draft.ifs.length) return false;
  const [x, y] = [a, b].map(({ card, draft: { ifs, dos } }) => (card < 0 ? ifs.at(-1) : ifs[card - 1] ?? dos[card - 1 - ifs.length])!);
  const gap = (c: NonNullable<typeof x>) => ('v' in c ? c.v === '' : Object.values(c.args).includes(''));
  return x!.p === y!.p && x!.key === y!.key && !gap(x!) && !gap(y!);
}

/** Every way to change one card of one habit that the editor would allow, of the habits of one pastime or of all. */
export function edits(game: Game, life: Life, only?: string): Variant[] {
  const held = cardsHeld(life);
  const words = wordsIn(game.pastimes, life);
  return life.habits
    .filter((h) => h.on && athome(life, h) && (only === undefined || h.when.p === only || h.dos.some((d) => d.p === only)))
    .flatMap((h) => {
      let was: { v: Variant; ok: boolean } | undefined;
      return variants(game.pastimes, life, draftOf(h), words).filter((v) => {
        was = { v, ok: was && alike(was.v, v) ? was.ok : !refusal(life, game.pastimes, v.draft, held) };
        return was.ok;
      });
    });
}

/**
 * The plainest habit for every deed of a pastime that plainly answers a signal and that no habit does yet. Deeds that
 * answer the same signal are a choice: one of them is enough.
 */
export function missing(game: Game, life: Life, p: string): HabitDraft[] {
  const deeds = game.pastimes.get(p)!.deeds;
  const chosen = new Set(life.habits.filter((h) => h.on).flatMap((h) => h.dos.filter((d) => d.p === p).map((d) => deeds[d.key]!.answers)));
  return met(life, 'deed').filter((d) => d.p === p).flatMap(({ key }) => {
    const deed = deeds[key]!;
    if (!deed.answers || deed.slots || deed.handOnly || !(`signal:${p}.${deed.answers}` in life.firsts)) return [];
    if (chosen.has(deed.answers)) return [];
    chosen.add(deed.answers);
    return [{ name: deed.say, when: { p, key: deed.answers }, ifs: [], dos: [{ p, key, args: {} }] }];
  });
}

/** Whether a deed only looks at what has been waiting. */
const shows = (deed: DeedSpec<unknown>) => !!(deed.handOnly && deed.light && deed.answers);

/** What each choice is called. There are hundreds at every step, so a name is put together once and then looked up. */
const called = new Map<string, Map<Option['value'], string>>();

/** What there was to decide on during a visit, by name, so that two visits can be compared. */
interface Visit {
  all: Set<string>;
  /** What had been met when it was last looked through, and the state of each place then: as long as both are the same there is nothing else to choose there. */
  firsts?: Life['firsts'];
  places: Map<string, unknown>;
}

/** Everything there is to decide on by now, but for some of what this visit has had already: to ask for all of it at every step takes longer than living it. */
function decisions(game: Game, life: Life, had: Visit): string[] {
  const all: string[] = [];
  const deedOf = (p: string, key: string) => game.pastimes.get(p)!.deeds[key]!;
  const forHabit = (p: string, key: string) => !!life.tired[`${p}.${key}`] && !deedOf(p, key).handOnly && habitCost(life, `${p}.${key}`, deedOf(p, key).tires) <= life.ennui;
  // The same deed done to somebody else is no other decision. Looking at what waits to be shown decides nothing. What it shows may.
  const news = (p: string, key: string) => !shows(deedOf(p, key)) && (!had.all.has(`${p}.${key}`) || (!had.all.has(`a habit of ${p}.${key}`) && forHabit(p, key)));
  for (const name of new Set(game.offers(life, news).map(({ p, key }) => `${p}.${key}`))) {
    all.push(name);
    const dot = name.indexOf('.');
    if (forHabit(name.slice(0, dot), name.slice(dot + 1))) all.push(`a habit of ${name}`);
  }
  if (had.firsts !== life.firsts) had.places.clear();
  had.firsts = life.firsts;
  const changed = new Set(Object.keys(life.pastimes).filter((p) => had.places.get(p) !== life.pastimes[p]!.s));
  for (const p of changed) had.places.set(p, life.pastimes[p]!.s);
  for (const { p, key } of met(life, 'deed').filter((d) => changed.has(d.p)))
    for (const slot of deedOf(p, key).slots ?? []) {
      const choice = `${p}.${key} with ${slot.name}=`;
      const names = called.get(choice) ?? called.set(choice, new Map()).get(choice)!;
      for (const { value } of slot.options(life.pastimes[p]!.s, true)) all.push(names.get(value) ?? names.set(value, choice + value).get(value)!);
    }
  // A card can ask for it from now on, such as whether it is somebody who has never come before.
  for (const { p, key } of met(life, 'sense').filter((d) => changed.has(d.p))) {
    const { options } = game.pastimes.get(p)!.senses[key]!;
    const choice = `${p}.${key} is `;
    const names = called.get(choice) ?? called.set(choice, new Map()).get(choice)!;
    for (const { value } of options?.(life.pastimes[p]!.s) ?? []) all.push(names.get(value) ?? names.set(value, choice + value).get(value)!);
  }
  for (const h of life.habits) h.wear.forEach((_, i) => { if (h.on && fray(h, i) > 0) all.push(`card ${i + 2} of “${h.name}” is worn`); });
  for (const tale of moments(life.story))
    if (tale.h > 0 && game.pastimes.get(tale.p)?.tales[tale.kind]?.bad && life.habits.some((h) => h.id === tale.h))
      all.push(`card ${tale.card + 1} of “${life.habits.find((h) => h.id === tale.h)!.name}” is to blame for ${tale.p}.${tale.kind}`);
  return all;
}

export interface Until {
  /** Stops once this many seconds of attention have gone by without a first. */
  gap?: number;
  /** Stops at this moment of the life. */
  now?: Tick;
  /** Goes on from here, and not from the beginning of a first life. */
  from?: Life;
}

/** Plays a life until its last pastime has folded, or until it is told to stop. */
export function play(game: Game, manner: Manner, seed: number, until: Until = {}): Run {
  let life = until.from ?? game.begin(seed);
  const run: Run = { life, attention: 0, firsts: [], doings: [], returns: [], undone: [], spans: {}, before: {} };
  let known = 0;
  let fresh = 0;
  const calls = new Map<string, { p: string; key: string; subject: string; at: Tick; over?: boolean }>();
  const done = new Set<string>();
  const used = new Map<string, number>();
  const heeded = new Map<string, number>();
  /** Deeds that only came on offer by turning away from something: they lead back. */
  let wayBack = new Set<string>();
  let turned = -Infinity;
  let rewritten = 0;
  let trial: { was: HabitDraft; wrong: number; from: Tick } | undefined;
  let arrived = 0;
  /** When a hand was last needed, and where. */
  let needed = 0;
  let page = '';
  let last: Visit = { all: new Set(), places: new Map() };
  let lastVisit = last;
  const left = new Set<string>();

  const handOnly = (p: string, key: string) => !!game.pastimes.get(p)!.deeds[key]!.handOnly && !hints.get(p)?.known?.includes(key);
  /** What only a hand can do is worked out once for each moment, and only when somebody wants to know. Of all else only what is wanted is asked for: it takes longer than living it. */
  let asked: { of: Life; all: ReturnType<Game['offers']> } | undefined;
  const waysOut = () => (asked?.of === life ? asked : (asked = { of: life, all: game.offers(life, handOnly) })).all;

  const newest = () => life.deal.findLast((id) => life.pastimes[id])!;
  const open = () => life.deal.filter((id) => life.pastimes[id]);
  const name = (d: { p: string; key: string }) => `${d.p}.${d.key}`;

  function send(input: Input, what: string): boolean {
    const was = life;
    life = game.step(life, input);
    if (life === was) return false;
    if (what) run.doings.push({ at: run.attention, what });
    for (const id of open()) {
      run.spans[id] ??= { from: run.attention };
      if (!isDone(life, id) || run.spans[id].to !== undefined) continue;
      run.spans[id].to = run.attention;
      run.before[id] = was;
    }
    look();
    return true;
  }

  /** Takes in what is new: firsts, and calls no habit has seen to. */
  function look() {
    if (life.wonder > known) {
      for (const key of Object.keys(life.firsts).slice(known)) {
        // What was met in another life is no news in this one.
        if (key in life.known) continue;
        run.firsts.push({ key, at: run.attention, p: newest() });
        // As in `gaps`, a habit made is no news to its maker, but whoever has it for the first time stays to see what it does.
        if (life.no === 1 || !key.startsWith('habit:')) fresh = run.attention;
      }
      known = life.wonder;
    }
    for (const { at, key: full, subject } of life.heard) {
      const id = `${at}|${full}|${subject}`;
      if (calls.has(id) || life.now - at > LOOK) continue;
      const dot = full.indexOf('.');
      calls.set(id, { p: full.slice(0, dot), key: full.slice(dot + 1), subject, at });
    }
    for (const [id, c] of calls) if (life.now - c.at > STALE) calls.delete(id);
  }

  const minded = (c: { p: string; key: string; at: Tick }) =>
    life.habits.some((h) => {
      const last = h.calls.at(-1);
      return h.on && h.when.p === c.p && h.when.key === c.key && !!last && last.at >= c.at && last.card === 0;
    });

  function hand(d: { p: string; key: string; args?: Args }, why: string): boolean {
    if (!send({ do: 'deed', ...d }, `${name(d)}${why}`)) return false;
    done.add(name(d));
    [needed, page] = [run.attention, d.p];
    const deed = game.pastimes.get(d.p)!.deeds[d.key]!;
    if (!deed.light && !deed.handOnly) habit(d);
    return true;
  }

  /** Never again, as soon as it can be had. */
  function habit(d: { p: string; key: string }) {
    if (habitCost(life, name(d), game.pastimes.get(d.p)!.deeds[d.key]!.tires) > life.ennui) return;
    const draft = guess(life, game.pastimes.get(d.p)!, d.key);
    if (!draft || life.habits.some((h) => JSON.stringify([h.when, h.dos]) === JSON.stringify([draft.when, draft.dos]))) return;
    if (cardsHeld(life) + roomFor(life, { ...draft, ifs: [] }) > mind(life)) return;
    if (!send({ do: 'form', ...d }, `made a habit of ${name(d)}`)) return;
    const made = life.habits.at(-1)!;
    if (manner.tidy && made.ifs.length > 0) send({ do: 'write', habit: { ...draftOf(made), ifs: [] } }, `tidied “${made.name}”`);
  }

  function answer(c: { p: string; key: string; subject: string }): boolean {
    const place = life.pastimes[c.p]!;
    const hint = hints.get(c.p);
    const why = ` on ${c.key}`;
    if (hint) {
      const d = hint.play(place.s, game.look(life, c.p), c);
      return !!d && hand({ p: c.p, ...d }, why);
    }
    const deeds = game.pastimes.get(c.p)!.deeds;
    const about = (args: Args) => c.subject !== '' && Object.values(args).includes(c.subject);
    let fit = game.offers(life, (p, key) => p === c.p && !handOnly(p, key)).filter((o) => deeds[o.key]!.answers === c.key || about(o.args));
    if (fit.some((o) => about(o.args))) fit = fit.filter((o) => about(o.args));
    if (fit.length === 0) return false;
    // Without a hint it tries everything in turn.
    const way = (o: { key: string; args: Args }) => `${o.key} ${Object.values(o.args).filter((v) => v !== c.subject)}`;
    const least = Math.min(...fit.map((o) => used.get(way(o)) ?? 0));
    const equal = fit.filter((o) => (used.get(way(o)) ?? 0) === least);
    const pick = equal[mix(seed, life.now) % equal.length]!;
    used.set(way(pick), least + 1);
    return hand(pick, why);
  }

  /** One thing done by hand, if anything is worth doing. */
  function act(): boolean {
    // Whoever comes back looks at what has been waiting, however little else they mean to do.
    const lately = run.returns.at(-1);
    const waiting = lately && run.attention - lately.at <= SETTLING && waysOut().find((o) => shows(game.pastimes.get(o.p)!.deeds[o.key]!));
    if (waiting) return hand(waiting, ', on coming back');
    for (const c of calls.values()) {
      if (c.over || life.now - c.at < manner.patience) continue;
      c.over = true;
      if (minded(c)) continue;
      if (manner.idle) {
        const n = (heeded.get(name(c)) ?? 0) + 1;
        heeded.set(name(c), n);
        if (n % 2 === 1) continue;
      }
      if (answer(c)) return true;
      // It cannot be answered from here.
      const back = wayBack.size > 0 && waysOut().find((o) => o.p === c.p && wayBack.has(name(o)));
      if (back) {
        turned = run.attention;
        wayBack = new Set();
        c.over = false;
        return hand(back, ` on ${c.key}`);
      }
    }
    if (run.attention - fresh < manner.curiosity) return false;
    for (const id of open()) {
      const d = hints.get(id)?.play(life.pastimes[id]!.s, game.look(life, id));
      if (d && hand({ p: id, ...d }, '')) return true;
    }
    const ways = waysOut();
    // Whoever is curious does first what they have never done: with two things to say yes and no to they would do nothing else for an hour.
    const on = ways.filter((o) => !wayBack.has(name(o)));
    const way = on.find((o) => !done.has(name(o))) ?? on[0];
    if (way && run.attention - turned > 20) {
      const was = new Set(ways.map(name));
      if (hand(way, ', curious')) {
        wayBack = new Set(waysOut().map(name).filter((n) => !was.has(n)));
        return true;
      }
    }
    const [untried] = game.offers(life, (p, key) => !done.has(`${p}.${key}`) && !wayBack.has(`${p}.${key}`) && !handOnly(p, key)
      && run.attention - (run.firsts.find((f) => f.key === `deed:${p}.${key}`)?.at ?? 0) > 60);
    return !!untried && hand(untried, ', never tried');
  }

  /** One card changed for no better reason than to see. Put back when more went wrong after it than before. */
  function rewrite() {
    const wrong = wrongs(game, life.story);
    if (trial && wrong - trial.wrong > (trial.wrong * (life.now - trial.from)) / Math.max(1, trial.from - life.story.from))
      send({ do: 'write', habit: trial.was }, `put “${trial.was.name}” back`);
    trial = undefined;
    const signals = met(life, 'signal').filter((x) => life.pastimes[x.p]);
    // As in the editor: a word that was kept from another life can be known before there is anything to choose for it.
    const deeds = met(life, 'deed').filter(({ p, key }) => {
      const { handOnly, slots = [] } = life.pastimes[p] ? game.pastimes.get(p)!.deeds[key]! : { handOnly: true };
      return !handOnly && slots.every((slot) => slot.options(life.pastimes[p]!.s, true).length > 0);
    });
    if (life.ennui >= BLANK_COST && mix(seed, life.now, 1) % 3 === 0) {
      const when = signals[mix(seed, life.now, 2) % signals.length]!;
      const own = deeds.filter((d) => d.p === when.p);
      const to = own[mix(seed, life.now, 3) % Math.max(1, own.length)];
      if (to) {
        const args = Object.fromEntries((game.pastimes.get(to.p)!.deeds[to.key]!.slots ?? []).map((slot, i) => {
          const options = slot.options(life.pastimes[to.p]!.s, true);
          return [slot.name, options[mix(seed, life.now, 4 + i) % options.length]!.value];
        }));
        if (send({ do: 'write', habit: { name: 'A new habit', when, ifs: [], dos: [{ ...to, args }] } }, 'wrote a habit from nothing')) return;
      }
    }
    const all = edits(game, life);
    const pick = all[mix(seed, life.now) % Math.max(1, all.length)];
    if (!pick) return;
    const was = life.habits.find((h) => h.id === pick.draft.id);
    if (was) trial = { was: draftOf(was), wrong, from: life.now };
    send({ do: 'write', habit: pick.draft }, `rewrote ${sayEdit(pick)}`);
  }

  function leave(away: number) {
    const before = known;
    life = game.step(life, { do: 'leave' });
    send({ do: 'pass', to: life.now + away }, 'left and came back');
    run.returns.push({
      at: run.attention, now: life.now, news: [], told: moments(life.story).length > 0, missed: known - before,
      met: Object.keys(life.firsts).slice(before).filter((k) => /^(signal|sense|rule|place):/.test(k)).length,
    });
    lastVisit = last;
    last = { all: new Set(), places: new Map() };
    arrived = run.attention;
    trial = undefined;
    weigh();
  }

  /** Takes in what there is to decide, and what of it was not there on the last visit. */
  function weigh() {
    const back = run.returns.at(-1);
    for (const d of decisions(game, life, last)) {
      if (back && run.attention - back.at <= SETTLING && !last.all.has(d) && !lastVisit.all.has(d)) back.news.push(d);
      last.all.add(d);
    }
  }

  const trusted = (p: string) => run.attention - needed > 60 && life.habits.filter((h) => h.dos.some((d) => d.p === p)).length >= 2;

  look();
  run.spans[newest()] = { from: 0 };
  const over = () => until.now === undefined && isOver(life);
  while (!over()) {
    if (run.attention - fresh >= (until.gap ?? Infinity) || life.now >= (until.now ?? Infinity)) break;
    const acted = act();
    if (manner.visit || manner.leaves) weigh();
    if (!acted && manner.rewrites && run.attention - rewritten >= manner.rewrites && life.habits.length > 0) {
      rewritten = run.attention;
      rewrite();
    }
    const here = newest();
    // Nobody comes back to a life that has just been finished.
    if (over()) break;
    if (manner.visit && run.attention - arrived >= manner.visit.stays) leave(manner.visit.away);
    else if (manner.leaves && !left.has(here) && (trusted(here) || run.attention - run.spans[here]!.from > TRUST)) {
      left.add(here);
      leave(manner.leaves);
    }
    const next = Math.min(...open().map((id) => life.pastimes[id]!.next));
    const to = Math.min(until.now ?? Infinity, acted ? life.now + HAND : Math.max(life.now + HAND, Math.min(next, life.now + LOOK)));
    run.attention += to - life.now;
    send({ do: 'pass', to, here: true, at: run.attention - needed <= STAYS && life.pastimes[page] ? page : newest() }, '');
  }
  run.life = life;
  run.undone = met(life, 'deed').filter((d) => !done.has(name(d)) && !game.pastimes.get(d.p)!.deeds[d.key]!.handOnly).map(name);
  return run;
}
