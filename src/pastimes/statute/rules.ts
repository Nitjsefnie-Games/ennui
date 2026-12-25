import { UNNAMED } from '../../core/habits.ts';
import type { Args, Ctx, Habit, Memory, Option, Pastime, Touch, Waiting } from '../../core/types.ts';
import {
  bad, boardOf, countsAs, edited, forbidder, harms, lawWords, meanings, misses, MOST, nearest, outcome, sayLaw, sayWay, tell, versus, waysOf,
  type Amend, type Board, type Day, type Edit, type End, type How, type Law, type Outcome, type Person, type Way,
} from './law.ts';
import { about as namesOf, going, keepDeeds, keepTales, NAMES as BESIDE, noKeep, pledged, thinks, asks as wonders, type Keep } from './keeping.ts';
import { acts, done, festive, headDeeds, headSenses, headTales, looksBack, noHead, tellsHead, type Custom, type Head } from './head.ts';
import { away, challenges, NEED, concedes, dareDeeds, dareSignals, dareTales, daring, noDares, owed, repays, ruleFor, settlesDare, staked, thinksOn, type Dare, type Dares } from './dare.ts';
import { chalks, guarded, keptBusy, ours, rivalDeeds, rivalTales, rubs, theirLine, watched } from './rival.ts';
import { allSaid, begins, calls, costs, EAGER, goal, inTheWay, leaves, minds, nearer, noSides, occurs, putBy, sideDeeds, sideSenses, sideSignals, stands, stay, storyOf, wishOf, type Sides, type Which } from './sides.ts';
import { sideTales } from './stories.ts';
import { streetOf } from './street.ts';
import { attend, hears, HOUR, newVoice, type Voice, yes } from '../tongue.ts';
import { coinDeeds, coinTales } from './coined.ts';
import { TRICKS } from './more.ts';
import { AGAIN, FOUND, tales } from './tales.ts';
import { speak, told as worded } from './tongue.ts';
import { WANTS } from './wants.ts';
import { COINED, EXCEPT, isCoined, keyOf, kindOf, KINDS, sayAtom, sayCount, sayWord, THINGS, WHO, WHY, type Kind } from './words.ts';

/** Seconds without anybody there after which nobody thinks of anything new. */
const ALONE = 30;
/** Seconds of company, and days, between two turns of the story, and seconds where nothing is wrong any more. For whoever has done this before it goes faster. */
const GAP = 140;
const CALM = 95;
const KNOWN = 80;
const BETWEEN = 2;
/** And how long the last turn waits for somebody who has promised something. */
const PLEDGE = 1200;
/** Seconds longer after the turn that waited for somebody to come back. */
const SETTLE = 35;
/** How long it takes until a day has been told, for each of them and altogether. */
const EACH = 0.6;
/** Seconds after that in which somebody can make up their mind before it is morning by itself. */
const LULL = 45;
/** The same where there is nothing to decide: nobody waits for anything, and nothing has gone wrong, or what somebody waits for will be done tomorrow. */
const LIGHT = 12;
/** Seconds of peace after a hand has changed something. */
const PAUSE = 40;
/** Seconds before a habit looks at what a hand has just been at. */
const BUSY = 8;
/** And before one calls for the next morning: whoever has the board before them, and has just changed it, is thinking. */
const thinking = (ctx: Ctx): number => (ctx.looked ? PAUSE : BUSY);
/** Seconds of a day with nobody there, and once it has folded and nobody looks. */
const LONG = 2400;
const RARE = 14_400;
/** Seconds without anybody there after which every day is four times as long, as everything is. */
const DESERTED = 3 * 86_400;
/** How far somebody thinks at first, and how much further after every day of going without. */
const WIT = 9;
const THINK = 10;
/** Nobody gets further than this in an empty room. */
const ALONE_WIT = 62;
/** Days after which what nobody needed is forgotten: that something counts, and a whole law. */
const FORGET = 12;
/** The same once nobody reads the board any more, because everybody knows what will be on it. */
const UNREAD = 3;
const FADE = 24;
/** Days somebody wants the same thing for, at least. */
const TERM = 7;
/** And once they have got it, or have given it up. */
const CONTENT = 3;
/** So many times as long, for somebody who is on the board by name. */
const PROUD = 3;
/** Days that count for how things are going. */
const LATELY = 4;
/** Days between two petitions, and until nobody's answer is an answer. */
const PEN = 9;
/** And until somebody thinks of one again who could not think of any. */
const BLANK = 2;
export const SILENCE = 3;
const DIM = 200;
/** Days between two nights on which that matters: it is a joke for once. */
const LANTERN = 45;
/** So many things may go wrong on one day before nobody turns to anything that no line speaks of. */
const ENOUGH = 3;
/** How many mornings there are in it for a hand that calls for one after the other and changes nothing: while no habit does it yet, and after that. */
const MANY = 8;
const FEW_MORE = 3;
/** The day of an absence on which somebody writes something on the board themselves, and how long that is remembered. */
const SCRAWL = 3;
const REMEMBERED = 30;
/** Changes made by habit, and days with nobody there, after which everybody knows what will be written in the evening, until some habit is written anew. */
const WISE = 40;

export interface Petition {
  by: string;
  edit: Edit;
  day: number;
  /** Nobody is the better for it. They would just like to know. */
  idle?: boolean;
  /** Somebody has read it. */
  seen?: boolean;
  /** A hand has had it back from a habit, so that no habit answers it. */
  yours?: true;
  /** Somebody has it before them: no habit answers it until they are gone from there. */
  open?: true;
}
/** A petition that has been answered lately, to be read again: by a hand, or by a habit before anybody had read it. */
export interface Answered { petition: Petition; what: string; how: 'granted' | 'refused'; day: number; habit: number }
export interface Statute extends Board {
  cast: Person[];
  day: number;
  nextLaw: number;
  /** Yesterday, to be told again. */
  last: Day;
  /** How it really went, by the board as it stood, and whether it still stands like that. */
  saw: End[];
  asis: boolean;
  /** Every word that has come up, in that order. */
  words: string[];
  /** How often somebody has got past a law with each. */
  found: Record<string, number>;
  /** How many lines there is room for. */
  room: number;
  /** It has occurred to somebody that a word can be told what it means. */
  counts: boolean;
  /** A line can say what is excepted, what time it is about, and what everybody has to do. */
  can: { why: boolean; when: boolean; must: boolean };
  /** When it is morning. */
  until: number;
  /** When the day has been told and the habits hear of it, or 0 once they have. */
  told: number;
  /** When a hand last changed something, and when the habits were last told. */
  hand: number;
  rang: number;
  /** Seconds of company, and what that and the day were when the story last went on. */
  time: number;
  news: number;
  since: number;
  /** Somebody has just come back, and the next turn has waited for them. */
  waited: boolean;
  step: number;
  recent: number[];
  petition: Petition | null;
  due: number;
  reader: '' | 'offer' | 'here';
  /** Changes habits have made since one was last written, and the days nobody was there; and when that was. */
  routine: number;
  wrote: number;
  /** The last day on which there was no light to read by. */
  dim: number;
  /** Days since somebody was last there. */
  alone: number;
  /** How far the others have got with laws of their own, and since which day. */
  end: number;
  turn: number;
  /** Their line. */
  theirs: number;
  /** Whether you have got past it since they last changed it, and who holds the chalk for you. */
  slipped: boolean;
  chalk: string;
  /** What stood on the board before it was washed, and what it meant. */
  kept: Board | null;
  /** They have written something that nobody has read yet. */
  unread: boolean;
  /** The habits are still to hear that the day is over. */
  over: boolean;
  /** A hand has called for the morning, so what comes of that day counts, whoever looks. */
  called?: true;
  /** How many mornings a hand has called for since one last changed anything on the board. */
  same: number;
  /** A day by the player's own laws, and what they have said after it: how the board is read. */
  keep: Keep;
  how: How;
  /** Where every line has its day off: those that have had theirs in this round, and the one that is to have the next, or 0. */
  rota: number[];
  off: number;
  /** What has been said, and in which words. */
  voice: Voice;
  /** The last few things that were asked for in writing, with what came of them, that were forgotten, that habits have put on the board, and that were done although no line spoke of them. */
  asked: { by: string; what: string; how: 'refused' | 'granted' }[];
  gone: string[];
  said: string[];
  did: string[];
  /** A line on its head, and what has stayed of such days. */
  head: Head;
  customs: Custom[];
  street: readonly string[];
  wish: readonly (readonly string[])[];
  answered: Answered | null;
  /** Two people who want something of each other, and what has stayed of those before them. */
  sides: Sides;
  /** Somebody who says that they will get past a line, and who owes you a favour since. */
  dares: Dares;
}
const unspoken = (): Pick<Statute, 'voice' | 'asked' | 'gone' | 'said' | 'did'> => ({ voice: newVoice(), asked: [], gone: [], said: [], did: [] });
/** So many of each are remembered. */
const FEW = 12;
/** Keeps it with the last few of its kind. */
function keep<T>(all: T[], x: T): T[] {
  return [...all, x].slice(-FEW);
}
/** How often it is among the last few. What has been told twice of late in the same terms is only counted from then on: there is nothing to add to it. */
const times = (all: readonly string[], x: string): number => all.filter((y) => y === x).length;
const stale = (ctx: Ctx, n: number): boolean => n > 1 && hears(ctx);

const here = (ctx: Ctx) => ctx.now - ctx.here <= ALONE;
/** A working part of something else keeps its own hours, unless somebody is looking. */
const asleep = (ctx: Ctx) => ctx.folded && !ctx.looked;
const STORY = ['own', 'why', 'pie', 'asked', 'noise', 'petition', 'must', 'when', 'seat', 'letter', 'kid', 'turned', 'well', 'window', 'reader', 'dark', 'goat', 'ill', 'fence', 'secret', 'pies', 'hand'] as const;
const NAMES = ['Oda', 'Bram', 'Wen', 'Tilda', 'Osk', 'Mirre', 'Jory', 'Pell', 'Ibb', 'Dov', 'Hesper', 'Rook', 'Vesna', 'Yarrow'] as const;
const TEMPERS = ['thrifty', 'counts', 'afraid', 'hungry', 'gentle', 'sings', 'why', 'tells', 'restless', 'stubborn'] as const;
/** Who is likeliest to want what. */
const SUITS: Readonly<Record<string, readonly string[]>> = {
  bird: ['hungry', 'thrifty', 'counts'], pie: ['counts', 'hungry', 'why'], noise: ['sings', 'tells', 'afraid'], seat: ['restless', 'why', 'gentle'], letter: ['why', 'tells'], well: ['restless', 'thrifty'], dark: ['afraid', 'gentle'],
  window: ['tells', 'hungry'], fence: ['thrifty', 'stubborn'], secret: ['tells', 'gentle'],
};
/** The board is empty, somebody has looked at what is left on it, and has let it be morning again. */
const WASHED = 7;
const LOOKED = 8;
const DONE_WITH = 9;
/** What belongs only to the last part of the story. */
const YOURS = new Set(['who:you', 'who:habit', 'act:wipe', 'act:add', 'thing:word']);
/** Whether the words of that part are anybody's to use. */
const speaks = (s: Statute): boolean => s.end >= 2 && s.end < WASHED;
const line = (who: string, act: string, thing: string, more: Partial<Law> = {}): Omit<Law, 'id' | 'made' | 'used' | 'by'> => ({
  must: false, who: `who:${who}`, act: `act:${act}`, thing: `thing:${thing}`, when: '', why: '', ...more,
});

export const lawOf = (s: Board, id: number | undefined) => s.laws.find((l) => l.id === id);
/** The lines that share the room there is. Until the board has been washed, theirs has a place of its own. */
export const sharing = (s: Statute) => (s.end >= WASHED ? ours(s) : s.laws.filter((l) => l.by === 'you'));
/** Lines there is still room for. Where one of them has its day off there is room for one more. */
export const free = (s: Statute) => s.room + Number(s.how === 'turns') + Number(!!s.street?.includes('board.a')) - sharing(s).length;
/** What waits until somebody has seen to it, for as long as there is somebody. The board without a law waits for them however long it takes. */
export const waits = (s: Statute): 'petition' | 'reader' | 'line' | 'custom' | 'still' | undefined =>
  (s.last.still && s.end < DONE_WITH ? 'still' : s.petition && !s.petition.seen && valid(s, s.petition.edit) ? 'petition' : s.reader === 'offer' ? 'reader' : s.unread && lawOf(s, s.theirs) ? 'line' : undecided(s) ? 'custom' : undefined);
/** Who has brought a petition that can be answered. Nobody is lost by one, so it is named only until its page has been looked at, and not for how long it waits. */
function brings(s: Statute): Waiting[] {
  const { petition: p } = s;
  if (!p || theirs(s) || !valid(s, p.edit)) return [];
  return [{ key: `petition ${p.day}`, say: `${p.by} has brought a petition` }];
}
/** Days as they were last told, and by which board. Lines, words and what they mean are never changed in place, or only added to. */
const telling = new WeakMap<Day, { laws: readonly Law[]; amends: readonly Amend[]; n: number; customs: Board['customs']; street: Board['street']; wish: Board['wish']; all: (Outcome | undefined)[] }>();
/** What is known already of yesterday, by the board as it stands. */
function told(s: Statute): (Outcome | undefined)[] {
  let it = telling.get(s.last);
  if (it?.laws !== s.laws || it.amends !== s.amends || it.n !== s.words.length || it.customs !== s.customs || it.street !== s.street || it.wish !== s.wish) telling.set(s.last, (it = { laws: s.laws, amends: s.amends, n: s.words.length, customs: s.customs, street: s.street, wish: s.wish, all: s.last.cast.map(() => undefined) }));
  return it.all;
}
/** One of them. */
const became = (s: Statute, i: number): Outcome => (told(s)[i] ??= outcome(s, s.last, s.last.cast[i]!, s.words));
/** Yesterday, by the board as it stands now or might stand. */
export function retold(s: Statute, board: Board = s): Outcome[] {
  if (s.last.still) return s.last.cast.map((p) => ({ end: 'fine', way: waysOf(p.want, p.trait)[0]!, misses: [] }));
  return board === s ? s.last.cast.map((_, i) => became(s, i)) : tell(boardOf(board), s.last, s.words);
}
export const with_ = (s: Statute, edit: Edit): Board => edited(boardOf(s), named(s, edit), s.nextLaw, s.day);
/** Where a line is only about somebody, a new one is about those who are after what it speaks of. */
const named = (s: Statute, edit: Edit): Edit => (edit.do === 'law' && s.how === 'names' && !edit.law.names ? { ...edit, law: { ...edit.law, names: namesOf(s, edit.law) } } : edit);
/** Whom a change would have helped yesterday, and whom not. */
export const effect = (s: Statute, edit: Edit) => versus(retold(s), retold(s, with_(s, edit)));

export function learn(s: Statute, ...atoms: string[]) {
  for (const a of atoms) if (a && a !== 'why:none' && !s.words.includes(a)) s.words.push(a);
}

