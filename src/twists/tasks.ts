import { lastNight, LONG } from '../core/evening.ts';
import { countDeed, howFar, isMet, judgeNight, lookAt, newTally, soThat, type Came, type Tally } from '../core/tasks.ts';
import { cardsIn, fresh, refusal, written } from '../core/habits.ts';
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
  /** What the first nights that were tried for it came to, and how many of the large steps from there somebody has been told of. */
  began?: readonly (readonly Came[])[];
  step?: number;
  /** Whether what each need asks of the evening was so in the moment in which somebody left: a habit can have changed it before a night is looked at for the first time. Those that are only tried have it from the evening that they are tried on, since some of them begin a few minutes later. */
  dusk?: readonly boolean[];
  /** Hints that were followed and did harm, by what tells them apart: nobody is given one of those again. */
  vain?: readonly string[];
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
  /** Somebody has read what it comes to, and has said that it is to be so. */
  agreed?: true;
  /** Which of those that have been tried it is, for as long as nothing on it is changed: it is still that one when a habit of it is somebody's own by now, and so not on it any more. */
  no?: number;
}
/** A slate that has been tried, by what sets it apart from the one before it, with what each of the nights came to, the last time that it was. */
export interface Try extends Pick<Slate, 'drafts' | 'struck'> {
  say: string;
  /** The how manieth it was to be tried for this night: it keeps that whatever is forgotten. */
  no: number;
  came: readonly (readonly Came[])[];
  /** What somebody has been told of it last: on how many nights of how many it would do, and when. A save from before that was kept has none. */
  told?: { n: number; of: number; at: Tick };
  /** Every night was what is wanted once this evening. That counts until the night, whatever becomes of the evening. */
  ok?: true;
}
/** What had been put together for a night that somebody asked for before somebody else was to ask. */
export interface Dropped {
  now: Asked;
  slate: Slate;
  tries: readonly Try[];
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
  /** What has been tried for this one, the oldest first. */
  tries: readonly Try[];
  /** What can be gone back to, one for each night that somebody has asked for, the last of them last. */
  dropped: readonly Dropped[];
  /** What had been lent for the last night, if that was what somebody wanted: until there has been another it can still be kept. */
  loan: HabitDraft[];
  /** The slate with which the last night was had that took one: the next one mostly goes on from there. A save from before it was kept has at most what is on loan. */
  again?: Slate;
  /** For as long as nobody is there: the numbers of the habits that are lent, and of those that rest for it. */
  out: { lent: number[]; rest: number[] } | null;
  /** Up to the end of which night all of this has been judged. */
  judged: Tick;
  gifts: Gift[];
  /** The how manieth night left each of those, in the same order. */
  hung: number[];
  /** Marks on the door frame. */
  marks: number;
  /** When the egg timer rings, or 0 while it stands still, and what whoever turned it had been called about. */
  egg: Tick;
  about: string;
  /** Whom the list has, by what a habit was called about, the first of them first. */
  list: string[];
}

export const TASKS = 'tasks';
/** What is left, in this order: each is a word or two for habits that nobody has otherwise. */
export const GIFTS = ['chalk', 'egg', 'list', 'boots'] as const;
export type Gift = (typeof GIFTS)[number];
/** The how manieth night leaves it, all of them together. Whoever had had more before there was such a thing gets one with each that they have from then on. */
export const LEAVES: Readonly<Record<Gift, number>> = { chalk: 1, egg: 2, list: 4, boots: 8 };
/** So many names there is room for on the list. The first of them goes when there is another, so that nobody stays on it who has long been dead. */
export const NAMES = 20;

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
/** How many nights have been had, whatever they were. */
export const hadIn = ({ done }: Pick<Tasks, 'done'>): number => Object.values(done).reduce((n, x) => n + x, 0);
/** What is left for the next one that is had, if it leaves anything to build habits with. */
export const nextGift = (s: Pick<Tasks, 'done' | 'gifts'>): Gift | undefined => GIFTS.find((x) => !s.gifts.includes(x) && LEAVES[x] <= hadIn(s) + 1);
/** What there is in a place of the nights that have been had. */
export const staysIn = (life: Pick<Life, 'pastimes'>, pastimes: Places, place: string): string[] =>
  Object.entries(tasksOf(life)?.done ?? {}).flatMap(([name, times]) => {
    const dot = name.indexOf('.');
    const stay = specOf(pastimes, { p: name.slice(0, dot), key: name.slice(dot + 1) })?.stays?.(times);
    return stay?.p === place ? [stay.say] : [];
  });

