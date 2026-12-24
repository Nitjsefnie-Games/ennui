/**
 * The words laws are made of. Whatever happens has one of each kind: who did it, what they did, to what, when, and what
 * they have to say for themselves. A law names the same, and by its letter a word means itself and whatever counts as it.
 * Every word is written with its kind before it: `act:take`.
 */
export const KINDS = ['who', 'act', 'thing', 'when', 'why'] as const;
export type Kind = (typeof KINDS)[number];

interface Act {
  /** “Nobody takes …”, “has a child take …”, “taking counts as …”. */
  s: string;
  base: string;
  ing: string;
  /** Between the act and the thing; `T` asks the thing. */
  on?: string;
  /** After the thing, always, and only when it is told. */
  after?: string;
  tail?: string;
}
export const ACTS: Readonly<Record<string, Act>> = {
  take: { s: 'takes', base: 'take', ing: 'taking' },
  borrow: { s: 'borrows', base: 'borrow', ing: 'borrowing' },
  lead: { s: 'leads', base: 'lead', ing: 'leading', after: ' home' },
  find: { s: 'finds', base: 'find', ing: 'finding', tail: ', which was not lost' },
  swap: { s: 'swaps', base: 'swap', ing: 'swapping', tail: ' for a button' },
  win: { s: 'wins', base: 'win', ing: 'winning', tail: ' at cards' },
  mind: { s: 'looks after', base: 'look after', ing: 'looking after', tail: ', for good' },
  save: { s: 'rescues', base: 'rescue', ing: 'rescuing' },
  eat: { s: 'eats', base: 'eat', ing: 'eating' },
  taste: { s: 'tastes', base: 'taste', ing: 'tasting', tail: ', all of it' },
  finish: { s: 'finishes', base: 'finish', ing: 'finishing', tail: ', which nobody had begun' },
  judge: { s: 'judges', base: 'judge', ing: 'judging', tail: ', twice' },
  drink: { s: 'drinks', base: 'drink', ing: 'drinking' },
  ring: { s: 'rings', base: 'ring', ing: 'ringing' },
  knock: { s: 'knocks', base: 'knock', ing: 'knocking', on: 'on' },
  sing: { s: 'sings', base: 'sing', ing: 'singing', on: 'to' },
  drop: { s: 'drops', base: 'drop', ing: 'dropping', tail: ', and again' },
  practise: { s: 'practises', base: 'practise', ing: 'practising' },
  sit: { s: 'sits', base: 'sit', ing: 'sitting', on: 'T' },
  lie: { s: 'lies', base: 'lie', ing: 'lying', on: 'T' },
  lean: { s: 'leans', base: 'lean', ing: 'leaning', on: 'against' },
  stand: { s: 'stands', base: 'stand', ing: 'standing', on: 'T' },
  fall: { s: 'falls', base: 'fall', ing: 'falling', on: 'T' },
  read: { s: 'reads', base: 'read', ing: 'reading' },
  glance: { s: 'glances', base: 'glance', ing: 'glancing', on: 'at', tail: ', for an hour' },
  hold: { s: 'holds', base: 'hold', ing: 'holding', after: ' up to the light' },
  copy: { s: 'copies', base: 'copy', ing: 'copying', tail: ', to learn the spelling' },
  recite: { s: 'recites', base: 'recite', ing: 'reciting', tail: ', from memory' },
  wash: { s: 'washes', base: 'wash', ing: 'washing', on: 'T' },
  wade: { s: 'wades', base: 'wade', ing: 'wading', on: 'T' },
  hide: { s: 'hides', base: 'hide', ing: 'hiding', on: 'T' },
  blow: { s: 'blows out', base: 'blow out', ing: 'blowing out' },
  sneeze: { s: 'sneezes', base: 'sneeze', ing: 'sneezing', on: 'at' },
  talk: { s: 'talks', base: 'talk', ing: 'talking', on: 'to' },
  hat: { s: 'puts a hat', base: 'put a hat', ing: 'putting a hat on it', on: 'on' },
  look: { s: 'looks', base: 'look', ing: 'looking', on: 'through' },
  clean: { s: 'cleans', base: 'clean', ing: 'cleaning', tail: ', for an hour' },
  draw: { s: 'draws', base: 'draw', ing: 'drawing', tail: ', and whatever is behind it' },
  move: { s: 'moves', base: 'move', ing: 'moving' },
  straighten: { s: 'straightens', base: 'straighten', ing: 'straightening', tail: ', outwards' },
  mend: { s: 'mends', base: 'mend', ing: 'mending', tail: ', a little further along' },
  paint: { s: 'paints', base: 'paint', ing: 'painting', tail: ', on both sides' },
  cut: { s: 'cuts', base: 'cut', ing: 'cutting' },
  tell: { s: 'tells', base: 'tell', ing: 'telling' },
  whisper: { s: 'whispers', base: 'whisper', ing: 'whispering' },
  hint: { s: 'hints', base: 'hint', ing: 'hinting', on: 'at', tail: ', with names' },
  deny: { s: 'denies', base: 'deny', ing: 'denying', tail: ', at length' },
  atone: { s: 'makes up for', base: 'make up for', ing: 'making up for it' },
  wipe: { s: 'wipes out', base: 'wipe out', ing: 'wiping out' },
  add: { s: 'adds to', base: 'add to', ing: 'adding to it' },
  pry: { s: 'is curious about', base: 'are curious about', ing: 'being curious' },
  breathe: { s: 'breathes a word of', base: 'breathe a word of', ing: 'breathing a word of it' },
  settle: { s: 'gets comfortable', base: 'get comfortable', ing: 'getting comfortable', on: 'T' },
};
interface Thing {
  a: string;
  /** What something is that counts as it, where that is said in other words than those on the board: “a bell is something loud”. */
  is?: string;
  on?: string;
  /** How heavy it is: whoever has to give something picks the least. */
  size: number;
}
export const THINGS: Readonly<Record<string, Thing>> = {
  goose: { a: 'a goose', on: 'on', size: 5 },
  duck: { a: 'a duck', on: 'on', size: 4 },
  hen: { a: 'a hen', on: 'on', size: 3 },
  egg: { a: 'an egg', on: 'on', size: 1 },
  pie: { a: 'a pie', on: 'in', size: 4 },
  cake: { a: 'a cake', on: 'in', size: 4 },
  cheese: { a: 'a cheese', on: 'on', size: 3 },
  soup: { a: 'a soup', on: 'in', size: 6 },
  bell: { a: 'a bell', on: 'on', size: 9 },
  pan: { a: 'a pan', on: 'in', size: 4 },
  door: { a: 'a door', on: 'on', size: 8 },
  cradle: { a: 'a cradle', on: 'in', size: 6 },
  chair: { a: 'a chair', on: 'on', size: 7 },
  bed: { a: 'a bed', on: 'in', size: 9 },
  bench: { a: 'a bench', on: 'on', size: 8 },
  stone: { a: 'a stone', on: 'on', size: 2 },
  letter: { a: 'a letter', on: 'on', size: 1 },
  diary: { a: 'a diary', on: 'on', size: 2 },
  well: { a: 'a well', on: 'in', size: 10 },
  trough: { a: 'a trough', on: 'in', size: 9 },
  river: { a: 'a river', on: 'in', size: 12 },
  ladder: { a: 'a ladder', on: 'on', size: 7 },
  candle: { a: 'a candle', on: 'on', size: 1 },
  window: { a: 'a window', on: 'on', size: 8 },
  keyhole: { a: 'a keyhole', on: 'on', size: 2 },
  curtain: { a: 'a curtain', on: 'behind', size: 3 },
  fence: { a: 'a fence', on: 'on', size: 8 },
  hedge: { a: 'a hedge', on: 'in', size: 8 },
  gate: { a: 'a gate', on: 'on', size: 7 },
  secret: { a: 'a secret', on: 'on', size: 1 },
  word: { a: 'a word', on: 'on', size: 0 },
  loud: { a: 'anything loud', is: 'something loud', on: 'on', size: 9 },
  wet: { a: 'anything wet', is: 'something wet', on: 'in', size: 9 },
  food: { a: 'anything one can eat', is: 'something one can eat', on: 'in', size: 9 },
  paper: { a: 'anything private', is: 'something private', on: 'on', size: 9 },
  edge: { a: 'anything that keeps people apart', is: 'something that keeps people apart', on: 'on', size: 9 },
  feather: { a: 'anything with feathers, or that will have some', is: 'something with feathers, or that will have some', on: 'on', size: 9 },
};
/** What a law says when it is about them, what it says when everybody has to, and what they are. */
export const WHO: Readonly<Record<string, { no: string; all: string; a: string; many?: true }>> = {
  grown: { no: 'Nobody', all: 'Everybody', a: 'a grown person' },
  child: { no: 'No child', all: 'Every child', a: 'a child' },
  two: { no: 'No two people', all: 'Any two people', a: 'two people at once', many: true },
  asleep: { no: 'Nobody asleep', all: 'Everybody asleep', a: 'somebody asleep' },
  goat: { no: 'No goat', all: 'Every goat', a: 'a goat' },
  you: { no: 'Nobody unseen', all: 'Everybody unseen', a: 'whoever it is that writes here' },
  habit: { no: 'No habit', all: 'Every habit', a: 'a habit' },
  any: { no: 'Nobody at all', all: 'Everybody and the goat', a: 'one of all of them' },
};
export const WHEN: Readonly<Record<string, string>> = { day: 'by day', dusk: 'at dusk', night: 'after dark', dawn: 'before breakfast', late: 'while others would like to sleep' };
const DUSK: Readonly<Record<string, string>> = { day: 'daytime', dusk: 'dusk', night: 'the dark', dawn: 'the hour before breakfast', late: 'an hour at which others would like to sleep' };
/** Completes “unless …” and, for what only passes for a reason, “… counts as …”. */
export const WHY: Readonly<Record<string, { say: string; ing: string }>> = {
  own: { say: 'it is their own', ing: 'its being their own' },
  claim: { say: 'they say it is theirs', ing: 'saying that it is theirs' },
  asked: { say: 'they have asked', ing: 'asking' },
  askit: { say: 'they have asked it', ing: 'asking the thing instead of its owner' },
  sleep: { say: 'they asked somebody asleep', ing: 'asking somebody who is asleep' },
  ill: { say: 'somebody is ill', ing: 'somebody’s being ill' },
  cough: { say: 'they are coughing', ing: 'coughing' },
  none: { say: 'they feel like it', ing: 'nothing' },
  well: { say: 'they mean well', ing: 'meaning well' },
};
/** Words that somebody here has made for themselves: each stands for a number of things from the first day. Nobody has them on the board before they have been told (`coined.ts`). */
export const COINED: Readonly<Record<string, readonly string[]>> = {
  'when:late': ['when:dusk', 'when:night', 'when:dawn'],
  'thing:loud': ['thing:bell', 'thing:pan', 'thing:door'],
  'why:well': ['why:own', 'why:asked', 'why:ill'],
  'thing:wet': ['thing:well', 'thing:soup', 'thing:trough', 'thing:river'],
  'thing:food': ['thing:pie', 'thing:cake', 'thing:cheese', 'thing:soup', 'thing:egg'],
  'act:pry': ['act:look', 'act:glance', 'act:read', 'act:hold', 'act:copy', 'act:lean', 'act:knock'],
  'thing:paper': ['thing:letter', 'thing:diary', 'thing:secret'],
  'act:breathe': ['act:tell', 'act:whisper', 'act:hint', 'act:deny', 'act:sing', 'act:recite', 'act:talk'],
  'thing:edge': ['thing:fence', 'thing:hedge', 'thing:gate', 'thing:door', 'thing:curtain'],
  'who:any': ['who:grown', 'who:child', 'who:two', 'who:asleep', 'who:goat'],
  'thing:feather': ['thing:goose', 'thing:duck', 'thing:hen', 'thing:egg'],
  'act:settle': ['act:sit', 'act:lie', 'act:lean', 'act:fall', 'act:stand'],
};
/** What passes for a reason by its letter, until somebody says that it does not. */
export const PASSES: Readonly<Record<string, readonly string[]>> = { 'why:own': ['why:claim'], 'why:asked': ['why:askit', 'why:sleep'], 'why:ill': ['why:cough'], ...COINED };
/** Whether nobody ever does it, and it only stands for others. */
export const isCoined = (atom: string): boolean => atom in COINED;
/** What can stand on a board as an exception. */
export const EXCEPT: readonly string[] = ['why:own', 'why:asked', 'why:ill', 'why:well'];

