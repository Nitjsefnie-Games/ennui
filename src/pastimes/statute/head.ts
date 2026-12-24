import type { Ctx, DeedSpec, SenseSpec, TaleSpec } from '../../core/types.ts';
import { keptElsewhere } from '../gifts.ts';
import { from, has, yes } from '../tongue.ts';
import { pledged } from './keeping.ts';
import { atomsOf, countsAs, hourOf, sayLaw, sayWay, wayOf, type Law, type Outcome, type Person } from './law.ts';
import type { Statute } from './rules.ts';
import { costs, leaves, putBy } from './sides.ts';
import { speak } from './tongue.ts';
import { COINED, isCoined, keyOf, sayAtom, THINGS } from './words.ts';
import { WANTS } from './wants.ts';

/**
 * A line on its head. Under a tidy board nobody comes to harm, and nobody gets anything but turnips. For one day everybody has to do what a line forbids, in every sense that its words have by then:
 * the more it has come to mean, the more there is to do, and the more ennui it takes. What somebody has done that day cannot well be forbidden on the next, so its words lose that. And one
 * thing that was done may stay: from then on nobody minds it, and no line speaks of it.
 */
export interface Head {
  /** Somebody has thought of it. */
  open: boolean;
  /** Days without anything for the law in a row, days with turnips since the last such day, and all days since anybody could have thought of it. */
  calm: number;
  turnips: number;
  days: number;
  /** The line that everybody has to keep the other way round tomorrow, or 0. */
  next: number;
  /** How much they had got used to it by the last time, and at which second of company that was. */
  heat: number;
  at: number;
  /** What was done on the last such day, for as long as nobody has said which of it is to stay, if any. */
  left: string[];
}
/** Something that nobody minds, and at which second of company it was last done. */
export interface Custom { act: string; at: number }

export const noHead = (): Head => ({ open: false, calm: 0, turnips: 0, days: 0, next: 0, heat: 0, at: 0, left: [] });

/** So many days all has to have been well before anybody asks, how often they ask after that, and after how many days they do in any case. */
const CALM = 3;
const AGAIN = 6;
const LONG = 30;
/** Seconds of company until they are a little easier to please again. */
const COOLS = 1200;
const LEAST = 8;
const MOST = 240;
/** So many ways of doing what a line forbids make it dearer by one. */
const WAYS = 6;
/** There is room for so many customs, and one that nobody has kept for so many seconds of company is none. */
const ROOM = 2;
export const roomFor = (s: Statute): number => ROOM + Number(s.street.includes('board.b'));
const FORGOTTEN = 2400;

const heat = (s: Statute): number => Math.max(0, s.head.heat - Math.floor((s.time - s.head.at) / COOLS));
/** All that a line has come to mean, by its two largest words. */
const senses = (s: Statute, law: Law): { acts: string[]; things: string[] } => ({ acts: countsAs(s, law.act).filter((a) => a !== 'act:wipe' && a !== 'act:add' && a !== 'act:atone' && !isCoined(a)), things: countsAs(s, law.thing).filter((a) => a !== 'thing:word' && !isCoined(a)) });
/** What it takes: more the more there is to do, half as much again each time, and less for every day of turnips. */
export function price(s: Statute, law: Law): number {
  const { acts, things } = senses(s, law);
  const n = LEAST + Math.floor((acts.length * things.length) / WAYS);
  return Math.min(MOST, Math.max(LEAST, Math.floor((n * (2 + heat(s))) / 2) - Math.min(s.head.turnips, Math.floor(n / 3))));
}
/** Whether it is offered to whoever looks: when it has been quiet, or when the last time is long over. */
export const tempts = (s: Statute): boolean => (s.head.calm >= CALM || heat(s) === 0) && heads(s).length > 0;
/** The lines that can be stood on their heads. */
export const heads = (s: Statute): Law[] => (!s.head.open || s.head.next > 0 || s.last.fest || s.last.still || (s.end > 0 && s.end < 9) || s.keep.told > 0 && s.how === '' ? [] : s.laws.filter((l) => !l.must && l.by === 'you' && senses(s, l).acts.length > 0 && senses(s, l).things.length > 0));