/** Somebody of the hamlet who is not here yet. */
function choose(s: Statute, ctx: Ctx, want: string, salt: number): { name: string; trait: string } {
  const taken = (name: string) => s.cast.some((p) => p.name === name || p.of === name);
  const folk = ctx.world<readonly { name: string; trait: string }[]>('people', []).filter((p) => p.trait !== 'goat' && !taken(p.name));
  const best = (SUITS[want] ?? []).map((t) => folk.find((p) => p.trait === t)).find(Boolean) ?? folk[ctx.roll(salt, Math.max(1, folk.length))];
  if (best) return { name: best.name, trait: best.trait };
  const spare = NAMES.filter((n) => !taken(n));
  const suits = SUITS[want] ?? TEMPERS;
  return { name: spare[ctx.roll(salt, spare.length)]!, trait: suits[ctx.roll(salt + 1, suits.length)]! };
}
function join(s: Statute, ctx: Ctx, want: string, salt: number): Person {
  const { name, trait } = want === 'goat' ? { name: 'The goat', trait: 'goat' } : choose(s, ctx, want, salt);
  const p: Person = { name, trait, want, wit: WIT, since: s.day, of: '' };
  s.cast.push(p);
  p.of = victim(s, ctx, p, salt + 2);
  ctx.first('place', `seat-${s.cast.length}`);
  return p;
}
/** Whose things somebody is after: another one of those who are here. */
function victim(s: Statute, ctx: Ctx, p: Person, salt: number): string {
  const others = s.cast.filter((q) => q !== p);
  return others.length > 0 ? others[ctx.roll(salt, others.length)]!.name : NAMES.find((n) => n !== p.name && n !== 'Oda')!;
}
function turnTo(s: Statute, ctx: Ctx, p: Person, want: string, salt: number) {
  [p.want, p.since, p.wit, p.of] = [want, s.day, WIT, victim(s, ctx, p, salt)];
  delete p.for;
  delete p.dares;
}
/** Whoever has wanted the same for longest, of those who mean well or of those who do not. Nobody is taken away in the middle of something. */
function longest(s: Statute, nice: boolean): Person {
  const busy = new Set(retold(s).flatMap((o, i) => (bad(o) ? [s.last.cast[i]!.name] : [])));
  return s.cast.filter((p) => !!WANTS[p.want]!.nice === nice && !WANTS[p.want]!.self).sort((a, b) => Number(!!a.for || !!a.dares) - Number(!!b.for || !!b.dares) || Number(busy.has(a.name)) - Number(busy.has(b.name)) || a.since - b.since)[0]!;
}
/** A word that somebody has been thinking about while nobody was there: one that could get past a law. */
function overheard(s: Statute, ctx: Ctx) {
  const words = (wants: readonly string[]) => wants.flatMap((w) => (['thing', 'act'] as const).flatMap((k) => Object.keys(WANTS[w]![k]).map((key) => `${k}:${key}`))).filter((a) => !s.words.includes(a));
  const list = [s.cast.filter((p) => !WANTS[p.want]!.nice).map((p) => p.want), themes(s), Object.keys(WANTS)].map(words).find((l) => l.length > 0);
  if (!list) return;
  const word = list[ctx.roll(30, list.length)]!;
  learn(s, word);
  speak(s, ctx, 'overheard', 8, { who: s.cast[ctx.roll(31, s.cast.length)]!.name, word: sayAtom(word) });
}

const themes = (s: Statute): string[] => ['bird', ...(['pie', 'noise', 'seat', 'letter', 'well', 'window', 'dark', 'fence', 'secret'] as const).filter((t) => s.step > STORY.indexOf(t))].filter((t) => !streetOf(s.street).gone.has(t));
/** What harmless people do, once there is a law it could get in the way of. */
const NICE: readonly [string, (typeof STORY)[number]][] = [
  ['own', 'own'], ['cook', 'pie'], ['mend', 'asked'], ['lost', 'asked'], ['baby', 'noise'], ['school', 'when'], ['bed', 'seat'], ['nap', 'seat'], ['post', 'letter'], ['notes', 'letter'], ['bath', 'well'], ['view', 'window'], ['wick', 'dark'], ['hedge', 'fence'], ['confess', 'secret'], ['granny', 'ill'],
];
const harmless = (s: Statute): string[] => NICE.filter(([, step]) => s.step > STORY.indexOf(step)).map(([id]) => id);

/** A duty to make up for something that somebody would have been glad of yesterday. */
function putsRight(s: Statute): { by: string; law: ReturnType<typeof line> } | undefined {
  learn(s, 'act:atone');
  for (const [i, o] of retold(s).entries()) {
    if (o.end !== 'wrong' || o.made) continue;
    const law = line('grown', 'atone', keyOf(o.way.thing), { must: true });
    const { better, worse } = effect(s, { do: 'law', law });
    if (better.length > worse.length) return { by: s.last.cast[i]!.of, law };
  }
  return undefined;
}

/** Goes on with the story, if there is somebody to tell it to. */
function goOn(s: Statute, ctx: Ctx) {
  const step = STORY[s.step];
  if (!step || ctx.folded) return;
  const [time, days] = [s.time - s.news, s.day - s.since];
  const first = s.step < 2 && ctx.again === 0;
  const calm = !retold(s).some(bad);
  if (time < (first ? (step === 'why' ? 15 : 45) : ctx.again > 0 ? KNOWN : calm ? CALM : GAP) || days < (first ? 1 : BETWEEN) || s.petition) return;
  // The first duty comes when there is something that it would put right, if that does not take too long.
  const right = step === 'must' ? putsRight(s) : undefined;
  if (step === 'must' && !right && time < GAP) return;
  // Whoever has said that they will keep them for a day has the time to do it, before anybody else writes any.
  if (step === 'hand' && ((s.keep.put && time < PLEDGE) || ((s.sides.open || s.dares.open) && time < GAP + CALM))) return;
  s.step += 1;
  [s.news, s.since, s.waited] = [s.time + (s.waited ? SETTLE : 0), s.day, false];
  const say = (kind: string, who?: string) => ctx.tell(kind, 10, who ? { who } : {});
  switch (step) {
    case 'own': return say('own', join(s, ctx, 'own', 10).name);
    case 'why':
      s.can.why = true;
      learn(s, 'why:own');
      ctx.first('rule', 'why');
      return say('why');
    case 'pie':
      s.room = 2;
      say('pie', join(s, ctx, 'pie', 10).name);
      return;
    case 'asked':
      learn(s, 'why:asked');
      ctx.first('rule', 'asked');
      turnTo(s, ctx, longest(s, true), 'mend', 14);
      return say('asked');
    case 'noise':
      s.room = 3;
      return say('noise', join(s, ctx, 'noise', 10).name);
    case 'when':
      s.can.when = true;
      learn(s, 'when:day', 'when:night');
      ctx.first('rule', 'when');
      return say('when', join(s, ctx, 'school', 10).name);
    case 'seat': return say('seat', join(s, ctx, 'seat', 10).name);
    case 'petition':
      s.due = 0;
      return say('petition');
    case 'letter': {
      const p = longest(s, false);
      turnTo(s, ctx, p, 'letter', 14);
      turnTo(s, ctx, longest(s, true), 'post', 15);
      return say('letter', p.name);
    }
    case 'must': {
      s.can.must = true;
      learn(s, 'act:atone');
      ctx.first('rule', 'must');
      s.petition = { by: right?.by ?? s.cast[0]!.name, day: s.day, edit: { do: 'law', law: right?.law ?? line('grown', 'atone', 'goose', { must: true }) } };
      return say('must');
    }
    case 'turned': {
      // The line whose words have come to mean the most, the other way round.
      const wide = (l: Law) => countsAs(s, l.act).length * countsAs(s, l.thing).length;
      const [law] = sharing(s).filter((l) => !l.must).sort((a, b) => wide(b) - wide(a));
      if (law) s.petition = { by: longest(s, false).name, day: s.day, edit: { do: 'word', law: law.id, kind: 'who', to: 'all:who:grown' } };
      return law ? say('turned', s.petition!.by) : undefined;
    }
    case 'well': {
      s.room = 4;
      const p = longest(s, false);
      turnTo(s, ctx, p, 'well', 14);
      return say('well', p.name);
    }
    case 'reader':
      s.reader = 'offer';
      return say('reader');
    case 'kid': return say('kid', join(s, ctx, 'kid', 10).name);
    case 'goat':
      join(s, ctx, 'goat', 10);
      return say('goat');
    case 'window': case 'dark': case 'fence': case 'secret': {
      const p = longest(s, false);
      turnTo(s, ctx, p, step, 14);
      turnTo(s, ctx, longest(s, true), { window: 'view', dark: 'wick', fence: 'hedge', secret: 'confess' }[step], 15);
      return ctx.tell(step === 'dark' ? 'dark-in' : step, 10, { who: p.name, of: p.of });
    }
    case 'ill': {
      learn(s, 'why:ill');
      ctx.first('rule', 'ill');
      const p = longest(s, true);
      turnTo(s, ctx, p, 'granny', 14);
      return say('ill', p.name);
    }
    case 'pies': {
      const p = longest(s, true);
      turnTo(s, ctx, p, 'cook', 14);
      learn(s, 'act:eat', 'thing:pie');
      s.petition = { by: p.name, day: s.day, edit: { do: 'law', law: line('grown', 'eat', 'pie', { must: true }) } };
      return say('pies', p.name);
    }
    case 'hand': {
      const law = line('grown', 'stand', 'river', { when: 'when:night' });
      learn(s, 'act:stand', 'thing:river', 'when:night');
      s.theirs = put(s, law, 'them');
      [s.end, s.turn, s.unread] = [1, s.day, true];
      ctx.first('rule', 'hand1');
      return ctx.tell('hand1', 14, { law: sayLaw(law) });
    }
  }
}

function put(s: Statute, law: Omit<Law, 'id' | 'made' | 'used' | 'by'>, by: Law['by']): number {
  const id = s.nextLaw++;
  s.laws = [...s.laws, { ...law, id, by, made: s.day, used: s.day, ...(s.how === 'names' && !law.names && { names: namesOf(s, law) }) }];
  s.asis = false;
  return id;
}
function set(s: Statute, edit: Edit, by: Law['by'] = 'you') {
  const id = edit.do === 'law' ? s.nextLaw++ : 0;
  edit = named(s, edit);
  const { laws, amends } = edited(boardOf(s), edit, id, s.day, by);
  [s.laws, s.amends, s.asis] = [laws, amends, false];
  if (edit.do === 'law') learn(s, edit.law.who, edit.law.act, edit.law.thing, edit.law.when, edit.law.why);
}
const count = (atom: string, word: string, on = true): Edit => ({ do: 'count', atom, word, on });

const HOLDERS = ['who:goat', 'who:child', 'who:asleep', 'who:two'] as const;
/** Whether their line keeps the one who writes from it. */
export function barred(s: Statute, act: 'wipe' | 'add', who = s.chalk): boolean {
  const law = s.end >= 2 && s.end <= 5 ? lawOf(s, s.theirs) : undefined;
  if (!law) return false;
  const means = meanings(s);
  return means(law.who, who) && means(law.act, `act:${act}`) && means(law.thing, 'thing:word');
}
/** Who could still hold the chalk. */
export const holders = (s: Statute): string[] => (s.end === 4 ? HOLDERS.filter((w) => !barred(s, 'wipe', w)) : []);

/** Whether the board is a matter between them and you. */
const theirs = (s: Statute): boolean => s.end > 0 && s.end < WASHED;
/** Whether the board is as empty as it was when it had been washed. */
export const bare = (s: Statute): boolean => s.end >= WASHED && s.kept !== null && ours(s).length === 0;

/** The old lines are written down again, with what they meant. */
function restore(s: Statute) {
  const { laws, amends } = s.kept!;
  s.laws = laws.map((l) => ({ ...l, used: s.day }));
  s.amends = amends.map((a) => ({ ...a, at: s.day }));
  [s.kept, s.asis] = [null, false];
}

/** The days on which some line has its day off: every one where there are as many lines as days in a round. */
const ROUND = 4;
/** The lines that can have the next day off: those that have not had theirs since the others had, and not the same one twice running. */
export const rested = (s: Statute): Law[] => {
  const laws = ours(s);
  const left = laws.filter((l) => !s.rota.includes(l.id));
  const all = (left.length > 0 ? left : laws).filter((l) => (laws.length < 2 || l.id !== s.last.off) && l.id !== daring(s)?.line);
  return all.length > 0 ? all : laws.filter((l) => l.id !== s.last.off && l.id !== daring(s)?.line);
};
/** Whether the day after so many is one of those. */
export const offers = (s: Statute, day = s.day + 1): boolean => s.how === 'turns' && day % Math.max(ROUND, ours(s).length) < ours(s).length && !stay(s);
/** The line that has this day off, if any. */
function dayOff(s: Statute, ctx: Ctx): number | undefined {
  if (!offers(s, s.day)) return undefined;
  const all = rested(s);
  const law = all.find((l) => l.id === s.off) ?? all[0];
  if (!law) return undefined;
  if (ours(s).every((l) => s.rota.includes(l.id))) s.rota = [];
  s.rota = [...s.rota.filter((id) => s.laws.some((l) => l.id === id)), law.id];
  s.off = 0;
  law.used = s.day;
  speak(s, ctx, 'off', 4, { law: sayLaw(law) });
  return law.id;
}

/** They answer the way they have been taught to. */
function answer(s: Statute, ctx: Ctx) {
  if (!theirs(s) || s.end > 5) return;
  const days = s.day - s.turn;
  const next = (kind: string) => {
    [s.end, s.turn, s.slipped, s.chalk, s.unread] = [s.end + 1, s.day, false, 'who:you', true];
    ctx.first('rule', kind);
    ctx.tell(kind, 14);
  };
  const missing = !lawOf(s, s.theirs);
  // Struck out, it is back in the morning, whoever did it.
  if (missing && s.end > 1) s.theirs = put(s, line('grown', 'wipe', 'word'), 'them');
  switch (s.end) {
    case 1:
      if (missing && days < 2) {
        s.theirs = put(s, line('grown', 'stand', 'river', { when: 'when:night' }), 'them');
        s.unread = true;
        return ctx.tell('returned', 12);
      }
      if (days < 2) return;
      s.laws = s.laws.filter((l) => l.id !== s.theirs);
      learn(s, ...YOURS);
      s.theirs = put(s, line('grown', 'wipe', 'word'), 'them');
      return next('hand2');
    case 2:
      if (!s.slipped && days < 3) return;
      set(s, count('who:you', 'who:grown'));
      return next('hand3');
    case 3:
      if (!s.slipped && days < 3) return;
      set(s, count('who:you', 'who:grown'));
      set(s, count('act:add', 'act:wipe'));
      return next('hand4');
    case 4:
      if (!s.slipped && days < 3 && holders(s).length > 0) return;
      for (const w of [...HOLDERS, 'who:habit', 'who:you']) set(s, count(w, 'who:grown'));
      s.laws = s.laws.map((l) => (l.id === s.theirs ? { ...l, why: 'why:asked' } : l));
      return next('hand5');
  }
}

