import { lastNight, LONG } from '../core/evening.ts';
import { countDeed, isMet, judgeNight, lookAt, newTally, placesIn, type Came, type Tally } from '../core/tasks.ts';
import { cardsIn, fresh, placeOf, refusal, written } from '../core/habits.ts';
import type { Ctx, Habit, HabitDraft, Life, Need, Pastime, Room, Story, TaleData, TaskSpec, Tick } from '../core/types.ts';

/** A night that somebody has asked for, by the pastime it belongs to and its name there. */
export interface Asked {
  p: string;
  key: string;
  d: TaleData;
  at: Tick;
  /** The player has said that they will see to it. */
  taken?: true;
  /** How many nights have gone by without it. */
  nights: number;
}
/** What became of one in the last night. */
export interface Outcome {
  task: Asked;
  came: readonly Came[];
  ok: boolean;
  /** When that night ended. */
  to: Tick;
  /** What was left for it, if there was anything left to be had. */
  gift?: Gift;
  /** How much ennui there was in it. */
  ennui?: number;
  /** What it took: how many habits had a hand in it, with how many cards, and whether none of them had been there, as it is, before somebody asked. */
  took?: { habits: number; cards: number; anew: boolean };
}
/** What somebody has only thought of for it: habits that are nobody's yet, and those that there are but had better not be, by their numbers. A draft with a number is the habit of that number in other words, and stands in its place. */
export interface Slate {
  drafts: HabitDraft[];
  struck: number[];
  /** With all of this every night that was tried was what is wanted, so it is lent for the night that comes. */
  lent?: true;
}
/** Nights that somebody asks for, and what is left by those who had theirs: words for habits that belong to no place. */
export interface Tasks {
  now: Asked | null;
  /** How often each has been had, by `pastime.key`. */
  done: Record<string, number>;
  /** The player would rather not, and nobody asks again before they do. */
  shut: boolean;
  /** Seconds of company until somebody asks, and up to when that has been counted. */
  wait: number;
  at: Tick;
  tally: Tally | null;
  /** The one before, for the moment in which somebody comes back. */
  was: Tally | null;
  last: Outcome | null;
  slate: Slate;
  /** What had been lent for the last night, if that was what somebody wanted: until there has been another it can still be kept. */
  loan: HabitDraft[];
  /** The slate with which the last night was had that took one: the next one mostly goes on from there. A save from before it was kept has at most what is on loan. */
  again?: Slate;
  /** For as long as nobody is there: the numbers of the habits that are lent, and of those that rest for it. */
  out: { lent: number[]; rest: number[] } | null;
  /** Up to the end of which night all of this has been judged. */
  judged: Tick;
  gifts: Gift[];
  /** Marks on the door frame. */
  marks: number;
  /** When the egg timer rings, or 0 while it stands still, and what whoever turned it had been called about. */
  egg: Tick;
  about: string;
}

export const TASKS = 'tasks';
/** What is left, in this order: each is a word or two for habits that nobody has otherwise. */
export const GIFTS = ['chalk', 'egg'] as const;
export type Gift = (typeof GIFTS)[number];

const MINUTE = 60;
/** Habits that there have to be before anybody asks: with fewer nobody could bring a night about. */
const ENOUGH = 5;
/** Seconds of company before somebody asks for the first time once there are so many, after a night that they had, and before somebody else does when one was given back. */
const [FIRST, NEXT, OTHER] = [3 * MINUTE, 6 * MINUTE, MINUTE];
/** So much ennui is in having brought about what somebody had asked for. */
export const PAYS = 15;
/** More marks than this nobody can count at a glance. */
const FULL = 40;
/** For how long the egg timer can be turned. */
const TURNS: Readonly<Record<string, string>> = { 300: 'for five minutes', 1200: 'for twenty minutes', 3600: 'for an hour', 10800: 'for three hours' };