/** What each of them does on such a day: something else than the others, and rather what the line has only come to mean. */
export function festive(s: Statute, law: Law, ctx: Ctx): string[] {
  const { acts, things } = senses(s, law);
  const list = (all: string[], own: string, salt: number) => {
    const more = all.filter((a) => a !== own);
    const at = ctx.roll(salt, Math.max(1, more.length));
    return [...more.slice(at), ...more.slice(0, at), ...(all.includes(own) || more.length === 0 ? [own] : [])];
  };
  const [does, to] = [list(acts, law.act, 200), list(things, law.thing, 201)];
  return s.cast.map((p, i) => atomsOf(wayOf([`who:${WANTS[p.want]!.self ?? 'grown'}`, does[i % does.length]!, to[(i + Math.floor(i / to.length)) % to.length]!, hourOf(law.when), 'why:none'].join(' '))));
}
/** What becomes of somebody on such a day. */
export function onItsHead(fest: { line: number; ways: string[] }, i: number): Outcome {
  return { end: 'fine', way: { ...wayOf(fest.ways[i] ?? fest.ways[0]!), harm: false }, misses: [], by: fest.line, made: true };
}
/** What there was of such a day, each once. */
export const acts = (day: Statute['last']): string[] => [...new Set((day.fest?.ways ?? []).map((w) => w.split(' ')[1]!))];
/** What of the last such day can still stay. */
export const done = (s: Statute): string[] => s.head.left.filter((a) => !s.customs.some((c) => c.act === a));
/** How many things the two words of a line mean now, and how many of them everybody will have done by the evening of such a day, so that they are forgotten. */
export function loses(s: Statute, law: Law): { word: string; of: number; lose: number }[] {
  const { acts, things } = senses(s, law);
  return ([[law.act, acts], [law.thing, things]] as const).map(([word, all]) => ({ word, of: countsAs(s, word).length, lose: Math.min(s.cast.length, all.filter((a) => a !== word && !COINED[word]?.includes(a)).length) }));
}
/** How many of those who are here could get what they are after like that. */
const helps = (s: Statute, act: string): number => s.cast.filter((p) => keyOf(act) in WANTS[p.want]!.act).length;
export const helped = (s: Statute, act: string): string[] => s.cast.filter((p) => keyOf(act) in WANTS[p.want]!.act).map((p) => p.name);

/** A day has been lived. `seen` says that somebody was there. */
export function looksBack(s: Statute, ctx: Ctx, all: readonly Outcome[], wrong: number, far: boolean, seen: boolean) {
  const { head } = s;
  for (const c of s.customs) if (!s.last.fest && all.some((o) => o.end === 'fine' && o.way.act === c.act)) c.at = s.time;
  const old = s.customs.find((c) => s.time - c.at > FORGOTTEN);
  if (old) {
    s.customs = s.customs.filter((c) => c !== old);
    speak(s, ctx, 'custom-gone', 5, { act: sayAtom(old.act) });
  }
  if (!far || s.last.fest) return;
  head.days += 1;
  head.calm = wrong > 0 ? 0 : head.calm + 1;
  const i = all.findIndex((o) => o.end === 'turnips');
  if (i >= 0) head.turnips += 1;
  const asks = head.open ? head.calm > 0 && head.calm % AGAIN === 0 : head.calm >= CALM || head.days >= LONG;
  if (i < 0 || !asks || !seen || s.petition || head.next > 0) return;
  const who = s.last.cast[i]!.name;
  if (!head.open) {
    head.open = true;
    ctx.first('rule', 'head');
    ctx.tell('head-first', 12, { who });
  } else speak(s, ctx, 'head-ask', 5, { who }, 'dull', () => yes({ many: all.filter((o) => o.end === 'turnips').length > 2 }));
  ctx.first('sense', 'turnips');
  ctx.signal('dull');
}
/** Two of the things that were done. */
export function tellsHead(s: Statute, ctx: Ctx, all: readonly Outcome[]) {
  const what = (i: number) => sayWay(s.last.cast[i]!, all[i]!.way);
  const [a, b] = [ctx.roll(202, all.length), ctx.roll(203, Math.max(1, all.length - 1))];
  s.head.left = acts(s.last);
  ctx.first('rule', 'head-day');
  speak(s, ctx, 'head-day', 12, { what: what(a), also: all.length > 1 ? what(b === a ? all.length - 1 : b) : '' });
}

/** The line that a card means. */
function meant(s: Statute, line = ''): Law | undefined {
  const all = heads(s);
  if (line.startsWith('L')) return all.find((l) => `L${l.id}` === line);
  const size = (l: Law) => { const { acts, things } = senses(s, l); return acts.length + things.length; };
  return all.reduce<Law | undefined>((a, b) => (!a || (line === '@wide' ? size(b) > size(a) : size(b) < size(a)) ? b : a), undefined);
}
const LINES: Readonly<Record<string, string>> = { '@wide': 'the line that means most', '@brief': 'the line that means least' };
const ACTS: Readonly<Record<string, string>> = { '@most': 'what would help most of them', '@few': 'what would help fewest of them' };
/** Everything is minded again as it was. */
const NOTHING = 'none';
const pick = (s: Statute, act = ''): string | undefined => (act.startsWith('@') ? done(s).reduce<string | undefined>((a, b) => (!a || (act === '@most' ? helps(s, b) > helps(s, a) : helps(s, b) < helps(s, a)) ? b : a), undefined) : done(s).find((a) => a === act));

