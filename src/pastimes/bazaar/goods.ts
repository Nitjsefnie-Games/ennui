/** What can lie on the table, what it is good for, and what comes of giving it to somebody. */

export const QUALITIES = ['bright', 'old', 'food', 'soft', 'warm', 'loud', 'sharp', 'sweet', 'holds', 'alive'] as const;
export type Quality = (typeof QUALITIES)[number];

export const QUALITY_SAY: Record<Quality, string> = {
  bright: 'something bright', old: 'something old', food: 'something to eat', soft: 'something soft', warm: 'something warm',
  loud: 'something loud', sharp: 'something sharp', sweet: 'something sweet', holds: 'something that holds things', alive: 'something alive',
};
export const QUALITY_IS: Record<Quality, string> = {
  bright: 'bright', old: 'old', food: 'to eat', soft: 'soft', warm: 'warm', loud: 'loud', sharp: 'sharp', sweet: 'sweet',
  holds: 'holds things', alive: 'alive',
};

interface Good {
  /** With its article. */
  say: string;
  /** More than one of them. */
  many: string;
  is: readonly Quality[];
  /** What whoever got it brings when they come back, and what they want by then. */
  then?: readonly [Kind, Want];
}
export type Kind =
  | 'button' | 'thread' | 'needle' | 'wool' | 'grain' | 'candle' | 'hen' | 'egg' | 'fish' | 'bell' | 'flowers' | 'mirror'
  | 'drum' | 'knife' | 'boot' | 'jar' | 'honey' | 'bread' | 'cake' | 'ring' | 'goose' | 'lock' | 'secret' | 'letter' | 'coat'
  | 'blanket' | 'cat' | 'milk' | 'cheese' | 'cow' | 'shell' | 'coin' | 'goat' | 'mud' | 'smell';
/** A quality, one kind of thing, or `any` from somebody who owes a favour. */
export type Want = Quality | Kind | 'any';