/** A day. */
function dawn(s: Statute, ctx: Ctx) {
  const seen = here(ctx) && !asleep(ctx);
  const had = new Map<Person, Outcome>();
  // Whoever had to go without has had a night to think about it.
  if (!s.last.still) for (const [i, o] of retold(s).entries()) {
    const p = s.cast.find((q) => q.name === s.last.cast[i]!.name && q.want === s.last.cast[i]!.want);
    if (p) had.set(p, o);
    // Whoever knows that a day off is coming waits for it, and thinks of nothing. Nor does anybody whose name stands there, with everybody looking.
    // Whoever somebody else is waiting for thinks about it in any case.
    // Where no line is in their way there is no day off to wait for.
    if (p && (o.end === 'turnips' || o.end === 'without' || (p.for && (o.made || o.end === 'stuck'))) && (p.for || (!s.street.includes('memory.b') && (o.law === undefined || (s.how !== 'turns' && !(s.how === 'names' && s.laws.some((l) => l.names?.includes(p.name)))))))) p.wit = Math.max(p.wit, Math.min(seen ? MOST : ALONE_WIT, p.wit + (p.for ? EAGER : THINK)));
  }
  // Whoever somebody waits for has it in mind by the morning, once there is nothing else that would come first.
  const idea = seen && !s.last.still ? occurs(s) : undefined;
  if (idea) { const p = s.cast.find((q) => q.name === idea.name && q.for); if (p) p.wit = Math.max(p.wit, idea.wit); }
  if (!seen) s.alone += 1;
  // What somebody has written for whoever looks is not there where nobody does.
  if (!watched(ctx)) rubs(s);
  // The board does not dry until somebody is there to see it.
  if ((s.end === 6 && !seen) || waits(s) === 'still') {
    if (s.alone === 1 && !here(ctx)) ctx.tell('kept-waiting', 12);
    s.until = ctx.now + LONG;
    return;
  }
  // What was waited for yesterday is waited for no more, and the next thing is.
  if (s.sides.open || s.wish.length > 0) minds(s);
  const asked = asking(s);
  s.day += 1;
  s.asis = true;
  if (s.end === 6) return empty(s, ctx);
  if (s.last.still) {
    // One night is enough to remember how it is done.
    s.due = s.day + 1;
    ctx.tell('anew', 14);
  }
  // Whatever is written now is written on a new board.
  if (s.kept && ours(s).length > 0) s.kept = null;
  const trouble = [...had.values()].filter(bad).length;
  // Nobody wants the same for ever, and what they turn to has been seen before.
  s.cast.forEach((p, i) => {
    if (p.for || p.dares) return;
    // Where nobody is after that any more, whoever still was turns to something else, or takes up what nobody has thought of yet.
    if (streetOf(s.street).gone.has(p.want)) {
      const others = (all: string[]) => all.filter((w) => !WANTS[w]!.nice && !WANTS[w]!.self && !streetOf(s.street).gone.has(w));
      const free = others(themes(s)).filter((w) => !s.cast.some((q) => q.want === w));
      const all = free.length > 0 ? free : others(Object.keys(WANTS));
      return turnTo(s, ctx, p, all[ctx.roll(60 + i, all.length)]!, 80 + i);
    }
    const nice = !!WANTS[p.want]!.nice;
    const end = had.get(p)?.end;
    const content = !nice && ((end === 'wrong' && s.last.off !== undefined && had.get(p)!.law === s.last.off) || end === 'fine' || end === 'back' || (end === 'turnips' && p.wit >= MOST));
    // Whoever is on the board by name has a name to live up to.
    const proud = s.how === 'names' && s.laws.some((l) => l.names?.includes(p.name)) ? PROUD : 1;
    if (s.day - p.since < proud * (content ? CONTENT : TERM) + ctx.roll(40 + i, 6)) return;
    if (WANTS[p.want]!.self) {
      p.since = s.day;
      p.of = victim(s, ctx, p, 80 + i);
      return;
    }
    const all = (nice ? harmless(s) : themes(s)).filter((w) => !s.cast.some((q) => q.want === w));
    // Where enough goes wrong already, they turn to something that some line speaks of, or stay with what they want.
    const some = nice || trouble < ENOUGH ? all : all.filter((want) => outcome(s, s.last, { ...p, want, wit: WIT }, s.words).end !== 'wrong');
    if (some.length > 0 && s.day - s.since > 1) turnTo(s, ctx, p, some[ctx.roll(60 + i, some.length)]!, 80 + i);
    else p.since = s.day;
  });
  fade(s, ctx);
  if (seen) {
    answer(s, ctx);
    goOn(s, ctx);
    if (s.step > STORY.indexOf('seat') && !theirs(s)) {
      const [nice, self] = [(p: Person) => !!WANTS[p.want]!.nice, (p: Person) => !!WANTS[p.want]!.self];
      const pin = (p: Person, x: Which) => {
        const { theme } = storyOf(s.sides.open!, x);
        if (p.want !== theme) turnTo(s, ctx, p, theme, 510);
        Object.assign(p, { for: x, of: s.sides.open![x].who });
      };
      stands(s, pin, nice, self);
      if (!s.petition && !s.unread && !s.dares.open && !begins(s, ctx, pin, nice, self, retold(s)) && !s.sides.open && !waits(s)) challenges(s, ctx, themes(s), (p, want) => turnTo(s, ctx, p, want, 524));
    }
  } else if (s.alone >= SCRAWL && bare(s) && !here(ctx)) {
    // Whoever leaves them alone with an empty board gets back what they remember of it.
    restore(s);
    ctx.tell('remembered', 13);
    scrawl(s, ctx);
  } else if (s.alone === SCRAWL) scrawl(s, ctx);
  settles(s, ctx, asked);
  // Whoever has turned away leaves it to their habits, who hear of it once this day has been told.
  if (s.petition?.open && !ctx.looked) {
    const { open: _, ...rest } = s.petition;
    s.petition = rest;
  } else if (s.petition && s.day - s.petition.day >= SILENCE && !theirs(s)) {
    const { by, edit } = s.petition;
    const what = sayEdit(s, edit);
    grant(s, ctx);
    ctx.first('failure', 'silence');
    speak(s, ctx, 'silence', 7, { who: by, what }, 'petition');
    s.asked = keep(s.asked, { by, what, how: 'granted' });
  }

  // Once it has been found out what that is like, somebody carries a lantern for a while.
  // Whoever is dared is beaten by what they have not thought of, and not by the candle.
  const dark = s.can.when && !daring(s) && s.day - s.dim > LANTERN && ctx.world('light', 1000) < DIM;
  if (dark) s.dim = s.day;
  if (ctx.written > s.wrote) [s.routine, s.wrote] = [0, ctx.written];
  else if (!seen) s.routine += 1;
  const keen = s.routine >= WISE;
  if (keen && s.day % 6 === 0) {
    ctx.first('failure', 'wise');
    speak(s, ctx, 'wise', 9, {}, 'round', () => yes({ habits: ctx.mind?.life.habits.some((h) => h.on && h.dos.some((d) => d.p === 'statute')) }));
  }
  const upside = lawOf(s, s.head.next);
  s.head.next = 0;
  const off = upside ? undefined : dayOff(s, ctx);
  thinksOn(s, seen);
  s.last = { n: s.day, cast: s.cast.filter((p) => !away(s, p.name)).map((p) => ({ ...p })), dark, shy: !seen, keen, still: false, ...(off !== undefined && { off }), ...(upside && { fest: { line: upside.id, ways: festive(s, upside, ctx) } }) };
  live(s, ctx, ctx.counts(RARE) || !!s.called);
  delete s.called;
  if (upside) {
    const asked = asking(s);
    lets(s, upside);
    settles(s, ctx, asked);
  }
  if (s.answered && s.day - s.answered.day >= SILENCE) s.answered = null;
  if (!upside && !s.petition && !s.dares.open && s.step > STORY.indexOf('petition') && !theirs(s) && s.day >= s.due) bring(s, ctx);
  s.told = ctx.now + (seen ? 1 + Math.ceil(s.cast.length * EACH) : 1);
  s.until = s.told + (seen ? (upside ? 2 * LULL : nothingLeft(s) ? LIGHT : LULL) : asleep(ctx) ? RARE : ctx.now - ctx.here > DESERTED ? 4 * LONG : LONG);
}

/** Whether anything about this day is for somebody who is there to decide. */
export function nothingLeft(s: Statute): boolean {
  if (s.last.fest || theirs(s) || s.petition || s.dares.open || waits(s)) return false;
  return s.sides.open ? allSaid(s) : !retold(s).some(bad);
}
/** What everybody had to do yesterday nobody can well be kept from today: the words of that line lose it. */
function lets(s: Statute, law: Law) {
  for (const way of s.last.fest!.ways) for (const atom of way.split(' ').slice(1, 3)) {
    const word = law[kindOf(atom)];
    // A word that somebody has told you keeps what it has meant from the first day.
    if (word !== atom && meanings(s)(word, atom) && !COINED[word]?.includes(atom)) set(s, count(atom, word, false));
  }
  law.used = s.day;
}

/** Somebody writes something on the board while nobody is looking: whatever would stop most people, of a few things that come to mind. */
function scrawl(s: Statute, ctx: Ctx) {
  if (theirs(s) || s.step <= STORY.indexOf('petition')) return;
  const words = used(s).filter((w) => ['act', 'thing'].includes(kindOf(w)));
  const means = meanings(s);
  const ideas = [...Array(16).keys()].flatMap((i) => {
    const word = words[ctx.roll(170 + i, Math.max(1, words.length))];
    const atoms = word ? known(s, kindOf(word)).filter((a) => !means(word, a) && !YOURS.has(a) && !isCoined(a)) : [];
    const atom = atoms[ctx.roll(190 + i, Math.max(1, atoms.length))];
    return word && atom ? [count(atom, word)] : [];
  }).map((edit) => ({ edit, n: effect(s, edit).worse.length })).sort((a, b) => b.n - a.n);
  const [idea] = ideas;
  if (!idea) return;
  set(s, idea.edit);
  s.amends = s.amends.map((a) => (idea.edit.do === 'count' && a.word === idea.edit.word && a.atom === idea.edit.atom ? { ...a, at: s.day + REMEMBERED } : a));
  ctx.first('failure', 'scrawl');
  speak(s, ctx, 'scrawl', 15, { what: sayEdit(s, idea.edit) });
}