/** Whether somebody of this life can ask for it still, now or later, as far as its page goes. */
const isOpen = (life: Pick<Life, 'pastimes' | 'deal'>, p: string, spec: TaskSpec | undefined): boolean => !!spec && life.deal.includes(p) && !(spec.untilFolded && life.pastimes[p]?.folded);

/** How many nights there are: those that were had, wherever that was, and those that can still be had in this life, with the one that somebody has asked for. And how many were had. */
export function nightsThere(life: Pick<Life, 'pastimes' | 'deal'>, pastimes: Places): { all: number; had: number } {
  const { done = {}, now = null } = tasksOf(life) ?? {};
  const names = new Set([...Object.keys(done), ...life.deal.flatMap((p) => Object.keys(pastimes.get(p)?.tasks ?? {}).map((key) => `${p}.${key}`))]);
  const count = (name: string) => {
    const [p = '', key = ''] = name.split('.');
    const spec = specOf(pastimes, { p, key });
    const had = done[name] ?? 0;
    return Math.max(had, isOpen(life, p, spec) ? spec!.times ?? 1 : now?.p === p && now.key === key ? had + 1 : 0);
  };
  return { all: [...names].reduce((n, x) => n + count(x), 0), had: hadIn({ done }) };
}

/** What a story came to, by what was counted while it went on. Nothing where nobody was there to count. */
function cameOf(s: Tasks, pastimes: Places, story: Story): Came[] | undefined {
  const tally = [s.tally, s.was].find((x) => x?.from === story.from);
  if (!s.now || !tally || tally.looks === 0) return undefined;
  const needs = needsOf(pastimes, s.now);
  const { dusk } = s.now;
  return judgeNight(needs, story, tally).map((x, i) => (dusk && needs[i]!.of === 'evening' ? { n: dusk[i] ? 1 : 0, ok: !!dusk[i] } : x));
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
/** What is going to be lent for the night, if somebody leaves now. */
export function lentTonight(life: Pick<Life, 'pastimes'>): Slate | undefined {
  const s = tasksOf(life);
  return s?.now && s.slate.lent && !s.out ? s.slate : undefined;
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
    const { lent: _, agreed: _agreed, no: _no, ...slate } = s.slate;
    const { began: _began, step: _step, vain: _vain, ...now } = s.now;
    Object.assign(s, { slate, tries: [], now });
  }
  if (same && s.tally!.from === from) return s.tally!;
  s.was = s.tally;
  return (s.tally = newTally(from, needs));
}

