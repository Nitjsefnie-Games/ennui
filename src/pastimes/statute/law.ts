import { ACTS, cap, COINED, isCoined, keyOf, kindOf, KINDS, midway, PASSES, sayAct, THINGS, WHEN, WHO, WHY, type Kind } from './words.ts';
import { onItsHead } from './head.ts';
import { fits as wished, streetOf, thinkable, type Street } from './street.ts';
import { WANTS } from './wants.ts';

/** How laws are read. Everybody does what gets them nearest to what they want that no law forbids by its letter. */

export interface Law {
  id: number;
  /** Everybody has to, instead of nobody may. */
  must: boolean;
  who: string;
  act: string;
  thing: string;
  /** Empty when it says nothing about it. */
  when: string;
  why: string;
  by: 'you' | 'them';
  made: number;
  /** The day it last kept anybody from anything. */
  used: number;
  /** Whom it is about, where laws are read by name. */
  names?: string[];
}
/** How a board is read once somebody has said so: `letter` as it always was, by what was `meant`, with a day off for each line in `turns`, or by the `names` beside it. */
export type How = '' | 'letter' | 'meant' | 'turns' | 'names';
/** Something counts as something else, or no longer does. */
export interface Amend {
  word: string;
  atom: string;
  on: boolean;
  /** The day it last mattered. */
  at: number;
}
export interface Board {
  laws: Law[];
  amends: Amend[];
  how?: How;
  /** What nobody minds: no line speaks of it, and nobody is the worse for it. */
  customs?: readonly { act: string }[];
  /** What has stayed of quarrels: see `street.ts`. */
  street?: readonly string[];
  /** What the one waits for whose side you have taken, and what they have got on the last day: nobody is the worse for that. */
  wish?: readonly (readonly string[])[];
}
export interface Person {
  name: string;
  trait: string;
  want: string;
  /** How far they will think before they go without. It grows with every day they had to. */
  wit: number;
  since: number;
  /** Whose it is that they are after. */
  of: string;
  /** Which of two people, who want something of each other, waits for something that only they would do. */
  for?: 'a' | 'b';
  /** They have said that they will get past a line, and whoever has said so does not ask first. */
  dares?: true;
  /** The one thing that they do on this day, and nothing in its place, by its words: they have made up their mind. */
  tries?: string;
}
export interface Day {
  n: number;
  cast: Person[];
  /** There was no light to read the board by after dark. */
  dark: boolean;
  /** Only what has been thought of before was thought of: nobody was there to see anything new. */
  shy: boolean;
  /** They knew what would be written in the evening, and thought further. */
  keen: boolean;
  /** There is no law at all, and so nobody does anything. */
  still: boolean;
  /** The line that had its day off. */
  off?: number;
  /** The line that everybody had to keep the other way round, what each of them did, by their place in `cast`, and what of that is to stay. */
  fest?: { line: number; ways: string[] };
  chosen?: string;
}
/** Something somebody can do. */
export interface Way {
  who: string;
  act: string;
  thing: string;
  when: string;
  why: string;
  cost: number;
  /** The places of its words in `ATOMS`, in the order of `KINDS`. */
  at?: readonly number[];
  /** Whether somebody else is the worse for it. */
  harm?: boolean;
}
export type End = 'fine' | 'wrong' | 'without' | 'turnips' | 'stuck' | 'back';
export interface Outcome {
  end: End;
  /** What they did, or would have done. */
  way: Way;
  /** The law they got past, the one that stopped them, or the one that made them. */
  law?: number;
  /** The words of that law that did not fit. */
  misses: Kind[];
  /** What a law made everybody do, beside what they did, and which law. */
  duty?: Way;
  by?: number;
  /** They made up for something less than what they had done, which counts as it. */
  less?: boolean;
  /** They did it only because a law says so. */
  made?: boolean;
  /** What stands against the law they have to keep. */
  against?: number;
}
export type Edit =
  | { do: 'count'; atom: string; word: string; on: boolean }
  | { do: 'word'; law: number; kind: Kind; to: string }
  | { do: 'law'; law: Omit<Law, 'id' | 'made' | 'used' | 'by'> }
  | { do: 'strike'; law: number };