/** What nobody has needed is forgotten. */
function fade(s: Statute, ctx: Ctx) {
  if (theirs(s)) return;
  // One thing a day, unless nobody reads it: then everything goes that is not of use.
  const unread = s.routine >= WISE;
  const old = s.street.includes('memory.a') ? undefined : s.amends.find((a) => s.day - a.at > (unread ? UNREAD : FORGET));
  if (old) {
    s.amends = s.amends.filter((a) => a !== old && !(unread && s.day - a.at > UNREAD));
    s.asis = false;
    const what = sayCount(old.atom, old.word, old.on);
    const n = times(s.gone, what);
    if (stale(ctx, n)) ctx.tell('forgot', 1, { what });
    else speak(s, ctx, 'forgot', 4, { what }, undefined, () => yes({ off: !old.on, unread, before: n > 0 }));
    s.gone = keep(s.gone, what);
    ctx.signal('forgot', `${old.on ? '+' : '-'}${old.atom}<${old.word}`);
  }
  const gone = ours(s).find((l) => s.day - l.used > FADE);
  if (gone && ours(s).length > 1) {
    s.laws = s.laws.filter((l) => l !== gone);
    speak(s, ctx, 'faded', 6, { law: sayLaw(gone) });
  }
}
const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/** Somebody means no harm any more. */
function calms(s: Statute, ctx: Ctx, p: Person) {
  const free = harmless(s).filter((w) => !s.cast.some((q) => q.want === w));
  turnTo(s, ctx, p, free[ctx.roll(525, Math.max(1, free.length))] ?? 'cook', 526);
}
/** The same for whoever has lost what they had staked. There is always somebody who has been waiting for the place. */
function mendsWays(s: Statute, ctx: Ctx, p: Person) {
  const few = s.cast.filter((q) => !WANTS[q.want]!.nice && !WANTS[q.want]!.self).length <= ENOUGH;
  const other = few ? longest(s, true) : undefined;
  const { want } = p;
  calms(s, ctx, p);
  if (other) turnTo(s, ctx, other, want, 528);
}
/** Everybody does what they do, and it is told. On a day that is only lived for whoever looks, the candle stays as it is. */
function live(s: Statute, ctx: Ctx, counts: boolean) {
  const snuffs = (way: Way) => keyOf(way.thing) === 'candle' && counts && ctx.send('blow', 1);
  const means = meanings(s);
  const used = new Map<Law, Set<string>>();
  const mark = (law: Law, way: Way) => {
    const atoms = used.get(law) ?? used.set(law, new Set()).get(law)!;
    for (const k of KINDS) atoms.add(way[k]);
  };
  // The habits hear of the same day by the same board, and nobody works it out for them again.
  const known = told(s);
  const all = s.last.cast.map((p, i) => (known[i] = outcome(s, s.last, p, s.words, means, mark)));
  // Where it had to be said that something is not the same, whoever passes because of that needs it.
  if (s.how === 'meant') for (const o of all) if (o.end === 'fine') for (const a of s.amends) if (!a.on && o.way[kindOf(a.word)] === a.atom) a.at = s.day;
  // What kept somebody from something, or let them pass, was needed.
  for (const [law, atoms] of used) {
    law.used = s.day;
    for (const a of s.amends) if (law[kindOf(a.word)] === a.word && atoms.has(a.atom)) a.at = Math.max(a.at, s.day);
  }
  s.saw = all.map((o) => o.end);
  looksBack(s, ctx, all, all.filter(bad).length, s.step > STORY.indexOf('must') && !theirs(s), !s.last.shy);
  if (s.last.fest) {
    if (!s.last.shy) for (const { way } of all) learn(s, way.act, way.thing);
    s.recent = [1000, ...s.recent].slice(0, LATELY);
    // On the morning after it a word is as free as on any other.
    for (const x of [s.sides.open, s.dares.open]) if (x) x.said = 0;
    return tellsHead(s, ctx, all);
  }
  // The day has been judged by the lines as they stood in it: before all of it has been told somebody can have rubbed one out and written another.
  const { laws } = s;
  const judged = (id: number | undefined) => laws.find((l) => l.id === id);
  const rival = theirLine(s)?.id;
  // While the board is a matter between them and you, those two wait.
  if (!theirs(s)) {
    nearer(s, ctx, all, here(ctx));
    repays(s, ctx, here(ctx), (p, want) => turnTo(s, ctx, p, want, 530));
    settlesDare(s, ctx, all, here(ctx), (p) => mendsWays(s, ctx, p));
  } else if (s.sides.open) {
    s.sides.open.since = s.day;
    chalks(s, ctx);
  }
  let dark = false;
  /** They all had to do what somebody else has written. */
  let busy = false;
  // Of several who find something new on one day, only one is made much of.
  let news = 0;
  all.forEach((o, i) => {
    const p = s.last.cast[i]!;
    const { way } = o;
    // Whoever is a child or a goat is that only where nobody else has been sent.
    const self = yes({ self: way.who === `who:${WANTS[p.want]!.self}` });
    const thing = THINGS[keyOf(way.thing)]!.a.replace(/^an? /, '');
    const x = way.why === 'why:own' ? `the ${thing}` : `${p.of}’s ${thing}`;
    // What somebody harmless does in an empty room gives nobody ideas.
    if (!s.last.shy) learn(s, way.who, way.act, way.thing, way.when, way.why);
    // Somebody else’s may have gone already, with what it was about.
    const by = lawOf(s, o.by);
    if (by) by.used = s.day;
    switch (o.end) {
      case 'wrong': {
        if (unread(s.last, o)) {
          dark = true;
          if (snuffs(way)) speak(s, ctx, 'snuffed', 6, { who: p.name });
          break;
        }
        if (o.made && o.law === rival) { busy = true; break; }
        if (o.made) {
          ctx.first('failure', 'made');
          speak(s, ctx, 'made', 7, { who: p.name, what: sayWay(p, way) }, 'clash');
          break;
        }
        if (o.less) {
          ctx.first('failure', 'gave');
          speak(s, ctx, 'gave', 7, { who: p.name, of: p.of, thing, gave: sayAtom(o.duty!.thing), as: keyOf(judged(o.by)!.thing) }, 'clash');
          break;
        }
        // The line speaks of it, and had its day off, or is about somebody else.
        if (o.law !== undefined && o.misses.length === 0) {
          ctx.first('failure', s.how === 'names' ? 'unnamed' : 'day-off');
          speak(s, ctx, s.how === 'names' ? 'unnamed' : 'on-day-off', 4, { who: p.name, what: sayWay(p, way), names: (judged(o.law)?.names ?? []).join(' and ') }, s.how === 'names' ? 'other' : 'over');
          if (snuffs(way)) speak(s, ctx, 'snuffed', 6, { who: p.name });
          break;
        }
        // The word they got past the law with. Where no law comes near, whatever is unusual about it.
        const atom = o.misses.length > 0 ? way[o.misses[0]!] : '';
        const known = KINDS.map((k) => way[k]).find((a) => a === atom && FOUND[a] && !(a in s.found));
        if (atom) s.found[atom] = (s.found[atom] ?? 0) + 1;
        if (known) {
          ctx.first('rule', `way-${known.replace(':', '-')}`);
          speak(s, ctx, `way-${known.replace(':', '-')}`, news++ === 0 ? 9 : 5, { who: p.name, x, it: `the ${thing}`, of: p.of, ...self }, 'round');
        } else if (atom && (AGAIN[atom] || (TRICKS[atom] && hears(ctx)))) speak(s, ctx, `way-${atom.replace(':', '-')}`, 5, { who: p.name, x, it: `the ${thing}`, of: p.of, again: 1, ...self }, 'round');
        else {
          const what = sayWay(p, way);
          if (hears(ctx) && s.did.includes(what)) ctx.tell('wrong', 1, { what }, 'round');
          else speak(s, ctx, 'wrong', 3, { what, of: p.of }, 'round', () => yes({ hurt: !WANTS[p.want]!.nice && way.why !== 'why:own' }));
          if (hears(ctx) && !s.did.includes(what)) s.did = keep(s.did, what);
        }
        if (snuffs(way)) speak(s, ctx, 'snuffed', 6, { who: p.name }, 'round');
        break;
      }
      case 'without': {
        const [does, last] = [WANTS[p.want]!.say, s.voice.told[`not-${p.want}`]?.[2]];
        if (ctx.first('failure', `not-${p.want}`)) speak(s, ctx, `not-${p.want}`, news++ === 0 ? 9 : 5, { who: p.name }, 'without');
        else speak(s, ctx, 'without', 3, { who: p.name, does, want: p.want, ...yes({ nice: WANTS[p.want]!.nice }) }, 'without', () => yes({ long: last === undefined || s.voice.company - last >= HOUR }));
        break;
      }
      case 'stuck':
        if (o.law === rival) { busy = true; break; }
        ctx.first('failure', 'stuck');
        speak(s, ctx, 'stuck', 7, { who: p.name }, 'clash');
        break;
      case 'back':
        ctx.first('rule', 'back');
        speak(s, ctx, 'back', 5, { who: p.name, of: p.of, thing });
        break;
      case 'turnips':
        ctx.first('rule', 'turnips');
        speak(s, ctx, 'turnips', 2, { who: p.name }, undefined, () => yes({ two: s.last.cast.find((_, j) => j !== i && all[j]!.end === 'turnips')?.name }));
        break;
      case 'fine':
        if (o.duty?.act === 'act:atone' && ctx.first('failure', 'fetched')) ctx.tell('fetched', 8, { who: p.name, gave: sayAtom(o.duty.thing) });
        if (way.why === 'why:asked' && !WANTS[p.want]!.nice) {
          ctx.first('rule', 'asks');
          speak(s, ctx, 'asks', 4, { who: p.name, of: p.of });
        }
    }
  });
  // Once that line is gone they have got past it, and that has been told.
  if (busy && theirLine(s)?.id === rival) keptBusy(s, ctx);
  // Whoever was away hears of the oddest thing of the day, now and then, by name.
  if (s.alone % 4 === 2) {
    const [odd] = all.map((o, i) => ({ o, i })).filter(({ o }) => o.end === 'wrong' && !o.made && !unread(s.last, o)).sort((a, b) => b.o.way.cost - a.o.way.cost);
    if (odd) speak(s, ctx, 'night', 12, { what: sayWay(s.last.cast[odd.i]!, odd.o.way) }, 'round');
  }
  if (dark) {
    ctx.first('failure', 'dark');
    speak(s, ctx, 'dark', 7);
  }
  s.recent.unshift(1000 - Math.floor((all.filter(bad).length * 1000) / Math.max(1, all.length)));
  if (s.recent.length > LATELY) s.recent.pop();
  if (all.some((o) => o.end === 'wrong')) ctx.first('sense', 'slip');
  if (Object.values(s.found).some((n) => n > 1)) ctx.first('sense', 'times');
  if (s.amends.length > 1) ctx.first('sense', 'size');
  if (s.room > 1) ctx.first('sense', 'free');
  if (s.cast.length > 2) ctx.first('sense', 'wrongs');
  if (all.some((o) => o.end === 'without')) ctx.first('sense', 'reason');
}

/** The day after the board was washed. */
function empty(s: Statute, ctx: Ctx) {
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: true };
  s.saw = s.cast.map(() => 'fine');
  s.end = WASHED;
  ctx.first('rule', 'still');
  ctx.tell('still', 20);
  [s.told, s.until] = [0, ctx.now];
}

const unread = (day: Day, o: Outcome): boolean => o.end === 'wrong' && day.dark && o.way.when === 'when:night';

/** Tells the habits what there was about the day. */
function ring(s: Statute, ctx: Ctx) {
  s.told = 0;
  s.rang = ctx.now;
  if (undecided(s)) ctx.signal('upended');
  // The first morning on an empty board belongs to whoever is there, and not to their habits.
  if (s.last.still || (bare(s) && s.due === s.day + 1 && here(ctx) && !asleep(ctx))) return;
  retold(s).forEach((o, i) => {
    const about = `p${i}`;
    // What was done because nobody could read the board is not a matter of words.
    if (unread(s.last, o)) return;
    // Nor is a line that nobody but somebody else can do anything about.
    if (o.law !== undefined && o.law === theirLine(s)?.id) return;
    if (o.end === 'without') ctx.signal('without', about);
    else if (o.end === 'stuck' || o.made || o.less) ctx.signal('clash', about);
    else if (o.end === 'wrong' && o.law !== undefined && o.misses.length === 0) { if (s.how === 'names') ctx.signal('other', about); }
    else if (o.end === 'wrong') ctx.signal(o.misses.length === 1 ? 'round' : 'wrong', about);
  });
  if (!theirs(s) && !s.last.fest) calls(s, ctx, retold(s));
  if (s.dares.open && !s.dares.open.on) ctx.signal('dared', s.dares.open.who);
  const could = theirs(s) ? undefined : owed(s);
  if (could) ctx.signal('owed', could);
  if (s.petition) ctx.signal('petition');
  // A day is not over while something waits to be seen.
  if (here(ctx) && !asleep(ctx) && waits(s)) s.over = true;
  else ctx.signal('over');
}

/** Somebody writes down what would suit them. */
function bring(s: Statute, ctx: Ctx) {
  const all = retold(s);
  const found: Petition[] = [];
  const add = (by: string, edit: Edit) => { if (valid(s, edit)) found.push({ by, edit, day: s.day }); };
  all.forEach((o, i) => {
    const p = s.last.cast[i]!;
    // Nobody asks you about a line that is not yours to change.
    const law = o.law === theirLine(s)?.id ? undefined : lawOf(s, o.law);
    if (unread(s.last, o)) return;
    if (o.end === 'wrong' && !o.made) {
      const k = o.misses[0];
      if (law && k && o.misses.length === 1) add(p.of, count(o.way[k], law[k], k !== 'why'));
      if (free(s) > 0) add(p.of, { do: 'law', law: { ...line('grown', 'take', 'goose'), who: o.way.who, act: o.way.act, thing: o.way.thing } });
      return;
    }
    if (!law || (o.end !== 'turnips' && !bad(o))) return;
    if (o.end !== 'turnips' && HONEST_WHY.includes(o.way.why) && law.why !== o.way.why) add(p.name, { do: 'word', law: law.id, kind: 'why', to: o.way.why });
    const widened = KINDS.find((k) => k !== 'why' && law[k] !== '' && law[k] !== o.way[k]);
    if (widened) add(p.name, count(o.way[widened], law[widened], false));
    if (o.end === 'turnips') {
      if (s.can.when && !law.when && !law.must) add(p.name, { do: 'word', law: law.id, kind: 'when', to: o.way.when === 'when:day' ? 'when:night' : 'when:day' });
      if (!law.why) for (const why of HONEST_WHY) if (s.words.includes(why)) add(p.name, { do: 'word', law: law.id, kind: 'why', to: why });
    } else add(p.name, { do: 'strike', law: law.id });
  });
  if (found.length === 0) {
    // Nobody has anything to complain of, so somebody has a question.
    const words = used(s).filter((w) => ['act', 'thing', 'who'].includes(kindOf(w)));
    const means = meanings(s);
    for (let i = 0; i < 6 && found.length === 0 && words.length > 0; i++) {
      const word = words[ctx.roll(120 + i, words.length)]!;
      const atoms = known(s, kindOf(word)).filter((a) => !means(word, a) && !isCoined(a));
      if (atoms.length > 0) found.push({ by: s.cast[ctx.roll(130, s.cast.length)]!.name, edit: count(atoms[ctx.roll(140 + i, atoms.length)]!, word), day: s.day, idle: true });
    }
  }
  if (found.length === 0) return;
  // Once the board has been washed, whoever is missing a line says which.
  const lines = s.end >= WASHED ? found.filter((f) => f.edit.do === 'law') : [];
  const some = lines.length > 0 ? lines : found;
  const at = ctx.roll(150, some.length);
  // What has been answered lately stands, whoever asks, and so does the opposite of what has been granted. What makes no difference to anybody is not worth a sheet of paper, and what helps one
  // and hurts another is worth more than what only helps.
  const answered = new Set(s.asked.map((x) => x.what));
  const stands = ({ edit }: Petition) => answered.has(sayEdit(s, edit)) || (edit.do === 'count' && answered.has(sayCount(edit.atom, edit.word, !edit.on))) || (edit.do === 'law' && answered.has(`No longer: ${lower(sayLaw(edit.law))}`));
  const [petition] = [...some.slice(at), ...some.slice(0, at)].flatMap((x) => {
    if (stands(x)) return [];
    const would = wouldBe(s, x);
    if (against(s, x, would)) return [];
    const { better, worse, other } = would;
    return other.length > 0 ? [{ x, n: Number(better.length > 0) + Number(worse.length > 0) }] : [];
  }).sort((a, b) => b.n - a.n).map(({ x }) => x);
  if (!petition) {
    s.due = s.day + BLANK;
    return;
  }
  s.petition = petition;
  ctx.first('sense', 'effect');
  const what = sayEdit(s, petition.edit);
  speak(s, ctx, petition.idle ? 'question' : 'petitioned', 6, { who: petition.by, what }, undefined, () => {
    const how = s.asked.findLast((x) => x.by === petition.by)?.how;
    return yes({ do: petition.edit.do, refused: how === 'refused', granted: how === 'granted' });
  });
}
const HONEST_WHY = ['why:own', 'why:asked', 'why:ill'];

/** Whoever is the worse for what became of somebody: they themselves, or the one whose things they were at. */
export const sufferer = (p: Person, o: Outcome): string => (o.end === 'wrong' && !o.made ? p.of : p.name);
/** Whether somebody asks for what they would be the worse for, or for what would keep them from the thing they are waiting for. */
export function against(s: Statute, { by, edit }: Pick<Petition, 'by' | 'edit'>, would = wouldBe(s, { by, edit })): boolean {
  const q = s.sides.open;
  const x = q ? (['a', 'b'] as const).find((y) => q[y].who === by) : undefined;
  if (q && x) {
    if (edit.do === 'count' && edit.on && wishOf(q, x).includes(edit.atom)) return true;
    const way = goal(s, x);
    if (way && !forbidder(s, way) && forbidder(with_(s, edit), way)) return true;
  }
  return would.for === 'worse';
}
/** What of yesterday would have been otherwise, and what whoever asks has of it. */
export interface WouldBe {
  /** Everything as it would have been. */
  then: Outcome[];
  /** Who would have been better off, by their names. */
  better: string[];
  /** Whose day would have become a matter for the law, and all whose day would have been another one, by their places in it. */
  worse: number[];
  other: number[];
  /** They get what they are after, or are better off, or the worse for it as they were in any case or only then. Nothing where it is not about them. */
  for: 'gets' | 'better' | 'same' | 'worse' | '';
}
export const wouldBe = (s: Statute, { by, edit }: Pick<Petition, 'by' | 'edit'>): WouldBe => wouldGo(s, with_(s, edit), by);
/** The same for any board that there could be, for somebody or for nobody. */
export function wouldGo(s: Statute, board: Board, by = ''): WouldBe {
  const { cast } = s.last;
  const [was, then] = [retold(s), retold(s, board)];
  const { better, worse } = versus(was, then);
  const other = cast.flatMap((_, i) => (JSON.stringify([was[i]!.end, was[i]!.way]) === JSON.stringify([then[i]!.end, then[i]!.way]) ? [] : [i]));
  const hurt = (all: Outcome[]) => all.filter((o, i) => bad(o) && sufferer(cast[i]!, o) === by).length;
  const [before, after] = [hurt(was), hurt(then)];
  const gets = other.some((i) => cast[i]!.name === by && !then[i]!.made && (then[i]!.end === 'fine' || then[i]!.end === 'wrong'));
  return { then, better: [...new Set(better.map((i) => sufferer(cast[i]!, was[i]!)))], worse, other, for: after > before ? 'worse' : gets ? 'gets' : after < before ? 'better' : other.some((i) => sufferer(cast[i]!, then[i]!) === by) ? 'same' : '' };
}
/** What has become of the thing that a petition asks for: it can still be done, the board says `so` already, or what it is about is `gone` from there. */
export function standing(s: Statute, e: Edit): 'open' | 'so' | 'gone' {
  if (e.do === 'count' ? !used(s).includes(e.word) : e.do === 'word' && !lawOf(s, e.law)) return 'gone';
  if (valid(s, e)) return 'open';
  return e.do === 'count' && meanings(s)(e.word, e.atom) !== e.on ? 'gone' : 'so';
}
/** What somebody is asking for, in the words that it has while the line it is about is there. */
const asking = (s: Statute): string => (s.petition ? sayEdit(s, s.petition.edit) : '');
/** Nobody goes on asking for what the board says by now, or about what is not there any more. */
function settles(s: Statute, ctx: Ctx, what: string) {
  if (!s.petition || theirs(s)) return;
  const { by, edit } = s.petition;
  const how = standing(s, edit);
  if (how === 'open') return;
  [s.petition, s.due] = [null, s.day + PEN];
  speak(s, ctx, how === 'so' ? 'moot' : 'withdrawn', 5, { who: by, what });
  if (how === 'so') s.asked = keep(s.asked, { by, what, how: 'granted' });
}