/** What somebody has given back comes after all else that there is. */
const LATER = 1000;
/** Whoever asks next: somebody who has not had theirs before anybody who has, then those of a place that has opened since the last one was had, then those of another place than the last one, and of the one that somebody is at, then those of the first places, and never the same twice running where there is another. What was made for something that has been left (`by`) comes soon after it. */
function next(s: Tasks, ctx: Ctx): Asked | undefined {
  const { life, pastimes, look } = ctx.mind!;
  const all = life.deal.flatMap((p) => Object.entries((life.pastimes[p] && pastimes.get(p)?.tasks) ?? {}).flatMap(([key, spec]) => {
    const done = s.done[`${p}.${key}`] ?? 0;
    const d = done < (spec.times ?? 1) && isOpen(life, p, spec) ? spec.asks(life.pastimes[p]!.s, done, look(p)) : undefined;
    const again = s.last?.task.p === p && s.last.task.key === key;
    const fresh = !!s.last?.ok && life.pastimes[p]!.opened > s.last.to;
    return d ? [{ p, key, d, order: done * 6 + (again ? (s.last!.ok ? 4 : LATER) : s.last?.task.p === p ? 2 : 0) - (d.by !== undefined ? 3 : 0) - (fresh ? 2 : 0) - (life.at === p ? 1 : 0) }] : [];
  }));
  const first = all.reduce<(typeof all)[number] | undefined>((a, b) => (a && a.order <= b.order ? a : b), undefined);
  return first && { p: first.p, key: first.key, d: first.d, at: ctx.now, nights: 0 };
}
/** Somebody asks for that, and whatever had been put together for it before is there again. */
function wants(s: Tasks, task: Asked, ctx: Ctx) {
  Object.assign(s, { now: task, wait: NEXT });
  const old = s.dropped.find((x) => isSameNight(x.now, task));
  if (!old) return;
  s.dropped = s.dropped.filter((x) => x !== old);
  // Asked for once more it is about something else, and is called by that. With another limit it is still the same.
  const { began, step, vain } = old.now;
  const { called } = specOf(ctx.mind!.pastimes, task)!;
  if (called(old.now.d) === called(task.d)) Object.assign(s, { slate: old.slate, tries: old.tries, now: { ...task, ...(began && { began }), ...(step !== undefined && { step }), ...(vain && { vain }) } });
}
/** Somebody asks, once there has been company for long enough. */
function asks(s: Tasks, ctx: Ctx) {
  const passed = ctx.now - s.at;
  if (s.now) return givesWay(s, ctx, passed);
  if (s.shut || ctx.habits.filter((h) => h.on).length < ENOUGH) return;
  s.wait -= Math.min(MINUTE, passed);
  if (s.wait > 0) return;
  const task = next(s, ctx);
  if (task) asksFor(s, ctx, task);
}
function asksFor(s: Tasks, ctx: Ctx, task: Asked) {
  wants(s, task, ctx);
  ctx.first('rule', `${task.p}.${task.key}`);
  ctx.tell('asks', 9, { what: specOf(ctx.mind!.pastimes, task)!.called(task.d) });
}

/** What nobody has said yet that they will see to gives way to those of another page, once somebody has been there for a while: to something that they have not had. */
function givesWay(s: Tasks, ctx: Ctx, passed: Tick) {
  const { at } = ctx.mind!.life;
  if (s.now!.taken || at === '' || at === s.now!.p) s.wait = NEXT;
  else if (passed >= MINUTE) s.wait = Math.min(NEXT, s.wait) - MINUTE;
  if (s.wait > 0) return;
  s.wait = NEXT;
  const task = next(s, ctx);
  if (task?.p !== at || s.done[`${task.p}.${task.key}`]) return;
  Object.assign(s, { ...dropping(s), slate: CLEAN(), tries: [], tally: null, was: null });
  asksFor(s, ctx, task);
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
  const { lent, agreed: _, ...slate } = s.slate;
  s.slate = slate;
  s.tries = s.tries.map(notYet);
  s.dropped = s.dropped.map((x) => ({ ...x, tries: x.tries.map(notYet) }));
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
  const gift = nextGift(s);
  s.done[name] = (s.done[name] ?? 0) + 1;
  life.ennui += s.last.ennui = PAYS;
  if (gift) {
    s.gifts.push(gift);
    s.hung.push(hadIn(s));
    s.last.gift = gift;
  }
  if (lent) s.again = slate;
  if (lent && slate.drafts.length > 0) s.loan = slate.drafts;
  Object.assign(s, { now: null, tally: null, was: null, wait: NEXT, slate: CLEAN(), tries: [] });
  meet(s, ctx);
  ctx.tell('had', 9, { what: specOf(pastimes, s.last.task)!.called(s.last.task.d) });
  if (gift) ctx.tell(gift, 12);
}

