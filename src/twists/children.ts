import { but, cardsHeld, mind, nameOf, placeOf, roomFor, titleOf } from '../core/habits.ts';
import type { Ctx, Habit, HabitDraft, Life, Mind, Tick, Twist } from '../core/types.ts';
import { nameVariant, takenBy, variants, wouldDo } from '../core/vary.ts';

/**
 * A habit that has been called often enough has a child: itself, but for one card. The child does nothing. It lies awake
 * during an absence and goes through it its own way, which the page works out when it is asked, and it takes the place of
 * its parent only when it is told to.
 */
interface Line {
  /** How often it has been called since it last had a child, and after how many times it has one. */
  n: number;
  at: number;
  /** How many have come before it: a grandchild is of the third. */
  generation: number;
  /** The names of its children who were sent to bed. */
  no: string[];
  /** When its cards were last written: whoever is rewritten is somebody else. */
  made: Tick;
}
export interface Young {
  parent: number;
  /** When the cards of its parent were written. */
  made: Tick;
  name: string;
  ifs: Habit['ifs'];
  dos: Habit['dos'];
  /** What is different about it. */
  what: What;
  /** When it was born, or -1 while it has still to show that it can do anything, and anything else than its parent. */
  born: Tick;
  tries: number;
  acts: boolean;
  differs: boolean;
  /** How many absences it has lain awake in. */
  nights: number;
}
type What = 'less' | 'more' | 'number' | 'other';
export interface Children {
  lines: Record<string, Line>;
  young: Young[];
  /** What a habit was called before there were several. */
  names: Record<string, string>;
  /** Whose place a child has taken, and the cards it did so with. */
  after: Record<string, { parent: number; cards: string }>;
  /** What kind of child was answered last. */
  last: string;
  away: boolean;
}

const YOUNG = 6;
const SOON = 3;
const LONGEST = 240;
/** How many of them there are at a time, in all families. */
const MOST = 3;
/** Children sent to bed, after which there are no more. */
const ENOUGH = 3;
/** Calls in which a child has to have done something else than its parent, or it is never heard of. */
const TRIES = 8;
/** Absences after which one that nobody has answered grows out of it, and the seconds that make an absence. */
const NIGHTS = 2;
const ABSENCE = 900;
/** Times that the first child to have its way has done it, when its parent is heard of again. */
const WATCHED = 5;
/** Seconds from beat to beat, with somebody there and without. */
const BEAT = 60;
const SLOW = 600;

const line = (h: Habit, generation = 1): Line => ({ n: 0, at: YOUNG, generation, no: [], made: h.made });
const cardsOf = (h: Habit) => JSON.stringify([h.when, h.ifs, h.dos]);
const stateOf = (life: Life) => life.pastimes.children?.s as Children | undefined;
/** What has become second nature has no children: nobody can change what they do not notice. What was kept has had a whole life to be noticed in. */
const settledDown = (life: Life, h: Readonly<Habit>) => h.nature && !life.kept.some((k) => k.kind === 'habit' && k.data === h.id);
const parentOf = (life: Life, y: Young) => life.habits.find((h) => h.id === y.parent && h.on && h.made === y.made && !settledDown(life, h));
/** The room there is for a child in the place of its parent, which may take none. */
const roomBy = (life: Life, parent: Habit) => mind(life) - cardsHeld(life) + (parent.nature ? 0 : roomFor(life, parent));

/** Those of one pastime with the same kind of card changed are the same question over again. */
const kindOf = (y: Young) => `${placeOf({ when: y.dos[0]!, dos: y.dos })} ${y.what}`;
export const likeTheLast = (life: Life, y: Young): boolean => stateOf(life)?.last === kindOf(y);

/** The child of a habit that waits to be let have its way, or to be sent to bed. */
export const childOf = (life: Life, h: Habit): Young | undefined =>
  stateOf(life)?.young.find((y) => y.parent === h.id && y.born >= 0 && parentOf(life, y) === h);