/** Whether something is as good as the same, because nobody has said that it is not: only where what was meant counts, and then it can be said. */
export const nearly = (s: Board, word: string, atom: string, on = false): boolean =>
  s.how === 'meant' && !on && kindOf(word) !== 'why' && atom !== word && !meanings(s)(word, atom) && !s.amends.some((a) => a.word === word && a.atom === atom && !a.on);
/** Whether a change can still be made to the board, and would be one. */
export function valid(s: Statute, e: Edit): boolean {
  if (guarded(s, e)) return false;
  switch (e.do) {
    case 'count': return kindOf(e.atom) === kindOf(e.word) && (meanings(s)(e.word, e.atom) !== e.on || nearly(s, e.word, e.atom, e.on)) && (e.on || nearly(s, e.word, e.atom) || countsAs(s, e.word).length > 1);
    case 'strike': return !!lawOf(s, e.law);
    case 'law': return !s.laws.some((l) => sayLaw(l) === sayLaw(e.law));
    case 'word': {
      const law = lawOf(s, e.law);
      if (!law) return false;
      if (e.to === '') return (e.kind === 'why' || e.kind === 'when') && law[e.kind] !== '';
      if (e.to.startsWith('all:')) return e.kind === 'who' && s.can.must && !(law.must && law.who === e.to.slice(4));
      return kindOf(e.to) === e.kind && (law[e.kind] !== e.to || (e.kind === 'who' && law.must)) && (e.kind === 'why' ? s.can.why && EXCEPT.includes(e.to) : e.kind !== 'when' || s.can.when);
    }
  }
}
/** What a change comes to, in words. */
export function sayEdit(s: Board, e: Edit): string {
  switch (e.do) {
    case 'count': return sayCount(e.atom, e.word, e.on);
    case 'law': return sayLaw(e.law);
    case 'strike': return `No longer: ${lower(sayLaw(lawOf(s, e.law) ?? line('grown', 'take', 'goose')))}`;
    case 'word': return sayLaw(edited(boardOf(s), e, 0, 0).laws.find((l) => l.id === e.law) ?? line('grown', 'take', 'goose'));
  }
}
/** The line that has gone longest without keeping anybody from anything. */
const idlest = (s: Statute): Law | undefined => sharing(s).filter((l) => l.id !== staked(s)).reduce<Law | undefined>((a, b) => (!a || b.used < a.used ? b : a), undefined);
/** A line makes room for another one, which is said. */
function makeRoom(s: Statute, ctx: Ctx, edit: Edit, out = idlest(s)) {
  if (edit.do !== 'law' || free(s) > 0 || !out) return;
  s.laws = s.laws.filter((l) => l !== out);
  ctx.first('failure', 'room');
  speak(s, ctx, 'room', 7, { law: sayLaw(out), other: sayLaw(edit.law), ...yes({ habit: nameOf(ctx) }) });
}
function grant(s: Statute, ctx: Ctx) {
  const { edit } = s.petition!;
  makeRoom(s, ctx, edit);
  // What they ask for on the new board they write down themselves.
  set(s, edit, s.end >= WASHED ? 'them' : 'you');
  [s.petition, s.due] = [null, s.day + PEN];
}

/** The words of a kind that somebody writing a law would think of. */
export const known = (s: Statute, kind: Kind): string[] => s.words.filter((a) => kindOf(a) === kind && (speaks(s) || !YOURS.has(a)));
/** The words that stand on the board. */
export const used = (s: Board): string[] => [...new Set(s.laws.flatMap((l) => KINDS.map((k) => l[k]).filter(Boolean)))];

interface About {
  i: number;
  p: Person;
  o: Outcome;
}
/** Whom a signal was about, and how it would have gone for them by now. */
function about(s: Statute, subject: string): About | undefined {
  if (!/^p\d/.test(subject) || s.last.still) return undefined;
  const i = Number(subject.slice(1));
  const p = s.last.cast[i];
  return p && { i, p, o: became(s, i) };
}
/** The word somebody got past, and with what. */
export function slipOf(s: Board, o: Outcome): { law: Law; kind: Kind; word: string; atom: string } | undefined {
  const law = lawOf(s, o.law);
  const kind = o.misses[0];
  return o.end === 'wrong' && !o.made && law && kind ? { law, kind, word: law[kind], atom: o.way[kind] } : undefined;
}
/** What was last added to a word that keeps somebody from something. */
export function looseOf(s: Board, o: Outcome): { word: string; atom: string } | undefined {
  const law = lawOf(s, o.law);
  if (o.less && law) return { word: law.thing, atom: o.duty!.thing };
  if (o.end !== 'without' || !law) return undefined;
  const near = KINDS.find((k) => k !== 'why' && law[k] !== '' && nearly(s, law[k], o.way[k]));
  if (near) return { word: law[near], atom: o.way[near] };
  return s.amends.filter((a) => a.on && KINDS.some((k) => k !== 'why' && law[k] === a.word && o.way[k] === a.atom)).at(-1);
}
/** The exception that would let somebody pass who has done nothing. */
export function passFor(s: Statute, o: Outcome): Edit | undefined {
  const law = lawOf(s, o.law);
  if (o.end !== 'without' || !law) return undefined;
  if (HONEST_WHY.includes(o.way.why) && s.words.includes(o.way.why)) return { do: 'word', law: law.id, kind: 'why', to: o.way.why };
  return s.can.when && law.when !== 'when:night' && o.way.when !== 'when:night' ? { do: 'word', law: law.id, kind: 'when', to: 'when:night' } : undefined;
}

/** What it takes to put something under a law that is about something else: every word of it that does not fit. */
export function under(s: Statute, law: Law, way: Way): Edit[] {
  return misses(law, way, meanings(s)).map((k) => count(way[k], law[k], k !== 'why'));
}

/** The habit that is at it, by its name if it has one. Nothing for a hand. */
const nameOf = (ctx: Ctx): string | boolean => { const name = ctx.habits.find((h) => h.id === ctx.habit)?.name; return name && name !== UNNAMED ? name : ctx.habit > 0; };
/** A change that a habit was asked for and that is no longer needed. */
const DONE = 'done';
type Want = Edit | typeof DONE | undefined;
/** Whoever a habit is called about may have been seen to by another one. */
const settled = (ctx: Ctx, a: About | undefined): boolean => ctx.habit !== 0 && !!a && !bad(a.o);

function counting(s: Statute, args: Args, ctx: Ctx, on: boolean): Want {
  const { what = '', as = '' } = args;
  if (ctx.subject.startsWith('+') || ctx.subject.startsWith('-')) {
    // Something has been forgotten.
    if (what === '@it' && ctx.habit !== 0) {
      const [atom, word] = ctx.subject.slice(1).split('<') as [string, string];
      return used(s).includes(word) && on === (ctx.subject[0] === '+') ? count(atom, word, on) : DONE;
    }
  }
  if (what === '@wish') {
    const mine = s.sides.open?.mine;
    const [it] = mine && !on ? inTheWay(s, mine) : [];
    return it && count(it.atom, as === '@word' ? it.word : as, false);
  }
  if (what !== '@it' && as !== '@word') return count(what, as, on);
  const a = about(s, ctx.subject);
  if (settled(ctx, a)) return DONE;
  if (!a) return undefined;
  const slip = slipOf(s, a.o);
  const loose = looseOf(s, a.o);
  const pair = slip ? { atom: slip.atom, word: slip.word, on: slip.kind !== 'why' } : loose ? { ...loose, on: false } : undefined;
  // What is past an exception already counts as too much, and what stops somebody too: neither is mended by counting it.
  if (!pair || pair.on !== on) return undefined;
  return count(what === '@it' ? pair.atom : what, as === '@word' ? pair.word : as, on);
}
function changing(s: Statute, args: Args, ctx: Ctx): Want {
  const { at = '', to = '' } = args;
  const a = about(s, ctx.subject);
  if ((at.startsWith('@') || to.startsWith('@')) && settled(ctx, a)) return DONE;
  const slip = a && slipOf(s, a.o);
  const pass = a && passFor(s, a.o);
  let [law, kind]: [number | undefined, Kind | undefined] = at === '@slip' ? [slip?.law.id, slip?.kind] : at === '@but' ? [a?.o.law, to === '@why' && pass?.do === 'word' ? pass.kind : 'why'] : [Number(at.slice(1).split(':')[0]), at.split(':')[1] as Kind];
  if (at === '@but' && to !== '@why' && kindOf(to) === 'when') kind = 'when';
  const word = to === '@it' ? slip?.atom : to === '@why' ? (pass?.do === 'word' ? pass.to : undefined) : to === 'none' ? '' : to;
  return law === undefined || !kind || word === undefined ? undefined : { do: 'word', law, kind, to: word };
}
function forbidding(s: Statute, args: Args, ctx: Ctx): Want {
  const { what = '' } = args;
  const a = about(s, what === '@it' ? ctx.subject : what);
  if (what === '@it' && settled(ctx, a)) return DONE;
  return a && { do: 'law', law: { ...line('grown', 'take', 'goose'), who: a.o.way.who, act: a.o.way.act, thing: a.o.way.thing } };
}
function striking(s: Statute, args: Args, ctx: Ctx): Want {
  const { law = '' } = args;
  if (law.startsWith('L')) return { do: 'strike', law: Number(law.slice(1)) };
  const a = about(s, ctx.subject);
  if (settled(ctx, a)) return DONE;
  const two = [a?.o.law, a?.o.against].flatMap((id) => lawOf(s, id) ?? []);
  const all = (two.length > 0 ? two : s.laws).filter((l) => sharing(s).includes(l));
  const pick = law === '@it' ? two[0] : law === '@idle' ? all.reduce<Law | undefined>((x, y) => (!x || y.used < x.used ? y : x), undefined)
    : all.reduce<Law | undefined>((x, y) => (!x || (law === '@old' ? y.id < x.id : y.id > x.id) ? y : x), undefined);
  return pick && { do: 'strike', law: pick.id };
}

/** Whether a hand or a habit may make a change now. */
function may(s: Statute, ctx: Ctx, want: Want, act: 'wipe' | 'add'): boolean {
  if (s.end === 6 || s.last.still) return false;
  if (want === DONE) return true;
  // Before anything can count as anything else, nobody has to look at every pair of words there is.
  if (!want || (want.do === 'count' && !s.counts) || !valid(s, want)) return false;
  if (want.do === 'count' && !used(s).includes(want.word)) return false;
  // It is paid for, and is to stand on its head in the morning.
  if (want.do === 'strike' && (want.law === s.head.next || want.law === staked(s))) return false;
  if (want.do === 'strike' && ctx.habit !== 0 && theirs(s) && lawOf(s, want.law)?.by === 'them') return false;
  // Whoever asks may ask for anything.
  return ctx.habit === 0 && s.end === 5 ? true : !barred(s, act, ctx.habit === 0 ? s.chalk : 'who:habit');
}
/** Somebody may still say what is to stay of a day on its head. */
export const undecided = (s: Statute): boolean => done(s).length > 0;
const TAKEN = 'you had taken that into your own hands';
/** Whether a petition is a hand's to answer: it is being read, or has been had back. */
const minded = (s: Statute): boolean => !!(s.petition?.open || s.petition?.yours);
/** What has been answered can be read for some days, and had back from a habit that has refused it before anybody had read it. */
function unheard(s: Statute, ctx: Ctx, how: Answered['how']) {
  s.answered = here(ctx) && (ctx.habit === 0 || !s.petition!.seen) ? { petition: s.petition!, what: sayEdit(s, s.petition!.edit), how, day: s.day, habit: ctx.habit } : null;
}
const UNSAID = 'it was not about anything that anybody had done';
/** What takes several changes is said with one press, and tires a hand once. */
const once = (s: Statute, _: Args, ctx: Ctx): boolean => s.hand !== ctx.now;
/** Why a change is none, or cannot be made to the board. */
function misfit(s: Statute, e: Edit): string {
  if (guarded(s, e)) return 'somebody else was standing before that line, with chalk of their own';
  if (e.do === 'count') return kindOf(e.atom) !== kindOf(e.word) ? 'the one could never count as the other' : meanings(s)(e.word, e.atom) === e.on ? 'that was how it counted already' : 'the word would have meant nothing at all';
  if (e.do === 'law') return 'the board said so already';
  const law = lawOf(s, e.law);
  return e.do === 'strike' || !law ? 'the line was not there any more' : law[e.kind] === e.to ? 'it said that already' : 'that word did not fit there';
}
/** Why it may not. `none` is what is said when there is nothing that would have to be changed. */
function mayNot(s: Statute, want: Want, act: 'wipe' | 'add', none: string): string {
  if (s.last.still) return 'there was no law that day';
  if (s.end === 6) return 'the board had been washed';
  if (!want || want === DONE) return none;
  if (!valid(s, want)) return misfit(s, want);
  if (want.do === 'count' && !s.counts) return 'nobody had thought of that yet';
  if (want.do === 'count' && !used(s).includes(want.word)) return 'the word did not stand on the board';
  if (want.do === 'strike' && want.law === s.head.next) return 'that line was to stand on its head in the morning';
  if (want.do === 'strike' && want.law === staked(s)) return 'there was ennui on that line';
  return barred(s, act, 'who:habit') ? 'there was a law against it' : 'the line was theirs, and not a habit’s to strike out';
}
/** The lines that a change is to. */
function written(s: Statute, want: Want): Touch[] {
  if (want === undefined || want === DONE) return [];
  if (want.do === 'law') return [{ what: `L${s.nextLaw}`, say: 'wrote it' }];
  if (want.do !== 'count') return [{ what: `L${want.law}`, say: want.do === 'strike' ? 'struck it out' : want.to === '' ? 'took a word out of it' : `wrote “${sayWord(want.to)}” in it` }];
  const say = `said about it: “${sayCount(want.atom, want.word, want.on)}”`;
  return s.laws.filter((l) => KINDS.some((k) => l[k] === want.word)).map((l) => ({ what: `L${l.id}`, say }));
}
/** Makes a change, or asks for it. */
function make(s: Statute, ctx: Ctx, want: Want, act: 'wipe' | 'add', over = 'room'): boolean {
  if (want === DONE) return true;
  const edit = want as Edit;
  leaves(s, ctx);
  if (ctx.habit === 0) {
    s.hand = ctx.now;
    s.same = 0;
    s.unread = false;
    // The habits hear of the end of the day once more when the hand has come to rest.
    if (s.told === 0) s.over = true;
    s.until = Math.max(s.until, ctx.now + PAUSE);
    if (s.told > 0) s.told = Math.max(s.told, ctx.now + BUSY);
    if (s.end === 5) return vote(s, ctx, edit);
    if (s.end >= 2 && s.end <= 4 && !s.slipped && lawOf(s, s.theirs)) {
      const kind = s.end === 2 ? (act === 'wipe' ? 'way-you' : '') : s.end === 3 ? 'way-add' : 'way-lent';
      if (kind) {
        s.slipped = true;
        ctx.first('rule', kind);
        ctx.tell(kind, 12, s.end === 4 ? { who: WHO[keyOf(s.chalk)]!.a } : {});
        // They do not need three days to think about that.
        s.until = Math.min(s.until, ctx.now + PAUSE / 2);
      }
    }
  }
  const asked = asking(s);
  makeRoom(s, ctx, edit, over === '@old' ? sharing(s).find((l) => l.id !== staked(s)) : idlest(s));
  const said = sayEdit(s, edit);
  const struck = edit.do === 'strike' ? sayLaw(lawOf(s, edit.law)!) : '';
  set(s, edit);
  costs(s, ctx);
  if (edit.do === 'count') ctx.first('rule', 'counted');
  settles(s, ctx, asked);
  if (ctx.habit === 0) {
    // What two words cannot say one after the other is what makes somebody wish for more.
    if (!s.counts) {
      s.counts = true;
      ctx.first('rule', 'counts');
      ctx.tell('counts', 9);
    }
    concedes(s, ctx, (p) => mendsWays(s, ctx, p));
    if (s.sides.open && nothingLeft(s)) s.until = Math.min(s.until, ctx.now + LIGHT);
    return true;
  }
  s.routine += 1;
  const n = times(s.said, said);
  const before = () => yes({ before: n > 0 });
  const by = yes({ habit: nameOf(ctx) });
  if (edit.do === 'law') speak(s, ctx, 'law', 5, { law: said, ...by }, undefined, before);
  else if (edit.do === 'strike') speak(s, ctx, 'struck', 5, { law: struck, ...by });
  else if (stale(ctx, n)) ctx.tell('clerk', 1, { what: said });
  else speak(s, ctx, 'clerk', 3, { what: said, ...by }, undefined, before);
  if (edit.do !== 'strike') s.said = keep(s.said, said);
  return true;
}
/** They go through yesterday with it. */
function vote(s: Statute, ctx: Ctx, edit: Edit): boolean {
  const { worse } = effect(s, edit);
  if (worse.length > 0) {
    ctx.first('failure', 'no');
    ctx.tell('no', 9, { who: worse.map((i) => s.last.cast[i]!.name).join(' and ') });
    return false;
  }
  makeRoom(s, ctx, edit);
  set(s, edit);
  s.end = 6;
  // What was said about whoever writes here is gone for good.
  s.kept = { laws: s.laws.filter((l) => l.id !== s.theirs), amends: s.amends.filter((a) => !YOURS.has(a.atom) && !YOURS.has(a.word)) };
  [s.laws, s.amends] = [[], []];
  ctx.first('rule', 'yes');
  ctx.tell('yes', 14);
  ctx.tell('washed', 12);
  [s.told, s.until] = [0, ctx.now + 12];
  return true;
}