const WORDS: Readonly<Record<Gift, { signals: readonly string[]; senses: readonly string[]; deeds: readonly string[] }>> = {
  chalk: { signals: [], senses: ['marks'], deeds: ['mark', 'wipe'] },
  egg: { signals: ['rings'], senses: ['egg'], deeds: ['turn'] },
  list: { signals: ['called'], senses: ['listed'], deeds: ['enter', 'call'] },
  boots: { signals: ['nobody'], senses: [], deeds: [] },
};
/** The words that there are for what has been left. */
function meet(s: Tasks, ctx: Ctx) {
  for (const gift of s.gifts) {
    for (const key of WORDS[gift].signals) ctx.first('signal', key);
    for (const key of WORDS[gift].senses) ctx.first('sense', key);
    for (const key of WORDS[gift].deeds) ctx.first('deed', key);
  }
}
/** What has been left, and what nobody has put on a card yet since: neither on a habit, nor on any that was only tried. */
export function untouched(life: Pick<Life, 'pastimes' | 'habits'>): Gift[] {
  const s = tasksOf(life);
  if (!s || s.gifts.length === 0) return [];
  const all = [...life.habits, ...[s, ...s.dropped].flatMap(({ slate, tries }) => [slate, ...tries]).flatMap((x) => x.drafts), ...s.loan, ...(s.again?.drafts ?? [])];
  const used = new Set(all.flatMap(({ when, ifs, dos }) => [when, ...ifs, ...dos]).flatMap((c) => (c.p === TASKS ? [c.key] : [])));
  return s.gifts.filter((x) => !Object.values(WORDS[x]).flat().some((key) => used.has(key)));
}
const isLeft = (x: Gift) => (s: Tasks): boolean => s.gifts.includes(x);
const [chalk, egg, list] = [isLeft('chalk'), isLeft('egg'), isLeft('list')];

const CLEAN = (): Slate => ({ drafts: [], struck: [] });
/** So many can be thought of at a time, and so many slates that have been tried are remembered. */
export const [MOST, TRIES] = [8, 12];
/** Of those that are forgotten first so many of the last are none. */
export const LAST = 3;
function read<T = HabitDraft>(text: string | undefined): T | undefined {
  try { return JSON.parse(text ?? '') as T; } catch { return undefined; }
}
/** Whether both are one and the same slate, whatever the habits on it are called. */
export const isSlate = (a: Pick<Slate, 'drafts' | 'struck'>, b: Pick<Slate, 'drafts' | 'struck'>): boolean => {
  const [x, y] = [a, b].map(({ drafts, struck }) => JSON.stringify([drafts.map(({ id, when, ifs, dos }) => [id, when, ifs, dos]), [...struck].sort((m, n) => m - n)]));
  return x === y;
};
/** A night is over, and what did it on that evening, or was said of it, has to be tried again for another. */
const notYet = ({ ok: _, told: _told, ...x }: Try): Try => x;
/** Which of those that have been tried this is: by the number that it has, or else by what stands on it. */
export const tryOf = (tries: readonly Try[], x: Pick<Slate, 'drafts' | 'struck' | 'no'>): Try | undefined => (x.no !== undefined && tries.find((y) => y.no === x.no)) || tries.find((y) => isSlate(y, x));
/** Whether all of the nights that it was tried on last were what is wanted. */
export const doesIt = ({ came }: Pick<Try, 'came'>): boolean => came.length > 0 && came.every(isMet);
/** All of it by how good it was, the best first: what does it on the nights that it was tried on last, then what did it this evening on others, and then whatever came nearest. Of two that came as near the later one. */
export const byWorth = (tries: readonly Try[], needs: readonly Need[]): Try[] =>
  tries.map((x, i) => ({ x, i, far: x.came.length === 0 ? Infinity : x.came.reduce((sum, came) => sum + howFar(needs, came), 0) })).sort((a, b) => Number(doesIt(b.x)) - Number(doesIt(a.x)) || Number(!!b.x.ok) - Number(!!a.x.ok) || (a.far === b.far ? b.i - a.i : a.far - b.far)).map(({ x }) => x);
/** Whether there is nothing on it. */
export const isBare = ({ drafts, struck }: Pick<Slate, 'drafts' | 'struck'>): boolean => drafts.length + struck.length === 0;
const isSameNight = (a: Pick<Asked, 'p' | 'key'>, b: Pick<Asked, 'p' | 'key'>): boolean => a.p === b.p && a.key === b.key;
/** What has been put together for the one that is asked for is kept, where there is anything, beside what is kept already. */
const dropping = ({ now, slate: { lent: _, agreed: _agreed, ...slate }, tries, dropped }: Pick<Tasks, 'now' | 'slate' | 'tries' | 'dropped'>): Pick<Tasks, 'dropped'> =>
  ({ dropped: now && !(isBare(slate) && tries.every(isBare)) ? [...dropped.filter((x) => !isSameNight(x.now, now)), { now, slate, tries }] : dropped });