/** Whose place a habit has taken, for as long as neither has been changed. */
export function before(life: Life, h: Habit): Habit | undefined {
  const after = stateOf(life)?.after[h.id];
  return after?.cards === cardsOf(h) ? life.habits.find((x) => x.id === after.parent && !x.on) : undefined;
}

export const children: Twist<Children> = {
  id: 'children', no: -4, name: 'The family', v: 2,
  rule: 'Habits have children, and a child is not quite its parent.',
  migrations: { 1: (s, life) => homecoming(s as Old, life) },

  begin: () => ({ lines: {}, young: [], names: {}, after: {}, last: '', away: false }),

  may(s, h, ctx) {
    if (settledDown(ctx.mind!.life, h) || h.dos.some((d) => d.p === 'children')) return true;
    let l = s.lines[h.id];
    if (l?.made !== h.made) {
      l = s.lines[h.id] = line(h);
      for (const list of [s.names, s.after]) delete list[h.id];
    }
    const y = s.young.find((x) => x.parent === h.id && x.made === h.made);
    if (!y) {
      l.n += 1;
      const parent = l.n === WATCHED && before(ctx.mind!.life, h);
      if (parent && ctx.first('rule', 'watched')) ctx.tell('watched', 9, { who: called(h, ctx), parent: called(parent, ctx) });
      // The first of all does not keep anybody waiting.
      if (l.n >= ('rule:children.born' in ctx.mind!.life.firsts ? l.at : SOON) && l.no.length < ENOUGH && !full(s)) conceive(s, l, h, ctx);
    } else if (y.born < 0) grow(s, l, h, y, ctx);
    return true;
  },

  beat(s, ctx) {
    const { life } = ctx.mind!;
    const there = new Set(life.habits.map((h) => String(h.id)));
    for (const list of [s.lines, s.names, s.after]) for (const id of Object.keys(list)) if (!there.has(id)) delete list[id];
    s.young = s.young.filter((y) => parentOf(life, y));
    const away = ctx.now - ctx.here > ABSENCE;
    if (away && !s.away) {
      s.young = s.young.filter((y) => y.nights < NIGHTS);
    }
    // Whoever comes back hears of those who have something to show.
    if (!away && s.away) for (const y of s.young) if (y.born >= 0) {
      y.nights += 1;
      ctx.signal('awake', `h${y.parent}`);
    }
    s.away = away;
    return away ? SLOW : BEAT;
  },

  signals: { born: { say: 'a habit has had a child' }, awake: { say: 'a child has lain awake', once: true } },
  senses: {
    what: {
      say: 'what the child does differently', read: (s, ctx) => s.young.find((y) => `h${y.parent}` === ctx.subject)?.what ?? 'other',
      show: (v) => WHAT.find((x) => x.value === v)!.say, options: () => WHAT,
    },
  },
  deeds: {
    let: {
      say: 'let {which} have its way', chore: 'giving in to children', called: ({ which }) => `let ${ofIts(which)} have its way`,
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? [{ value: '@it', say: 'the child' }] : s.young.filter((y) => y.born >= 0).map((y) => ({ value: `h${y.parent}`, say: 'the child' }))) }],
      can(s, args, ctx) {
        const { life } = ctx.mind!;
        const y = youngOf(s, args.which, ctx);
        const parent = y && parentOf(life, y);
        return !!parent && roomFor(life, { ...parent, ...y }) <= roomBy(life, parent);
      },
      because: (s, args, ctx) => (youngOf(s, args.which, ctx) ? 'there was no room for it in your mind' : childless(ctx)),
      act(s, args, ctx) {
        const y = youngOf(s, args.which, ctx)!;
        const parent = parentOf(ctx.mind!.life, y)!;
        const { generation } = s.lines[parent.id]!;
        const child = ctx.mind!.write({ name: y.name, when: parent.when, ifs: y.ifs, dos: y.dos }, parent.id);
        ctx.mind!.rest(parent.id, false);
        answered(s, y);
        s.lines[child.id] = line(child, generation + 1);
        s.after[child.id] = { parent: parent.id, cards: cardsOf(child) };
        // One that has a name of its own begins a family of its own.
        if (nameOf(ctx.mind!.pastimes, child) !== child.name) s.names[child.id] = s.names[parent.id] ?? titleOf(ctx.mind!.pastimes, parent);
        if (generation > 1 && ctx.first('rule', 'third')) ctx.tell('third', 10, { who: called(child, ctx) });
        else {
          ctx.first('rule', 'better');
          ctx.tell('better', 6, { who: called(child, ctx), parent: called(parent, ctx) });
        }
        return true;
      },
    },
    back: {
      say: 'send {which} to bed', chore: 'sending children to bed', called: ({ which }) => `send ${ofIts(which)} to bed`,
      slots: [{
        name: 'which',
        options: (s, forHabit) => (forHabit ? [{ value: '@it', say: 'the child' }] : s.young.filter((y) => y.born >= 0).map((y) => ({ value: `h${y.parent}`, say: 'the child' }))),
      }],
      can: (s, args, ctx) => !!youngOf(s, args.which, ctx),
      because: (_, __, ctx) => childless(ctx),
      act(s, args, ctx) {
        const y = youngOf(s, args.which, ctx)!;
        answered(s, y);
        refused(s, parentOf(ctx.mind!.life, y)!, y, 'bed', ctx);
        return true;
      },
    },
    // Nobody tells a habit whose place was taken, so only a hand has any use for it.
    home: {
      say: 'have the parent of {which} back', called: () => 'have the parent of a certain habit back',
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? [] : Object.keys(s.after).map((id) => ({ value: `h${id}`, say: 'it' }))) }],
      can: (_, args, ctx) => !!grown(args.which, ctx),
      because: () => 'its parent was not there any more, or there was no room for it',
      act(s, args, ctx) {
        const { child, parent } = grown(args.which, ctx)!;
        for (const list of [s.lines, s.names, s.after]) delete list[child.id];
        s.young = s.young.filter((y) => y.parent !== child.id);
        ctx.mind!.forget(child.id);
        ctx.mind!.rest(parent.id, true);
        refused(s, parent, child, 'sent', ctx);
        return true;
      },
    },
  },
  tales: {
    first: { say: [(d) => `“${d.parent}” has a child: “${d.who}”. It is not allowed to touch anything. When you are gone it lies awake and goes through all of it once more, its own way.`] },
    born: { many: 'births among the habits', say: [(d) => `“${d.parent}” has had a child: “${d.who}”. It has been told not to touch anything.`] },
    better: { many: 'habits that gave way to their children', say: [
      (d) => `“${d.who}” does it now. “${d.parent}” has moved over, and is watching its hands.`,
      (d) => `“${d.parent}” has gone to lie down. “${d.who}” has started before anybody had finished telling it how.`,
    ] },
    watched: { say: [(d) => `“${d.parent}” has watched “${d.who}” do it five times now. It has not said anything, five times. It would come back if it were asked.`] },
    bed: { many: 'children sent to bed', say: [
      (d) => `“${d.who}” has been sent to bed. It can be heard explaining it to the wall.`,
      (d) => `“${d.who}” has gone to bed. “${d.parent}” had not noticed that anybody was up.`,
    ] },
    settled: { say: [(d) => `“${d.who}” has had three children who knew better, and you believed none of them. It will have no more.`] },
    third: { say: [(d) => `“${d.who}” is a grandchild. Nobody is left who heard you say what you wanted.`] },
    sent: { say: [(d) => `You sent “${d.who}” away. “${d.parent}” does not say thank you, and starts at once.`] },
    // They stand in stories from when a child took the place of its parent without asking.
    worse: { bad: true, many: 'children who knew better, and did not', say: [(d) => `“${d.who}” wanted to do it another way. It has been done another way. “${d.parent}” is back.`] },
    word: { say: [(d) => `“${d.who}” is waiting for something else than its parent waited for. Nobody has told it to.`] },
  },
};

