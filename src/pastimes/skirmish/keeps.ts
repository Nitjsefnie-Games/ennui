import type { TaleSpec } from '../../core/types.ts';
import { KEEPS, type Keep, type Kept, type Turn } from './fight.ts';
import type { Foe, Person, Skirmish, Spot } from './rules.ts';
import { BANNERS, isBand, type Banner } from './words.ts';

/**
 * Two bands that came as one and were sent home leave something behind that neither of them alone would have. It is made of both, and has one rule of its own, which holds for theirs and mostly for yours as well. It is put
 * on the cloth like one of yours, by a hand or by a habit, and is told nothing. There is room for one of them at a time.
 */
export const isKeep = (trait: string): trait is Keep => (KEEPS as readonly string[]).includes(trait);

/** What each two of them leave. */
const OF: Readonly<Record<string, Keep>> = {
  'onion+boot': 'plant', 'onion+ladle': 'soup', 'onion+goose': 'roast', 'onion+pillow': 'doll', 'boot+ladle': 'bell', 'boot+goose': 'laces', 'boot+pillow': 'mat',
  'ladle+goose': 'round', 'ladle+pillow': 'lamp', 'goose+pillow': 'bed',
};
export const pairKey = (a: Banner, b: Banner): string => (BANNERS.indexOf(a) < BANNERS.indexOf(b) ? `${a}+${b}` : `${b}+${a}`);
export const keepOf = (a: Banner, b: Banner): Keep => OF[pairKey(a, b)]!;
/** The two that have come as one. */
export const twoIn = (line: readonly Foe[]): Banner[] => [...new Set(line.flatMap((f) => (f.of && isBand(f.of) ? [f.of] : [])))];
export const has = (s: Pick<Skirmish, 'people'>, what: Keep): boolean => s.people.some((p) => p.trait === what);

export const KEEP_NAME: Readonly<Record<Keep, string>> = {
  plant: 'The planted boot', soup: 'The onion soup', roast: 'The roast', doll: 'The doll', bell: 'The bell', laces: 'The shoelace', mat: 'The doormat', round: 'The roundabout', lamp: 'The night light', bed: 'The feather bed',
};
/** What it is good for, once that has been seen. */
export const KEEP_RULE: Readonly<Record<Keep, string>> = {
  plant: 'Nobody gets past it, and no shoe does.',
  soup: 'Whoever stands beside it stops for two helpings, yours as well.',
  roast: 'Whoever of theirs comes within two steps of it goes there first.',
  doll: 'They take it for one of yours, until it has been knocked over.',
  bell: 'It rings when somebody walks into it, and when it is hit by a shoe. Then all of yours who lie there get up.',
  laces: 'It goes across the whole row. Everybody falls over it once, yours as well.',
  mat: 'Whoever comes onto it wipes their feet. Whoever is shoved there is out of the door.',
  round: 'Whoever stands beside it goes round with it, three places, yours as well.',
  lamp: 'The first of theirs to reach it blows it out, and goes home.',
  bed: 'Whoever comes onto it lies down, and stays there until somebody helps them up.',
};

/** What there is on the cloth besides people, if there is anything. */
export function keptOn(people: readonly Person[], line: readonly Spot[]): Kept | undefined {
  for (let i = 0; i < people.length; i++) {
    const what = people[i]!.trait;
    const p = line[i];
    if (p?.on && isKeep(what)) return { what, x: p.x, y: p.y };
  }
  return undefined;
}
/** The same line-up without that: nobody can stand there as a doormat does. */
export const folkIn = (people: readonly Person[], line: readonly Spot[]): readonly Spot[] => (keptOn(people, line) ? line.map((p, i) => (isKeep(people[i]?.trait ?? '') ? { ...p, on: false } : p)) : line);
/** There is room for one of them, so the others are by the wall once this seat has one that is not. */
export function makeRoom(people: readonly Person[], line: readonly Spot[], seat: number): void {
  if (!line[seat]!.on || !isKeep(people[seat]!.trait)) return;
  line.forEach((p, i) => { if (i !== seat && isKeep(people[i]!.trait)) p.on = false; });
}
/** How many there are on this side, for whoever thinks of bringing as many. */
export const strength = (s: Pick<Skirmish, 'people' | 'line'>): number => s.people.filter((p) => !isKeep(p.trait)).length + Number(!!keptOn(s.people, s.line));