export const headDeeds = (soon: (s: Statute, ctx: Ctx) => void): Readonly<Record<string, DeedSpec<Statute>>> => ({
  upend: {
    say: 'stand {line} on its head for a day', chore: 'standing lines on their heads', answers: 'dull', light: true,
    called: ({ line = '' }) => `stand ${LINES[line] ?? 'a line'} on its head`,
    starts: () => ({ line: '@wide' }),
    costs: (s, { line }) => { const law = meant(s, line); return `${law ? `${price(s, law)} ennui` : 'more ennui the more it means'}, and some of what its words mean`; },
    slots: [{ name: 'line', options: (s, forHabit) => (!forHabit && !s.head.open ? [] : [...(forHabit ? Object.entries(LINES).map(([value, say]) => ({ value, say })) : []), ...heads(s).map((l) => ({ value: `L${l.id}`, say: sayBrief(l) }))]) }],
    can: (s, { line }, ctx) => { if (!s.head.open) return false; const law = meant(s, line); return !!law && ctx.ennui >= price(s, law) + (ctx.habit === 0 ? 0 : pledged(s) + putBy(s) + keptElsewhere(ctx, 'pledged')); },
    because(s, { line }, ctx) {
      const law = meant(s, line);
      if (!law) return !s.head.open ? 'nobody had thought of that yet' : s.head.next > 0 || s.last.fest ? 'one of them was on its head already' : 'there was no line of yours that could be stood on its head';
      const n = price(s, law);
      return ctx.ennui < n ? `it takes ${n} ennui to stand that line on its head, and there was less than that` : 'what there was had been put by for something else';
    },
    touches: (s, { line }) => { const law = meant(s, line); return law ? [{ what: `L${law.id}`, say: 'stood it on its head' }] : []; },
    act(s, { line }, ctx) {
      const law = meant(s, line)!;
      ctx.spend(price(s, law), `to stand “${sayLaw(law)}” on its head`);
      Object.assign(s.head, { next: law.id, heat: heat(s) + 1, at: s.time, turnips: 0, calm: 0 });
      soon(s, ctx);
      return true;
    },
  },
  custom: {
    say: 'let nobody mind {what} any more', chore: 'letting things pass for good', answers: 'upended', light: true,
    called: ({ what = '' }) => `let nobody mind ${ACTS[what] ?? 'something'}`,
    starts: () => ({ what: '@most' }),
    slots: [{ name: 'what', options: (s, forHabit) => (!forHabit && s.head.left.length === 0 ? [] : [...(forHabit ? Object.entries(ACTS).map(([value, say]) => ({ value, say })) : []), ...done(s).map((value) => ({ value, say: sayAtom(value) })), { value: NOTHING, say: 'nothing of it' }]) }],
    can: (s, { what }) => (what === NOTHING ? done(s).length > 0 : pick(s, what) !== undefined),
    because: (s) => (done(s).length > 0 ? 'nobody had done that on the day' : 'it had been said already what was to stay of the last such day'),
    act(s, { what }, ctx) {
      const act = what === NOTHING ? '' : pick(s, what)!;
      s.head.left = [];
      if (!act) return true;
      leaves(s, ctx);
      const [gone] = s.customs.length >= roomFor(s) ? s.customs : [];
      s.customs = [...s.customs.filter((c) => c !== gone), { act, at: s.time }];
      costs(s, ctx);
      if (s.last.fest) s.last = { ...s.last, chosen: act };
      ctx.first('rule', 'custom');
      speak(s, ctx, 'custom', 10, { act: sayAtom(act), ...(gone && { gone: sayAtom(gone.act) }) }, 'upended');
      return true;
    },
  },
  object: {
    say: 'mind {what} again', light: true,
    called: () => 'mind something again',
    slots: [{ name: 'what', options: (s) => s.customs.map(({ act }) => ({ value: act, say: sayAtom(act) })) }],
    can: (s, { what }) => s.customs.some((c) => c.act === what),
    because: () => 'that was no custom',
    act(s, { what }, ctx) {
      leaves(s, ctx);
      if (ctx.habit === 0) s.same = 0;
      s.customs = s.customs.filter((c) => c.act !== what);
      s.asis = false;
      costs(s, ctx);
      return true;
    },
  },
});
const sayBrief = (l: Law): string => `“${sayLaw({ ...l, when: '', why: '' })}”`;