export const tasksOf = (life: Pick<Life, 'pastimes'>): Tasks | undefined => life.pastimes[TASKS]?.s as Tasks | undefined;
type Places = ReadonlyMap<string, Pick<Pastime, 'tasks'>>;
export const specOf = (pastimes: Places, { p, key }: Pick<Asked, 'p' | 'key'>): TaskSpec | undefined => pastimes.get(p)?.tasks?.[key];
export const needsOf = (pastimes: Places, x: Asked): readonly Need[] => specOf(pastimes, x)?.needs(x.d) ?? [];
/** Whether a habit has plainly to do with that: it does something in one of the places that it is about, or with what they have left. What is made elsewhere can matter for it as well, and nobody can tell. */
export const isFor = (needs: readonly Need[], x: Pick<Habit, 'when' | 'dos'>): boolean => {
  const places = [TASKS, ...placesIn(needs)];
  return [placeOf(x), ...x.dos.map((d) => d.p)].some((p) => places.includes(p));
};

/** What there is in a place of the nights that have been had. */
export const staysIn = (life: Pick<Life, 'pastimes'>, pastimes: Places, place: string): string[] =>
  Object.entries(tasksOf(life)?.done ?? {}).flatMap(([name, times]) => {
    const dot = name.indexOf('.');
    const stay = specOf(pastimes, { p: name.slice(0, dot), key: name.slice(dot + 1) })?.stays?.(times);
    return stay?.p === place ? [stay.say] : [];
  });

/** What a story came to, by what was counted while it went on. Nothing where nobody was there to count. */
function cameOf(s: Tasks, pastimes: Places, story: Story): Came[] | undefined {
  const tally = [s.tally, s.was].find((x) => x?.from === story.from);
  return s.now && tally && tally.looks > 0 ? judgeNight(needsOf(pastimes, s.now), story, tally) : undefined;
}
/** What the night that is just being lived has come to so far, for whoever tries one. */
export function soFar(life: Life, pastimes: Places): Came[] | undefined {
  const s = tasksOf(life);
  return s && cameOf(s, pastimes, life.story);
}

/** Habits on the slate have numbers of their own while they are tried, which nobody else is going to have. */
export const SLATE = 1_000_000;
/** Those that rest for the slate: whatever is struck out, and whatever stands there in other words. */
const restsFor = ({ drafts, struck }: Slate): number[] => [...struck, ...drafts.flatMap((x) => (x.id !== undefined && !struck.includes(x.id) ? [x.id] : []))];
/** The habits there are with all that is on the slate, as they stand when it is lent: each is written after the one before it, or after the one whose place it takes, and needs no room. */
export function withSlate(habits: readonly Habit[], slate: Slate, now: Tick): Habit[] {
  const rest = restsFor(slate);
  return slate.drafts.reduce<Habit[]>((all, x, i) => {
    const [h, at] = [{ ...fresh(x, SLATE + i, now), nature: true as const }, all.findIndex((y) => y.id === x.id)];
    return at < 0 ? written(all, h) : all.toSpliced(at + 1, 0, h);
  }, habits.map((h) => (rest.includes(h.id) ? { ...h, on: false } : h)));
}
/** What was lent for the night that began with this life, and the habits that there would have been without that. What stood in the place of one's own says whose that was, and that one is not among those that were struck out. Nothing where nothing was lent. */
export function loanOf(left: Life | undefined): (Slate & { own: Habit[] }) | undefined {
  const s = left && tasksOf(left);
  const out = s?.out;
  if (!left || !out || out.lent.length + out.rest.length === 0) return undefined;
  return { drafts: s.slate.drafts, struck: out.rest.filter((id) => !s.slate.drafts.some((x) => x.id === id)), own: left.habits.filter((h) => !out.lent.includes(h.id)).map((h) => (out.rest.includes(h.id) ? { ...h, on: true } : h)) };
}
/** Whether a habit with this number was only lent for the night that began with this life. */
export const wasLent = (left: Pick<Life, 'pastimes'> | undefined, id: number | undefined): boolean => id !== undefined && !!left && !!tasksOf(left)?.out?.lent.includes(id);