const WHAT_SAY: Readonly<Record<string, string>> = { '@it': 'what they did', '@wish': 'what somebody waits for' };
/** Before anything can count as anything else there is nothing to choose for a hand, which is asked at every turn whether it could. */
const atomOptions = (s: Statute, forHabit: boolean): Option[] => (!forHabit && !s.counts ? [] : [
  ...(forHabit ? [{ value: '@it', say: WHAT_SAY['@it']! }] : []), ...s.words.filter((a) => (speaks(s) || !YOURS.has(a)) && !isCoined(a)).map((value) => ({ value, say: sayAtom(value) })),
]);
const wordOptions = (s: Statute, forHabit: boolean): Option[] => [
  ...(forHabit ? [{ value: '@word', say: 'the word they got past' }] : []),
  ...(forHabit ? [...new Set([...used(s), ...s.words.filter((a) => kindOf(a) !== 'when')])].filter((a) => speaks(s) || !YOURS.has(a)) : used(s)).map((value) => ({ value, say: `“${sayWord(value)}”` })),
];
/** Enough of a line to know it by: “takes a goose”. */
const sayBrief = (l: Law): string => `${sayWord(l.act, l.thing)} ${THINGS[keyOf(l.thing)]!.a}`;
const KIND_SAY: Record<Kind, string> = { who: 'who', act: 'what they do', thing: 'to what', when: 'when', why: 'unless' };
const LAW_SAY: Readonly<Record<string, string>> = { '@it': 'the law it is about', '@old': 'the older one', '@new': 'the newer one', '@idle': 'the one least needed' };
const well = (s: Statute): number => (s.recent.length === 0 ? 1000 : Math.floor(s.recent.reduce((a, b) => a + b, 0) / s.recent.length));
const num = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] ?? String(n);
const slipFits = (s: Statute, args: Args, ctx: Ctx, on: boolean): string[] => {
  const a = about(s, ctx.subject);
  const pair = a && counting(s, { what: '@it', as: '@word' }, { ...ctx, subject: ctx.subject, habit: 0, now: ctx.now, here: ctx.here } as Ctx, on);
  return pair && pair !== DONE && pair.do === 'count' && pair.atom === args.what && pair.word === args.as ? ['what=@it', 'as=@word'] : [`what=${args.what}`, `as=${args.as}`];
};

const LINE_SAY: Readonly<Record<string, string>> = { '@calm': 'the line that is in fewest people’s way', '@idle': 'the line least needed', '@old': 'the oldest line', '@near': 'the line that speaks of it' };
const sayLine = (l: Law): Option => ({ value: `L${l.id}`, say: `“${sayBrief(l)}”` });
/** Whose name can be written beside a line. */
const whom = (s: Statute, forHabit: boolean): Option[] => [...(forHabit ? [{ value: '@it', say: 'whoever it is about' }] : []), ...(s.how === 'names' ? s.last.cast.map((p, i) => ({ value: `p${i}`, say: p.name })) : [])];
/** The line that is meant to have the next day off. */
function resting(s: Statute, line = ''): Law | undefined {
  if (s.how !== 'turns') return undefined;
  if (line.startsWith('L')) return lawOf(s, Number(line.slice(1)));
  const all = rested(s);
  if (line === '@old') return all[0];
  const stops = (l: Law) => retold(s).filter((o) => o.law === l.id && o.end !== 'wrong').length;
  const than = line === '@calm' ? (a: Law, b: Law) => stops(b) < stops(a) : (a: Law, b: Law) => b.used < a.used;
  return all.reduce<Law | undefined>((a, b) => (!a || than(a, b) ? b : a), undefined);
}
/** Whose name is meant to go beside which line. */
function beside(s: Statute, { who = '', line = '' }: Args, ctx: Ctx): { p: Person; law: Law } | undefined {
  const a = s.how === 'names' ? about(s, who === '@it' ? ctx.subject : who) : undefined;
  if (!a) return undefined;
  const law = line === '@near' ? (a.o.end === 'wrong' ? nearest(s, a.o.way, meanings(s))?.law : undefined) : lawOf(s, Number(line.slice(1)));
  return law && ours(s).includes(law) ? { p: a.p, law } : undefined;
}
/** A name has been moved: a hand has the time to move another. */
function touched(s: Statute, ctx: Ctx) {
  s.asis = false;
  if (ctx.habit === 0) [s.hand, s.same, s.until, s.over] = [ctx.now, 0, Math.max(s.until, ctx.now + PAUSE), s.over || s.told === 0];
  else s.routine += 1;
}

/** Whoever has said something about two people, or to one, has the time to go on. */
const rests = (s: Statute, ctx: Ctx) => { if (ctx.habit === 0) [s.hand, s.until, s.over] = [ctx.now, s.sides.open && nothingLeft(s) ? Math.min(s.until, ctx.now + LIGHT) : Math.max(s.until, ctx.now + PAUSE), s.over || s.told === 0]; };