const COMMON = new Set(['bench', 'stone', 'trough', 'river', 'cradle']);
const LOUD = new Set(['ring', 'knock', 'sing', 'drop', 'practise', 'talk']);
const NOISY = new Set(['bell', 'pan', 'door']);
const HONEST = new Set(['why:own', 'why:asked', 'why:ill']);

export const harms = (w: Way): boolean => w.harm ?? harmful(w);
function harmful(w: Way): boolean {
  const [act, thing] = [keyOf(w.act), keyOf(w.thing)];
  if (LOUD.has(act) && NOISY.has(thing)) return w.when !== 'when:day' && w.why !== 'why:ill';
  return !COMMON.has(thing) && !HONEST.has(w.why);
}

/** What each temper finds easier than others, or harder. */
const BENT: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  thrifty: { 'act:borrow': -4, 'act:mind': -14, 'act:find': -8, 'act:finish': -8 },
  counts: { 'act:win': -22, 'act:swap': -14, 'act:judge': -14 },
  afraid: { 'when:night': 12, 'when:dawn': -6, 'who:child': -12, 'who:two': -10 },
  hungry: { 'thing:duck': -6, 'thing:hen': -8, 'thing:soup': -8, 'act:taste': -3 },
  gentle: { 'why:asked': -22, 'act:lead': -6, 'act:save': -26 },
  sings: { 'act:sing': -8, 'act:practise': -14, 'act:recite': -14 },
  why: { 'why:claim': -9, 'why:askit': -12, 'why:cough': -8, 'why:sleep': -10 },
  tells: { 'who:two': -14, 'act:recite': -10, 'act:talk': -8 },
  restless: { 'act:lead': -8, 'who:goat': -18, 'act:wade': -8 },
  stubborn: { 'why:asked': 30, 'who:asleep': -8 },
  looks: { 'who:asleep': -16, 'act:glance': -5, 'act:hold': -8 },
};
/** How far asking is out of anybody’s way once it has become the custom. */
const NEAR = 12;
/** How much further somebody thinks who knows what is coming. */
export const KEEN = 30;
/** Nobody thinks further than this. */
export const MOST = 96;

/** Every word there is has a number, so that thirty days of reading the board stay short. */
const ATOMS = [...Object.keys(WHO).map((k) => `who:${k}`), ...Object.keys(ACTS).map((k) => `act:${k}`), ...Object.keys(THINGS).map((k) => `thing:${k}`), ...Object.keys(WHEN).map((k) => `when:${k}`), ...Object.keys(WHY).map((k) => `why:${k}`)];
const KIND = ATOMS.map(kindOf);
const PLACE = new Map(ATOMS.map((a, i) => [a, i]));
const placed = (w: Omit<Way, 'at' | 'harm'>): Way => ({ ...w, at: KINDS.map((k) => PLACE.get(w[k])!), harm: harmful(w) });

const ways = new Map<string, readonly Way[]>();
/** Everything somebody of this temper could do about a want, the nearest first. */
export function waysOf(want: string, trait: string, asks = false): readonly Way[] {
  const id = `${want} ${trait} ${asks}`;
  const known = ways.get(id);
  if (known) return known;
  const spec = WANTS[want]!;
  const bent = spec.nice ? {} : (BENT[trait] ?? {});
  const options = KINDS.map((kind) => Object.entries(spec[kind]).map(([key, cost]) => {
    const atom = `${kind}:${key}`;
    return { atom, cost: cost === 0 ? 0 : Math.max(2, (asks && atom === 'why:asked' ? NEAR : cost) + (bent[atom] ?? 0)) };
  }));
  const all: Way[] = [];
  for (const who of options[0]!) for (const act of options[1]!) for (const thing of options[2]!) for (const when of options[3]!) for (const why of options[4]!) {
    const cost = who.cost + act.cost + thing.cost + when.cost + why.cost;
    if (cost <= MOST) all.push(placed({ who: who.atom, act: act.atom, thing: thing.atom, when: when.atom, why: why.atom, cost }));
  }
  all.sort((a, b) => a.cost - b.cost || (a.act + a.thing + a.who + a.when + a.why < b.act + b.thing + b.who + b.when + b.why ? -1 : 1));
  ways.set(id, all);
  return all;
}

