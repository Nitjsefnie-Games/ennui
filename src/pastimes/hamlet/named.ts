import type { Ctx, DeedSpec, Memory, SignalSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { asked, matters } from './bucket.ts';
import { STRUNG } from './hung.ts';
import { DAY, FINDINGS, gives, isAble, isHeld, kin, LARGE, mayStand, putsOff, rooted, season, spelt, tellable, YEAR, WAS, type Dead, type Hamlet, type Person, type Trait } from './rules.ts';
import { ALONE, from, tell } from './tongue.ts';

/**
 * A day of the year that nothing is on is called after one of the dead. All of them hear all of it for that, so it takes a great deal. Every year from then on they do on that day as that one did, and in the lives after it they do it as well, and nobody
 * can say who it was.
 */
export interface Named {
  who: string;
  trait: Trait;
  /** Which day of the year, from 0 to 23: the one on which they died. */
  on: number;
  /** It was in another life. */
  old?: true;
  /** How often it has been kept in this one. */
  n: number;
  /** The day on which somebody was there for it, or was shown it, for the first time in this life. */
  seen?: number;
  /** What it has come to so far, by whatever a day like that changes. */
  did?: number;
  /** Who was them, the last time. */
  by?: number;
}
export interface Calendar {
  /** Seconds of company when they asked, or -1, and those since anything else that takes a great deal was settled. */
  open: number;
  rest: number;
  put: number;
  days: Named[];
  /** Whom it can be called after, from when they have asked until it has a name: nobody leaves this list, whatever becomes of the stones. */
  of?: Dead[];
}
export const noCalendar = (): Calendar => ({ open: -1, rest: 0, put: 0, days: [] });

/** Seconds of company before they come upon it, since anything else was settled, and for how long others wait with theirs after that. */
const [FROM, PAUSE, POLITE] = [3600, 300, 900];
/** For so long they count the days once more. */
const COUNTS = 600;
/** Years after the bucket was settled. */
const YEARS = 2;
/** So many days can have a name. */
const MOST = 3;
export const [LEAST, DEAREST] = [60, 120] as const;
const EACH = 3;
/** What it takes: everybody hears of each day that they had, and has questions. */
export const naming = (d: Pick<Dead, 'days'>): number => Math.max(LEAST, Math.min(DEAREST, EACH * (d.days ?? 0)));
const mine = (s: Hamlet): boolean => s.calendar.days.some((x) => !x.old);
export const nameless = (s: Hamlet): boolean => s.calendar.open >= 0 && !mine(s);
/** Seconds of company until they have counted them once more. */
export const countedIn = (s: Hamlet): number => Math.max(0, s.calendar.open + COUNTS - s.company);
export const isCounting = (s: Hamlet): boolean => countedIn(s) > 0;
export const wonders = (s: Hamlet): boolean => nameless(s) && s.calendar.put === 0 && s.company - s.calendar.open < POLITE;
/** What no habit touches. */
export const setAside = (s: Hamlet): number => (nameless(s) ? s.calendar.put : 0);
export const willAsk = (s: Hamlet): boolean => s.bucket.whose !== '' && s.calendar.open < 0 && s.calendar.days.length < MOST;
/** Seconds of company until they come upon it, or what they wait for. */
export const asksIn = (s: Hamlet): string | number => (candidates(s).length < 2 ? 'once the names of two of the dead can be read' : Math.max(FROM - s.company, PAUSE - s.calendar.rest, DAY * (YEARS * YEAR - (s.day - s.bucket.since))));
/** Whose day it is, or whose it is tomorrow. */
export const dayOf = (s: Hamlet, ahead = 0): Named | undefined => s.calendar.days.find((x) => x.on === (s.day + ahead) % YEAR);
const dayIn = (d: Dead): number => (d.day ?? 12) % YEAR;
/** Of whom there is enough left for a day, each on a day of their own. */
export const candidates = (s: Hamlet): Dead[] => (s.calendar.of ?? tellable(s)).filter((d) => !s.calendar.days.some((x) => x.on === dayIn(d)));
/** Who is on it, and for how long. */
export const WHO_IS_ON_IT = 'On the list is everybody who had a stone when it was begun. Nobody leaves it before the day has a name, and whoever dies is added if nobody on it had the same temper.';
/** Whoever has a stone when they ask, and then whoever dies and is like nobody on it. */
function lists(s: Hamlet): void {
  const { calendar: c } = s;
  c.of ??= tellable(s);
  for (const d of tellable(s)) if (!c.of.some((x) => x.trait === d.trait)) c.of.push(d);
}

/** One that has only just got its name was no day of theirs yet when it began. */
const isOnNow = (s: Hamlet): Named | undefined => { const x = dayOf(s); return x && x.n > 0 ? x : undefined; };
/** For so many days whatever was put up for the first one that somebody has seen goes on hanging there. */
const HANGS = 3;
/** Whose day can be seen just now: the one that it is, or the one that they have only just been shown. */
export const onShow = (s: Hamlet): Named | undefined => isOnNow(s) ?? s.calendar.days.find((x) => x.seen !== undefined && s.day - x.seen < HANGS);
/** Years of it since the first one that somebody has seen. */
const years = (s: Hamlet, { on, seen = s.day }: Named): number => Math.floor((s.day - on) / YEAR) - Math.floor((seen - on) / YEAR);
/** How many of whatever it is hang on each string: one more every year, and after the last of them they begin again. */
export const strung = (s: Hamlet, x: Named): number => 1 + years(s, x) % STRUNG;
/** One that has been kept, and never been shown to anybody. */
export const unseen = (s: Hamlet): Named | undefined => s.calendar.days.find((x) => !x.old && x.n > 0 && x.seen === undefined);

/** What they do on it, for whoever is about to decide, and what comes of that. */
interface Way {
  note: string;
  /** What hangs at every door, and what they are at: both are so as well when it is only shown. */
  hangs: string;
  scene: string;
  /** What it has come to, for what `keep` has added up. */
  came(n: number): string;
  /** How much of it there was: 0 where there was nothing in the village for that day to change, and it may be told in other words. */
  keep(s: Hamlet, ctx: Ctx, counts: boolean): number;
}
const some = (n: number, one: string, many = `${one}s`): string => (n === 1 ? `one ${one}` : `${spelt(n)} ${many}`);
/** Ten of them are a sack, or an armful. */
const tenth = (n: number): number => Math.max(1, Math.floor(n / 10));
/** There is too little for a second helping. */
const bare = (s: Hamlet): boolean => s.grain < s.people.length * 30;
const grownUps = (s: Hamlet): Person[] => s.people.filter((p) => p.trait !== 'goat' && p.at !== 'edge');
const WAYS: Partial<Record<Trait, Way>> = {
  thrifty: { note: 'On that day nobody would eat anything. They would wrap it up.', hangs: 'a parcel', scene: 'Nobody touches anything that could still be good.', came: (n) => `${some(tenth(n), 'sack')} stayed where they were`, keep(s) { s.grain += s.people.length * 10; return s.people.length * 10; } },
  counts: { note: 'On that day they would count each other. Nobody would die of old age in the week before it, so as not to be missing.', hangs: 'a tally', scene: 'They stand in a row, and it comes out even, and they do it again.', came: (n) => `${some(n, 'of them', 'of them')} put off dying, so as to be counted`, keep: () => 0 },
  afraid: { note: 'On that day everybody would put a light outside. Some of the tallow is yours, and some of the wood is gone.', hangs: 'a lantern', scene: 'Nobody is afraid of anything, and nobody has gone to bed.', came: (n) => `${some(tenth(n), 'armful')} of wood went up in lights`, keep(s, ctx, counts) {
    const wood = Math.min(s.fuel, 30);
    s.fuel -= wood;
    if (counts) ctx.send('tallow', 200);
    return wood;
  } },
  hungry: { note: 'On that day everybody would have a second helping, if there is one, and be two days the younger for it.', hangs: 'a bowl', scene: '“One more,” they say to each other, whatever it is about.', came: (n) => `${some(tenth(n), 'sack')} went on second helpings`, keep(s) {
    if (bare(s)) return 0;
    s.grain -= s.people.length * 10;
    for (const p of grownUps(s)) gives(p, 2);
    return s.people.length * 10;
  } },
  gentle: { note: 'On that day all grudges would end, and whoever is ill or hurt would be up again.', hangs: 'a heart', scene: 'They ask each other how it is, and wait for the answer.', came: (n) => `${some(n, 'grudge')} came to an end`, keep(s) {
    const all = grownUps(s).filter((p) => p.hurt <= s.day + 9);
    const sore = all.filter((p) => all.some((x) => x.id === p.hate)).length;
    for (const p of all) Object.assign(p, { hate: 0, hurt: Math.min(p.hurt, s.day), ill: Math.min(p.ill, s.day) });
    return sore;
  } },
  sings: { note: 'On that day they would all sing, and whoever has nobody would go home with somebody.', hangs: 'a note', scene: 'They sing it with all the verses, also those that are about you.', came: (n) => `${some(n, 'couple')} went home together`, keep(s) {
    let pairs = 0;
    const free = grownUps(s).filter((p) => isAble(s, p) && p.love === 0 && p.hate === 0 && p.name !== s.soul);
    while (free.length > 1) {
      const a = free.shift()!;
      const at = free.findIndex((p) => !kin(a, p));
      if (at >= 0) { const [b] = free.splice(at, 1) as [Person]; [a.love, b.love] = [b.id, a.id]; pairs += 1; }
    }
    return pairs;
  } },
  why: { note: 'On that day everybody would ask, and nobody could get away without an answer: each of them would learn something from whoever stands beside them.', hangs: 'a question mark', scene: 'Nobody gets past anybody without an answer.', came: (n) => `${some(n, 'of them', 'of them')} learnt something`, keep(s) {
    const was = new Map(s.people.map((p) => [p, p.knows]));
    for (const p of grownUps(s)) if (p.at !== '') {
      const there = s.people.reduce((all, t) => (t !== p && t.at === p.at ? all | was.get(t)! : all), 0) & ~p.knows;
      const f = FINDINGS.find((x) => there & x.bit);
      if (f) p.knows |= f.bit;
    }
    return s.people.filter((p) => p.knows !== was.get(p)).length;
  } },
  tells: { note: 'On that day nobody could keep anything to themselves: whatever only one of them knows somebody else would know as well.', hangs: 'a slip of paper with something on it', scene: 'Whatever you have ever done down there is told to you, by all of them.', came: (n) => `${some(n, 'thing')} that only one of them knew went round`, keep(s) {
    let told = 0;
    for (const f of FINDINGS) {
      const all = s.people.filter((p) => p.knows & f.bit);
      const p = all.length === 1 && grownUps(s).filter((x) => x !== all[0] && x.name !== s.soul).reduce<Person | undefined>((a, b) => (a && a.born >= b.born ? a : b), undefined);
      if (p) { p.knows |= f.bit; told += 1; }
    }
    return told;
  } },
  restless: { note: 'On that day everybody would get up, and go where they would like to be.', hangs: 'a boot', scene: 'Nobody stays for longer than it takes to say that they are only passing.', came: (n) => `${some(n, 'of them', 'of them')} went where they would rather be`, keep(s) {
    let went = 0;
    for (const p of grownUps(s)) {
      if (!isAble(s, p) || p.wish === 'edge' || rooted(p) || isHeld(s, p) || p.name === s.soul || !mayStand(s, p, p.wish)) continue;
      if (p.at === 'field') [p.dugTill, p.leftBy] = [s.day, 0];
      Object.assign(p, { at: p.wish, since: s.day, by: 0, went: 'day', kept: false, lesson: 0, asked: 0 });
      went += 1;
    }
    return went;
  } },
  stubborn: { note: 'On that day everybody would stay where they are, and no habit would get them away from there for a week.', hangs: 'a padlock', scene: 'They look at you, and stay where they are, all of them at once.', came: (n) => `that makes ${some(n, 'week')} in which no habit moves anybody`, keep(s) {
    for (const p of grownUps(s)) if (isAble(s, p) && p.at !== '' && p.name !== s.soul) p.held = Math.max(p.held, s.day + 7);
    return 1;
  } },
};
/** Of these it is told in other words when there was nothing to change. */
const IDLE: readonly Trait[] = ['gentle', 'why', 'restless'];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const dayChoices = (s: Hamlet) => candidates(s).map((d) => ({ args: { who: `p${d.id}` }, say: d.name, note: `${d.name} ${WAS[d.trait!]}${d.day === undefined ? '' : `, and died on a day in ${SEASONS[season(d.day)]!}`}. ${WAYS[d.trait!]?.note ?? ''}` }));

/** What they do about it on every day, before anybody dies of old age. */
export function awaitsCount(s: Hamlet): void {
  for (const x of s.calendar.days) {
    const left = (x.on - (s.day % YEAR) + YEAR) % YEAR;
    if (x.trait !== 'counts' || left > 6) continue;
    for (const p of s.people) if (p.trait !== 'goat' && p.till <= s.day + left) {
      x.did = (x.did ?? 0) + 1;
      putsOff(p, s.day + left + 1);
    }
  }
}
/** Every so many years it is told what the day itself does, and else how they go about it. */
const OWN = 5;
/** Somebody else is them every year. */
function plays(s: Hamlet, x: Named): string {
  const all = grownUps(s).filter((p) => p.id !== x.by && ![s.soul, x.who].includes(p.name) && isAble(s, p));
  const p = all[x.n % Math.max(1, all.length)];
  x.by = p?.id ?? 0;
  return p?.name ?? 'Somebody';
}
/** It is what somebody has paid for, and the first of it that they see: `late` where it has been kept so often without being shown to them, and is done once more. It was so also when whoever was them has died meanwhile. */
function shows(s: Hamlet, ctx: Ctx, x: Named, came: number, late = 0): void {
  x.seen = s.day;
  tell(s, ctx, 'day-seen', LARGE, { who: x.who, kind: x.trait, by: plays(s, x), whom: '', ...(late > 0 && { late }), ...(came > 0 && { came }) });
}
/** One more day of the year, and whatever is on it. `counts`: whether anything of it leaves the village. */
export function keepsDays(s: Hamlet, ctx: Ctx, ticks: number, counts: boolean): void {
  const { calendar: c } = s;
  if (nameless(s)) lists(s);
  if (c.days.length > 0) {
    if (dayOf(s, 1)) ctx.signal('eve');
    const now = dayOf(s);
    const there = ctx.looked && ctx.now - ctx.here <= ALONE;
    if (now && s.people.length > 3) {
      now.n += 1;
      const kind = now.trait === 'hungry' && bare(s) ? 'bare' : now.trait;
      const did = WAYS[now.trait]!.keep(s, ctx, counts);
      now.did = (now.did ?? 0) + did;
      if (there && now.seen === undefined) {
        if (!now.old) shows(s, ctx, now, did || (now.n === 1 ? now.did : 0));
        else {
          now.seen = s.day;
          plays(s, now);
          tell(s, ctx, 'day-old', 13, { who: now.who });
        }
      } else if (there && years(s, now) % OWN !== OWN - 1) tell(s, ctx, 'day-year', 8, { who: now.who, by: plays(s, now), n: now.n });
      else {
        plays(s, now);
        tell(s, ctx, `day-${kind}`, there ? 8 : 4, { who: now.who, ...(now.old && { old: 1 }), ...(IDLE.includes(now.trait) && did === 0 && { none: 1 }) });
      }
    } else if (there && s.people.length > 3 && !dayOf(s, 1)) {
      const x = unseen(s);
      if (x) shows(s, ctx, x, 0, x.n);
    }
  }
  if (c.open >= 0 || mine(s) || ctx.now - ctx.here > ALONE) return;
  c.rest = busyElsewhere(ctx, 'asking') || matters(s) || asked(s) ? 0 : c.rest + ticks;
  // Whoever comes back in another life has not been there for as long, and has done it before.
  if (savesForTwo(ctx, 'owed', s.word.given) || c.rest < PAUSE || s.company < FROM || s.bucket.whose === '' || s.day - s.bucket.since < YEARS * YEAR || s.choice !== '' || s.waits !== '' || candidates(s).length < 2 || c.days.length >= MOST) return;
  c.open = s.company;
  lists(s);
  tell(s, ctx, 'day-asked', 14, c.days[0] ? { old: c.days.map((x) => `${x.who}’s day`).join(' and '), ...(c.days.length > 1 && { two: 1 }) } : {});
}

export const daySignals: Readonly<Record<string, SignalSpec<Hamlet>>> = {
  eve: { say: 'it is the evening before a day with a name', quiet: true, now: (s) => (s.calendar.days.length === 0 ? undefined : s.calendar.days.length === 1 ? `it is the evening before ${s.calendar.days[0]!.who}’s day` : 'it is the evening before a day with a name') },
};
const YES = [{ value: 'day', say: 'the day on which nothing is' }];
export const dayDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  ...Object.fromEntries(([['mark', 'say that you will give a name to {what}', true], ['unmark', 'say that nobody is going to give a name to {what} yet', false]] as const).map(([key, say, put]): [string, DeedSpec<Hamlet>] => {
    const open = (s: Hamlet) => nameless(s) && s.calendar.put > 0 !== put;
    return [key, {
      say, handOnly: true, light: true, needs: nameless,
      slots: [{ name: 'what', options: (s) => (open(s) ? YES : []) }],
      can: (s, { what }) => open(s) && what === 'day' && (!put || candidates(s).length > 0),
      act(s, _, ctx) {
        s.calendar.put = put ? Math.min(...candidates(s).map(naming)) : 0;
        s.hand = ctx.now;
        tell(s, ctx, put ? 'day-marked' : 'day-unmarked', 9);
        return true;
      },
    }];
  })),
  name: {
    say: 'give the day to {who}', handOnly: true, light: true, needs: nameless,
    comes: () => ['day-seen'],
    costs: (s, { who }) => { const d = candidates(s).find((x) => `p${x.id}` === who); return d ? `${naming(d)} ennui` : `${LEAST} ennui or more`; },
    slots: [{ name: 'who', options: (s) => (nameless(s) ? candidates(s).map((d) => ({ value: `p${d.id}`, say: d.name })) : []) }],
    can(s, { who }, ctx) { const d = nameless(s) && !isCounting(s) && candidates(s).find((x) => `p${x.id}` === who); return !!d && ctx.ennui >= naming(d); },
    act(s, { who }, ctx) {
      const d = candidates(s).find((x) => `p${x.id}` === who)!;
      ctx.spend(naming(d), `to tell all of them about ${d.name}`);
      s.hand = ctx.now;
      s.calendar.days.push({ who: d.name, trait: d.trait!, on: dayIn(d), n: 0 });
      s.calendar.put = 0;
      delete s.calendar.of;
      ctx.first('rule', `day-${d.trait}`);
      tell(s, ctx, 'day-named', 16, { who: d.name });
      return true;
    },
  },
};
/** They go on keeping it, and nobody knows why. */
export const daysAlong = (s: Hamlet): readonly Memory[] => (s.calendar.days.length > 0 ? [{ kind: 'law', key: 'days', say: s.calendar.days.map((x) => `${x.who}’s day`).join(', '), more: `${s.calendar.days.map((x) => `${x.who}’s day`).join(' and ')} will be kept, and nobody will know who that was.`, data: { days: s.calendar.days } }] : []);
export function takeDays(s: Hamlet, { days }: { days: Named[] }): void { s.calendar.days = days.map(({ who, trait, on }) => ({ who, trait, on, old: true, n: 0 })); }
export const isDays = (data: unknown): data is { days: Named[] } => typeof data === 'object' && data !== null && 'days' in data;