export const statute: Pastime<Statute> = {
  id: 'statute',
  no: 6,
  name: 'Statute',
  v: 12,
  migrations: {
    // A habit keeps the name that it was given, and what one of the words was called meant nothing a week later.
    1: (old, life) => {
      for (const h of [...life.habits, ...(life.before as Habit[])]) h.name = h.name.replace('asking the thing itself', WHY.askit!.ing);
      return old;
    },
    // Whoever was trying to get past a line goes on as they are, by whatever they had come with last.
    11: (old) => {
      const s = old as Statute;
      const open = s.dares.open as (Dare & Partial<Record<'from' | 'pace' | 'more', number>>) | null;
      const { from: _, pace: __, more: ___, ...d } = open ?? ({} as NonNullable<typeof open>);
      return { ...s, sides: { ...s.sides, done: null }, dares: { ...s.dares, open: open && { ...d, rule: ruleFor(s, d), by: d.last ? kindOf(d.last) : 'act', worked: d.marks.endsWith('1'), plan: '', had: d.last, ...(d.stake && { need: NEED }) } } };
    },
    2: (old) => ({ ...(old as Statute), keep: noKeep(), how: '', rota: [], off: 0 }),
    3: (old) => ({ ...(old as Statute), ...unspoken() }),
    4: (old) => ({ ...(old as Statute), head: noHead(), customs: [], answered: null }),
    // Whoever has read it and gone to bed over it has it before them still.
    5: (old) => { const { petition } = old as Statute; return { ...(old as Statute), petition: petition?.seen && !petition.yours ? { ...petition, open: true } : petition }; },
    6: (old) => { const s = old as Statute; return { ...s, head: { ...s.head, left: s.last.chosen ? [] : acts(s.last) }, sides: noSides(), street: [], wish: [] }; },
    7: (old) => { const s = old as Statute; return { ...s, same: 0, sides: { ...s.sides, open: s.sides.open && { ...s.sides.open, tried: [] } } }; },
    // Nobody owes anything more than was said then, and nobody has caught anything.
    9: (old) => { const s = old as Statute; return { ...s, dares: { ...noDares(), ...s.dares } }; },
    8: (old) => { const s = old as Statute; return { ...s, dares: noDares(), sides: { ...s.sides, open: s.sides.open && { ...s.sides.open, rush: 0, said: 0, at: 0 } } }; },
    // Nothing had ended yet that somebody could still want to read.
    10: (old) => { const s = old as Statute; return { ...s, dares: { ...s.dares, done: null } }; },
  },
  later: true,

  begin(ctx) {
    const s: Statute = {
      cast: [], laws: [], amends: [], day: 0, nextLaw: 1, last: { n: 0, cast: [], dark: false, shy: false, keen: false, still: false }, saw: [], asis: true, words: ['who:grown', 'act:take', 'thing:goose', 'when:day', 'when:dusk'], found: {}, room: 1, counts: false,
      can: { why: false, when: false, must: false }, until: 0, told: 0, hand: -99, rang: -1, time: 0, news: 0, since: 0, waited: false, step: 0, recent: [], petition: null, due: 0, reader: '', routine: 0, wrote: -1, dim: -9, alone: 0, end: 0, turn: 0, theirs: 0,
      slipped: false, chalk: 'who:you', kept: null, unread: false, over: false, same: 0, keep: noKeep(), how: '', rota: [], off: 0, ...unspoken(), head: noHead(), customs: [], answered: null, sides: noSides(), street: [], wish: [], dares: noDares(),
    };
    put(s, line('grown', 'take', 'goose'), 'you');
    const p = join(s, ctx, 'bird', 10);
    if (ctx.again > 0) {
      // Whoever has written laws before is not asked to begin with one word.
      s.counts = s.can.why = true;
      learn(s, 'why:own', 'why:asked');
      s.room = 2;
      s.step = STORY.indexOf('noise');
      join(s, ctx, 'own', 14);
      join(s, ctx, 'pie', 18);
      ctx.tell('again', 9);
    } else ctx.tell('begin', 9, { who: p.name });
    p.wit = WIT;
    s.until = ctx.now + (ctx.again > 0 ? 4 : 8);
    return s;
  },

  // Whoever is there is seen everywhere, whichever page they look at.
  beats: { looked: 1, folded: 1 },
  beat(s, ctx) {
    const company = here(ctx);
    if ((company ? ctx.now : s.voice.company) % 2 === 0) attend(s.voice, ctx, 2);
    if (company) {
      s.time += 1;
      thinks(s, ctx, s.step > STORY.indexOf('kid'));
      if (s.alone > 1) {
        const lost = s.recent.length > 0 ? well(s) : 1000;
        // Whoever comes back finds that the story has waited for them.
        [s.news, s.since, s.waited] = [s.time - GAP, s.day - BETWEEN, true];
        speak(s, ctx, 'morning', 9, { days: s.alone > 8 ? String(s.alone) : num(s.alone), held: lost > 850 ? 'all' : lost > 600 ? 'most' : lost > 350 ? 'half' : 'none' });
        overheard(s, ctx);
        s.until = Math.min(s.until, ctx.now + 3);
      }
      // An hour away rests a hand, and so does this.
      if (s.alone > 1) s.same = 0;
      s.alone = 0;
      if (!ctx.folded && !s.last.still) s.until = Math.min(s.until, Math.max(ctx.now, s.hand) + LULL + 8);
      // Whoever goes back there finds the day as good as over, unless it has only just been told.
      else if (ctx.folded && ctx.looked) s.until = Math.min(s.until, Math.max(ctx.now + BUSY, Math.max(s.hand, s.rang) + LULL + 8));
      // What has waited has been seen, or the hand has come to rest.
      if (s.over && s.told === 0 && !waits(s) && ctx.now - s.hand >= thinking(ctx)) {
        s.over = false;
        ctx.signal('over');
      }
      if (s.told === 0 && s.rang <= ctx.written && s.rang >= 0 && ctx.now - s.hand >= BUSY && !s.last.still) ring(s, ctx);
    }
    if (s.told > 0 && ctx.now >= s.told) ring(s, ctx);
    // While there is somebody, nothing goes on over their head that they have not seen.
    // Everybody goes along with whoever keeps their own laws for a day, so there is no other.
    if (ctx.now >= s.until && !going(s, ctx) && !(company && !asleep(ctx) && waits(s))) dawn(s, ctx);
    // Whoever comes back after longer than that is waited for by nobody: everything is woken.
    return company ? 1 : ctx.folded || ctx.now - ctx.here > DESERTED ? 300 : 20;
  },

  waits: brings,
  signals: {
    round: { say: 'somebody finds a way round a law' },
    wrong: { say: 'something is done that no law speaks of' },
    without: { say: 'a law stops somebody harmless', shows: ['without'] },
    clash: { say: 'a law makes trouble by itself' },
    petition: { say: 'there is a petition', once: true },
    forgot: { say: 'a word has lost its meaning' },
    other: { say: 'somebody does what only others may not' },
    over: { say: 'the day is over', once: true },
    dull: { say: 'nothing has happened for days', quiet: true },
    ...sideSignals,
    ...dareSignals,
    upended: { say: 'a line has stood on its head', once: true, quiet: true, shows: ['custom'] },
  },

  senses: {
    slip: {
      say: 'the word they got past', means: 'Whoever got round a law did it by one of the words in it. This is which of them that was.', read: (s, ctx) => { const a = about(s, ctx.subject); return (a && slipOf(s, a.o)?.kind) ?? 'none'; },
      show: (v) => (v === 'none' ? 'none' : `about ${KIND_SAY[v as Kind]}`), options: () => KINDS.map((value) => ({ value, say: `about ${KIND_SAY[value]}` })),
    },
    times: {
      say: 'how often that has worked', means: 'How often somebody has got round a law by that same thing, on all days together.', read: (s, ctx) => { const a = about(s, ctx.subject); const slip = a && slipOf(s, a.o); return slip ? (s.found[slip.atom] ?? 0) : 0; },
      steps: [2, 3, 4, 6, 10], show: (v) => `${num(Number(v))} times`,
    },
    size: {
      say: 'the size of that word', means: 'How many things count as that word by now, itself among them.', steps: [2, 3, 4, 5, 6, 8],
      read(s, ctx) {
        const a = about(s, ctx.subject);
        const word = a && (slipOf(s, a.o)?.word ?? looseOf(s, a.o)?.word);
        return word ? countsAs(s, word).length : 0;
      },
      show: (v) => `${num(Number(v))} things`,
    },
    reason: {
      say: 'their reason', read: (s, ctx) => { const a = about(s, ctx.subject); return a ? keyOf(a.o.way.why) : 'none'; }, show: (v) => (v === 'none' ? 'none' : sayAtom(`why:${v}`)),
      options: (s) => [...s.words.filter((a) => kindOf(a) === 'why' && !isCoined(a)).map((a) => ({ value: keyOf(a), say: sayAtom(a) })), { value: 'none', say: 'none' }],
    },
    ...headSenses,
    ...sideSenses,
    free: { say: 'the room on the board', read: (s) => Math.max(0, free(s)), steps: [1, 2, 3], show: (v) => (v === 1 ? 'one line' : `${num(Number(v))} lines`) },
    wrongs: { say: 'the trouble there was', means: 'How many people something went wrong for yesterday, by the board as it is now.', read: (s) => retold(s).filter(bad).length, steps: [1, 2, 3, 4, 5], show: (v) => (v === 1 ? 'one person' : `${num(Number(v))} people`) },
    effect: {
      say: 'a yesterday with the petition',
      means: 'Whether yesterday would have been better for more people than it would have been worse for, if the petition had been granted before it.',
      read(s) {
        if (!s.petition || !valid(s, s.petition.edit)) return 'same';
        const { better, worse } = effect(s, s.petition.edit);
        return better.length > worse.length ? 'better' : better.length < worse.length ? 'worse' : 'same';
      },
      show: (v) => ({ better: 'better', worse: 'worse' })[String(v)] ?? 'no different', options: () => [{ value: 'better', say: 'better' }, { value: 'worse', say: 'worse' }, { value: 'same', say: 'no different' }],
    },
  },

  deeds: {
    count: {
      say: 'count {what} as {as}', chore: 'saying what counts as what', answers: 'round', tires: 9, about: ['times', 'size'], dull: once,
      called: ({ what = '', as = '' }) => `count ${WHAT_SAY[what] ?? sayAtom(what)} as ${as === '@word' ? 'the word' : sayAtom(as)}`,
      starts: () => ({ what: '@it', as: '@word' }),
      slots: [{ name: 'what', options: atomOptions }, { name: 'as', options: wordOptions }],
      fits: (s, args, ctx) => slipFits(s, args, ctx, true),
      can: (s, args, ctx) => may(s, ctx, counting(s, args, ctx, true), 'add'),
      because: (s, args, ctx) => mayNot(s, counting(s, args, ctx, true), 'add', ctx.subject ? 'nobody had got past a word that could be widened' : UNSAID),
      touches: (s, args, ctx) => written(s, counting(s, args, ctx, true)),
      act: (s, args, ctx) => make(s, ctx, counting(s, args, ctx, true), 'add'),
    },
    uncount: {
      say: 'no longer count {what} as {as}', chore: 'taking back what counts', answers: 'round', tires: 4, about: ['size', 'reason'], dull: once,
      called: ({ what = '', as = '' }) => `no longer count ${WHAT_SAY[what] ?? sayAtom(what)}${what === '@it' && as === '@word' ? '' : ` as ${as === '@word' ? 'the word' : sayAtom(as)}`}`,
      starts: () => ({ what: '@it', as: '@word' }),
      slots: [{ name: 'what', options: (s, forHabit) => [...(forHabit ? [{ value: '@wish', say: WHAT_SAY['@wish']! }] : []), ...atomOptions(s, forHabit)] }, { name: 'as', options: wordOptions }],
      fits: (s, args, ctx) => { const q = s.sides.open; return q?.mine && wishOf(q, q.mine).includes(args.what ?? '') ? ['what=@wish', 'as=@word'] : slipFits(s, args, ctx, false); },
      can: (s, args, ctx) => may(s, ctx, counting(s, args, ctx, false), 'add'),
      because: (s, args, ctx) => mayNot(s, counting(s, args, ctx, false), 'add', ctx.subject ? 'no word had come to mean it' : UNSAID),
      touches: (s, args, ctx) => written(s, counting(s, args, ctx, false)),
      act: (s, args, ctx) => make(s, ctx, counting(s, args, ctx, false), 'add'),
    },
    change: {
      say: 'change {at} to {to}', chore: 'changing a word', answers: 'without', tires: 5, about: ['reason', 'slip'], dull: once,
      called: ({ at = '', to = '' }) => (at === '@but' ? (to === '@why' ? 'except whoever has a reason' : `except ${to === 'none' ? 'nobody' : sayWord(to)}`) : at === '@slip' ? 'change the word they got past' : to.startsWith('all:') ? 'turn “Nobody” into “Everybody”' : `change “${{ who: 'Nobody', act: 'does', thing: 'to what', when: 'when', why: 'unless' }[at.split(':')[1] as Kind] ?? '…'}” to ${to === 'none' ? 'nothing' : `“${sayWord(to)}”`}`),
      starts: (signal) => (signal === 'round' ? { at: '@slip', to: '@it' } : { at: '@but', to: '@why' }),
      slots: [
        {
          name: 'at',
          options: (s, forHabit) => [
            ...(forHabit ? [{ value: '@but', say: 'the exception to the law' }, { value: '@slip', say: 'the word they got past' }] : []),
            ...s.laws.flatMap((l) => KINDS.map((k) => ({ value: `L${l.id}:${k}`, say: `“${k === 'why' && !l.why ? 'unless' : k === 'when' && !l.when ? 'when' : k === 'who' && l.must ? WHO[keyOf(l.who)]!.all : sayWord(l[k], l.thing)}” in “${sayBrief(l)}”` }))),
          ],
        },
        {
          name: 'to',
          options: (s, forHabit) => [
            ...(forHabit ? [{ value: '@why', say: 'their reason' }, { value: '@it', say: 'what they did' }] : []),
            ...s.words.filter((a) => (speaks(s) || !YOURS.has(a)) && (kindOf(a) !== 'why' || (s.can.why && EXCEPT.includes(a))) && (kindOf(a) !== 'when' || s.can.when)).map((value) => ({ value, say: `“${sayWord(value)}”` })),
            { value: 'none', say: 'nothing at all' }, ...(s.can.must ? [{ value: 'all:who:grown', say: '“Everybody”' }] : []),
          ],
        },
      ],
      fits(s, args, ctx) {
        const a = about(s, ctx.subject);
        const pass = a && passFor(s, a.o);
        const slip = a && slipOf(s, a.o);
        if (pass?.do === 'word' && args.at === `L${pass.law}:${pass.kind}` && args.to === pass.to) return ['at=@but', 'to=@why'];
        if (slip && args.at === `L${slip.law.id}:${slip.kind}` && args.to === slip.atom) return ['at=@slip', 'to=@it'];
        return [`at=${args.at}`, `to=${args.to}`];
      },
      can: (s, args, ctx) => may(s, ctx, changing(s, args, ctx), 'wipe'),
      because: (s, args, ctx) => mayNot(s, changing(s, args, ctx), 'wipe', !ctx.subject ? UNSAID : args.at === '@slip' || args.to === '@it' ? 'nobody had got past a word' : args.to === '@why' ? 'no reason of theirs would have let them past' : 'no law had stood in anybody’s way'),
      touches: (s, args, ctx) => written(s, changing(s, args, ctx)),
      act: (s, args, ctx) => make(s, ctx, changing(s, args, ctx), 'wipe'),
    },
    forbid: {
      say: 'write a law against {what}, {over}', chore: 'writing laws', answers: 'wrong', tires: 4, about: ['free'], dull: once, needs: (s) => s.day > 0 && s.counts,
      called: ({ over }) => (over === 'room' || !over ? 'write a law against it' : `write a law against it, ${over === '@old' ? 'over the oldest' : 'over the idlest'}`),
      starts: () => ({ what: '@it', over: 'room' }),
      slots: [
        { name: 'what', options: (s, forHabit) => [...(forHabit ? [{ value: '@it', say: WHAT_SAY['@it']! }] : []), ...s.last.cast.map((p, i) => ({ value: `p${i}`, say: `what ${p.name} does` }))] },
        { name: 'over', options: (_, forHabit) => [{ value: 'room', say: 'if there is room' }, ...(forHabit ? [{ value: '@idle', say: 'over the one least needed' }, { value: '@old', say: 'over the oldest' }] : [])] },
      ],
      fits: (_, args, ctx) => (args.what === ctx.subject || ctx.subject === '' ? ['what=@it', 'over=room'] : [`what=${args.what}`, 'over=room']),
      can(s, args, ctx) {
        if (s.day === 0 || !s.counts) return false;
        const roomy = (free(s) > 0 && s.room > 1) || (ctx.habit !== 0 && args.over !== 'room');
        // A hand is asked this at every turn, and what everybody did takes long to tell.
        if (!roomy && ctx.habit === 0) return false;
        const want = forbidding(s, args, ctx);
        return (want === DONE || roomy) && may(s, ctx, want, 'add');
      },
      because(s, args, ctx) {
        const want = forbidding(s, args, ctx);
        const no = mayNot(s, want, 'add', UNSAID);
        if (want === undefined || want === DONE || !may(s, ctx, want, 'add')) return no;
        return s.day === 0 || !s.counts || s.room < 2 ? 'there was room for only the one line' : 'the board was full';
      },
      touches: (s, args, ctx) => written(s, forbidding(s, args, ctx)),
      act: (s, args, ctx) => make(s, ctx, forbidding(s, args, ctx), 'add', args.over),
    },
    strike: {
      say: 'strike out {law}', chore: 'striking things out', answers: 'clash', needs: (s) => s.room > 1,
      called: ({ law = '' }) => `strike out ${LAW_SAY[law] ?? 'a law'}`,
      starts: () => ({ law: '@it' }),
      slots: [{ name: 'law', options: (s, forHabit) => [...(forHabit ? Object.entries(LAW_SAY).map(([value, say]) => ({ value, say })) : []), ...s.laws.map((l) => ({ value: `L${l.id}`, say: `“${l.must ? WHO[keyOf(l.who)]!.all : WHO[keyOf(l.who)]!.no} ${sayBrief(l)}”` }))] }],
      fits(s, args, ctx) {
        const a = about(s, ctx.subject);
        return [a?.o.law !== undefined && args.law === `L${a.o.law}` ? 'law=@it' : `law=${args.law}`];
      },
      can: (s, args, ctx) => s.room > 1 && may(s, ctx, striking(s, args, ctx), 'wipe'),
      because: (s, args, ctx) => (s.room < 2 ? 'there was room for only the one line' : mayNot(s, striking(s, args, ctx), 'wipe', args.law === '@it' ? 'it was not about any law of yours' : 'there was no line to strike out')),
      touches: (s, args, ctx) => written(s, striking(s, args, ctx)),
      act: (s, args, ctx) => make(s, ctx, striking(s, args, ctx), 'wipe'),
    },
    grant: {
      say: 'grant it', chore: 'granting what they ask for', answers: 'petition', about: ['effect'], tires: 3,
      // A hand answers what it has read. A habit has a card for that.
      can: (s, _, ctx) => s.petition !== null && !theirs(s) && valid(s, s.petition.edit) && (ctx.habit !== 0 ? !minded(s) : !!s.petition.seen),
      because: (s) => (minded(s) ? TAKEN : !s.petition ? 'nobody was asking for anything' : theirs(s) ? 'they had stopped asking you' : 'the board had changed, and what they asked for could not be done any more'),
      touches: (s) => (s.petition ? written(s, s.petition.edit) : []),
      act(s, _, ctx) {
        const { by, edit } = s.petition!;
        const { better, worse } = effect(s, edit);
        const what = sayEdit(s, edit);
        if (ctx.habit === 0) [s.hand, s.same] = [ctx.now, 0];
        unheard(s, ctx, 'granted');
        leaves(s, ctx);
        grant(s, ctx);
        costs(s, ctx);
        if (ctx.habit === 0) [s.hand, s.until] = [ctx.now, Math.max(s.until, ctx.now + PAUSE / 2)];
        ctx.first('rule', 'granted');
        speak(s, ctx, 'granted', 3, { who: by, what, ...yes({ habit: nameOf(ctx), yours: ctx.habit === 0, line: edit.do !== 'strike' }) });
        s.asked = keep(s.asked, { by, what, how: 'granted' });
        return better.length >= worse.length;
      },
    },
    refuse: {
      say: 'refuse it', chore: 'refusing what they ask for', answers: 'petition', about: ['effect'], tires: 3,
      can: (s, _, ctx) => s.petition !== null && (ctx.habit !== 0 ? !minded(s) : !!s.petition.seen),
      because: (s) => (minded(s) ? TAKEN : 'nobody was asking for anything'),
      act(s, _, ctx) {
        const { by, edit } = s.petition!;
        const { better, worse } = valid(s, edit) ? effect(s, edit) : { better: [], worse: [] };
        const what = sayEdit(s, edit);
        unheard(s, ctx, 'refused');
        [s.petition, s.due] = [null, s.day + PEN];
        if (ctx.habit === 0) s.hand = ctx.now;
        ctx.first('rule', 'refused');
        if (ctx.habit !== 0 && stale(ctx, times(s.asked.map((x) => x.what), what))) ctx.tell('refused', 1, { who: by, habit: 1 });
        else speak(s, ctx, 'refused', 3, { who: by, what, ...yes({ habit: nameOf(ctx), yours: ctx.habit === 0 }) });
        s.asked = keep(s.asked, { by, what, how: 'refused' });
        return better.length <= worse.length;
      },
    },
    dayoff: {
      say: 'give {line} the next day off', chore: 'giving lines their day off', answers: 'over', tires: 3,
      called: ({ line: l = '' }) => `give ${LINE_SAY[l] ?? 'a line'} the next day off`,
      starts: () => ({ line: '@calm' }),
      slots: [{ name: 'line', options: (s, forHabit) => [...(forHabit ? Object.entries(LINE_SAY).filter(([k]) => k !== '@near').map(([value, say]) => ({ value, say })) : []), ...(s.how === 'turns' ? ours(s).map(sayLine) : [])] }],
      can: (s, args) => { const law = resting(s, args.line); return !!law && s.off !== law.id && offers(s) && rested(s).includes(law); },
      because: (s, args) => (s.how !== 'turns' ? 'no line had any days off' : !offers(s) ? 'the next day was nobody’s day off' : resting(s, args.line)?.id === s.off ? 'it was going to have it already' : 'it had only just had one'),
      touches: (s, args) => { const law = resting(s, args.line); return law ? [{ what: `L${law.id}`, say: 'gave it a day off' }] : []; },
      act(s, args, ctx) {
        s.off = resting(s, args.line)!.id;
        if (ctx.habit === 0) [s.hand, s.same, s.until] = [ctx.now, 0, Math.max(s.until, ctx.now + PAUSE / 2)];
        return true;
      },
    },
    name: {
      say: 'write the name of {who} beside {line}', chore: 'writing names beside lines', answers: 'other', tires: 3,
      called: ({ who = '' }) => `write ${who === '@it' ? 'their name' : 'a name'} beside the line`,
      starts: () => ({ who: '@it', line: '@near' }),
      slots: [{ name: 'who', options: whom }, { name: 'line', options: (s, forHabit) => [...(forHabit ? [{ value: '@near', say: LINE_SAY['@near']! }] : []), ...(s.how === 'names' ? ours(s).map(sayLine) : [])] }],
      fits: (s, args, ctx) => [args.who === ctx.subject ? 'who=@it' : `who=${args.who}`, beside(s, { ...args, line: '@near' }, ctx)?.law.id === Number(args.line?.slice(1)) ? 'line=@near' : `line=${args.line}`],
      can: (s, args, ctx) => { const x = beside(s, args, ctx); return !!x && !(x.law.names ?? []).includes(x.p.name); },
      because: (s, args, ctx) => (s.how !== 'names' ? 'nobody stood beside any line' : beside(s, args, ctx) ? 'they stood there already' : ctx.subject ? 'no line said anything about that' : UNSAID),
      touches: (s, args, ctx) => { const x = beside(s, args, ctx); return x ? [{ what: `L${x.law.id}`, say: `wrote “${x.p.name}” beside it` }] : []; },
      act(s, args, ctx) {
        const { p, law } = beside(s, args, ctx)!;
        leaves(s, ctx);
        s.laws = s.laws.map((l) => (l === law ? { ...l, names: [...(l.names ?? []), p.name].slice(-BESIDE), used: s.day } : l));
        touched(s, ctx);
        costs(s, ctx);
        if (ctx.habit !== 0) speak(s, ctx, 'named', 3, { who: p.name, law: sayLaw(law) });
        return true;
      },
    },
    unname: {
      say: 'take the name of {who} off the board', chore: 'taking names off the board', answers: 'without', tires: 3,
      called: ({ who = '' }) => `take ${who === '@it' ? 'their name' : 'a name'} off the board`,
      starts: () => ({ who: '@it' }),
      slots: [{ name: 'who', options: whom }],
      fits: (_, args, ctx) => [args.who === ctx.subject ? 'who=@it' : `who=${args.who}`],
      can: (s, args, ctx) => { const a = s.how === 'names' ? about(s, args.who === '@it' ? ctx.subject : args.who ?? '') : undefined; return !!a && ours(s).some((l) => l.names?.includes(a.p.name)); },
      because: (s) => (s.how !== 'names' ? 'nobody stood beside any line' : 'they stood beside none of the lines'),
      touches: (s, args, ctx) => { const a = about(s, args.who === '@it' ? ctx.subject : args.who ?? ''); return a ? ours(s).filter((l) => l.names?.includes(a.p.name)).map((l) => ({ what: `L${l.id}`, say: `took “${a.p.name}” away from it` })) : []; },
      act(s, args, ctx) {
        const { p } = about(s, args.who === '@it' ? ctx.subject : args.who!)!;
        leaves(s, ctx);
        s.laws = s.laws.map((l) => (l.names?.includes(p.name) && ours(s).includes(l) ? { ...l, names: l.names.filter((x) => x !== p.name) } : l));
        touched(s, ctx);
        costs(s, ctx);
        return true;
      },
    },
    ...sideDeeds(rests),
    ...rivalDeeds(rests),
    ...dareDeeds(rests, calms),
    ...coinDeeds(rests),
    ...keepDeeds,
    // Whoever has asked for such a day would like it to begin.
    ...headDeeds((s, ctx) => { if (ctx.habit !== 0) return; [s.hand, s.same] = [ctx.now, 0]; if (s.told === 0 && !waits(s)) s.until = ctx.now + 1; }),
    reopen: {
      say: 'have {what} back', handOnly: true, light: true,
      slots: [{ name: 'what', options: (s) => (s.answered?.how === 'refused' && s.answered.habit !== 0 && !s.petition ? [{ value: 'petition', say: 'the petition that a habit has refused' }] : []) }],
      can: (s, { what }) => what === 'petition' && s.answered?.how === 'refused' && s.answered.habit !== 0 && !s.petition && !theirs(s) && !s.last.still,
      act(s, _, ctx) {
        s.petition = { ...s.answered!.petition, seen: true, yours: true, day: s.day };
        s.answered = null;
        [s.hand, s.until] = [ctx.now, Math.max(s.until, ctx.now + PAUSE)];
        return true;
      },
    },
    // While something waits it cannot be morning.
    hear: {
      say: 'read the petition', handOnly: true, light: true,
      can: (s) => waits(s) === 'petition',
      act(s, _, ctx) {
        s.petition = { ...s.petition!, seen: true, open: true, day: s.day };
        [s.hand, s.until] = [ctx.now, Math.max(s.until, ctx.now + PAUSE)];
        return true;
      },
    },
    heed: {
      say: 'read the line that is not yours', handOnly: true, light: true,
      can: (s) => waits(s) === 'line',
      act(s, _, ctx) {
        s.unread = false;
        [s.hand, s.until] = [ctx.now, Math.max(s.until, ctx.now + PAUSE)];
        return true;
      },
    },
    hire: {
      say: 'give them soup', handOnly: true, light: true,
      can: (s) => s.reader === 'offer',
      act(s, _, ctx) {
        s.reader = 'here';
        ctx.first('rule', 'reader');
        ctx.tell('hired', 9);
        return true;
      },
    },
    send: {
      say: 'send them on', handOnly: true, light: true,
      can: (s) => s.reader === 'offer',
      act(s, _, ctx) {
        s.reader = '';
        ctx.tell('sent', 7);
        return true;
      },
    },
    lend: {
      say: 'give the chalk to {who}', handOnly: true, light: true,
      slots: [{ name: 'who', options: (s) => HOLDERS.filter((w) => s.end === 4 || w === 'who:goat').map((value) => ({ value, say: WHO[keyOf(value)]!.a })) }],
      can: (s, args) => holders(s).includes(args.who ?? '') && s.chalk !== args.who,
      act(s, args) {
        s.chalk = args.who!;
        return true;
      },
    },
    morning: {
      say: 'let it be morning', answers: 'over', tires: MANY,
      // Every morning asks for the next one by itself, so for a hand that changes nothing there would be no end to what is in it.
      dull: (s, _, ctx) => s.same < (ctx.habits.some((h) => h.dos.some((d) => d.p === 'statute' && d.key === 'morning')) ? FEW_MORE : MANY),
      // While nobody looks, a working part of something else keeps its own hours, whatever a habit says.
      // Only a hand ends the day without a law, once it has looked.
      can: (s, _, ctx) => s.day > 0 && s.told === 0 && s.end !== 6 && here(ctx) && (s.last.still ? ctx.habit === 0 && s.end === LOOKED : asleep(ctx) || !waits(s)) && !(ctx.habit !== 0 && undecided(s))
        && (ctx.habit === 0 || (!asleep(ctx) && ctx.now - s.hand >= thinking(ctx) && !s.petition?.open)),
      because(s, _, ctx) {
        const wait = waits(s);
        if (undecided(s)) return 'a line had stood on its head, and you had not said what of that was to stay';
        return asleep(ctx) ? 'they kept their own hours by then' : !here(ctx) ? 'you were not there, and it came by itself' : s.last.still || wait === 'still' ? 'a day without a law did not end until you had seen it' : wait ? { petition: 'there was a petition that you had not read', reader: 'somebody at the door was waiting for an answer', line: 'there was a line on the board that you had not read', custom: '' }[wait]
          : s.petition?.open ? 'you had not made up your mind about a petition' : s.told > 0 ? 'the day was still being told' : s.day === 0 || s.end === 6 ? 'there was no day to end yet' : 'your hand was still at the board';
      },
      act(s, _, ctx) {
        if (s.last.still) s.end = DONE_WITH;
        // Whoever goes on has read how it has ended.
        if (ctx.habit === 0) [s.called, s.same, s.dares.done, s.sides.done] = [true, s.same + 1, null, null];
        s.until = ctx.now + (ctx.habit === 0 ? 1 : 5);
        return true;
      },
    },
    look: {
      say: 'look at what is left', handOnly: true, light: true,
      // Whoever comes back is told first what there is to see.
      can: (s, _, ctx) => s.end === WASHED && s.last.still && !ctx.folded && s.alone < 2,
      act(s, _, ctx) {
        ctx.tell('line', 24);
        s.end = LOOKED;
        return true;
      },
    },
    // The page turns when a hand turns it, once the last of it has been read.
    trace: {
      say: 'copy the letters out', handOnly: true, light: true,
      can: (s, _, ctx) => s.end === DONE_WITH && !s.last.still && !ctx.folded,
      act(_, __, ctx) {
        ctx.tell('traced', 20);
        ctx.crack();
        return true;
      },
    },
    restore: {
      say: 'write the old lines down again', handOnly: true, light: true,
      can: (s) => bare(s) && !s.last.still && s.kept!.laws.length > 0,
      act(s, _, ctx) {
        restore(s);
        [s.hand, s.same] = [ctx.now, 0];
        ctx.tell('restored', 9);
        return true;
      },
    },
  },

  stands: {
    by: ['count', 'uncount', 'change', 'forbid', 'strike', 'grant', 'restore', 'name', 'unname'],
    // From the vote on the board is not the player's to arrange until it is empty.
    read: (s) => (s.last.still || (s.end > 4 && s.end < DONE_WITH) ? undefined : {
      ...Object.fromEntries(ours(s).map(({ used: _, ...l }) => [`L${l.id}`, JSON.stringify(l)])), ...Object.fromEntries(s.amends.map((a) => [`${a.atom}>${a.word}`, a.on ? 'yes' : 'no'])),
    }),
    back(s, was) {
      for (const [key, as] of Object.entries(was)) {
        const [atom = '', word] = key.split('>');
        if (word === undefined) s.laws = [...s.laws.filter((l) => `L${l.id}` !== key), ...(as === '' ? [] : [{ ...(JSON.parse(as) as Law), used: s.day }])].sort((a, b) => a.id - b.id);
        else s.amends = [...s.amends.filter((a) => a.atom !== atom || a.word !== word), ...(as === '' ? [] : [{ atom, word, on: as === 'yes', at: s.day }])];
      }
      s.asis = false;
    },
    say(s, was) {
      const all = Object.entries(was).map(([key, as]) => {
        const [atom = '', word] = key.split('>');
        if (word !== undefined) return `said “${sayCount(atom, word, s.amends.some((a) => a.atom === atom && a.word === word && a.on))}”`;
        const law = s.laws.find((l) => `L${l.id}` === key);
        return law ? `${as === '' ? 'wrote' : 'made a line say'} “${sayLaw(law)}”` : `struck out “${sayLaw(JSON.parse(as) as Law)}”`;
      });
      return all.length > 2 ? `changed ${num(all.length)} things on the board` : all.join(' and ');
    },
  },

  /** A night is gone through again with the board read as it is by now, and without the lines that nobody has to keep any more. */
  settled(then, now) {
    if (then.how === now.how) return undefined;
    const laws = then.laws.filter((l) => !now.keep.broke.includes(l.id));
    return { ...then, how: now.how, keep: { ...now.keep }, laws: now.how === 'names' ? laws.map((l) => ({ ...l, names: lawOf(now, l.id)?.names ?? namesOf(then, l) })) : laws, rota: [], off: 0 };
  },

  gives: { order: well, wondering: wonders, pledged: (s) => pledged(s) + putBy(s) },

  fares: {
    parts: (s) => [{ key: 'order', n: well(s) }],
    words: { order: ['fewer of them the worse for it', 'more of them the worse for it'] },
    by: 'how many got what they wanted without anybody being the worse for it',
    say: (mean) => (mean < 300 ? 'There were laws, and there was what happened.' : mean < 550 ? 'About as orderly as without a board.' : mean < 800 ? 'Orderly, by and large.' : 'So orderly that it was hard to tell there was a law.'),
  },

  memories: {
    offer: (s): Memory[] => (s.kept?.laws ?? ours(s)).filter((l) => l.by === 'you' || s.end >= WASHED).map((l) => {
      const mine = (s.kept ?? s).amends.filter((a) => KINDS.some((k) => l[k] === a.word));
      const means = mine.map((a) => sayCount(a.atom, a.word, a.on));
      return {
        kind: 'law', key: `L${l.id}`, say: sayLaw(l), data: { law: l, amends: mine } as unknown,
        more: means.length > 0 ? `${means.slice(0, 3).join('. ')}.${means.length > 3 ? ` And ${num(means.length - 3)} more like that.` : ''}` : 'It means exactly what it says. There were not many like that.',
        parting: 'It is wiped out. For a while people go on not doing it.',
      };
    }),
    take(s, memory, ctx) {
      const { law, amends } = memory.data as { law: Law; amends: Amend[] };
      s.room = Math.max(s.room, 2);
      s.counts = true;
      s.laws = s.laws.filter((l) => sayLaw(l) !== sayLaw(law));
      put(s, law, 'you');
      for (const a of amends) {
        set(s, count(a.atom, a.word, a.on));
        learn(s, a.atom, a.word);
      }
      learn(s, law.who, law.act, law.thing, law.when, law.why);
      if (law.why) s.can.why = true;
      if (law.when) s.can.when = true;
      if (law.must) s.can.must = true;
      while (free(s) < 0) s.room += 1;
      ctx.tell('kept', 12, { law: sayLaw(law) });
    },
  },

  tales: worded({ ...tales, ...keepTales, ...headTales, ...sideTales, ...rivalTales, ...dareTales, ...coinTales }),
};

/** What somebody will think of next, for whoever has asked the one who reads. */
export function next(s: Statute, i: number): { p: Person; way: Way } | undefined {
  const p = s.last.cast[i];
  if (!p || s.last.still) return undefined;
  const o = outcome(s, s.last, { ...p, wit: MOST }, s.words);
  return (o.end === 'wrong' || o.end === 'fine') && o.way.cost > p.wit ? { p, way: o.way } : undefined;
}
export { bad, harms, lawWords, nearest, sayLaw, sayWay };
export type { Edit, End, Law, Outcome, Person, Way };