/** All of that but what nobody in this street thinks of any more. */
export function waysIn(street: Street, want: string, trait: string, asks = false): readonly Way[] {
  if (street.id === '') return waysOf(want, trait, asks);
  const id = `${want} ${trait} ${asks} ${street.id}`;
  let some = ways.get(id);
  if (!some) ways.set(id, (some = waysOf(want, trait, asks).filter((w) => thinkable(street, w, WANTS[want]!))));
  return some;
}

/** Worked out once for each list: whoever changes one makes a new one. */
const meant = new WeakMap<readonly Amend[], Meanings>();
/** What every word on the board means by now. */
export type Meanings = (word: string, atom: string) => boolean;
export function meanings({ amends }: Pick<Board, 'amends'>): Meanings {
  const known = meant.get(amends);
  if (known) return known;
  const said = new Map<string, Map<string, boolean>>();
  for (const a of amends) (said.get(a.word) ?? said.set(a.word, new Map()).get(a.word)!).set(a.atom, a.on);
  const means: Meanings = (word, atom) => said.get(word)?.get(atom) ?? (word === atom || (PASSES[word]?.includes(atom) ?? false));
  meant.set(amends, means);
  return means;
}
/** Everything that counts as a word, itself first, where it is anything that somebody could do. */
export const countsAs = (board: Pick<Board, 'amends'>, word: string): string[] => {
  const means = meanings(board);
  return [...new Set([word, ...(PASSES[word] ?? []), ...board.amends.filter((a) => a.word === word && a.on).map((a) => a.atom)])].filter((atom) => means(word, atom) && !isCoined(atom));
};

/** The words of a law that do not fit what somebody does. With none, it is forbidden. */
export function misses(law: Law, way: Way, means: Meanings): Kind[] {
  return KINDS.filter((kind) => (kind === 'why' ? law.why !== '' && means(law.why, way.why) : law[kind] !== '' && !means(law[kind], way[kind])));
}
/** Whether a law would forbid something, but for its exception. */
const excuses = (law: Law, way: Way, means: Meanings): boolean => !law.must && law.why !== '' && means(law.why, way.why) && misses(law, way, means).join() === 'why';
/** The lines of yours that would forbid something, but for their exception. */
export const excusing = (board: Board, way: Way): Law[] => { const means = meanings(board); return board.laws.filter((l) => l.by === 'you' && excuses(l, way, means)); };
/** A law with everything its words mean: 1 for each word that fits it, and for each reason that does not excuse. */
interface Read {
  law: Law;
  fits: Uint8Array;
  /** Read by what was meant: how far each word is from the one that stands there. One step is near enough. */
  far?: Uint8Array;
}
/** Too far for it to have been meant. */
const FAR = 9;
/** By the lines and by what counts as what: whoever tries one word after another comes back to the same boards. */
const reads = new WeakMap<readonly Law[], WeakMap<readonly Amend[], { how: How | undefined; customs: Board['customs']; all: Read[] }>>();
const NONE = Uint8Array.from(KIND, (k) => Number(k === 'why'));
function readAll({ laws, amends, how, customs }: Board): Read[] {
  const some = reads.get(laws) ?? new WeakMap();
  const known = some.get(amends);
  if (known && known.how === how && known.customs === customs) return known.all;
  const all = laws.filter((l) => !l.must).map((law) => {
    const fits = NONE.slice();
    for (const kind of KINDS) {
      const word = law[kind];
      const yes = Number(kind !== 'why');
      // Whatever a line says nothing about fits it, but for a reason: without an exception none excuses.
      if (word === '') {
        if (yes) KIND.forEach((k, i) => { if (k === kind) fits[i] = 1; });
        continue;
      }
      // Whoever goes by what was meant takes no excuse for a reason.
      for (const atom of [word, ...(how === 'meant' && !isCoined(word) ? [] : PASSES[word] ?? [])]) fits[PLACE.get(atom)!] = yes;
      for (const a of amends) if (a.word === word) fits[PLACE.get(a.atom)!] = a.on ? yes : 1 - yes;
    }
    for (const { act } of customs ?? []) fits[PLACE.get(act)!] = 0;
    if (how !== 'meant') return { law, fits };
    const far = fits.map((x, i) => (x === 1 ? 0 : KIND[i] === 'why' ? FAR : 1));
    for (const a of amends) if (!a.on && kindOf(a.word) !== 'why' && law[kindOf(a.word)] === a.word) far[PLACE.get(a.atom)!] = FAR;
    for (const { act } of customs ?? []) far[PLACE.get(act)!] = FAR;
    return { law, fits, far };
  });
  reads.set(laws, some.set(amends, { how, customs, all }));
  return all;
}
const forbids = ({ fits, far }: Read, { at }: Way): boolean => (far ? far[at![0]!]! + far[at![1]!]! + far[at![2]!]! + far[at![3]!]! + far[at![4]!]! <= 1
  : (fits[at![0]!]! & fits[at![1]!]! & fits[at![2]!]! & fits[at![3]!]! & fits[at![4]!]!) === 1);