const WHAT: readonly { value: What; say: string }[] = [
  { value: 'less', say: 'to ask one thing less' }, { value: 'more', say: 'to ask one thing more' },
  { value: 'number', say: 'to ask it a little differently' }, { value: 'other', say: 'to do it to somebody or something else' },
];

/** The child of the habit that it is about, or that of a certain one. */
const ofIts = (which = ''): string => (which.startsWith('@') ? 'the child' : 'a certain child');
const called = (h: Pick<HabitDraft, 'name' | 'when' | 'dos'>, ctx: Ctx) => titleOf(ctx.mind!.pastimes, h, ctx.mind!.life);
const idOf = (which = '', ctx: Ctx) => {
  const about = which === '@it' ? ctx.subject : which;
  return /^h\d/.test(about) ? Number(about.slice(1)) : -1;
};
const childless = (ctx: Ctx): string => (/^h\d/.test(ctx.subject) ? 'the child was not there any more' : 'it was not about a child');
const youngOf = (s: Children, which: string | undefined, ctx: Ctx) => s.young.find((y) => y.parent === idOf(which, ctx) && y.born >= 0 && parentOf(ctx.mind!.life, y));

/** A child that has the place of its parent, and room for the parent to have it back. */
function grown(which: string | undefined, ctx: Ctx) {
  const { life } = ctx.mind!;
  const child = life.habits.find((h) => h.id === idOf(which, ctx));
  const parent = child && before(life, child);
  return parent && (parent.nature || roomFor(life, parent) <= mind(life) - cardsHeld(life) + (child.on ? roomFor(life, child) : 0)) ? { child, parent } : undefined;
}