/** Each story is counted by itself. */
function counting(s: Tasks, ctx: Ctx): Tally | null {
  const { life, pastimes } = ctx.mind!;
  if (!s.now) return null;
  const { from } = life.story;
  const needs = needsOf(pastimes, s.now);
  // What was asked for in an older save may be asked for in other words by now, and then what is on the slate has not been tried on them.
  const same = s.tally?.n.length === needs.length;
  if (s.tally && !same) {
    const { lent: _, ...slate } = s.slate;
    s.slate = slate;
  }
  if (same && s.tally!.from === from) return s.tally!;
  s.was = s.tally;
  return (s.tally = newTally(from, needs));
}

/** Whoever asks next: somebody who has not had theirs before anybody who has, then those of a place that has opened since the last one was had, then those of the first places, and never the same twice running where there is another. */
function next(s: Tasks, ctx: Ctx): Asked | undefined {
  const { life, pastimes, look } = ctx.mind!;
  const all = life.deal.flatMap((p) => Object.entries((life.pastimes[p] && pastimes.get(p)?.tasks) ?? {}).flatMap(([key, spec]) => {
    const done = s.done[`${p}.${key}`] ?? 0;
    const d = spec.asks(life.pastimes[p]!.s, done, look(p));
    const again = s.last?.task.p === p && s.last.task.key === key;
    const fresh = !!s.last?.ok && life.pastimes[p]!.opened > s.last.to;
    return d ? [{ p, key, d, order: done * 3 + (again ? 2 : 0) - (fresh ? 1 : 0) }] : [];
  }));
  const first = all.reduce<(typeof all)[number] | undefined>((a, b) => (a && a.order <= b.order ? a : b), undefined);
  return first && { p: first.p, key: first.key, d: first.d, at: ctx.now, nights: 0 };
}
/** Somebody asks, once there has been company for long enough. */
function asks(s: Tasks, ctx: Ctx) {
  const passed = ctx.now - s.at;
  if (s.now || s.shut || ctx.habits.filter((h) => h.on).length < ENOUGH) return;
  s.wait -= Math.min(MINUTE, passed);
  if (s.wait > 0) return;
  const task = next(s, ctx);
  if (!task) return;
  s.now = task;
  ctx.first('rule', `${task.p}.${task.key}`);
  ctx.tell('asks', 9, { what: specOf(ctx.mind!.pastimes, task)!.called(task.d) });
}

/** The night that has just ended, if nobody has said yet what it came to. Nobody gets a night for a walk round the house, whatever else goes by for one in a young life. */
const unjudged = (s: Tasks, life: Life): Story | undefined => {
  const night = lastNight(life);
  return night && night.to > s.judged && night.to - night.from >= LONG ? night : undefined;
};
/** What the last night came to. Of one that began before anybody had asked for it nothing is known. */
function judge(s: Tasks, ctx: Ctx): void {
  const { life, pastimes } = ctx.mind!;
  const night = unjudged(s, life);
  if (!night) return;
  s.judged = night.to;
  // It was for one night, and has to be tried again for another.
  const { lent, ...slate } = s.slate;
  s.slate = slate;
  s.loan = [];
  const came = s.now && s.now.at <= night.from ? cameOf(s, pastimes, night) : undefined;
  if (!came || !s.now) return;
  const ok = isMet(came);
  const hands = [s.tally, s.was].find((x) => x?.from === night.from)!.hands.flatMap((id) => life.habits.find((h) => h.id === id) ?? []);
  const { at } = s.now;
  s.now.nights += 1;
  s.last = { task: { ...s.now }, came, ok, to: night.to, took: { habits: hands.length, cards: hands.reduce((n, h) => n + cardsIn(h), 0), anew: hands.every((h) => h.made >= at || s.out?.lent.includes(h.id)) } };
  if (!ok) return;
  const name = `${s.now.p}.${s.now.key}`;
  s.done[name] = (s.done[name] ?? 0) + 1;
  life.ennui += s.last.ennui = PAYS;
  const gift = GIFTS.find((x) => !s.gifts.includes(x));
  if (gift) {
    s.gifts.push(gift);
    s.last.gift = gift;
  }
  if (lent) s.again = slate;
  if (lent && slate.drafts.length > 0) s.loan = slate.drafts;
  Object.assign(s, { now: null, tally: null, was: null, wait: NEXT, slate: CLEAN() });
  meet(s, ctx);
  ctx.tell('had', 9, { what: specOf(pastimes, s.last.task)!.called(s.last.task.d) });
  if (gift) ctx.tell(gift, 12);
}