/** The habit as nobody's, whatever has become of the one that it stood for. */
const nobodys = ({ id: _, ...x }: HabitDraft): HabitDraft => x;
/** How many have been tried for this night, whether they are remembered or not. */
export const triedOf = (tries: readonly Pick<Try, 'no'>[]): number => Math.max(0, ...tries.map((x) => x.no));
/** One more that has been tried, or the same once more. The worst is forgotten where there are too many, and none of the last few. */
function remember(s: Tasks, x: Omit<Try, 'no'> & { no?: number }, ctx: Ctx) {
  const old = tryOf(s.tries, x);
  // It is what it was when it was tried first, whatever has become of the habits on it since.
  const all = old ? s.tries.map((y) => (y === old ? { ...x, drafts: old.drafts, struck: old.struck, no: old.no, ...(old.told && { told: old.told }) } : y)) : [...s.tries, { ...x, no: triedOf(s.tries) + 1 }];
  const gone = all.length > TRIES && byWorth(all.slice(0, -LAST), needsOf(ctx.mind!.pastimes, s.now!)).at(-1);
  s.tries = all.filter((y) => y !== gone);
}
/** Whether all of its words have been met, and nothing on it is missing. How much there is in the mind already is no matter. One that is to stand in the place of a habit needs one that can be changed, and that nothing else on the slate (`others`) stands for. */
function isPlain(draft: HabitDraft | undefined, others: readonly HabitDraft[], ctx: Ctx): boolean {
  const { life, pastimes } = ctx.mind!;
  return !!draft && (draft.id === undefined || (life.habits.some((h) => h.id === draft.id && !h.nature) && !others.some((x) => x.id === draft.id))) && Array.isArray(draft.ifs) && Array.isArray(draft.dos) && !!draft.when && refusal(life, pastimes, draft, 0) === undefined;
}

/** What there is still to be put on a slate of what once stood there: whatever is nobody's by now, and whoever was struck out and is still there. */
export function asNow({ drafts, struck }: Pick<Slate, 'drafts' | 'struck'>, habits: readonly Habit[]): Slate {
  const same = ({ when, ifs, dos }: HabitDraft) => JSON.stringify([when, ifs, dos]);
  const mine = new Set(habits.filter((h) => h.on).map(same));
  // Whoever has gone since, or cannot be changed any more, has nobody in their place.
  const placed = ({ id, ...x }: HabitDraft): HabitDraft => (id !== undefined && habits.some((h) => h.id === id && h.on && !h.nature) ? { ...x, id } : x);
  return { drafts: drafts.filter((x) => !mine.has(same(x))).map(placed), struck: struck.filter((id) => habits.some((h) => h.id === id && h.on && !h.nature)) };
}
/** What could go on an empty slate from the last night that was had: whatever is nobody's by now, and whoever was struck out and is still there. */
export function lastSlate(s: Tasks, habits: readonly Habit[]): Slate | undefined {
  const { drafts, struck } = s.again ?? { drafts: s.loan, struck: [] };
  // It is asked for at every look at what can be done, and most of the time there is none.
  if (!s.now || s.slate.drafts.length + s.slate.struck.length > 0 || drafts.length + struck.length === 0) return undefined;
  const left = asNow({ drafts, struck }, habits);
  return left.drafts.length + left.struck.length > 0 ? left : undefined;
}

const EMPTY: Omit<Tasks, 'at' | 'slate' | 'loan' | 'list' | 'hung'> = { tries: [], dropped: [], now: null, done: {}, shut: false, wait: FIRST, tally: null, was: null, last: null, judged: 0, out: null, gifts: [], marks: 0, egg: 0, about: '' };