function answered(s: Children, y: Young) {
  s.young.splice(s.young.indexOf(y), 1);
  s.last = kindOf(y);
}

/** One more way that the player does not want, and after a few of them it is asked no more. */
function refused(s: Children, parent: Habit, child: Pick<HabitDraft, 'name' | 'dos'>, how: 'bed' | 'sent', ctx: Ctx) {
  const l = (s.lines[parent.id] ??= line(parent));
  l.no.push(child.name);
  l.n = 0;
  const settled = l.no.length === ENOUGH;
  ctx.first('rule', settled ? 'settled' : how);
  if (settled) ctx.tell('settled', 12, { who: called(parent, ctx) });
  else ctx.tell(how, 5, { who: called({ ...child, when: parent.when }, ctx), parent: called(parent, ctx) });
}

/** What each habit is called by its cards, which all copies of a life share. */
const titles = new WeakMap<Habit['dos'], Pick<Habit, 'name' | 'when'> & { pastimes: Mind['pastimes']; title: string }>();
function titleIn(pastimes: Mind['pastimes'], h: Habit): string {
  const known = titles.get(h.dos);
  if (known && known.name === h.name && known.when === h.when && known.pastimes === pastimes) return known.title;
  const title = titleOf(pastimes, h);
  titles.set(h.dos, { name: h.name, when: h.when, pastimes, title });
  return title;
}