export const kindOf = (atom: string): Kind => atom.slice(0, atom.indexOf(':')) as Kind;
export const keyOf = (atom: string): string => atom.slice(atom.indexOf(':') + 1);
/** The goat has a name like anybody else, but for the middle of a sentence. */
export const midway = (text: string): string => text.replace(/(?<=[a-z,’:] |(?<![.!?])” )The goat/g, 'the goat');
export const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

/** “takes”, “sits on”: an act as a law has it, before this thing. */
export function sayAct(act: string, thing: string, form: 's' | 'base' = 's'): string {
  const a = ACTS[keyOf(act)]!;
  const on = a.on === 'T' ? (THINGS[keyOf(thing)]?.on ?? 'on') : a.on;
  return a[form] + (on ? ` ${on}` : '');
}
/** What something is, when it is asked what counts as what: “borrowing”, “a duck”, “dusk”. */
export function sayAtom(atom: string): string {
  const key = keyOf(atom);
  switch (kindOf(atom)) {
    case 'who': return WHO[key]!.a;
    case 'act': return ACTS[key]!.ing;
    case 'thing': return THINGS[key]!.is ?? THINGS[key]!.a;
    case 'when': return DUSK[key]!;
    case 'why': return WHY[key]!.ing;
  }
}
/** The word as it stands on the board. */
export function sayWord(atom: string, thing = 'thing:goose'): string {
  const key = keyOf(atom);
  switch (kindOf(atom)) {
    case 'who': return WHO[key]!.no;
    case 'act': return sayAct(atom, thing);
    case 'thing': return THINGS[key]!.a;
    case 'when': return WHEN[key]!;
    case 'why': return `unless ${WHY[key]!.say}`;
  }
}
/** “A duck is a goose.” `on` is false where it is not, or no longer. */
export function sayCount(atom: string, word: string, on: boolean): string {
  const [what, is] = [sayAtom(atom), on ? 'is' : 'is not'];
  if (kindOf(word) === 'who') return `${cap(what)} ${on ? 'is somebody' : 'is not somebody'}${word === 'who:grown' || word === 'who:any' ? '' : ` who is ${WHO[keyOf(word)]!.a}`}`;
  if (kindOf(word) === 'why') return `${cap(what)} ${on ? 'is as good as' : 'is not'} ${sayAtom(word)}`;
  return `${cap(what)} ${is} ${sayAtom(word)}`;
}