export const headSenses: Readonly<Record<string, SenseSpec<Statute>>> = {
  turnips: { say: 'the days with turnips', read: (s) => s.head.turnips, steps: [3, 6, 12, 24], show: (v) => `${v} days` },
  upending: { say: 'what the widest line takes', means: 'How much ennui it takes to stand the line that means most on its head.', read: (s) => { const law = meant(s, '@wide'); return law ? price(s, law) : 0; }, steps: [10, 20, 40, 80, 160], show: (v) => `${v} ennui` },
};
/** Whose things they were at, by the way it was put. */
export const about = (p: Person, atoms: string): string => `${p.of}’s ${THINGS[keyOf(atoms.split(' ')[2]!)]!.a.replace(/^an? /, '')}`;

const low = (x: unknown): string => String(x);
export const headTales: Readonly<Record<string, TaleSpec<Statute>>> = {
  'head-first': { say: [(d) => `${d.who} has had turnips again, and has nothing against that. It is the law. ${d.who} would only like to know what it would be like the other way round, for one day: everybody has to, and nobody may leave it out.`] },
  'head-ask': { many: 'questions about the other way round', say: [
    (d) => `All is well. ${d.who} has said so, over the turnips, in a voice in which one could have said something else.`,
    (d) => `Nothing has happened for days. ${d.who} has begun to cut faces into the turnips. One of them looks like the board.`,
    (d) => `${d.who} has asked whether there will be a day on its head again some time. There is no hurry, says ${d.who}, and does not go away.`,
    (d) => `Everybody has kept every law, for days. Somebody has tidied the street. Then ${d.who} has tidied it once more.`,
    (d) => `${d.who} was found before the board, with the head between the knees, reading it like that.`,
    (d) => `It is so quiet that one can hear the turnips. ${d.who} says that it is not a complaint.`,
    has('many', (d) => `They have compared their turnips, and ${d.who} has the longest. That was the week.`),
    from(4, (d) => `“Are you not bored as well?” ${d.who} has asked you. Nobody has ever asked you that here. They have all come closer to hear it.`),
  ] },
  'head-day': { many: 'days on which a line stood on its head', help: (s) => (done(s).length > 0 ? '' : undefined), say: [
    (d) => `The line stands on its head, and everybody has to. ${low(d.what)}.${d.also ? ` ${d.also}.` : ''} They have never been so good at keeping a law.`,
    (d) => `${low(d.what)}. It is the law, for one day.${d.also ? ` ${d.also}, and has asked twice whether it was right like that.` : ''}`,
    (d) => `They were up before it was light, so as not to miss any of it. ${low(d.what)}.${d.also ? ` ${d.also}.` : ''}`,
    (d) => `${low(d.what)}, because the board says so, and because you have made it say so, word by word, over a long time.${d.also ? ` ${d.also}, for the same reasons.` : ''}`,
    (d) => `Nobody has had turnips today. ${low(d.what)}.${d.also ? ` ${d.also}.` : ''} In the evening they are tired, and it has got quiet in another way than before.`,
    (d) => `“Everybody?” they have asked, and have read it once more. ${low(d.what)}.${d.also ? ` ${d.also}.` : ''} It cannot be said that they had not thought about it before.`,
    from(3, (d) => `They have got practice in it by now. ${low(d.what)}, as last time, only with more feeling.${d.also ? ` ${d.also}.` : ''}`),
  ] },
  custom: { better: 'more', many: 'things that nobody minds any more', say: [
    (d) => `It has been a good day, and something of it stays: nobody minds ${d.act} any more. Several of them have gone home to think about what that is good for.${d.gone ? ` ${low(d.gone).replace(/^./, (c) => c.toUpperCase())} is minded again. One cannot let everything pass.` : ''}`,
    (d) => `From now on nobody minds ${d.act}. You have said so, and it was so quiet that you have said it again.${d.gone ? ` What they do mind once more is ${d.gone}.` : ''}`,
    (d) => `Nobody minds ${d.act} from today. There is always somebody who asks why they ever did.${d.gone ? ` For that it is all over with ${d.gone}.` : ''}`,
    (d) => `“And ${d.act}?” they have asked. You have said that it can stay. They had practised looking disappointed, and did not know where to put it.${d.gone ? ` They have put it on for ${d.gone}, which cannot.` : ''}`,
  ] },
  'custom-gone': { many: 'things that are minded again', say: [
    (d) => `Nobody has gone in for ${d.act} for so long that it looks odd again. By the evening it was minded.`,
    (d) => `“One does not do that,” somebody has said, about ${d.act}. One had, for a while. Nobody could say when that had stopped.`,
  ] },
};