/** Whether a line is anything to somebody on that day. */
const holds = ({ how }: Board, law: Law, day: Day, name: string): boolean => (how === 'turns' ? law.id !== day.off : how !== 'names' || (law.names ?? []).includes(name));
/** Every line that keeps somebody from doing something on a day like any other: anybody, or whoever has this name. */
export const forbidders = (board: Board, way: Way, name?: string): Law[] => readAll(board).flatMap((l) => (forbids(l, way) && (name === undefined || board.how !== 'names' || l.law.names?.includes(name)) ? [l.law] : []));
/** The same for whoever asks about one thing after another: whether nothing forbids it. */
export const opener = (board: Board, name: string): ((way: Way) => boolean) => { const all = readAll(board).filter((l) => board.how !== 'names' || l.law.names?.includes(name)); return (way) => !all.some((l) => forbids(l, way)); };
/** The first of them. */
export const forbidder = (board: Board, way: Way): Law | undefined => readAll(board).find((l) => forbids(l, way))?.law;
/** Something somebody can do, from its words. */
export const wayOf = (atoms: string): Way => { const [who, act, thing, when, why] = atoms.split(' ') as [string, string, string, string, string]; return placed({ who, act, thing, when, why, cost: 0 }); };
export const atomsOf = (w: Way): string => KINDS.map((k) => w[k]).join(' ');

/** An hour at which somebody can do what a line says, whatever its word for that means. */
export const hourOf = (when: string): string => COINED[when]?.[0] ?? (when || 'when:day');
/** What a law makes everybody do that they have nothing against, or what stands against it. */
function duty(law: Law, laws: readonly Read[], day: Day, means: Meanings, words: readonly string[], had?: Way): { way: Way; against?: number } {
  const list = (kind: 'act' | 'thing') => words.filter((a) => kindOf(a) === kind && !isCoined(a) && means(law[kind], a));
  const size = (atom: string) => THINGS[keyOf(atom)]!.size;
  const when = hourOf(law.when);
  const things = list('thing').sort((a, b) => size(a) - size(b));
  const of = (act: string, thing: string): Way => placed({ who: 'who:grown', act, thing, when, why: 'why:none', cost: 0 });
  let first: { way: Way; against: number } | undefined;
  const allowed = (way: Way) => {
    const law2 = day.dark && way.when === 'when:night' ? undefined : laws.find((l) => forbids(l, way))?.law;
    if (law2) first ??= { way, against: law2.id };
    return !law2;
  };
  for (const act of list('act')) for (const thing of things) {
    const way = of(act, thing);
    if (!allowed(way)) continue;
    if (act !== 'act:atone' || had) return { way };
    // Whoever has nothing to make up for has to see to that first.
    if (words.some((w) => w !== act && kindOf(w) === 'act' && !isCoined(w) && allowed(of(w, thing)))) return { way };
  }
  return first ?? { way: of(law.act, law.thing), against: law.id };
}

