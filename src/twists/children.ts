import { cardsHeld, mind, roomFor, titleOf } from '../core/habits.ts';
import type { Ctx, Habit, HabitDraft, Life, Twist } from '../core/types.ts';
import { variants } from '../core/vary.ts';

/** A habit that has been called often enough has a child: itself, but for one card. The better of the two is the one that stays. */
interface Line {
  /** How well things went each time it was called: how often, and together. */
  n: number;
  sum: number;
  /** After how many times it has a child. */
  at: number;
  parent: number;
  /** The card that tells it from its parent. */
  card: number;
  /** How many have come of this family. */
  born: number;
  /** How many of its children did no better than it. */
  vain: number;
  /** When its cards were last written: whoever is rewritten is somebody else. */
  made: number;
}
export interface Children {
  lines: Record<string, Line>;
  /** What a parent was called before there were several. */
  names: Record<string, string>;
}

const YOUNG = 6;
const SOON = 3;
const LONGEST = 240;
/** Children that did worse, after which a habit is as good as it gets. */
const ENOUGH = 3;
/** How much worse, of 1000, a child may do without being sent away. */
const PATIENCE = 15;
const NUMERALS = ['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const line = (h: Habit): Line => ({ n: 0, sum: 0, at: YOUNG, parent: 0, card: -1, born: 1, vain: 0, made: h.made });
const well = (l: Line) => Math.round(l.sum / Math.max(1, l.n));

/** Whose child a habit is, for as long as the two are still being compared. */
export const parentOf = (life: Life, h: Habit): { parent: Habit; card: number } | undefined => {
  const l = (life.pastimes.children?.s as Children | undefined)?.lines[h.id];
  const parent = l && l.made === h.made ? life.habits.find((x) => x.id === l.parent) : undefined;
  return parent && { parent, card: l!.card };
};

export const children: Twist<Children> = {
  id: 'children', no: -4, name: 'The family', v: 1,
  rule: 'Habits have children, and a child is not quite its parent.',

  begin: () => ({ lines: {}, names: {} }),

  // Whoever is called and does nothing has to be judged by that as well.
  may(s, h, ctx) {
    if (h.dos[0]!.p === 'children') return true;
    const { life, pastimes } = ctx.mind!;
    let l = s.lines[h.id];
    if (!l || l.made !== h.made) l = s.lines[h.id] = line(h);
    const place = h.dos[0]!.p;
    l.n += 1;
    const there = life.pastimes[place];
    l.sum += (there && pastimes.get(place)?.fares?.read(there.s)) ?? 500;
    // The first of all does not keep anybody waiting.
    if (l.n < ('rule:children.born' in life.firsts || h.nature ? l.at : SOON)) return true;
    const parent = life.habits.find((x) => x.id === l.parent);
    if (l.vain >= ENOUGH) return true;
    if (parent && !settle(s, l, h, parent, ctx)) return false;
    bear(s, l, h, ctx);
    return true;
  },

  beat(s, ctx) {
    const { habits } = ctx.mind!.life;
    for (const id of Object.keys(s.lines)) if (!habits.some((h) => h.id === Number(id))) delete s.lines[id];
    return 3600;
  },

  signals: { born: { say: 'a habit has had a child' } },
  senses: {},
  deeds: {
    back: {
      say: 'send the child away and have the parent back', chore: 'sending children away', answers: 'born',
      slots: [{ name: 'which', options: (s, forHabit) => (forHabit ? [{ value: '@it', say: '' }] : Object.entries(s.lines).filter(([, l]) => l.parent).map(([id]) => ({ value: `h${id}`, say: 'the child' }))) }],
      can: (s, args, ctx) => pair(s, args.which ?? '', ctx) !== undefined,
      act(s, args, ctx) {
        const { child, parent } = pair(s, args.which ?? '', ctx)!;
        returns(s, child, parent, ctx);
        if (!vain(s, parent, ctx)) ctx.tell('sent', 5, { who: child.name, parent: parent.name });
        return true;
      },
    },
  },
  tales: {
    born: { many: 'births among the habits', say: [
      (d) => `“${d.parent}” has had a child. They have called it “${d.who}”. It does everything its parent did, but for one thing.`,
      (d) => `There is a “${d.who}” now. “${d.parent}” has gone to lie down, and is telling it how things are done.`,
    ] },
    better: { many: 'habits that did better than their parents', say: [
      (d) => `“${d.who}” does it better than “${d.parent}” did. “${d.parent}” has said so, and left.`,
      (d) => `“${d.parent}” has gone for good. “${d.who}” has kept the name and nothing else.`,
    ] },
    worse: { bad: true, many: 'children who knew better, and did not', say: [
      (d) => `“${d.who}” wanted to do it another way. It has been done another way. “${d.parent}” is back.`,
      (d) => `“${d.parent}” has got up again, without a word, and taken the work out of “${d.who}”’s hands.`,
    ] },
    settled: { say: [(d) => `“${d.who}” has had three children who knew better. It will have no more. It has looked into every other way of doing this, and there is none.`] },
    third: { say: [(d) => `“${d.who}” is a grandchild. Nobody is left who heard you say what you wanted.`] },
    sent: { say: [(d) => `You sent “${d.who}” away. “${d.parent}” does not say thank you, and starts at once.`] },
    word: { say: [(d) => `“${d.who}” is waiting for something else than its parent waited for. Nobody has told it to.`] },
  },
};

function pair(s: Children, which: string, ctx: Ctx) {
  const id = Number((which === '@it' ? ctx.subject : which).slice(1));
  const { habits } = ctx.mind!.life;
  const child = habits.find((h) => h.id === id);
  const parent = child && habits.find((h) => h.id === s.lines[id]?.parent);
  return parent && { child, parent };
}

/** The child goes and the parent does it again, and takes its time before the next one. */
function returns(s: Children, child: Habit, parent: Habit, ctx: Ctx) {
  const l = (s.lines[parent.id] ??= line(parent));
  l.born = s.lines[child.id]?.born ?? l.born;
  l.at = Math.min(LONGEST, l.n + l.at * 2);
  delete s.lines[child.id];
  ctx.mind!.forget(child.id);
  ctx.mind!.rest(parent.id, true);
}

/** One more child came to nothing. After a few of them there are no more. */
function vain(s: Children, parent: Habit, ctx: Ctx): boolean {
  if (++s.lines[parent.id]!.vain !== ENOUGH) return false;
  ctx.first('rule', 'settled');
  ctx.tell('settled', 12, { who: parent.name });
  return true;
}

/** Whether the child stays. */
function settle(s: Children, l: Line, h: Habit, parent: Habit, ctx: Ctx): boolean {
  const old = s.lines[parent.id];
  const names = { who: h.name, parent: parent.name };
  // What was kept, or is second nature, gives way only to what is plainly better.
  if (old && well(l) < well(old) + (parent.nature ? PATIENCE : -PATIENCE)) {
    returns(s, h, parent, ctx);
    ctx.first('failure', 'worse');
    if (!vain(s, parent, ctx)) ctx.tell('worse', 7, names);
    return false;
  }
  // What was kept from another life, or made second nature, is only laid aside.
  if (!parent.nature) ctx.mind!.forget(parent.id);
  delete s.lines[parent.id];
  l.parent = 0;
  if (l.born > 2 && ctx.first('rule', 'third')) ctx.tell('third', 10, { who: h.name });
  else {
    ctx.first('rule', 'better');
    ctx.tell('better', 6, names);
  }
  return true;
}

function bear(s: Children, l: Line, h: Habit, ctx: Ctx) {
  const { life, pastimes } = ctx.mind!;
  const old: HabitDraft = { name: h.name, when: h.when, ifs: h.ifs, dos: h.dos };
  const spare = mind(life) - cardsHeld(life) + (h.nature ? 0 : roomFor(life, h));
  const fit = variants(pastimes, life, old).filter((v) => roomFor(life, v.draft) <= spare);
  // A number is the likeliest thing to be got wrong. What it waits for comes last, and never in the first generation.
  const weight = (card: number) => (card === 0 ? (l.born > 1 ? 1 : 0) : card === -1 ? 3 : 6);
  const kinds = [...new Set(fit.map((v) => v.card))].filter((c) => weight(c) > 0);
  if (kinds.length === 0) {
    l.at += YOUNG;
    return;
  }
  let lot = ctx.roll(h.id * 2, kinds.reduce((n, c) => n + weight(c), 0));
  const card = kinds.find((c) => (lot -= weight(c)) < 0)!;
  const alike = fit.filter((v) => v.card === card);
  const { draft } = alike[ctx.roll(h.id * 2 + 1, alike.length)]!;
  const name = (s.names[h.id] ?? titleOf(pastimes, h));
  const born = l.born + 1;
  ctx.mind!.rest(h.id, false);
  const child = ctx.mind!.write({ ...draft, name: `${name} ${NUMERALS[born] ?? `the ${born}th`}` }, h.id);
  s.names[child.id] = name;
  s.lines[child.id] = { ...line(child), at: Math.min(LONGEST, l.at + (l.at >> 1)), parent: h.id, card: card === -1 ? draft.ifs.length : card, born };
  const first = ctx.first('rule', 'born');
  if (card === 0 && ctx.first('rule', 'word')) ctx.tell('word', 9, { who: child.name });
  else ctx.tell('born', first ? 12 : 5, { who: child.name, parent: h.name });
  ctx.signal('born', `h${child.id}`);
}