/** What somebody did, or what became of it, where such a thing had to do with that. Completes “Rook …”. */
export function didKept(t: Turn, what: Keep, to: string): string {
  const it = KEEP_NAME[what].replace(/^The/, 'the');
  const other = t.to >= 0 && t.to !== t.who;
  const walks = !['shove', 'throw', 'swap'].includes(t.act);
  if (t.act === 'fallen') return 'is asleep';
  if (t.act === 'eats') return 'has stopped for some soup';
  if (t.act === 'wipes') return 'wipes both feet';
  if (t.act === 'rides') return t.fate === 'moved' ? 'goes round with the roundabout' : 'sits on the roundabout, and somebody is in the way';
  if (t.act === 'throw') return other ? `throws a shoe, and hits ${to}, who stays in bed` : `throws a shoe, and hits ${it}${what === 'bell' ? ', which rings' : ''}`;
  if (t.act === 'swap') return what === 'doll' ? 'says excuse me to the doll, and changes places with it' : `changes places with ${to}, beside ${it}`;
  if (t.act === 'shove') {
    if (!other) return what === 'doll' ? 'shoves the doll over, and begs its pardon' : `shoves ${it}, and sits down`;
    switch (what) {
      case 'mat': return `shoves ${to} out of the door`;
      case 'lamp': return `shoves ${to} at the night light, who blows it out and goes home`;
      case 'bed': return `shoves ${to} into bed`;
      case 'laces': return `shoves ${to} over the shoelace`;
      default: return `shoves ${to} against ${it}${what === 'bell' ? ', which rings' : ''}`;
    }
  }
  if (walks && t.fate === 'blocked') return what === 'plant' ? 'would have gone on, but there stands a boot with an onion in it' : what === 'doll' ? 'waits for the doll to step aside' : `stands before ${it}`;
  switch (what) {
    case 'roast': return 'goes after the smell of the roast';
    case 'bell': return 'walks into the bell, which rings';
    case 'laces': return 'falls over the shoelace';
    case 'mat': return 'steps onto the doormat';
    case 'lamp': return 'blows out the night light, says good night, and goes home';
    case 'bed': return 'gets as far as the bed, and lies down';
    default: return `goes round ${it}`;
  }
}
/** Whether this turn, `theirs` or not, is what is told of it the first time. */
export function isSeen(what: Keep, t: Turn, theirs: boolean): boolean {
  const walks = !['shove', 'throw', 'swap', 'fallen'].includes(t.act);
  switch (what) {
    case 'plant': return theirs && walks && t.fate === 'blocked';
    case 'soup': return theirs && t.act === 'eats';
    case 'mat': return theirs && t.act === 'wipes';
    case 'lamp': return theirs && walks && t.fate === 'gone';
    case 'roast': case 'laces': case 'bed': return theirs && walks;
    case 'round': return t.act === 'rides';
    default: return theirs;
  }
}

const said = (say: (one: string, other: string) => string): TaleSpec<Skirmish> => ({ say: [(d) => say(String(d.one), String(d.other)).replace(/^./, (c) => c.toUpperCase())] });
export const keepTales: Readonly<Record<string, TaleSpec<Skirmish>>> = {
  'left-plant': said((a, b) => `Those with ${a} and those with ${b} have gone home by two different ways. A boot is still standing here, with an onion planted in it. Each say that it belongs to the others. It has been watered.`),
  'left-soup': said((a, b) => `Those with ${a} and those with ${b} have gone home, and have left a pot of soup behind. It is very good. Neither has ever made anything that was.`),
  'left-roast': said((a, b) => `Those with ${a} and those with ${b} have cooked something together while they were waiting, and have left it here. It is a roast. The ones with the goose say that it is no relation.`),
  'left-doll': said((a, b) => `Those with ${a} and those with ${b} have gone, and somebody is still standing there: a pillow, with an onion for a head. Yours have wished it good evening. It has not said anything, which is more than most of them manage.`),
  'left-bell': said((a, b) => `Those with ${a} and those with ${b} have left a boot hanging from a stick, with a ladle in it. If one knocks against that, it rings. You can ask on a card now whether it has.`),
  'left-laces': said((a, b) => `Somebody with ${b} has got hold of a lace belonging to somebody with ${a}, and has walked off with it, right across the cloth. They have both gone home. It is still lying there, at the height of an ankle.`),
  'left-mat': said((a, b) => `Those with ${a} and those with ${b} have gone home, and where they stood there lies a doormat. They have thought of you, in their way. It says “Goodbye” on it.`),
  'left-round': said((a, b) => `Those with ${a} held on, and those with ${b} went round and round, and when they had gone there was a roundabout. Yours would like it to be known that they are too old for that. They have formed a queue.`),
  'left-lamp': said((a, b) => `Those with ${a} and those with ${b} have left a ladle full of embers on a cushion. It is a night light. So they are afraid of the dark as well, and have been putting your candle out all this time.`),
  'left-bed': said((a, b) => `Those with ${a} and those with ${b} have had a fight of their own on the way out, about whose idea it was. There were feathers. Yours have swept them together, and it has turned into a bed.`),
  'found-keep-plant': said(() => 'It walked up to the boot with the onion in it, and stood there. One does not step over something that somebody has planted.'),
  'found-keep-soup': said(() => 'It had come for the candle, and then there was soup. It had two helpings. It has asked for the recipe, and could not remember what else it had wanted.'),
  'found-keep-roast': said(() => 'One of them was on its way to the candle, and has turned its head, and gone where the smell came from. It only wanted to look.'),
  'found-keep-doll': said(() => 'They have taken the doll for one of yours. It has not been insulted. Yours have thought about that for a while.'),
  'found-keep-bell': said(() => 'The bell has rung. Whoever of yours had been lying about is up at once, and pretends to have been awake.'),
  'found-keep-laces': said(() => 'It fell over the shoelace, in the middle of everything, and has looked round to see whether anybody had noticed. Everybody had.'),
  'found-keep-mat': said(() => 'It has stepped onto the doormat, and has wiped its feet, first the one and then the other. They were brought up properly, after all.'),
  'found-keep-round': said(() => 'The roundabout has taken somebody along. One could see that they had been in the middle of something. They have waved, once, on the way round.'),
  'found-keep-lamp': said(() => 'One of them has got as far as the night light, and has blown it out, and gone home content. Nobody had told it that there were two.'),
  'found-keep-bed': said(() => 'Somebody has come to the feather bed, and has sat down on it, only for a moment. One can hear them breathing.'),
};