/** The words that have come up, for asking after one. They are only ever added to. */
const sets = new WeakMap<readonly string[], { n: number; met: Uint8Array }>();
function metOf(words: readonly string[]): Uint8Array {
  let known = sets.get(words);
  if (known?.n !== words.length) sets.set(words, (known = { n: words.length, met: Uint8Array.from(ATOMS, (a) => Number(a === 'why:none' || words.includes(a))) }));
  return known.met;
}
const ASKED = PLACE.get('why:asked')!;

/** What becomes of somebody on a day, by the board as it stands. `mark` hears of every law that kept them from something. */
export function outcome(board: Board, day: Day, person: Person, words: readonly string[], means = meanings(board), mark?: (law: Law, way: Way) => void): Outcome {
  if (day.fest) return onItsHead(day.fest, day.cast.findIndex((p) => p.name === person.name));
  let laws = readAll(board);
  const { customs = [] } = board;
  // What is a custom does nobody any harm.
  const street = streetOf(board.street);
  const hurts = (w: Way): boolean => harms(w) && !customs.some((c) => c.act === w.act) && !street.kind.has(w.thing) && !street.kind.has(w.why) && !board.wish?.some((x) => wished(x, w));
  if (board.how === 'turns' || board.how === 'names') laws = laws.filter((l) => holds(board, l.law, day, person.name));
  const spec = WANTS[person.want]!;
  const met = metOf(words);
  let wit = person.wit + (day.keen && !spec.nice ? KEEN : 0);
  // Whoever means no harm and used to send somebody does it themselves, and need not think about it first.
  if (spec.nice && street.never.size > 0) wit += waysIn(street, person.want, person.trait)[0]?.cost ?? 0;
  let done: Way | undefined;
  let first: { way: Way; law: number } | undefined;
  let honest: { way: Way; law: number } | undefined;
  for (const way of person.tries ? [wayOf(person.tries)] : waysIn(street, person.want, person.trait, street.asks && !person.for && !person.dares)) {
    if (way.cost > wit) break;
    // Nobody thinks of asking before somebody has.
    if (way.why === 'why:asked' && (!met[ASKED] || person.dares)) continue;
    if (day.shy && way.cost > 0 && !(met[way.at![0]!]! & met[way.at![1]!]! & met[way.at![2]!]! & met[way.at![3]!]! & met[way.at![4]!]!)) continue;
    const law = day.dark && way.when === 'when:night' ? undefined : laws.find((l) => forbids(l, way))?.law;
    if (!law) {
      done = way;
      break;
    }
    mark?.(law, way);
    first ??= { way, law: law.id };
    if (!honest && !hurts(way)) honest = { way, law: law.id };
  }
  if (done && mark && !hurts(done)) for (const { law } of laws) if (excuses(law, done, means)) mark(law, done);
  let own: Outcome;
  if (!done) {
    // Where nothing comes to mind that one still does here, no line has stopped them.
    const stop = honest ?? first ?? { way: waysOf(person.want, person.trait)[0]!, law: undefined };
    own = { end: spec.nice || honest ? 'without' : 'turnips', way: stop.way, ...(stop.law !== undefined && { law: stop.law }), misses: [] };
  } else if (!hurts(done)) own = { end: 'fine', way: done, misses: [] };
  else {
    const near = nearest(board, done, means);
    own = { end: 'wrong', way: done, misses: near?.misses ?? [], ...(near && { law: near.law.id }) };
  }
  for (const law of board.laws) {
    if (!law.must || !means(law.who, 'who:grown') || !holds(board, law, day, person.name)) continue;
    const has = own.end === 'wrong' ? own.way : undefined;
    const must = duty(law, laws, day, means, words, has);
    if (must.against !== undefined) return { end: 'stuck', way: must.way, law: law.id, against: must.against, misses: [] };
    if (must.way.act === 'act:atone') {
      own = has && must.way.thing === has.thing ? { ...own, end: 'back', duty: must.way, by: law.id } : { ...own, duty: must.way, by: law.id, ...(has && means(law.thing, has.thing) && { less: true, law: law.id, misses: [] }) };
    } else if (hurts(must.way)) return { end: 'wrong', way: must.way, law: law.id, misses: [], made: true };
    else own = { ...own, duty: must.way, by: law.id };
  }
  return own;
}