/** Thinks of a child. Nobody hears of it until it has shown what it can do. */
function conceive(s: Children, l: Line, h: Habit, ctx: Ctx) {
  const { life, pastimes } = ctx.mind!;
  const old: HabitDraft = { name: s.names[h.id] ?? titleOf(pastimes, h), when: h.when, ifs: h.ifs, dos: h.dos };
  const spare = roomBy(life, h);
  const taken = takenBy(pastimes, life, old, new Set([...life.habits.map((x) => titleIn(pastimes, x)), ...s.young.map((y) => y.name), ...l.no]));
  // One that waits for something else is no child of this one.
  const some = variants(pastimes, life, old).filter((v) => v.card !== 0 && roomFor(life, v.draft) <= spare);
  // A card too many is the least interesting thing to be told of.
  const weight = (card: number) => (card === -1 ? 3 : 6);
  // To find a name takes the longest, so only as many are asked for theirs as it takes.
  const kinds = [...new Set(some.map((v) => v.card))].filter((card) => some.some((v) => v.card === card && !taken(v)));
  if (kinds.length === 0) return later(l);
  let lot = ctx.roll(h.id * 2, kinds.reduce((n, c) => n + weight(c), 0));
  const card = kinds.find((c) => (lot -= weight(c)) < 0)!;
  const alike = some.filter((v) => v.card === card && !taken(v));
  const pick = alike[ctx.roll(h.id * 2 + 1, alike.length)]!;
  const { ifs, dos } = pick.draft;
  const what = card === -1 ? 'more' : card > h.ifs.length ? 'other' : ifs.length < h.ifs.length ? 'less' : 'number';
  const y: Young = { parent: h.id, made: h.made, name: nameVariant(pastimes, life, old, pick), ifs, dos, what, born: -1, tries: 0, acts: false, differs: false, nights: 0 };
  s.young.push(y);
  grow(s, l, h, y, ctx);
}

/** Whether there are as many of them as there is time for in one night. Nobody else is born until one has gone. */
function full(s: Children): boolean {
  let n = 0;
  for (const y of s.young) if (y.born >= 0) n += 1;
  return n >= MOST;
}

function later(l: Line) {
  [l.n, l.at] = [0, Math.min(LONGEST, l.at * 2)];
}

/** Holds a child that is not born yet against its parent, at a moment when the parent is called. */
function grow(s: Children, l: Line, h: Habit, y: Young, ctx: Ctx) {
  // It waits for its like to be answered, so that those who are born ask different things.
  if (full(s) || s.young.some((x) => x.born >= 0 && kindOf(x) === kindOf(y))) return;
  const { life, pastimes } = ctx.mind!;
  const asked = but(ctx, { habit: h.id });
  const mine = wouldDo(pastimes, life, y, asked);
  y.acts ||= mine.length > 0;
  y.differs ||= JSON.stringify(mine) !== JSON.stringify(wouldDo(pastimes, life, h, asked));
  if (!y.acts || !y.differs) {
    if (++y.tries < TRIES) return;
    s.young.splice(s.young.indexOf(y), 1);
    return later(l);
  }
  y.born = ctx.now;
  l.n = 0;
  ctx.first('sense', 'what');
  const names = { who: called({ ...y, when: h.when }, ctx), parent: called(h, ctx) };
  // The first is news. The others are heard of when their night is.
  if (ctx.first('rule', 'born')) ctx.tell('first', 12, names);
  else ctx.tell('born', 1, names);
  ctx.signal('born', `h${h.id}`);
}

/** What this rule kept when a child worked in the place of its parent, and the better of the two stayed. */
interface Old {
  lines: Record<string, { parent: number; born: number; made: number }>;
  names: Record<string, string>;
}

/** Every parent has its place again, unless the player has laid the child that had it to rest. Nothing goes that a player has written. */
function homecoming({ lines, names }: Old, life: Life): Children {
  const s: Children = { lines: {}, young: [], names: {}, after: {}, last: '', away: false };
  const wrote = (h: Habit) => !names[h.id] || lines[h.id]?.made !== h.made || lines[h.id]!.born < 2;
  for (const child of life.habits.filter((h) => !wrote(h))) {
    const parent = life.habits.find((h) => h.id === lines[child.id]!.parent);
    if (!parent) continue;
    parent.on ||= child.on;
    life.habits = life.habits.filter((h) => h !== child);
  }
  // What was second nature was only laid aside, and whoever came after it stood beside it.
  life.habits.forEach((h, i) => {
    if (!h.nature || h.on) return;
    const next = life.habits[i + 1];
    if (next && names[next.id] && wrote(next)) return;
    h.on = true;
    if (next && !wrote(next)) next.on = false;
  });
  for (const h of life.habits) if (names[h.id]) [s.names[h.id], s.lines[h.id]] = [names[h.id]!, line(h)];
  return s;
}