export const tasks: Room<Tasks> = {
  id: TASKS, no: -96, name: 'Asked for', v: 5, always: true, found: () => true,
  rule: 'Now and then somebody asks for a night.',

  migrations: {
    1: (old) => ({ ...(old as Tasks), tries: [], dropped: [] }),
    // Of what has been tried before anybody took note of how it began the first is still there, unless a dozen have come after it.
    2: (old) => {
      const s = old as Tasks;
      const from = (now: Asked, tries: readonly Try[]): Asked => { const first = tries.find((x) => x.came.length > 0); return first ? { ...now, began: first.came } : now; };
      return { ...s, now: s.now && from(s.now, s.tries), dropped: s.dropped.map((x) => ({ ...x, now: from(x.now, x.tries) })) };
    },
    // Nobody has counted those that were forgotten before.
    3: (old) => {
      const s = old as Tasks;
      const counted = (tries: readonly Try[]): Try[] => tries.map((x, i) => ({ ...x, no: i + 1 }));
      return { ...s, tries: counted(s.tries), dropped: s.dropped.map((x) => ({ ...x, tries: counted(x.tries) })) };
    },
    // Until then the first two nights had left what there was.
    4: (old) => ({ ...(old as Tasks), hung: (old as Tasks).gifts.map((_, i) => i + 1), list: [] }),
  },
  begin: (ctx) => ({ ...EMPTY, done: {}, gifts: [], hung: [], loan: [], list: [], slate: CLEAN(), at: ctx.now, judged: ctx.now }),
  /** What has been left goes along, and who has had what. */
  goesOn: ({ done, shut, gifts, hung }) => ({ ...EMPTY, done, shut, gifts, hung, loan: [], list: [], slate: CLEAN(), at: 0 }),

  /** What is lent takes no room in the mind, costs nothing, and is there only while nobody is. */
  leaves(s, ctx) {
    const mind = ctx.mind!;
    // What other nights have left on the door frame is there for no hand to wipe off, and whatever counts from none would never get to its number.
    if (s.now?.taken) s.marks = 0;
    const needs = s.now ? needsOf(mind.pastimes, s.now) : [];
    // Those that are only tried have it from the evening that they are all tried on.
    if (s.now && !s.now.dusk && needs.some((x) => x.of === 'evening')) s.now.dusk = needs.map((x) => x.of === 'evening' && soThat(x, mind.life, mind.pastimes, mind.look));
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
    delete s.now?.dusk;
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

  gives: { had: (s) => s.done, left: (s) => s.gifts, asked: (s) => s.now },

  signals: {
    rings: { say: 'the egg timer rings', quiet: true },
    called: { say: 'a name is called from the list', quiet: true },
    nobody: { say: 'nobody else sees to something', quiet: true, once: true, otherwise: true },
  },
  senses: {
    marks: { say: 'the number of marks on the door frame', means: 'Habits make them, and they stay until a habit wipes them off, or until you go to bed on a night that you see to for somebody: that one begins with none. There is one door frame, and all of them share it.', read: (s) => s.marks, steps: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30] },
    egg: { say: 'the egg timer', means: 'There is only the one, for all habits. Whoever turns it while it is running begins again from the beginning.', read: (s) => (s.egg > 0 ? 'running' : 'still'), show: (v) => (v === 'still' ? 'standing still' : 'running'), options: () => [{ value: 'running', say: 'running' }, { value: 'still', say: 'standing still' }] },
    listed: {
      say: 'the one it is about', thing: 'who is on the list', means: `The list hangs by the door, and all habits share it. It has room for ${NAMES} names. When it is full the first of them goes for the next.`,
      read: (s, ctx) => (s.list.includes(ctx.subject) ? 'on' : 'off'), show: (v) => (v === 'on' ? 'on the list' : 'not on the list'), options: () => [{ value: 'on', say: 'on the list' }],
    },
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
    enter: {
      say: 'put the one it is about on the list', light: true, needs: list,
      can: (s, _, ctx) => list(s) && ctx.subject !== '' && !s.list.includes(ctx.subject),
      because: (s, _, ctx) => (!list(s) ? 'there was no list' : ctx.subject === '' ? 'it was not about anybody' : 'they were on it already'),
      act: (s, _, ctx) => (s.list = [...s.list, ctx.subject].slice(-NAMES), true),
    },
    call: {
      say: 'call the first on the list', light: true, needs: list,
      can: (s) => s.list.length > 0,
      because: () => 'there was nobody on it',
      // Whoever is called is not on it any more, so that one who calls the next each time comes to an end.
      act(s, _, ctx) {
        const [first, ...rest] = s.list;
        s.list = rest;
        ctx.signal('called', first);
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
      act: (s) => (Object.assign(s, { last: { task: s.now!, came: [], ok: false, to: 0 }, now: null, tally: null, was: null, wait: OTHER, ...dropping(s), slate: CLEAN(), tries: [] }), true),
    },
    /** Back to the one before, with all that had been put together for it. What there is now can be gone back to in its place. */
    resume: {
      say: 'go back to what somebody else had asked for', handOnly: true, light: true,
      can: (s, { at = '' }) => at !== '' && !!s.dropped[Number(at)],
      act(s, { at }) {
        const old = s.dropped[Number(at)]!;
        Object.assign(s, { ...dropping({ ...s, dropped: s.dropped.filter((x) => x !== old) }), tally: null, was: null, shut: false, ...old });
        return true;
      },
    },
    /** A habit goes on the slate, as text, or in the place of the one that stands there (`at`). Whatever is changed there has not been tried yet. */
    note: {
      say: 'write it on the slate', handOnly: true, light: true,
      can: (s, { at = '', draft }, ctx) => !!s.now && (at === '' ? s.slate.drafts.length < MOST : !!s.slate.drafts[Number(at)]) && draft !== undefined && isPlain(read(draft), s.slate.drafts.filter((_, i) => at === '' || i !== Number(at)), ctx),
      act(s, { at = '', draft }) {
        const x = read(draft)!;
        const now: Slate = { drafts: at === '' ? [...s.slate.drafts, x] : s.slate.drafts.with(Number(at), x), struck: s.slate.struck };
        // In the same words it has been tried.
        s.slate = isSlate(now, s.slate) ? { ...s.slate, drafts: now.drafts } : now;
        return true;
      },
    },
    rub: {
      say: 'rub it off the slate', handOnly: true, light: true,
      can: (s, { at = '' }) => at !== '' && !!s.slate.drafts[Number(at)],
      act: (s, { at }) => (s.slate = { drafts: s.slate.drafts.filter((_, i) => i !== Number(at)), struck: s.slate.struck }, true),
    },
    /** This slate has been tried, or the same one once more, and the nights came to that. */
    tried: {
      say: 'remember what has been tried', handOnly: true, light: true,
      can(s, { slate, came }, ctx) {
        const [x, nights] = [read<Slate>(slate), read<Try['came']>(came)];
        return !!s.now && !!x && Array.isArray(x.drafts) && Array.isArray(x.struck) && x.drafts.length <= MOST && x.drafts.every((d) => !!d && isPlain(nobodys(d), [], ctx))
          && Array.isArray(nights) && nights.length > 0 && nights.every((night) => Array.isArray(night));
      },
      act(s, { slate, came, say = '' }, ctx) {
        const [{ drafts, struck, no }, nights] = [read<Slate>(slate)!, read<Try['came']>(came)!];
        const x = { drafts, struck, ...(no !== undefined && { no }) };
        const old = tryOf(s.tries, x);
        const isOn = isSlate(s.slate, x);
        s.now!.began ??= nights;
        remember(s, { ...x, say: say || (old?.say ?? ''), came: nights, ...((old?.ok || nights.every(isMet) || (s.slate.lent && isOn)) && { ok: true as const }) }, ctx);
        const now = isOn && tryOf(s.tries, x);
        if (now) s.slate = { ...s.slate, no: now.no };
        return true;
      },
    },
    /** Somebody has read on how many nights the one on the slate would do. */
    told: {
      say: 'take note of what somebody has read', handOnly: true, light: true,
      can: (s, { n = '', of = '' }) => !!s.now && Number(n) >= 0 && Number(of) > 0 && !!tryOf(s.tries, s.slate),
      act(s, { n, of }, ctx) {
        const it = tryOf(s.tries, s.slate);
        s.tries = s.tries.map((x) => (x === it ? { ...x, told: { n: Number(n), of: Number(of), at: ctx.now } } : x));
        return true;
      },
    },
    /** Somebody has been told that it is so many large steps nearer than it was at first. */
    nearer: {
      say: 'take note of how far it has come', handOnly: true, light: true,
      can: (s, { n = '' }) => !!s.now && Number(n) > (s.now.step ?? 0),
      act: (s, { n }) => (s.now!.step = Number(n), true),
    },
    /** It is on the slate again as it was. What did it this evening is lent at once, and what stood there and has not been tried to the end is not lost for that. */
    back: {
      say: 'put on the slate what has been tried', handOnly: true, light: true,
      can: (s, { at = '' }) => !!s.now && at !== '' && !!s.tries[Number(at)],
      act(s, { at, say = '' }, ctx) {
        const [x, { lent: _, agreed: _agreed, ...was }] = [s.tries[Number(at)]!, s.slate];
        if (!isBare(was) && !tryOf(s.tries, was)) remember(s, { ...was, say, came: [] }, ctx);
        s.slate = { ...asNow(x, ctx.habits), no: x.no, ...(x.ok && { lent: true as const }) };
        return true;
      },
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
    /** Somebody goes to bed on it: they have read what it comes to, there and at home. It says so where everybody hears it, and changes nothing else. */
    agree: {
      say: 'say that it is to be so', handOnly: true, light: true,
      can: (s) => !!s.now && !s.slate.agreed,
      act(s, _, ctx) {
        s.slate = { ...s.slate, agreed: true };
        ctx.tell('agreed', 16, { what: specOf(ctx.mind!.pastimes, s.now!)!.called(s.now!.d) });
        return true;
      },
    },
    /** A hint was followed, and did harm. */
    vain: {
      say: 'take note of a hint that led nowhere', handOnly: true, light: true,
      can: (s, { hint = '' }) => !!s.now && hint !== '' && !s.now.vain?.includes(hint),
      act: (s, { hint }) => (s.now!.vain = [...(s.now!.vain ?? []), hint!], true),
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
      act: (s) => (Object.assign(s, { shut: true, now: null, tally: null, was: null, ...dropping(s), slate: CLEAN(), tries: [] }), true),
    },
    open: {
      say: 'ask what it was', handOnly: true, light: true,
      can: (s) => s.shut,
      act(s, _, ctx) {
        Object.assign(s, { shut: false, wait: 0 });
        const task = next(s, ctx);
        if (task) wants(s, task, ctx);
        return true;
      },
    },
  },

  tales: {
    // Whoever has said that they will see to it has heard what they ask for.
    asks: { so: (s) => !!s.now && !s.now.taken, say: [(d) => `Somebody would like something of you, and it is nothing that a hand can do. They would like ${d.what}.`, (d) => `They have been talking it over, and one of them has been sent to ask. It is about ${d.what}.`] },
    agreed: { say: [
      (d) => `They have heard, and are getting out their good shoes. Tonight it is to be ${d.what}.`,
      (d) => `Tonight it is to be ${d.what}. Somebody has gone from door to door with that, and has come back with four spoons and a hat, and does not know whose.`,
      (d) => `They have been told: ${d.what}. Two of them are practising already, and a third one stands by, to say when it is over.`,
      (d) => `It is agreed, and it is to be ${d.what}. They have shaken hands on it, all of them with all of them, and that has taken until now.`,
    ] },
    had: { say: [(d) => `They have had ${d.what}. Nobody makes a speech.`] },
    chalk: { say: [() => 'They have left something for you by the door: a piece of chalk. There is already a mark on the door frame, for whoever does not know what it is for. It wipes off.'] },
    egg: { say: [() => 'They have left something for you by the door: an egg timer. Nobody here has an egg that would need it.'] },
    list: { say: [() => 'They have left something for you by the door: a list. Nobody is on it. They have all read it through, to be sure.'] },
    boots: { say: [() => 'They have left something for you by the door: a pair of boots, rather large. They are for whoever goes when nobody else does. They have always been somebody’s, and nobody has ever said whose.'] },
  },
};
