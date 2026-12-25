import type { Ctx, DeedSpec, Habit, Memory, Option, SenseSpec, SignalSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { byHand, from, is, serial, yes } from '../tongue.ts';
import { inFewWords, pileOf, type Carved, type Words } from './carved.ts';
import type { Cipher, Hand, Stone } from './rules.ts';
import { saySentence, the, type Clause, type Sentence, type Sign, type Thing } from './tongue.ts';
import { speak } from './voice.ts';
import { isBody, YARD, type Body, type Yard } from './yard.ts';

/**
 * Whoever cuts the stones is a long way down, and is reached by things that fall. Every step on the way down is one that the yard has taught: something large cracks the floor, whatever gives light goes on
 * giving it below, and the player falls like everybody else. Nobody has to say it in any one way, and whatever comes to nothing says what was missing. Down there the wall of the next life is being cut.
 */
export interface Below {
  /** The player has had an ear on the floor, and hears the blows since. */
  ear: boolean;
  /** The player is small until then. */
  small: number;
  /** How wide the floor is open, and what did that: whoever is no larger gets through. 0 while it is whole. */
  crack: number;
  by: Body | '';
  /** What gives light down there. */
  lamp: Body | '';
  /** How often the player has been down, and whether they are there now. */
  been: number;
  /** When that was the last time, in seconds of company. An older save does not know. */
  went?: number;
  down: boolean;
  /** The habits that lie there to be cut, by their numbers, for as long as the player is there. */
  pile: number[];
  /** Those that the player has chosen for the wall. */
  lines: Carved[];
  /** The next stone, once somebody listens while it is being cut. */
  next: Stone | null;
  /** What has been asked for: stones about somebody, or none about them, and how many of those are still to come. */
  wish: { w: Body; no: boolean; left: number } | null;
  /** Whom stones were last asked for about, also when they have all come. */
  about: Body | '';
  /** The stones that come before any others: just this row, or whatever this hand makes of it. */
  orders: Order[];
  /** What was asked for the last time, how often running, and when. */
  last: string;
  same: number;
  at: number;
  /** Until when whoever carves has something to get over, and so much of it is too much. */
  busy: number;
}
/** `cross` is one that nobody has asked for: it is what comes of asking for the same all the time. `mine` is one that a hand has asked for: it comes when somebody is there, and once whoever it is about is. */
export interface Order { row?: Sign[]; hand?: Hand; cross?: true; mine?: true; w?: Body }
export const noBelow = (): Below => ({ ear: false, small: 0, crack: 0, by: '', lamp: '', been: 0, down: false, pile: [], lines: [], next: null, wish: null, about: '', orders: [], last: '', same: 0, at: -1, busy: 0 });

/** So many lines of the wall somebody can choose. The last one was there before anybody. */
export const PLACES = 6;
/** Seconds for which whoever has shrunk is small. */
const SHRUNK = 180;
/** Stones that are about whoever was asked for. */
const DOZEN = 12;
/** Seconds that it takes whoever carves to get over being asked for something, and more than so many of them together are too much. */
const RESTS = 600;
const WORN_OUT = 3 * RESTS;
/** The same for the so-manieth time running is answered. */
const THRICE = 3;
/** Seconds of company after the last line of the wall before it is noticed where the carving comes from. */
const LISTENS = 45;

/** How large each of them is, as they should be. The wind is large, and there is nothing to it. */
const SIZE: Readonly<Record<Body, number>> = { door: 2, tree: 2, water: 2, moon: 2, bird: 1, cat: 1, fire: 1, wind: 0 };
const sizeOf = (y: Yard, w: Body): number => SIZE[w] + y[w].big - 1;
const LIGHTS: readonly Body[] = ['fire', 'moon'];
const givesLight = (w: Body): boolean => LIGHTS.includes(w);
const isSmall = (s: Cipher, now: number): boolean => now < s.below.small;

type Falls = 'whole' | 'dark' | 'narrow' | '';
/** What is still in the way of whoever would fall there. */
export const inTheWay = (s: Cipher, now: number): Falls => (s.below.crack === 0 ? 'whole' : s.below.lamp === '' ? 'dark' : (isSmall(s, now) ? 2 : 3) > s.below.crack ? 'narrow' : '');

/** Something has just been done that somebody said by hand, by all of these. `was` is the yard before it. True when there was something to say of it, and nobody need say what it looked like as well. */
export function floor(s: Cipher, ctx: Ctx, { w, d }: Clause, was: Yard, fell: readonly Body[]): boolean {
  if (!byHand(s, ctx) || s.below.down) return false;
  const { below } = s;
  if (w === 'me') {
    if (d === 'shrink') below.small = ctx.now + SHRUNK;
    if (d === 'grow') below.small = 0;
    if (d !== 'fall') return false;
    if (s.read) return meFalls(s, ctx);
    speak(s, ctx, 'too-soon', 12);
    return true;
  }
  if (d !== 'fall' || !s.read || (w !== '' && !isBody(w))) return false;
  const who = fell.toSorted((a, b) => sizeOf(was, b) - sizeOf(was, a));
  // The largest first: the floor gives way to it, and what gives light can go through behind it.
  const broke = who.find((x) => breaks(s, ctx, x, was, w === ''));
  let told = broke !== undefined;
  for (const x of who) if (x !== broke && !below.lamp && givesLight(x) && below.crack > 0) told = goesDown(s, ctx, x, was) || told;
  if (told || below.been > 0 || (below.crack > 0 && below.lamp !== '')) return told;
  if (below.crack > 0) {
    speak(s, ctx, w === '' ? 'across-all' : 'across', 12, { w });
    return true;
  }
  // Whoever has not heard anybody down there wants nothing of the floor.
  if (!below.ear) return false;
  if (w === '') {
    speak(s, ctx, 'held-all', 12);
    return true;
  }
  speak(s, ctx, w === 'wind' ? 'held-wind' : !was[w as Body].up && was[w as Body].big < 2 ? 'held-both' : !was[w as Body].up ? 'held-low' : 'held-light', 12, { w });
  return true;
}
/** The floor holds whatever is not large, or has not come from anywhere. */
function breaks(s: Cipher, ctx: Ctx, w: Body, was: Yard, all: boolean): boolean {
  const { below } = s;
  const size = sizeOf(was, w);
  if (w === 'wind' || was[w].big < 2 || !was[w].up || size <= below.crack || below.been > 0) return false;
  const kind = below.crack === 0 ? 'crack' : 'wider';
  Object.assign(below, { crack: size, by: w });
  ctx.first('place', 'crack');
  speak(s, ctx, kind, 13, { w, ...(all && { all: 1 }) });
  return true;
}
/** Something that gives light has come down where the floor is open. */
function goesDown(s: Cipher, ctx: Ctx, w: Body, was: Yard): boolean {
  const { below } = s;
  if (!was[w].awake) speak(s, ctx, 'asleep-down', 12, { w });
  else if (sizeOf(was, w) > below.crack) speak(s, ctx, 'lid', 12, { w });
  else {
    below.lamp = w;
    Object.assign(s.yard[w], { n: 0, awake: false });
    ctx.first('place', 'lamp');
    ctx.tell('lamp', 14, { w });
  }
  return true;
}
function meFalls(s: Cipher, ctx: Ctx): boolean {
  const { below } = s;
  const way = inTheWay(s, ctx.now);
  if (way === '') down(s, ctx);
  else if (!below.ear && way !== 'narrow') {
    ctx.first('rule', 'blows');
    ctx.tell(way === 'whole' ? 'ear' : 'ear-crack', 14, { w: below.by });
  } else speak(s, ctx, `fall-${way}`, 12, { w: below.by });
  below.ear = true;
  return true;
}
function down(s: Cipher, ctx: Ctx) {
  const { below } = s;
  const { habits } = ctx;
  Object.assign(below, { ear: true, down: true, been: below.been + 1, went: s.time, pile: habits.map((h) => h.id) });
  ctx.first('place', 'below');
  if (below.been > 1) {
    speak(s, ctx, 'below-again', 12, {}, undefined, () => yes({ lines: below.lines.length }));
    return;
  }
  // Whoever has had something cut in the life before has been here.
  ctx.tell(s.wall.some((l) => l.cut) ? 'below-before' : 'below', 18);
}
/** What whoever carves has to complain of, by what the habits are really called. `called` is the name that one goes by on the page. */
export function complaint(habits: readonly Habit[], called = (h: Habit): string => h.name): string {
  if (habits.length <= PLACES) return 'They have all of your habits down there, on cards.';
  const { top, same } = pileOf(habits);
  const newest = top.find((x) => x.why === 'newest')?.h;
  return `They have all of your habits, ${habits.length} of them, for seven places.${same ? ` ${cap(number(same.ids.length))} are the same but for one word.` : ''}${newest ? ` Nobody can carve as fast as that, they say: “${called(newest)}” came while they were at the one before it.` : ''}`;
}

/** Somebody is there. What nobody is looking for any more is heard once, and whoever goes away is no longer down there. */
export function listens(s: Cipher, ctx: Ctx) {
  const { below } = s;
  if (below.ear || !s.read || !ctx.looked || s.time - s.lineAt < LISTENS || !ctx.first('rule', 'beneath')) return;
  ctx.tell('beneath', 12);
}
/** What there is to know about the yard and is easily overlooked by whoever has it from somebody else is said once, by whoever is behind the wall, with some minutes between: that whoever has left comes when they are told to, and that there is a way down. */
const [QUIET, EMPTY, LONG_AGO, SETTLES] = [240, 4, 1500, 60];
export function reminds(s: Cipher, ctx: Ctx, known: boolean) {
  const { below, yard } = s;
  if (!ctx.looked || !known || below.down) return;
  // Whoever has only just come looks round first.
  s.pointed ??= s.time - QUIET + SETTLES;
  if (s.time - s.pointed < QUIET) return;
  const says = (key: string) => {
    if (!ctx.first('rule', key)) return false;
    s.pointed = s.time;
    ctx.tell(key, 11);
    return true;
  };
  if (YARD.filter((x) => s.words.includes(x) && yard[x].n === 0 && x !== below.lamp).length >= EMPTY && says('hollow-yard')) return;
  if (below.been > 0 && s.time - (below.went ?? -LONG_AGO) >= LONG_AGO) says('way-down');
}
export function comesUp(s: Cipher) {
  Object.assign(s.below, { down: false, pile: [] });
}

// ---- What is asked for from above.

export const isWornOut = ({ below }: Cipher, now: number): boolean => below.busy - now > WORN_OUT;

/** Something is said down through the floor, and it is taken for what somebody would like to have cut. */
export function asksFor(s: Cipher, ctx: Ctx, row: readonly Sign[], { when, all }: Sentence, me: readonly Sign[]): void {
  const { below } = s;
  const [c, more] = all;
  const key = row.join(' ');
  [below.same, below.last] = [below.last === key ? below.same + 1 : 1, key];
  [below.busy, below.at] = [Math.max(below.busy, ctx.now) + RESTS, ctx.now];
  // What was asked for before is cut all the same.
  if (!below.next?.asked) below.next = null;
  if (below.same >= THRICE) {
    [below.same, below.last] = [0, ''];
    below.orders.push({ row: [...me], cross: true });
    ctx.first('failure', 'thrice');
    speak(s, ctx, 'ask-thrice', 12);
    return;
  }
  const only = c && !more && !when ? c : undefined;
  const no = !!only?.not && only.d === 'come';
  if (only && isBody(only.w) && only.o === '' && (only.d === '' || no)) {
    below.wish = { w: only.w, no, left: DOZEN };
    if (!no) below.about = only.w;
    ctx.first('sense', 'asked');
    ctx.first('rule', no ? 'ask-none' : 'ask-about');
    speak(s, ctx, no ? 'ask-none' : 'ask-about', 9, { w: only.w });
  } else if (only?.w === 'stone' && (only.d === 'shrink' || only.d === 'grow') && !only.not) {
    const hand: Hand = only.d === 'shrink' ? 'small' : 'old';
    below.orders.push({ hand });
    ctx.first('rule', `ask-${hand}`);
    speak(s, ctx, `ask-${hand}`, 9);
  } else {
    below.orders.push({ row: [...row], ...(byHand(s, ctx) && { mine: true as const, ...(only && isBody(only.w) && only.d !== 'come' && { w: only.w }) }) });
    // Whoever has just asked is there to see it.
    if (byHand(s, ctx)) s.due = Math.min(s.due, 2);
    ctx.first('rule', 'ask-cut');
    speak(s, ctx, 'ask-cut', 9, { line: saySentence({ all, stray: [], ...(when && { when }) }).replace(/\.$/, '') });
  }
  if (isWornOut(s, ctx.now)) {
    ctx.first('failure', 'chisel');
    ctx.first('sense', 'chisel');
    speak(s, ctx, 'ask-worn', 7);
  }
}
/** This stone has come: one less of those that were asked for. */
export function wished(s: Cipher, ctx: Ctx, stone: Stone) {
  const { below } = s;
  // Whoever has been told so may ask for something again.
  if (stone.asked === 'cross') ctx.signal('cutout', below.about);
  // What is asked for word for word comes on top.
  if (stone.asked || !below.wish || --below.wish.left > 0) return;
  const { w } = below.wish;
  below.wish = null;
  speak(s, ctx, 'ask-over', 4, { w });
  ctx.signal('cutout', w);
}
/** Whether a stone may be about them. */
export const mayBeAbout = ({ below: { wish } }: Cipher, w: Thing | ''): boolean => !wish || (wish.w === w) !== wish.no;

export const belowSignals: Readonly<Record<string, SignalSpec<Cipher>>> = {
  cutout: { say: 'all the stones that you asked for have come', quiet: true, shows: ['hollow'] },
};
export const belowSenses = (say: (v: string | number | boolean) => string, options: (s: Cipher) => readonly Option[]): Readonly<Record<string, SenseSpec<Cipher>>> => ({
  asked: { say: 'the one you last asked for stones about', read: ({ below: { about } }) => about || 'none', show: say, options: (s) => [...options(s).filter((x) => isBody(x.value)), { value: 'none', say: 'nobody' }] },
  chisel: { say: 'whoever carves', read: (s, ctx) => (isWornOut(s, ctx.now) ? 'rests' : 'carves'), show: (v) => String(v), options: () => [{ value: 'carves', say: 'carves' }, { value: 'rests', say: 'rests' }] },
});

const idOf = (value = '') => Number(value.slice(1));
const optionsOf = (ids: readonly number[]): Option[] => ids.map((id) => ({ value: `h${id}`, say: 'this one' }));
const isDown = (s: Cipher) => s.below.down;
export const belowDeeds: Readonly<Record<string, DeedSpec<Cipher>>> = {
  carve: {
    say: 'have {habit} cut into the wall', handOnly: true, light: true, needs: isDown,
    slots: [{ name: 'habit', options: (s) => optionsOf(s.below.pile) }],
    can: ({ below }, { habit }, ctx) => below.down && below.lines.length < PLACES && below.pile.includes(idOf(habit)) && !below.lines.some((x) => x.id === idOf(habit)) && ctx.habits.some((h) => h.id === idOf(habit)),
    act(s, { habit }, ctx) {
      const { below } = s;
      const h = ctx.habits.find((x) => x.id === idOf(habit))!;
      const { why, n } = pileOf(ctx.habits).top.find((x) => x.h === h) ?? {};
      const line: Carved = { id: h.id, name: h.name, at: ctx.now, ...inFewWords(h), ...(why && { why }), ...(n && { n }) };
      const again = below.lines.some((x) => sameWords(x, line));
      below.lines.push(line);
      ctx.first('rule', 'carved');
      speak(s, ctx, below.lines.length === PLACES ? 'carved-full' : again ? 'carved-same' : 'carved', 12, { name: h.name, line: sayCarved(line).replace(/\.$/, '') }, undefined, () => yes({ why, n }));
      return true;
    },
  },
  spare: {
    say: 'have {habit} rubbed out again', handOnly: true, light: true, needs: isDown,
    slots: [{ name: 'habit', options: (s) => optionsOf(s.below.lines.map((x) => x.id)) }],
    can: ({ below }, { habit }) => below.down && below.lines.some((x) => x.id === idOf(habit)),
    act(s, { habit }, ctx) {
      const { name } = s.below.lines.find((x) => x.id === idOf(habit))!;
      s.below.lines = s.below.lines.filter((x) => x.id !== idOf(habit));
      speak(s, ctx, s.below.lines.length === 0 ? 'spared-all' : 'spared', 9, { name });
      return true;
    },
  },
  climb: {
    say: 'climb back up', handOnly: true, light: true, needs: isDown,
    can: isDown,
    act(s, _, ctx) {
      comesUp(s);
      speak(s, ctx, 'climb', 12, {}, undefined, () => yes({ lines: s.below.lines.length }));
      return true;
    },
  },
};
export const sayCarved = ({ when, then, also }: Words): string => saySentence({ when, all: [then, ...(also ? [also] : [])], stray: [] });
const sameWords = (a: Carved, b: Carved): boolean => sayCarved(a) === sayCarved(b);

/** The wall of the next life goes along only once somebody has said what is to stand on it. It then has a yard for it to stand in. */
export const goesAlong = ({ below: { lines } }: Cipher): Memory[] => (lines.length === 0 ? [] : [{
  kind: 'thing', key: 'wall', say: 'A rubbing of a wall', data: { lines },
  more: `${lines.length === 1 ? 'What you have had cut' : `The ${number(lines.length)} lines that you have had cut`} into a wall, a long way down, will be there. So there will be a yard again.`,
}]);

/** What the page says of the floor for as long as there is something to say of it. */
export function sayFloor(s: Cipher): string {
  const { ear, crack, by, lamp, been } = s.below;
  if (been > 0) return 'There is a crack in the floor, with a light in it, and a way down.';
  if (crack === 0) return ear ? 'Somebody is carving below the floor, a long way down. The floor is whole.' : '';
  return lamp ? `There is a crack in the floor, as wide as ${the(by)}, and light in it, a long way down.` : `There is a crack in the floor, as wide as ${the(by)}. It is dark down there.`;
}
/** The same as `sayFloor` for whoever asks what is still open there. */
export const leftBelow = (s: Cipher): string => (!s.read || s.below.been > 0 ? '' : s.below.lamp ? 'There is a light below the floor of the yard, and somebody down there has said thank you.' : s.below.crack > 0 ? 'The floor of the yard is open, and nobody has seen what is below it.'
  : 'Somebody is still carving, and it does not come from behind the wall.');

const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const w = (d: TaleData): string => the(d.w as Thing);
const W = (d: TaleData): string => cap(w(d));
export const belowTales: Readonly<Record<string, TaleSpec<Cipher>>> = {
  'too-soon': { many: 'times that you lay on the floor', say: [
    () => 'You are lying on the floor of the yard with your ear to it. Somebody is carving, a long way down. It sounds like a line of the wall that you have not read yet.',
    () => 'You lie there and listen. Whoever is carving down there has stopped, and seems to be waiting until you have read the whole of the wall.',
  ] },
  beneath: { say: [() => 'For a moment it is quite quiet in the yard, and one can hear the chisel. All this time you had thought that it was behind the wall. It comes from further down.'] },
  'hollow-yard': { so: (s) => YARD.some((x) => s.yard[x].n === 0), say: [() => 'Behind the wall somebody small asks where they have all gone. “Out,” says the other one. “They come when somebody tells them to.”'] },
  'way-down': { so: (s) => !s.below.down, say: [() => 'Somebody knocks at the floor of the yard, from below. The way down is beside the last line of the wall, and they would like you to have a look at what they are cutting for your next life.'] },
  ear: { say: [() => 'You are lying on the floor of the yard with your ear to it. Somebody is carving, a long way down. There is a floor in between, and nothing large has ever come down on it.'] },
  'ear-crack': { say: [(d) => `You are lying with your ear to the crack that ${w(d)} has made. Somebody is carving, a long way down. It is dark there. They must be doing it by touch.`] },
  'fall-whole': { many: 'times that you fell on the floor', say: [
    () => 'You fall as far as the floor. That is not very far. It has held people like you for as long as it has been there.',
    () => 'You are lying on the floor again. Below you the blows go on. It would take something a good deal larger than you, and from higher up.',
    () => 'You knock on the floor, and it is quiet for a moment, down there. Then somebody goes on. They must think that it was one of the small ones.',
  ] },
  'fall-dark': { many: 'times that you lay beside the crack', say: [
    (d) => `You have got your head into the crack that ${w(d)} has made. There is nothing to be seen. One does not let go of a floor for that.`,
    () => 'You are lying beside the crack, and looking down. It is dark all the way. Whoever works down there would be glad of a light as well.',
  ] },
  'fall-narrow': { many: 'times that you got stuck', say: [
    (d) => `You get as far as your shoulders. The crack is as wide as ${w(d)}, and you are larger than that, at present.`,
    () => 'You are stuck, and then you are not, and are lying in the yard again. It would have to be a wider crack, or less of you.',
  ] },
  'held-both': { many: 'things that the floor has held', say: [
    (d) => `${W(d)} comes down from no height at all, and there is not much of it. The floor has not noticed.`,
    (d) => `The floor has held ${w(d)}. It would have had to be larger for that, and to come from somewhere.`,
  ] },
  'held-low': { many: 'things that the floor has held', say: [
    (d) => `${W(d)} is large enough for that. But it was on the floor already, and had nowhere to come down from.`,
    (d) => `Something has creaked. ${W(d)} has sat down rather heavily, and that was all. It would have to come from higher up.`,
  ] },
  'held-light': { many: 'things that the floor has held', say: [
    (d) => `${W(d)} comes down from quite high up. The floor rings, and is whole. There was not enough of it.`,
    (d) => `It was high enough. But ${w(d)} is not large, and the floor knows it.`,
  ] },
  'held-all': { many: 'times that the floor has held everything', say: [
    () => 'Everything comes down, and the floor has held it. There was nothing large among it that had come from high up.',
    () => 'They have all come down, and it has creaked. It would have had to be something larger, and from further up.',
  ] },
  'held-wind': { many: 'things that the floor has held', say: [
    () => 'The wind has thrown itself on the floor with everything it has. It has nothing.',
    () => 'The wind has come down as hard as it could. There was a draught.',
  ] },
  crack: { say: [(d) => `${d.all ? `Everything comes down, with ${w(d)} on top` : `${W(d)} has come down, all of it at once`}, and the floor has cracked, as wide as ${w(d)}. It is dark down there. The carving has stopped, and then somebody goes on, a little faster.`] },
  wider: { say: [(d) => `${W(d)} has come down as well. The crack is as wide as ${w(d)} now, and somebody down there has moved to one side.`] },
  across: { many: 'things that lay across the crack', say: [
    (d) => `${W(d)} is lying across the crack. It is dark on both sides of it.`,
    (d) => `${W(d)} has looked down into the crack, and has thought better of it. It cannot see anything down there. Nobody could.`,
  ] },
  'across-all': { many: 'times that everything lay round the crack', say: [
    () => 'Everything has come down, and is lying round the crack. There was nothing among it that gives any light.',
  ] },
  'asleep-down': { many: 'lights that were asleep', say: [
    (d) => `${W(d)} has gone down into the crack, asleep. One could hear it arrive. Then it was handed back up. One cannot see anything by that.`,
    (d) => `${W(d)} has come down in its sleep, and lies on the edge of the crack. It gives no light like that, up here or down there.`,
  ] },
  lid: { many: 'lights that were too large', say: [
    (d) => `${W(d)} is lying on the crack like a lid on a pot. It is one size too large. There is a rim of light all round it, and it is on this side.`,
  ] },
  lamp: { say: [(d) => `${W(d)} goes down through the crack, and goes on giving light, smaller and smaller. A long way down somebody says thank you. In all these years that is the first time.`] },
  below: { say: [() => 'You fall for longer than you would have thought, and then you are standing. It is the same wall down here, only that nobody has finished it. Somebody with a chisel looks at you.'] },
  'below-before': { say: [() => 'You fall, and this time you know for how long. The wall down here is another one, and nobody has finished it. Somebody with a chisel looks at you, as if you had only been to fetch something.'] },
  'below-again': { many: 'times that you came down to where they carve', say: [
    () => 'You fall, and are there. Somebody has moved the heap to one side, so that you have somewhere to land.',
    () => 'You have come down again. Somebody lifts the chisel by about a finger, which is a greeting.',
    from(2, () => 'You arrive in the usual place. By now the floor is a little worn there.'),
  ] },
  carved: { many: 'lines that you have had cut', say: [
    (d) => `“${d.name}.” It is read out, and somebody nods, and cuts what there are words for: “${d.line}.”`,
    (d) => `They ask how one says “${d.name}” with twenty-three words. Then they do it. “${d.line}.”`,
    is('why', 'most', (d) => `“${d.name}.” There was nothing that you did more often. They had taken it for the weather. “${d.line}.”`),
    is('why', 'newest', (d) => `“${d.name}.” The ink on it is still wet. They hold it by the edges. “${d.line}.”`),
    is('why', 'alike', (d) => `“${d.name}.” So that one is to stand for ${number(Number(d.n))} of them. They leave out one word, and then they put it in again.`),
    is('why', 'never', (d) => `“${d.name}.” It has never done anything. They cut it very deep, to make up for that. “${d.line}.”`),
    is('why', 'first', (d) => `“${d.name}.” It was the first. They have found it at the very bottom, and have blown the dust off. “${d.line}.”`),
  ] },
  'carved-same': { many: 'lines that you have had cut', say: [
    (d) => `“${d.name}.” In the words that there are it says the same as another one. They ask whether you are sure, and cut it a second time.`,
    (d) => `“${d.line}.” They have got that already, they say. It was called something else, you say. They cut it once more.`,
  ] },
  'carved-full': { many: 'lines that you have had cut', say: [
    (d) => `“${d.name}.” That makes six. The seventh is there already. They cut that one first, each time, so as to have it over with.`,
  ] },
  spared: { many: 'lines that were rubbed out', say: [(d) => `“${d.name}” is rubbed out again. They do it with their sleeve, and look as though they had known.`, (d) => `So “${d.name}” is not to stand there. It has been cut rather lightly. One can do that, if one knows people.`] },
  'spared-all': { many: 'lines that were rubbed out', say: [(d) => `“${d.name}” is rubbed out as well, and you have said nothing. There may be a yard next time, they say, or not.`] },
  climb: { many: 'times that you climbed back up', say: [
    (d) => (d.lines ? 'You climb back up. Behind you the first of the blows. It is a line that you know.' : 'You climb back up. You have not said which. They will do it as they always have, then, and that has never been wrong. It has never been right either.'),
    () => 'It is a long way up. When you are there your hands are white, and somebody has gone on carving.',
    ...serial(() => 'You climb back up. Whoever says something down through the crack is heard, they have told you. They would not mind being asked for something, for once.'),
  ] },
  'ask-about': { many: 'things that you have asked for', say: [
    (d) => `“${W(d)}.” It is quiet for a moment, down there. Then somebody begins on a new stone. The next dozen are going to be about ${w(d)}.`,
    (d) => `So they are to be about ${w(d)}. Down there somebody small is sent for more stone.`,
    (d) => `You say it down through the crack, and hear it said on, further down. There will be a good deal about ${w(d)} for a while.`,
  ] },
  'ask-none': { many: 'things that you have asked for', say: [
    (d) => `Nothing about ${w(d)}, then, for a dozen stones. Something that was nearly finished is broken in two, down there.`,
    (d) => `They have stopped in the middle of a word. It was about ${w(d)}. There will be nothing of that for a while.`,
  ] },
  'ask-small': { many: 'things that you have asked for', say: [
    () => 'Down there somebody is lifted on to a stool, and is given the chisel. There is going to be one with large signs, and two of them will be the wrong ones.',
    () => 'You have asked for one of the small one’s. It is so quiet down there that one can hear somebody being proud.',
  ] },
  'ask-old': { many: 'things that you have asked for', say: [
    () => 'Something is being pulled out, right at the back, from under everything else. There is going to be one that is very old, and the wrong way round.',
    () => 'You have asked for an old one. They have had to look for it. Somebody has been using it as a doorstep.',
  ] },
  'ask-cut': { many: 'things that you have asked for', say: [
    (d) => `“${d.line}.” Nobody has ever asked for that. It is being cut as it is, word for word, before anything else.`,
    (d) => `“${d.line}?” somebody asks, down there, and then one hears the first blow.`,
  ] },
  'ask-thrice': { stale: true, bad: true, many: 'times that you asked for the same once too often', say: [
    () => 'That was the same for the third time. Down there somebody puts away what they were at, and begins on something else. It is short, and about you.',
    () => 'The same again. One can hear by the blows that they have heard.',
  ] },
  'ask-worn': { stale: true, bad: true, many: 'times that the chisel was put down', say: [
    () => 'The chisel is put down, a long way below. They will do that one, and then nobody is to ask them for anything for a while.',
    () => 'Down there somebody says that they have only got two hands, and that one of them is asleep.',
  ] },
  'ask-over': { many: 'things that you had asked for and got', say: [
    (d) => `That was the dozen that you had asked for. They are carving whatever comes into their heads again, and it is not ${w(d)}.`,
    () => 'All that you had asked for has come. Down there somebody waits for a moment, in case there is anything else.',
  ] },
};
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
function number(n: number): string { return NUMBERS[n] ?? String(n); }