export const GOODS: Record<Kind, Good> = {
  button: { say: 'a button', many: 'buttons', is: ['bright', 'old'], then: ['thread', 'soft'] },
  thread: { say: 'thread', many: 'spools of thread', is: ['soft', 'holds'], then: ['needle', 'food'] },
  needle: { say: 'a needle', many: 'needles', is: ['sharp', 'bright'], then: ['coat', 'button'] },
  wool: { say: 'wool', many: 'balls of wool', is: ['warm', 'soft'], then: ['blanket', 'sharp'] },
  grain: { say: 'grain', many: 'sacks of grain', is: ['food'], then: ['bread', 'sweet'] },
  candle: { say: 'a candle', many: 'candles', is: ['bright', 'warm'], then: ['letter', 'sweet'] },
  hen: { say: 'a hen', many: 'hens', is: ['alive', 'loud', 'food'], then: ['egg', 'holds'] },
  egg: { say: 'an egg', many: 'eggs', is: ['food'], then: ['cake', 'bright'] },
  fish: { say: 'a fish', many: 'fish', is: ['food'], then: ['cat', 'soft'] },
  bell: { say: 'a bell', many: 'bells', is: ['loud', 'bright', 'old'], then: ['wool', 'food'] },
  flowers: { say: 'flowers', many: 'bunches of flowers', is: ['soft', 'sweet', 'bright'], then: ['honey', 'holds'] },
  mirror: { say: 'a mirror', many: 'mirrors', is: ['bright', 'old'], then: ['flowers', 'loud'] },
  drum: { say: 'a drum', many: 'drums', is: ['loud', 'holds'], then: ['cake', 'soft'] },
  knife: { say: 'a knife', many: 'knives', is: ['sharp', 'bright'], then: ['boot', 'holds'] },
  boot: { say: 'a left boot', many: 'left boots', is: ['old', 'warm', 'holds'], then: ['fish', 'warm'] },
  jar: { say: 'an empty jar', many: 'empty jars', is: ['holds', 'bright'], then: ['honey', 'food'] },
  honey: { say: 'honey', many: 'jars of honey', is: ['sweet', 'food'], then: ['jar', 'food'] },
  bread: { say: 'bread', many: 'loaves', is: ['food', 'soft', 'warm'], then: ['hen', 'food'] },
  cake: { say: 'a cake', many: 'cakes', is: ['sweet', 'food', 'soft'], then: ['ring', 'loud'] },
  ring: { say: 'a ring', many: 'rings', is: ['bright', 'old'], then: ['goose', 'soft'] },
  goose: { say: 'a goose', many: 'geese', is: ['alive', 'loud', 'warm'], then: ['lock', 'sharp'] },
  lock: { say: 'a lock', many: 'locks', is: ['holds', 'old'], then: ['secret', 'loud'] },
  secret: { say: 'a secret', many: 'secrets', is: ['sharp', 'old'], then: ['knife', 'sweet'] },
  letter: { say: 'a letter', many: 'letters', is: ['old', 'sweet'], then: ['flowers', 'bright'] },
  coat: { say: 'a coat', many: 'coats', is: ['warm', 'holds'], then: ['secret', 'soft'] },
  blanket: { say: 'a blanket', many: 'blankets', is: ['warm', 'soft', 'holds'], then: ['egg', 'loud'] },
  cat: { say: 'a cat', many: 'cats', is: ['alive', 'warm', 'soft'], then: ['cat', 'food'] },
  milk: { say: 'milk', many: 'pails of milk', is: ['food', 'soft'], then: ['cheese', 'sharp'] },
  cheese: { say: 'cheese', many: 'cheeses', is: ['food', 'old', 'sharp'], then: ['bell', 'warm'] },
  cow: { say: 'a cow', many: 'cows', is: ['alive', 'warm', 'loud', 'food'], then: ['drum', 'soft'] },
  shell: { say: 'a shell', many: 'shells', is: ['loud', 'bright', 'old'], then: ['fish', 'warm'] },
  coin: { say: 'a coin', many: 'coins', is: ['bright'], then: ['button', 'food'] },
  goat: { say: 'the goat', many: 'goats', is: [], then: ['goat', 'any'] },
  mud: { say: 'a jar of muddy water', many: 'jars of muddy water', is: [] },
  smell: { say: 'what was a fish', many: 'fish gone bad', is: [] },
};
export const KINDS = Object.keys(GOODS) as Kind[];
/** What each thing had come of, where something else leads to it. */
const FROM = new Map(KINDS.toReversed().flatMap((k): [Kind, Kind][] => { const then = GOODS[k].then; return then && then[0] !== k ? [[then[0], k]] : []; }));
/** What whoever is given this comes back with, and what they want by then: a step further on under a ladder, a step back under a clock, and what it says over the table where it says so. Nobody wants what they carry. */
export function comesOf(kind: Kind, lot?: string, signs: readonly string[] = []): readonly [Kind, Want] | undefined {
  const { then } = GOODS[kind];
  const path = signs.find((x) => x.startsWith(`becomes-${kind}-`))?.split('-') as Kind[] | undefined;
  if (path) return leading(path.at(-1)!, [GOODS[path.at(-2)!].then?.[1]]);
  const back = !then || kind === 'goat' ? undefined : lot === 'ladder' ? GOODS[then[0]].then?.[0] : lot === 'clock' ? FROM.get(kind) : undefined;
  if (!then || !back || back === then[0]) return then;
  return leading(back, [then[1], GOODS[back].then?.[1]]);
}
const leading = (back: Kind, wants: readonly (Want | undefined)[]): readonly [Kind, Want] => [back, [...wants, ...QUALITIES].find((w) => w !== undefined && w !== back && !GOODS[back].is.includes(w as Quality))!];