/** It is that day still. */
const isOn = (s: Hamlet, { who }: { who?: string | number }): boolean => dayOf(s)?.who === who;
const again = (say: (who: string, none: boolean) => string, ...more: ((who: string, none: boolean) => string)[]) => ({ so: isOn, many: 'days with a name', say: [(d: { who?: string | number; none?: string | number }) => say(String(d.who), !!d.none), ...more.map((x, i) => from(2 + i, (d) => x(String(d.who), !!d.none)))] });
const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${spelt(n)} times`);
/** What a night has made of one that nobody has seen yet, for the morning after it: in `full`, or as briefly as it goes beside something else. */
export function dayOvernight(was: Hamlet, s: Hamlet, full = true): string | undefined {
  const x = unseen(s);
  if (!x) return undefined;
  const old = was.calendar.days.find((y) => y.on === x.on);
  const [n, did] = [x.n - (old?.n ?? 0), (x.did ?? 0) - (old?.did ?? 0)];
  return n <= 0 ? undefined : `They have kept ${x.who}’s day ${times(n)}${full ? ' without you' : ''}${did > 0 ? `: ${WAYS[x.trait]!.came(did)}` : ''}.${full ? ' They would like to show you.' : ''}`;
}
/** Something new to be said of it every year, by people who have never known them. */
const year = (say: (who: string, by: string, n: number) => string) => (d: { who?: string | number; by?: string | number; n?: string | number }) => say(String(d.who), String(d.by), Number(d.n));
export const dayTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  // It is told of what they have been shown, and that stays so when the day is over.
  'day-seen': { say: [({ who, kind, by, late, came }) => {
    const { hangs, scene, came: sum } = (WAYS[kind as Trait] ?? WAYS.hungry)!;
    const all = `All of them have dressed up as ${who}, ${by} most of all, and ${hangs} hangs on a string at every door. ${scene}`;
    return late ? `${who}’s day has come and gone ${times(Number(late))}, and nobody has shown you. So they have done it once more, on the wrong day, for you. ${all}` : `This is ${who}’s day, and you are there for it. ${all}${came ? ` ${sum(Number(came)).replace(/^./, (x) => x.toUpperCase())}.` : ''}`;
  }] },
  'day-year': { so: isOn, many: 'days with a name', say: [
    year((x, b) => `${x}’s day. This year ${b} is ${x}, and has been practising since the last time.`),
    year((x, b) => `${x}’s day. It is ${b} who is ${x} this time. The others say that it was better last year.`),
    year((x, b) => `${x}’s day. ${b} is ${x}, and does the walk. Nobody remembers whether ${x} had a walk. They have looked at you.`),
    year((x, b) => `${x}’s day. They have asked you whether ${b} does ${x} well. You have said yes, and ${b} has gone off very upright.`),
    year((x, b) => `${x}’s day. ${b} has been ${x} since before breakfast, and has been asked to stop when it gets dark.`),
    year((x, b) => `${x}’s day. ${b} is ${x} this year, and has told a child something about you that only ${x} could have known.`),
    year((x, b) => `${x}’s day. Two of them wanted to be ${x} this year. It is ${b}. The other one is being ${x} as well, behind the houses.`),
    year((x, b, n) => `${x}’s day, which makes ${spelt(n)} of them. ${b} is ${x}, and has said that it gets easier with every year that nobody knew ${x}.`),
  ] },
  'day-asked': { stays: nameless, say: [(d) => (d.old
    ? `They have gone through the year, and there is another day on which nothing is. It is not that they mind. But there is ${String(d.old).includes('’s day') ? d.old : `${d.old}’s day`}, and ${d.two ? 'those two have only each other' : 'that one is all by itself'}. They would like you to say who it could be.`
    : 'They have gone through all the days of the year, and there is one on which nothing is. It is not that they mind. But they would like to call it after somebody who is dead, and nobody down there has ever known anybody for long. They want to count once more, and then they will all look at you.')] },
  'day-marked': { say: [() => 'You have said that you will think of somebody. They have put a small cross on the day, so that nobody uses it for anything.', from(2, () => 'The cross is back on the day. It is a little deeper this time.')] },
  'day-unmarked': { say: [() => 'You have said that it can wait. They have rubbed the cross out. One can still see where it was.'] },
  'day-named': { say: [(d) => `“${d.who},” you said, and then you told them, all of them at once, until it was light, and they had questions. Somebody has written it down on the day. From now on there is a ${d.who}’s day, and whoever is born tomorrow will think that there always has been.`] },
  'day-old': { so: isOn, say: [(d) => `They have put up the flags. It is ${d.who}’s day, they say. You have asked who that was. Nobody knows. It has always been like that. One does as ${d.who} did. They have asked why you want to know.`] },
  'day-thrifty': again((x) => `It is ${x}’s day. Nobody has eaten anything. It is all lying there, wrapped up, with string round it, and the string is to be handed back.`, (x) => `${x}’s day. They have sat before their bowls until the evening, and looked at one another, and then put the lids on.`),
  'day-counts': again((x) => `It is ${x}’s day. They have stood in a row and counted each other, and it came out even. Nobody had wanted to be the one who is missing.`, (x) => `${x}’s day. They have counted each other twice, since the first time there was one too many, and nobody has gone home.`),
  'day-afraid': again((x) => `It is ${x}’s day. There is a light in front of every door. Nobody down there is afraid of anything today, and nobody has gone to bed.`, (x) => `${x}’s day. They have put lights along the whole street, as far as the last house, and one after that.`),
  'day-bare': again((x) => `It is ${x}’s day. There was to be a second helping, and there is hardly enough for a first one. They have all said that they could not eat another thing.`, (x) => `${x}’s day. They have passed the bowls round once more, as one does on it, and nobody has mentioned that they were empty.`, (x) => `${x}’s day. “One more,” they say, and look at the barn, and then they say it more quietly.`),
  'day-hungry': again((x) => `It is ${x}’s day. Everybody has had a second helping, and somebody has set a bowl for ${x}, and somebody has eaten that.`, (x) => `${x}’s day. “One more,” they say to each other, as ${x} is said to have said.`),
  'day-gentle': again((x, none) => `It is ${x}’s day. Nobody has slammed a door. ${none ? 'Everybody is on good terms already, and they have asked one another' : 'Two who could not stand each other have asked'} whether the other one is warm enough.`, (x) => `${x}’s day. Everybody holds things as if they were somebody else’s, and whoever was ill has got up, so as not to be a trouble.`),
  'day-sings': again((x) => `It is ${x}’s day. They have all sung it, with the verse that nobody can reach, and whoever had nobody has stood a little closer to somebody.`, (x) => `${x}’s day. Whoever does not know the words hums. By the end they are all humming.`),
  'day-why': again((x, none) => `It is ${x}’s day. Everybody has asked why, all day long, and today it has to be answered. ${none ? 'Nobody knows any more than yesterday' : 'Some of them know more than yesterday'}, and all of them are very tired.`, (x) => `${x}’s day. “Why,” says a child. “Because it is ${x}’s day,” say the others, and then they have to explain that as well.`),
  'day-tells': again((x) => `It is ${x}’s day. Everybody has told everybody everything. By noon there was nothing left, and some have told things that they did not know.`, (x) => `${x}’s day. What nobody was ever to hear has been round the village by breakfast.`),
  'day-restless': again((x, none) => `It is ${x}’s day. ${none ? 'In the morning they all got up and walked round the houses, and by the evening everybody was back where they had been.' : 'In the morning they all got up and went where they would rather be. It has taken until the evening to find out who is where.'}`, (x, none) => `${x}’s day. Nobody has sat down. ${none ? 'They have stood where they always stand, on the other leg.' : 'Whoever wanted to be somewhere else is there now, and has nodded to whoever was there already.'}`),
  'day-stubborn': again((x) => `It is ${x}’s day. Everybody has stayed exactly where they were, on principle. They are going to keep that up for a week.`, (x) => `${x}’s day. “No,” they say, before anybody has asked, and are very pleased with one another.`),
};
/** What stands with the weather. */
export const sayDay = (s: Hamlet): string => { const d = isOnNow(s); return d ? `${d.who}’s day. ` : ''; };