const WORDS: Readonly<Record<Gift, { signals: readonly string[]; senses: readonly string[]; deeds: readonly string[] }>> = {
  chalk: { signals: [], senses: ['marks'], deeds: ['mark', 'wipe'] },
  egg: { signals: ['rings'], senses: ['egg'], deeds: ['turn'] },
};
/** The words that there are for what has been left. */
function meet(s: Tasks, ctx: Ctx) {
  for (const gift of s.gifts) {
    for (const key of WORDS[gift].signals) ctx.first('signal', key);
    for (const key of WORDS[gift].senses) ctx.first('sense', key);
    for (const key of WORDS[gift].deeds) ctx.first('deed', key);
  }
}
const [chalk, egg] = GIFTS.map((x) => (s: Tasks) => s.gifts.includes(x)) as [(s: Tasks) => boolean, (s: Tasks) => boolean];

const CLEAN = (): Slate => ({ drafts: [], struck: [] });
/** So many can be thought of at a time. */
export const MOST = 8;
function read(text: string | undefined): HabitDraft | undefined {
  try { return JSON.parse(text ?? '') as HabitDraft; } catch { return undefined; }
}
/** Whether all of its words have been met, and nothing on it is missing. How much there is in the mind already is no matter. One that is to stand in the place of a habit needs one that can be changed, and that nothing else on the slate (`others`) stands for. */
function isPlain(draft: HabitDraft | undefined, others: readonly HabitDraft[], ctx: Ctx): boolean {
  const { life, pastimes } = ctx.mind!;
  return !!draft && (draft.id === undefined || (life.habits.some((h) => h.id === draft.id && !h.nature) && !others.some((x) => x.id === draft.id))) && Array.isArray(draft.ifs) && Array.isArray(draft.dos) && !!draft.when && refusal(life, pastimes, draft, 0) === undefined;
}

/** What could go on an empty slate from the last night that was had: whatever is nobody's by now, and whoever was struck out and is still there. */
export function lastSlate(s: Tasks, habits: readonly Habit[]): Slate | undefined {
  const { drafts, struck } = s.again ?? { drafts: s.loan, struck: [] };
  // It is asked for at every look at what can be done, and most of the time there is none.
  if (!s.now || s.slate.drafts.length + s.slate.struck.length > 0 || drafts.length + struck.length === 0) return undefined;
  const same = ({ when, ifs, dos }: HabitDraft) => JSON.stringify([when, ifs, dos]);
  const mine = new Set(habits.filter((h) => h.on).map(same));
  // Whoever has gone since, or cannot be changed any more, has nobody in their place.
  const placed = ({ id, ...x }: HabitDraft): HabitDraft => (id !== undefined && habits.some((h) => h.id === id && h.on && !h.nature) ? { ...x, id } : x);
  const left = { drafts: drafts.filter((x) => !mine.has(same(x))).map(placed), struck: struck.filter((id) => habits.some((h) => h.id === id && h.on && !h.nature)) };
  return left.drafts.length + left.struck.length > 0 ? left : undefined;
}

const EMPTY: Omit<Tasks, 'at' | 'slate' | 'loan'> = { now: null, done: {}, shut: false, wait: FIRST, tally: null, was: null, last: null, judged: 0, out: null, gifts: [], marks: 0, egg: 0, about: '' };