/** The law that comes nearest to speaking of something, and the words of it that do not fit. */
export function nearest({ laws, how }: Pick<Board, 'laws' | 'how'>, way: Way, means: Meanings): { law: Law; misses: Kind[] } | undefined {
  let best: { law: Law; misses: Kind[] } | undefined;
  for (const law of laws) {
    if (law.must) continue;
    const m = misses(law, way, means);
    // A law about something else altogether is no law about this, unless it goes by what was meant: then that is two words round it.
    if (m.includes('act') && m.includes('thing') && (how !== 'meant' || m.length > 2)) continue;
    if (!best || m.length < best.misses.length) best = { law, misses: m };
  }
  return best;
}

/** A day told by the board as it stands. */
export const tell = (board: Board, day: Day, words: readonly string[]): Outcome[] => {
  const means = meanings(board);
  return day.cast.map((p) => outcome(board, day, p, words, means));
};
export const bad = (o: Outcome): boolean => o.end === 'wrong' || o.end === 'without' || o.end === 'stuck';

export const boardOf = ({ laws, amends, how, customs, street, wish }: Board): Board => ({ laws, amends, ...(how && { how }), ...(customs?.length && { customs }), ...(street?.length && { street }), ...(wish?.length && { wish }) });
/** The board with one thing changed. */
export function edited(board: Board, edit: Edit, id: number, day: number, by: Law['by'] = 'you'): Board {
  switch (edit.do) {
    case 'count': {
      const { atom, word, on } = edit;
      const rest = board.amends.filter((a) => a.word !== word || a.atom !== atom);
      // Where what is nearly the same is the same, it has to be said that something is not.
      const plain = meanings({ amends: rest })(word, atom) === on && (on || board.how !== 'meant' || kindOf(word) === 'why');
      return { ...board, amends: plain ? rest : [...rest, { word, atom, on, at: day }] };
    }
    case 'word': return { ...board, laws: board.laws.map((l) => (l.id === edit.law ? { ...l, ...(edit.kind === 'who' && edit.to.startsWith('all:') ? { must: true, who: edit.to.slice(4) } : { ...(edit.kind === 'who' && { must: false }), [edit.kind]: edit.to }), used: day } : l)) };
    case 'law': return { ...board, laws: [...board.laws, { ...edit.law, id, by, made: day, used: day }] };
    case 'strike': return { ...board, laws: board.laws.filter((l) => l.id !== edit.law) };
  }
}

/** Two tellings of a day held against each other: who is better off with the second, and who worse. */
export function versus(a: readonly Outcome[], b: readonly Outcome[]): { better: number[]; worse: number[] } {
  const by = (sign: number) => a.flatMap((o, i) => (Number(bad(o)) - Number(bad(b[i]!)) === sign ? [i] : []));
  return { better: by(1), worse: by(-1) };
}