export const ROADS = ['village', 'hills', 'sea', 'town'] as const;
export type Road = (typeof ROADS)[number];
export const ROAD_SAY: Record<Road, string> = { village: 'the village', hills: 'the hills', sea: 'the sea', town: 'the town' };
/** What people carry who come that way for the first time. */
export const CARRIED: Record<Road, readonly Kind[]> = {
  village: ['egg', 'grain', 'candle', 'thread', 'needle', 'egg', 'hen'],
  hills: ['wool', 'hen', 'bell', 'milk', 'wool', 'flowers'],
  sea: ['fish', 'jar', 'shell', 'fish', 'boot', 'jar'],
  town: ['mirror', 'knife', 'drum', 'needle', 'lock', 'button'],
};
export const NAMES: Record<Road, readonly string[]> = {
  // Only for when the village has hardly anybody left, so none of these is anybody's name there.
  village: ['Wilkin', 'Betony', 'Hew', 'Marjory', 'Cuddy', 'Sabina', 'Piers', 'Etta', 'Rafe', 'Joan'],
  hills: ['Old Berrin', 'Asa of the Goats', 'Hilde Two-Coats', 'Torv', 'Runa', 'Little Skarn', 'Gudrun', 'Ferrick', 'Ma Thistle', 'Brock'],
  sea: ['Captain Lull', 'Nerys', 'Wet Tom', 'Coralie', 'Ebb', 'Mother Kelp', 'Finnegan', 'Pilchard', 'Sal', 'Marisol'],
  town: ['Mr Pym', 'Widow Auster', 'Lucasta', 'Quillon, Notary', 'Dr Vole', 'Miss Inch', 'Ambrose', 'Quillon, Notary too', 'Perpetua', 'Mr Pym’s brother'],
};

/** One or two things in a sentence. */
export const sayBoth = (all: readonly Kind[]): string => (all.length > 1 && all[0] === all[1] ? `two ${GOODS[all[0]!].many}` : all.map((k) => GOODS[k].say).join(' and '));
export const sayWant = (w: Want): string => (w === 'any' ? 'anything at all' : w in QUALITY_SAY ? QUALITY_SAY[w as Quality] : GOODS[w as Kind].say);

/** Those who sit down opposite and do not leave until they have everything they came for. */
export interface Errand {
  wants: readonly Want[];
  pays: readonly Kind[];
  /** What everybody comes for a while after, because of it. */
  after?: Want;
  /** How well the road must speak of you before they come. */
  word?: number;
}
export const STORY = {
  cow: { wants: ['ring'], pays: ['cow'] },
  home: { wants: ['blanket', 'holds'], pays: [] },
  voice: { wants: ['sweet'], pays: [] },
  book: { wants: ['letter', 'sharp'], pays: [] },
  post: { wants: ['sharp', 'old', 'holds'], pays: [] },
  jar1: { wants: ['mud'], pays: ['goose', 'ring'] },
  jar2: { wants: ['mud', 'jar'], pays: ['honey', 'coat'] },
  jar3: { wants: ['mud', 'mud'], pays: [] },
} as const satisfies Record<string, Errand>;
export const ORDERS: Readonly<Record<string, Errand>> = {
  apology: { wants: ['flowers', 'sweet'], pays: ['wool', 'cake'], after: 'flowers' },
  voyage: { wants: ['warm', 'food', 'holds'], pays: ['shell', 'jar'], after: 'warm' },
  ghost: { wants: ['warm', 'loud'], pays: ['secret', 'ring'], after: 'bright' },
  birth: { wants: ['blanket', 'sweet', 'loud'], pays: ['milk', 'hen'], after: 'alive' },
  siege: { wants: ['lock', 'food', 'sharp'], pays: ['bell', 'drum'], after: 'lock' },
  duel: { wants: ['sharp', 'sharp', 'flowers'], pays: ['boot', 'boot'], after: 'boot' },
  play: { wants: ['drum', 'old', 'coat'], pays: ['mirror', 'letter'], after: 'loud' },
  funeral: { wants: ['flowers', 'candle', 'soft'], pays: ['coat', 'boot'], after: 'old' },
  wedding: { wants: ['goose', 'sweet', 'bright'], pays: ['ring', 'honey'], after: 'sharp', word: 450 },
  king: { wants: ['ring', 'coat', 'goose', 'sweet'], pays: ['cow', 'bell'], after: 'bright', word: 600 },
};
export const errand = (key: string): Errand => (STORY as Record<string, Errand>)[key] ?? ORDERS[key]!;