export const tasks: Room<Tasks> = {
  id: TASKS, no: -96, name: 'Asked for', v: 1, always: true, found: () => true,
  rule: 'Now and then somebody asks for a night.',

  begin: (ctx) => ({ ...EMPTY, done: {}, gifts: [], loan: [], slate: CLEAN(), at: ctx.now, judged: ctx.now }),
  /** What has been left goes along, and who has had what. */
  goesOn: ({ done, shut, gifts }) => ({ ...EMPTY, done, shut, gifts, loan: [], slate: CLEAN(), at: 0 }),

  /** What is lent takes no room in the mind, costs nothing, and is there only while nobody is. */
  leaves(s, ctx) {
    const mind = ctx.mind!;
    if (!s.now || !s.slate.lent || s.out) return;
    // Whoever waits calls once more after a habit has just been written, and all of them would call at once as somebody leaves. What is lent is there as if it had been for as long as the last of the others, as it was on the nights that were tried.
    const made = mind.life.habits.reduce((at, h) => Math.max(at, h.made), 0);
    const lent = s.slate.drafts.map((x) => { const h = mind.write(x, x.id); Object.assign(h, { nature: true, made }); return h.id; });
    const rest = restsFor(s.slate).filter((id) => mind.life.habits.some((h) => h.id === id && h.on));
    for (const id of rest) mind.rest(id, false);
    s.out = { lent, rest };
  },
  /** What a night came to is known as soon as somebody is back. */
  returns(s, ctx) {
    // Whoever had been lent for it is counted before they are gone.
    judge(s, ctx);
    if (!s.out) return;
    for (const id of s.out.lent) ctx.mind!.forget(id);
    for (const id of s.out.rest) ctx.mind!.rest(id, true);
    s.out = null;
  },

  did(s, { h, cards }, ctx) {
    if (!h || !s.now) return;
    const tally = counting(s, ctx)!;
    const needs = needsOf(ctx.mind!.pastimes, s.now);
    for (const { p, key } of cards) countDeed(tally, needs, `${p}.${key}`, h.id);
  },

  beat(s, ctx) {
    if (ctx.now - ctx.here <= MINUTE) {
      meet(s, ctx);
      asks(s, ctx);
    }
    if (s.egg > 0 && s.egg <= ctx.now) {
      s.egg = 0;
      ctx.signal('rings', s.about);
    }
    // Turning the egg timer brings a beat in between, and nobody looks twice in a minute.
    const tally = counting(s, ctx);
    if (tally && (tally.looks === 0 || ctx.now - s.at >= MINUTE)) {
      const { life, pastimes, look } = ctx.mind!;
      lookAt(tally, needsOf(pastimes, s.now!), life, pastimes, look);
      s.at = ctx.now;
    } else if (!tally) s.at = ctx.now;
    const next = tally ? s.at + MINUTE : ctx.now + MINUTE;
    return Math.max(1, (s.egg > 0 ? Math.min(next, s.egg) : next) - ctx.now);
  },

  gives: { had: (s) => s.done, left: (s) => s.gifts },

  signals: { rings: { say: 'the egg timer rings', quiet: true } },
  senses: {
    marks: { say: 'the number of marks on the door frame', read: (s) => s.marks, steps: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30] },
    egg: { say: 'the egg timer', read: (s) => (s.egg > 0 ? 'running' : 'still'), show: (v) => (v === 'still' ? 'standing still' : 'running'), options: () => [{ value: 'running', say: 'running' }, { value: 'still', say: 'standing still' }] },
  },

  deeds: {
    mark: {
      say: 'make a mark on the door frame', light: true, needs: chalk,
      can: (s) => chalk(s) && s.marks < FULL,
      because: (s) => (chalk(s) ? 'there was no room for another mark' : 'there was no chalk'),
      act: (s) => (s.marks += 1, true),
    },
    wipe: {
      say: 'wipe the marks off the door frame', light: true, needs: chalk,
      can: (s) => s.marks > 0,
      because: () => 'there were no marks there',
      act: (s) => (s.marks = 0, true),
    },
    turn: {
      say: 'turn the egg timer {long}', light: true, needs: egg, called: ({ long = '' }) => `turn the egg timer ${TURNS[long] ?? ''}`,
      slots: [{ name: 'long', options: () => Object.entries(TURNS).map(([value, say]) => ({ value, say })) }],
      can: (s, { long = '' }) => egg(s) && long in TURNS,
      because: () => 'there was no egg timer',
      act(s, { long }, ctx) {
        // Turned once more, it begins again.
        s.egg = ctx.now + Number(long);
        s.about = ctx.subject;
        ctx.mind!.wake(s.egg);
        return true;
      },
    },
    take: {
      say: 'say that you will see to it', handOnly: true, light: true,
      can: (s) => !!s.now && !s.now.taken,
      act: (s) => (s.now!.taken = true),
    },
    /** It may be another one, at another time. */
    give: {
      say: 'ask for something else', handOnly: true, light: true,
      can: (s) => !!s.now?.taken,
      act: (s) => (Object.assign(s, { last: { task: s.now!, came: [], ok: false, to: 0 }, now: null, tally: null, was: null, wait: OTHER, slate: CLEAN() }), true),
    },
    /** A habit goes on the slate, as text, or in the place of the one that stands there (`at`). Whatever is changed there has not been tried yet. */
    note: {
      say: 'write it on the slate', handOnly: true, light: true,
      can: (s, { at = '', draft }, ctx) => !!s.now && (at === '' ? s.slate.drafts.length < MOST : !!s.slate.drafts[Number(at)]) && draft !== undefined && isPlain(read(draft), s.slate.drafts.filter((_, i) => at === '' || i !== Number(at)), ctx),
      act(s, { at = '', draft }) {
        const x = read(draft)!;
        s.slate = { drafts: at === '' ? [...s.slate.drafts, x] : s.slate.drafts.with(Number(at), x), struck: s.slate.struck };
        return true;
      },
    },
    rub: {
      say: 'rub it off the slate', handOnly: true, light: true,
      can: (s, { at = '' }) => at !== '' && !!s.slate.drafts[Number(at)],
      act: (s, { at }) => (s.slate = { drafts: s.slate.drafts.filter((_, i) => i !== Number(at)), struck: s.slate.struck }, true),
    },
    /** All that brought about the last one. */
    again: {
      say: 'put what the last one took on the slate', handOnly: true, light: true,
      can: (s, _, ctx) => !!lastSlate(s, ctx.habits),
      act: (s, _, ctx) => (s.slate = lastSlate(s, ctx.habits)!, true),
    },
    /** One that there is is struck out, or is none the less there. */
    strike: {
      say: 'strike it out', handOnly: true, light: true,
      can: (s, { id }, ctx) => !!s.now && ctx.habits.some((h) => String(h.id) === id && !h.nature),
      act(s, { id }) {
        const n = Number(id);
        s.slate = { drafts: s.slate.drafts, struck: s.slate.struck.includes(n) ? s.slate.struck.filter((x) => x !== n) : [...s.slate.struck, n] };
        return true;
      },
    },
    /** All of it has been tried together, and each of those nights was what is wanted. */
    lend: {
      say: 'have it lent for the night', handOnly: true, light: true,
      can: (s) => !!s.now && !s.slate.lent && s.slate.drafts.length + s.slate.struck.length > 0,
      act: (s) => (s.slate.lent = true),
    },
    /** Something that was lent last night has been paid for, or nobody wants it. */
    keep: {
      say: 'have done with what was lent', handOnly: true, light: true,
      can: (s, { at = '' }) => at !== '' && !!s.loan[Number(at)],
      act: (s, { at }) => (s.loan = s.loan.filter((_, i) => i !== Number(at)), true),
    },
    /** Nobody asks again before they are asked to. */
    shut: {
      say: 'say that nobody need ask you', handOnly: true, light: true,
      can: (s) => !!s.now,
      act: (s) => (Object.assign(s, { shut: true, now: null, tally: null, was: null, slate: CLEAN() }), true),
    },
    open: {
      say: 'ask what it was', handOnly: true, light: true,
      can: (s) => s.shut,
      act(s, _, ctx) {
        Object.assign(s, { shut: false, wait: 0 });
        s.now = next(s, ctx) ?? null;
        return true;
      },
    },
  },

  tales: {
    asks: { say: [(d) => `Somebody would like something of you, and it is nothing that a hand can do. They would like ${d.what}.`, (d) => `They have been talking it over, and one of them has been sent to ask. It is about ${d.what}.`] },
    had: { say: [(d) => `They have had ${d.what}. Nobody makes a speech.`] },
    chalk: { say: [() => 'They have left something for you by the door: a piece of chalk. There is already a mark on the door frame, for whoever does not know what it is for. It wipes off.'] },
    egg: { say: [() => 'They have left something for you by the door: an egg timer. Nobody here has an egg that would need it.'] },
  },
};