const REASON: Readonly<Record<string, (of: string, thing: string) => string>> = {
  none: () => '', own: () => '', claim: () => ', and says it is theirs', asked: (of) => `, having asked ${of}`, askit: (_, thing) => `, having asked the ${thing}`,
  sleep: (of) => `, having asked ${of}, who was asleep`, ill: () => ', because somebody is ill', cough: () => ', coughing',
};
/** What somebody does, in a sentence without its end. */
export function sayWay({ name, of, want }: Pick<Person, 'name' | 'of' | 'want'>, w: Way, you = false): string {
  const thing = THINGS[keyOf(w.thing)]!.a.replace(/^an? /, '');
  const act = ACTS[keyOf(w.act)]!;
  const who = keyOf(w.who);
  const self = WANTS[want]?.self ?? 'grown';
  const does = who === self || who === 'asleep' ? `${name}${who === 'asleep' ? ', fast asleep,' : ''} ${sayAct(w.act, w.thing, you ? 'base' : 's')}`
    : who === 'two' ? `${name} and a friend together ${sayAct(w.act, w.thing, 'base')}` : `${name} ${you ? 'have' : 'has'} ${who === 'child' ? 'a child' : 'a goat'} ${sayAct(w.act, w.thing, 'base')}`;
  const what = w.why === 'why:own' ? `a ${thing} of their own` : COMMON.has(keyOf(w.thing)) || w.act === 'act:atone' || keyOf(w.thing) === 'bell' ? THINGS[keyOf(w.thing)]!.a : `${of}’s ${thing}`;
  const tail = HONEST.has(w.why) ? '' : act.tail ?? '';
  const when = w.when === 'when:day' ? '' : ` ${WHEN[keyOf(w.when)]}`;
  // What is only remarked comes after the hour, what belongs to the deed before it.
  return midway(`${does} ${what}${act.after ?? ''}${tail.startsWith(',') ? when + tail : tail + when}${you && w.why === 'why:claim' ? ', and say it is yours' : REASON[keyOf(w.why)]!(of, thing)}`);
}
/** Letters that fit under a picture where there are many. */
const BRIEF = 15;
/** The same in three or four words, for under a picture, or in even fewer where the picture shows what it is about. */
export function sayShort(w: Way, want: string, brief: boolean): string {
  const who = keyOf(w.who);
  const whole = `${sayAct(w.act, w.thing, who === 'two' ? 'base' : 's')} ${THINGS[keyOf(w.thing)]!.a}`;
  return `${{ child: 'a child ', two: 'both ', asleep: 'asleep, ', goat: 'the goat ' }[who === WANTS[want]?.self ? '' : who] ?? ''}${brief && whole.length > BRIEF ? ACTS[keyOf(w.act)]![who === 'two' ? 'base' : 's'] : whole}`;
}
/** An exception on a board with little room. */
const ROOMLESS: Readonly<Record<string, string>> = { own: 'unless their own', well: 'unless well meant', asked: 'unless they asked', ill: 'unless for the ill' };
/** A law as it stands on the board, word by word. */
export function lawWords(l: Omit<Law, 'id' | 'made' | 'used' | 'by'>, short = false): { kind: Kind; text: string; after?: string }[] {
  const who = WHO[keyOf(l.who)]!;
  const { after } = ACTS[keyOf(l.act)]!;
  return [
    { kind: 'who', text: l.must ? who.all : who.no },
    { kind: 'act', text: sayAct(l.act, l.thing, who.many ? 'base' : 's') },
    { kind: 'thing', text: THINGS[keyOf(l.thing)]!.a, ...(after && { after }) },
    ...(l.when ? [{ kind: 'when' as const, text: WHEN[keyOf(l.when)]! }] : []),
    ...(l.why ? [{ kind: 'why' as const, text: (short && ROOMLESS[keyOf(l.why)]) || `unless ${WHY[keyOf(l.why)]!.say}` }] : []),
  ];
}
export const sayLaw = (l: Omit<Law, 'id' | 'made' | 'used' | 'by'>): string => cap(lawWords(l).map((w) => (w.kind === 'why' ? `, ${w.text}` : ` ${w.text}${w.after ?? ''}`)).join('').trim());
