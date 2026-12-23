import type { Args, Ctx, DeedSpec, Lack, Memory as Keepsake, Option, Part, Pastime, Spent, TaleData, Value } from '../../core/types.ts';
import { asking, bucketDeeds, bucketSense, bucketTales, gaveWay, goes, matter, matters, noBucket, over, quarrelled, setBy, sideOf, WARNED, type Bucket } from './bucket.ts';

/** A day is twenty seconds, and six times that once folded and not looked at, or when nobody has been here for an hour. */
export const DAY = 20;
export const SLOW = 6;
const HOUR = 3600;
/** A night, and somebody who sleeps late: for so long nothing is lost that was there. */
const NIGHT = 12 * HOUR;
/** Seconds without anybody there after which nobody shows anything new: they keep it until there is somebody to show. */
const ALONE = 30;
/** Seconds since a hand last did something. What the whole village has been leading up to wants more than a face. */
const LOOKING = 40;
/** Days a choice is left to a hand before it is made without one. */
const CHOOSING = 8;
/** Days the story goes on with nobody there. Enough for something to come of it, and not for the end to. */
const UNSEEN = 12;
export const YEAR = 24;
export const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** Years of being told the same thing by the same card before there is a song about it, and before they see it coming. A night is sixteen years. */
const SUNG = 9;
const WISE = 24;
/** What they do then, of every ten things they did before. Whoever a hand has put somewhere is not bored. */
const SLACK = 5;
const GROWN = 4;
/** Nobody is born to more days than this. */
const OLDEST = 35;
const MOST = 20;
const FULL = 900;

export const TRAITS = [
  'looks', 'thrifty', 'counts', 'afraid', 'hungry', 'gentle', 'sings', 'why', 'tells', 'restless', 'stubborn', 'goat',
] as const;
export type Trait = (typeof TRAITS)[number];
export const PLACES = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge'] as const;
export type Place = (typeof PLACES)[number];
export type Craft = 'candles' | 'watching' | 'calendar' | 'feasts' | 'graves' | 'lullaby' | 'letters' | 'faith' | 'road';
/** What comes of two crafts in one place. Unlike a craft it is never lost: everybody does it and nobody knows why. */
export type Custom = 'lantern' | 'wake' | 'reckoning' | 'verses' | 'procession' | 'post';

export interface Person {
  id: number;
  name: string;
  /** Days. */
  born: number;
  till: number;
  trait: Trait;
  at: Place | '';
  since: number;
  parents: number[];
  love: number;
  hate: number;
  /** One bit for each craft, by its place in `FINDINGS`. */
  knows: number;
  /** Days spent learning what is known where they stand. */
  lesson: number;
  wish: Place;
  /** The day they are well again: from a blow, or from the cough. */
  hurt: number;
  ill: number;
  /** The last day they had the cough. Nobody has it twice in a season. */
  had: number;
  /** How often what they asked for was let pass. The third time they sit down. */
  asked: number;
  sulks: boolean;
  moved: number;
  /** Put where they are by a hand, and moved by nothing since. A habit that wants just anybody takes somebody else first. */
  kept: boolean;
  /** The day until which habits leave them where a hand has put them, or 0. */
  held: number;
  /** Where they stood before they went to the Edge. */
  left?: Place | '';
  /** It was a hand that sent them there, and is waiting to hear what came of it. */
  sent?: true;
  /** Of how many of the dead they have been told, all of it. */
  heard?: number;
}

/** What is left of somebody. Of those who died before anybody asked about them there is only the name. */
export interface Dead {
  id: number;
  name: string;
  at: Place | '';
  trait?: Trait;
  /** How many days they had. */
  days?: number;
  love?: number;
  hate?: number;
  /** The last day on which they were told about. */
  told?: number;
  /** What they knew, of somebody who had your word. */
  knows?: number;
}

/** What the one who comes back keeps from one life to the next. */
interface Memory {
  lives: number;
  granted: number;
  from: Place | '';
  to: Place | '';
  snow: boolean;
  moves: number;
  /** The day the next return is due, or 0 while alive. */
  due: number;
  asking: boolean;
  /** Which of their lives was last nodded to, and how many were. */
  nod: number;
  nods: number;
}

export interface Hamlet {
  day: number;
  /** Days of the story. It stands still while something waits to be shown, and when it has gone on alone for long enough. */
  story: number;
  /** The day of the story on which somebody was last here. */
  seen: number;
  /** What is waiting until a hand is here: a craft, a custom or somebody at the edge of the light. */
  waits: string;
  /** Who has it to show, or 0. They do not die before they have. */
  holder: number;
  customs: Custom[];
  /** How many things have been left on the post at the Edge. */
  left: number;
  /** The day of the story on which something new was last shown. */
  news: number;
  /** The odd days this village has had. */
  odd: string[];
  /** The odd day a hand may still decide about, until which day, where it is and who it is about. */
  choice: string;
  until: number;
  spot: Place;
  about: number;
  /** Two who are one, as far as anybody can tell. */
  pair: number[];
  /** Whether something is on the post at the Edge, to be had for something else. */
  thing: boolean;
  /** What was last left for it, and how many times running. */
  gave: string;
  same: number;
  /** When a hand last did something here. */
  hand: number;
  /** Beats let pass since the last day, while days are long. */
  idle: number;
  next: number;
  people: Person[];
  /** The last few, newest first. */
  dead: Dead[];
  /** Who has asked about which of the dead, or 0, on which day, and whether anybody ever has. */
  asks: { who: number; of: number; day: number; ever: boolean };
  /**
   * Somebody who has asked for your word that they will be told about, or who had it (`given`), alive or dead, or 0. `till` is the day until which they wait to
   * hear, then the one by which it is to be kept, and with nobody the one from which on somebody may ask again.
   */
  word: { who: number; given: boolean; till: number };
  bucket: Bucket;
  deaths: number;
  grain: number;
  fuel: number;
  soil: number;
  tired: boolean;
  open: Place[];
  /** The day each craft was found. */
  found: Partial<Record<Craft, number>>;
  lost: Craft[];
  /** Days in a row that someone fit to find it has stood in the right place. */
  brewing: Partial<Record<Craft | Custom, number>>;
  lastFind: number;
  short: { grain: boolean; fuel: boolean };
  dark: number;
  holy: Place | '';
  /** The day the next cough comes. */
  cough: number;
  soul: string;
  memory: Memory;
  /** How often each card, as `who|to`, has put somebody somewhere this year. */
  uses: Record<string, number>;
  /** The card that moved most of them, for how many years running, and whether that has been said. */
  rule: string;
  years: number;
  /** Where a stone by the doors says that everybody is to go, as a habit would say it: the words of another life. */
  written: string;
  /** How far anybody has got towards the other light: how many things are known to stop them, or `POST`. */
  way: number;
  /** How many of those a hand had placed have been spoken of when they died. */
  missed: number;
  /** How many there were when somebody was last here. */
  were: number;
  /** Until which day the last to know something puts off dying, after a night. */
  grace: number;
  /** When the last day began. */
  dawn: number;
  /** What befell people on one day: whom a habit has put where, and who has died. */
  /** Of whoever a hand had put somewhere `place` is where, as long as it is still to be said whether anybody has taken it. */
  just: { day: number; moved: { who: string; to: Place }[]; died: { who: string; at: string; place?: Place }[] };
  /** The last of what befell somebody whom a hand had put somewhere or sent, or who has your word, the oldest first. The narrator goes on to the next thing, and this can be read again. */
  yours: Heard[];
}
/** Something that was told, and when. An `errand` is what a hand has waited for, and stays longest. */
export interface Heard {
  at: number;
  kind: string;
  d: TaleData;
  errand?: true;
}

interface Finding {
  craft: Craft;
  bit: number;
  trait: Trait;
  at: readonly Place[];
  /** Not before this day. */
  day: number;
  opens?: Place;
  /** Where it is taught best. */
  taught: Place;
}
/** Who has to stand where. In the order a first village needs them. */
export const FINDINGS: readonly Finding[] = [
  { craft: 'candles', bit: 1, trait: 'thrifty', at: ['wood'], day: 7, opens: 'chandlery', taught: 'chandlery' },
  { craft: 'watching', bit: 2, trait: 'afraid', at: ['wood', 'field'], day: 18, opens: 'watch', taught: 'watch' },
  { craft: 'calendar', bit: 4, trait: 'counts', at: ['field'], day: 26, taught: 'field' },
  { craft: 'graves', bit: 16, trait: 'gentle', at: ['field', 'wood'], day: 34, opens: 'hill', taught: 'hill' },
  { craft: 'feasts', bit: 8, trait: 'hungry', at: ['field'], day: 42, taught: 'field' },
  { craft: 'lullaby', bit: 32, trait: 'sings', at: ['watch'], day: 52, taught: 'watch' },
  { craft: 'letters', bit: 64, trait: 'why', at: ['chandlery', 'watch'], day: 62, opens: 'school', taught: 'school' },
  { craft: 'faith', bit: 128, trait: 'tells', at: ['hill', 'watch'], day: 78, opens: 'shrine', taught: 'shrine' },
  { craft: 'road', bit: 256, trait: 'restless', at: ['wood'], day: 96, taught: 'wood' },
];
export const CUSTOMS: readonly { custom: Custom; of: readonly [Craft, Craft]; day: number }[] = [
  { custom: 'lantern', of: ['candles', 'watching'], day: 30 },
  { custom: 'wake', of: ['feasts', 'graves'], day: 48 },
  { custom: 'reckoning', of: ['calendar', 'graves'], day: 56 },
  { custom: 'verses', of: ['lullaby', 'letters'], day: 70 },
  { custom: 'procession', of: ['calendar', 'faith'], day: 86 },
  { custom: 'post', of: ['letters', 'road'], day: 90 },
];
/** What stops whoever goes to look at the other light, the nearest first, and what gets them past it. One of them who knows it is enough for all, and for everybody after them. */
export const STOPS: readonly { craft: Craft; custom?: Custom; trait?: Trait }[] = [
  { craft: 'candles', custom: 'lantern' }, { craft: 'watching', trait: 'restless' }, { craft: 'calendar' }, { craft: 'lullaby' },
];
/** Beyond the last of them is the post. */
export const POST = STOPS.length + 1;
/** Days they are gone, counted from when the last of them set out. */
const WALK = 4;
/** Below so many, whoever goes out finds somebody on the way. */
export const HANDFUL = 9;
/** Things found on the post at the Edge. */
const LEFT = 4;
/** And after those, for as long as there is a post. */
const THINGS = ['half a chair', 'a key', 'a very small hat', 'a letter for somebody else', 'three spoons', 'a bell with no tongue', 'the same button'];
export const WISH: Record<Trait, Place> = {
  looks: 'field', thrifty: 'chandlery', counts: 'field', afraid: 'chandlery', hungry: 'field', gentle: 'hill',
  sings: 'watch', why: 'school', tells: 'shrine', restless: 'wood', stubborn: 'field', goat: 'field',
};
const GOAT_DAY = 44;
/** The day of the story on which the last return comes even to a village that has not found the post. */
const LATE = 130;
/** Traits a child can have. */
const BORN = TRAITS.filter((t) => t !== 'looks' && t !== 'goat');
const FIRST_COMERS: readonly [number, Trait][] = [[2, 'thrifty'], [3, 'hungry'], [5, 'counts'], [6, 'afraid'], [8, 'gentle'], [10, 'sings']];

/** Those who are there already in a village that is not the first. */
const WAITING: readonly Trait[] = ['thrifty', 'hungry', 'counts', 'afraid'];
/** Days of the story in one day of theirs, for whoever has heard it before. */
const HURRY = 3;
/** Days somebody with nothing to do waits to be told before they read what is written. */
const HEED = 3;
/** Days that it takes to read off a stone what was forgotten. */
export const READING = 8;
/** Days for which no habit undoes what a hand has done on purpose, nor does a hand that does things by itself: enough for the longest thing that can be waited for in one place, beside a lesson. */
export const HELD = READING;

const NAMES = [
  'Oda', 'Bram', 'Wen', 'Tilda', 'Osk', 'Mirre', 'Jory', 'Pell', 'Anselm', 'Ibb', 'Sunniva', 'Dov', 'Marl', 'Hesper',
  'Quill', 'Rook', 'Tamsin', 'Ulf', 'Vesna', 'Yarrow', 'Zeb', 'Corrie', 'Edda', 'Finch', 'Greta', 'Hob', 'Isolde',
  'Kit', 'Lorn', 'Moss', 'Nell', 'Orrin', 'Posy', 'Reed', 'Sorrel', 'Thane', 'Una', 'Wick', 'Agnes', 'Tobit',
] as const;

export const TRAIT_SAY: Record<Trait, string> = {
  looks: 'looks up', thrifty: 'throws nothing away', counts: 'counts everything', afraid: 'is afraid of the dark',
  hungry: 'is always hungry', gentle: 'is gentle with things', sings: 'sings', why: 'asks why',
  tells: 'cannot keep a secret', restless: 'cannot sit still', stubborn: 'will not be told twice', goat: 'is a goat',
};
/** Begins “if … is like the one it is about”. */
const WAY: Record<Trait, string> = {
  looks: 'looking up', thrifty: 'throwing nothing away', counts: 'counting everything', afraid: 'being afraid of the dark',
  hungry: 'always being hungry', gentle: 'being gentle with things', sings: 'singing', why: 'asking why',
  tells: 'not keeping a secret', restless: 'not sitting still', stubborn: 'having to be told twice', goat: 'being a goat',
};
const LIKE = ['like the one it is about', 'not like the one it is about'];
export const WAS: Record<Trait, string> = {
  looks: 'looked up', thrifty: 'threw nothing away', counts: 'counted everything', afraid: 'was afraid of the dark',
  hungry: 'was hungry', gentle: 'was gentle with things', sings: 'sang', why: 'asked why', tells: 'told everyone everything',
  restless: 'never sat still', stubborn: 'would not be told', goat: 'was a goat',
};
const PARTING: Record<Trait, string> = {
  looks: 'Looks up, once, and does not ask.', thrifty: 'Has wrapped up what is left of the candle, for you.', counts: 'Has counted the days. It comes out even.',
  afraid: 'Asks you to leave the light on.', hungry: 'Has eaten already, and is hungry.', gentle: 'Says that it is quite all right.',
  sings: 'Goes on singing. You can hear it for longer than you would think.', why: 'Asks why. Asks it again.', tells: 'Will tell everyone about you. There is nobody.',
  restless: 'Has left already.', stubborn: 'Will not go.', goat: 'Looks at you. It has seen this before.',
};
const CUSTOM_SAY: Record<Custom, string> = {
  lantern: 'Everyone carries a candle', wake: 'Everyone eats at a funeral', reckoning: 'Everyone knows how long they have',
  verses: 'Children are sung what is worth knowing', procession: 'In spring everyone changes places', post: 'Whoever is put at the Edge comes back with somebody',
};
export const PLACE_SAY: Record<Place, string> = {
  field: 'the Field', wood: 'the Wood', chandlery: 'the Chandlery', watch: 'the Watch', hill: 'the Hill',
  school: 'the School', shrine: 'the Shrine', edge: 'the Edge',
};
export const CRAFT_SAY: Record<Craft, string> = {
  candles: 'how to make candles', watching: 'how to stay awake', calendar: 'when winter comes', feasts: 'how to give a feast',
  graves: 'who is buried where', lullaby: 'the song for bad nights', letters: 'letters', faith: 'what you want of them',
  road: 'where the light stops',
};

export const age = (s: Hamlet, p: Person): number => s.day - p.born;
export const grown = (s: Hamlet, p: Person): boolean => age(s, p) >= GROWN;
export const season = (day: number): number => Math.floor((day % YEAR) / 6);
const able = (s: Hamlet, p: Person) =>
  grown(s, p) && p.hurt <= s.day && p.ill <= s.day && !p.sulks && p.trait !== 'goat' && p.wish !== 'edge';
/** For whoever says who is at work. */
export const isAble = able;
/** Days of being away that no blow accounts for. */
const AWAY = 99;
/** Whether they are at some other pastime, and so not here. */
export const elsewhere = (s: Hamlet, p: Person): boolean => p.hurt > s.day + AWAY - 9;
/** Nobody can be in two places. While they are elsewhere they are here only as somebody who grows older and cannot be moved. */
function leaves(s: Hamlet, p: Person) {
  p.at = '';
  p.kept = false;
  p.held = 0;
  p.hurt = s.day + AWAY;
}
export function goatAt(s: Hamlet): Place | '' {
  for (const p of s.people) if (p.trait === 'goat') return p.at;
  return '';
}
const find = (s: Hamlet, id: number) => s.people.find((p) => p.id === id);
const said = (id: string) => (id.startsWith('p') ? Number(id.slice(1)) : 0);
function working(s: Hamlet, at: Place): number {
  let n = 0;
  for (const p of s.people) if (p.at === at && able(s, p)) n += 1;
  return n;
}
function staffed(s: Hamlet, at: Place): boolean {
  for (const p of s.people) if (p.at === at && able(s, p)) return true;
  return false;
}
const BIT = Object.fromEntries(FINDINGS.map((f) => [f.craft, f.bit])) as Record<Craft, number>;
/** How many crafts that is. */
function many(knows: number): number {
  let n = 0;
  for (let rest = knows; rest !== 0; rest &= rest - 1) n += 1;
  return n;
}
export const crafts = (knows: number): Craft[] => FINDINGS.filter((f) => knows & f.bit).map((f) => f.craft);
function known(s: Hamlet): number {
  let all = 0;
  for (const p of s.people) all |= p.knows;
  return all;
}
/** Days without a harvest that a village can see coming: a winter. It is also how long there has to be a fire. */
const WINTER = 6;
/** From here on it is a full village, which nobody can call one without three days' worth of grain and of wood. */
const FULL_VILLAGE = 840;
/** Whether somebody stands there who can work, and what the place is for is not forgotten. There is something to read on the Hill all the same. */
const inUse = (s: Hamlet, at: Place, all: number): boolean =>
  staffed(s, at) && ((at === 'hill' && s.lost.length > 0) || FINDINGS.every((f) => f.opens !== at || (all & f.bit) !== 0));
/**
 * How well a village does, going by what there is to see of it: who is there, and up, and standing somewhere; for how many of them there is grain
 * and wood for a winter, so that fewer mouths never make more of it; where somebody does what the place is for; and what they know.
 */
function parts(s: Hamlet): Part[] {
  const all = known(s);
  const n = s.people.length;
  let up = 0;
  for (const p of s.people) if (p.at !== '' && able(s, p)) up += 1;
  let places = 0;
  for (const at of s.open) if (at !== 'edge' && inUse(s, at, all)) places += 1;
  const grain = Math.min(n * 16, Math.floor((s.grain * 16) / (WINTER * 10)));
  const wood = Math.min(n * 10, Math.floor((s.fuel * 10) / (WINTER * 7)));
  const knows = many(all) * 10;
  const low = s.grain < n * 30 || s.fuel < n * 21;
  const limit = (low ? FULL_VILLAGE - 1 : 1000) - (n * 8 + up * 10 + grain + wood + places * 20 + knows);
  return [
    { key: 'people', n: n * 8 }, { key: 'up', n: up * 10 }, { key: 'grain', n: grain }, { key: 'wood', n: wood }, { key: 'places', n: places * 20 }, { key: 'known', n: knows },
    { n: Math.min(0, limit) },
  ];
}
/** Days for which what was taken out of a store is still felt. */
const FELT = 6;
/** What there is none of in the village, as the places say it to whoever asks there. */
export function lacks(s: Hamlet): Lack[] {
  const n = s.people.length;
  const winter = season(s.day) === 3;
  const nobody = !winter && !s.people.some((p) => p.at === 'field' && p.trait !== 'goat');
  /** Whoever was sent away from there is somewhere else, or it was taken out of the store in these last days. */
  const still = (at: Place) => (less: string) => (less.startsWith('p') ? s.people.some((p) => `p${p.id}` === less && p.at !== at) : s.day - Number(less) < FELT);
  const at = (what: Place, key: string, say: string): Lack => ({ key, say, what, still: still(what) });
  return [
    ...(s.grain < n * 10 ? [at('field', 'grain', nobody ? 'There is no grain, and nobody in the Field.' : 'There is no grain.')]
      : nobody && s.grain < n * 30 ? [at('field', 'hands', 'There is nobody in the Field, and little grain.')] : []),
    ...(s.fuel < n * 7 && winter ? [at('wood', 'wood', 'There is no wood, and it is winter.')] : []),
  ];
}
const alive = (s: Hamlet, craft: Craft) => (known(s) & BIT[craft]) !== 0;
const custom = (s: Hamlet, key: Custom) => s.customs.includes(key);

const post = (s: Hamlet) => s.way >= POST;
/** What stopped the last who went to look at the other light. */
export const stop = (s: Hamlet) => (s.way > 0 ? STOPS[s.way - 1] : undefined);
export const passes = (s: Hamlet, x: (typeof STOPS)[number], p: Person): boolean => (p.knows & BIT[x.craft]) !== 0 || p.trait === x.trait || (x.custom !== undefined && custom(s, x.custom));
/** How far these would get. Whatever somebody has got past once is no trouble to those after them. */
function reach(s: Hamlet, party: readonly Person[]): number {
  let at = Math.max(0, s.way - 1);
  while (at < STOPS.length && party.some((p) => passes(s, STOPS[at]!, p))) at += 1;
  return at + 1;
}
/** Days after which there is talk about whoever could have come up with something. */
export const GOSSIP = 3;
/** Whether it is time for somebody to come up with this, or so many days before that. What has stopped somebody on the way is on everybody's mind. */
export const ripe = (s: Hamlet, f: Finding, early = 0) => s.story >= f.day - early || stop(s)?.craft === f.craft;
/** What they are about to come up with by themselves, and whether they stand where they can. */
export function itch(s: Hamlet, p: Person): { craft: Craft; there: boolean } | undefined {
  const all = known(s);
  const f = FINDINGS.find((x) => x.trait === p.trait && ripe(s, x) && !(all & x.bit) && x.at.some((at) => s.open.includes(at)));
  return f && able(s, p) ? { craft: f.craft, there: f.at.includes(p.at as Place) } : undefined;
}
const today = (s: Hamlet) => (s.just.day === s.day ? s.just : (s.just = { day: s.day, moved: [], died: [] }));

const overnight = (ctx: Ctx) => ctx.now - ctx.here > ALONE && ctx.now - ctx.here <= NIGHT;
/** Days it takes to hand something on, by and large. */
const TEACH = 12;
/** What nobody else knows who has the time to teach it. */
function alone(s: Hamlet, p: Person): number {
  let all = p.knows;
  for (const x of s.people) if (x !== p && x.till - s.day >= TEACH) all &= ~x.knows;
  return all;
}
/** What somebody knows who has your word is safe with you, and they need not wait for anybody. */
const needed = (s: Hamlet, p: Person) => p.knows !== 0 && !(s.word.given && s.word.who === p.id) && s.day < s.grace && alone(s, p) !== 0;
/** For a night and the first days after it, whoever is the last to know something puts off dying, so that there is time to hand it on. */
function putOff(s: Hamlet, ctx: Ctx) {
  for (const p of s.people) {
    if (p.till - s.day >= TEACH || !needed(s, p)) continue;
    p.till = s.day + TEACH + 6;
    if (age(s, p) <= OLDEST || !overnight(ctx)) continue;
    const craft = crafts(alone(s, p))[0]!;
    ctx.tell('putoff', 10, { who: p.name, what: CRAFT_SAY[craft], ...(s.people.some((x) => x !== p && x.knows & BIT[craft]) && { others: 1 }) });
  }
}

/** Whether there is anybody to show this to. */
const watched = (s: Hamlet, ctx: Ctx, what = '') =>
  ctx.folded || (what === 'asks' || (what === 'back' && s.memory.granted >= 2) ? ctx.now - s.hand <= LOOKING : ctx.now - ctx.here <= ALONE);
/** Who does not die yet: they have something to show, or somewhere to go, or are on their way. */
const stays = (s: Hamlet, p: Person) =>
  p.id === s.holder || (p.id === s.word.who && !s.word.given) || p.at === 'edge' || (p.name === s.soul && (s.memory.granted >= 3 || (s.memory.granted === 2 && s.memory.asking)));

/** News that changes how things go and asks nothing of anybody. */
const TO_READ = ['calendar', 'lullaby', 'road', 'lantern', 'wake', 'reckoning', 'verses', 'procession', 'lights', 'elder', 'goatagain', 'left-2', 'left-3', 'left-4'];
/** Whether this can happen now. What is only to be read is not worth coming back to, so it does not come to an empty room. */
const timely = (s: Hamlet, ctx: Ctx, what: string) => watched(s, ctx) || !TO_READ.includes(what);

/** Shows something new now if somebody is here. If not, it waits, and the story with it. */
function show(s: Hamlet, ctx: Ctx, what: string, holder?: Person) {
  if (watched(s, ctx, what)) return reveal(s, ctx, what, holder);
  s.waits = what;
  s.holder = holder?.id ?? 0;
  if (holder) ctx.tell('holds', 15, { who: holder.name });
  else ctx.tell('outside', 15);
  ctx.signal('shows', holder && `p${holder.id}`);
}

function reveal(s: Hamlet, ctx: Ctx, what: string, holder?: Person) {
  s.waits = '';
  s.holder = 0;
  s.news = s.story;
  if (what in ODD) {
    ODD[what]!(s, ctx);
    if (what in CHOICES) [s.choice, s.until] = [what, s.day + CHOOSING];
    return;
  }
  if (what.startsWith('goat')) return goatComes(s, ctx);
  if (what === 'back') return comesBack(s, ctx);
  if (what.startsWith('left-')) {
    ctx.tell(what, 12, s.found.candles === undefined ? { bare: 1 } : {});
    return onPost(s, ctx);
  }
  if (what.startsWith('way-')) {
    s.way = Number(what.slice(4));
    ctx.first('rule', what);
    tellErrand(s, ctx, s.people.filter((p) => p.at === 'edge'), what, 14, { who: holder?.name ?? 'Somebody' });
    return home(s, ctx);
  }
  if (!holder) return;
  if (what === 'asks') return grant(s, ctx, holder);
  if (what === 'lights') {
    s.open.push('edge');
    ctx.first('place', 'edge');
    if (ctx.first('rule', 'lights')) ctx.tell('lights', 14, { who: holder.name });
    return;
  }
  const f = FINDINGS.find((x) => x.craft === what);
  if (f) discover(s, ctx, f, holder);
  else settleOn(s, ctx, what as Custom, holder);
}

function join(s: Hamlet, ctx: Ctx, trait: Trait, bornDay: number, parents: Person[], salt: number, name?: string): Person {
  let n = ctx.roll(salt, NAMES.length);
  const taken = (x: string) => x === s.soul || s.people.some((p) => p.name === x);
  // When every name is taken, two of them share one.
  for (let i = 0; i < NAMES.length && taken(NAMES[n]!); i++) n = (n + 1) % NAMES.length;
  const person: Person = {
    id: s.next++, name: name ?? NAMES[n]!, born: bornDay, till: bornDay + 26 + ctx.roll(salt + 1, 10), trait, at: '',
    since: s.day, parents: parents.map((p) => p.id), love: 0, hate: 0, knows: 0, lesson: 0, wish: WISH[trait], hurt: 0, ill: 0, had: -99, asked: 0, sulks: false, moved: 0, kept: false, held: 0,
  };
  s.people.push(person);
  ctx.first('sense', `is-${trait}`);
  return person;
}

/** How many of the dead have a name still, and how many of those because somebody was told about them. */
const STONES = 6;
/** And where they are washed. */
const WASHED = 9;
const REMEMBERED = 3;
const remembered = (s: Hamlet) => [...s.dead.filter((d) => d.id === s.word.who), ...s.dead.filter((d) => d.told !== undefined && d.id !== s.word.who).sort((a, b) => b.told! - a.told!)].slice(0, REMEMBERED);
/** From so many days on they call it a long life. */
const LONG = 26;
/** So many of the things that go with somebody are named, the last of them standing for the rest where there are more. */
const NAMED = 3;
/** In how many ways one of those can be spoken of. */
const YOURS = 6;
/** The one of them that says whether anybody has taken the place. */
const LEFT_EMPTY = 3;
function tellPlace(s: Hamlet, ctx: Ctx) {
  const died = s.just.day === s.day - 1 ? s.just.died.find((d) => d.place) : undefined;
  if (!died) return;
  const d = { who: died.who, at: PLACE_SAY[died.place!], ...(s.people.some((p) => p.at === died.place) && { others: 1 }) };
  ctx.tell(`yours-${LEFT_EMPTY}`, 12, d);
  // Whoever it is about is not there any more to be known by.
  if (ctx.now - ctx.here <= ALONE) keepTold(s, { at: ctx.now, kind: `yours-${LEFT_EMPTY}`, d });
}
function die(s: Hamlet, ctx: Ctx, p: Person, how: string, about?: string) {
  s.people.splice(s.people.indexOf(p), 1);
  s.deaths += 1;
  const promised = p.id === s.word.who && s.word.given;
  s.dead.unshift({ id: p.id, name: p.name, at: p.at, trait: p.trait, days: age(s, p), love: p.love, hate: p.hate, ...(promised && { knows: p.knows }) });
  if (promised) s.word.till = s.day + YEAR;
  const kept = remembered(s);
  while (s.dead.length > (s.bucket.at === 'hill' ? WASHED : STONES)) s.dead.splice(s.dead.findLastIndex((d) => !kept.includes(d)), 1);
  today(s).died.push({ who: p.name, at: how === 'strayed' ? 'into the dark' : how === 'taken' ? '' : elsewhere(s, p) ? 'at the shore' : p.at === '' ? 'by the doors' : `at ${PLACE_SAY[p.at]}` });
  for (const other of s.people) {
    if (other.love === p.id) other.love = 0;
    if (other.hate === p.id) other.hate = 0;
  }
  ctx.first('failure', how);
  const days = age(s, p);
  if (custom(s, 'wake') && p.at !== '' && s.grain >= 100) {
    s.grain -= 50;
    const sour = s.people.filter((x) => x.at === p.at && x.hate !== 0);
    for (const x of sour) x.hate = 0;
    if (sour.length > 0) ctx.tell('wake', 5, { who: p.name, at: PLACE_SAY[p.at] });
  }
  if (p.name === s.soul) {
    s.memory.due = s.story + 10;
    s.memory.asking = false;
  }
  if (p.trait === 'goat') ctx.tell('goatgone', 10);
  else if (how === 'died' && p.name === s.soul && s.memory.lives > 0) ctx.tell(s.memory.lives === 1 ? 'soul-1' : 'soul-2', 12, { who: p.name, at: p.at === '' ? 'their own door' : PLACE_SAY[p.at] });
  // Whom a hand has put somewhere is somebody the player knows. Each time it is said in other words, and in the end it is what happens to people.
  else if (how === 'died' && p.kept && p.at !== '' && !elsewhere(s, p) && s.missed < YOURS) {
    // Whether anybody has taken their place is known once whoever sees to that has been asked, and that is said the day after.
    if (++s.missed === LEFT_EMPTY) today(s).died.at(-1)!.place = p.at;
    else ctx.tell(`yours-${s.missed}`, 12, { who: p.name, at: PLACE_SAY[p.at], trait: WAS[p.trait] }, about);
  }
  else ctx.tell(how, how === 'died' ? (p.name === s.soul ? 10 : 5) : 9, { who: p.name, days, at: elsewhere(s, p) ? 'the shore' : p.at === '' ? 'their own door' : PLACE_SAY[p.at], trait: WAS[p.trait], ...(days < LONG && { early: 1 }) }, about);
  ctx.signal('died', `p${p.id}`);
  const gone = p.knows & ~known(s);
  if (gone === 0) return;
  const all = crafts(gone);
  ctx.first('failure', 'lost');
  ctx.first('sense', 'rarest');
  const pupil = s.people.filter((x) => x.at === p.at && x.lesson > 2).sort((a, b) => b.lesson - a.lesson)[0];
  const what = listed(all.length > NAMED ? [...all.slice(0, NAMED - 1).map((c) => CRAFT_SAY[c]), `${NUMBER[all.length - NAMED + 1]} other things`] : all.map((c) => CRAFT_SAY[c]));
  // Whatever goes with them goes in one sentence, however much it is.
  ctx.tell(`lost${pupil ? 'near' : ''}${all.length > 1 ? '-many' : ''}`, 12,
    { who: p.name, what, ...((how === 'strayed' || how === 'taken' || elsewhere(s, p)) && { away: 1 }), ...(pupil && { pupil: pupil.name, far: pupil.lesson < 6 ? 'had only just begun' : pupil.lesson < 10 ? 'was halfway' : 'was a day or two away' }) }, 'last');
  for (const craft of all) {
    s.lost.unshift(craft);
    ctx.signal('lost');
  }
}

/** The worst and the best that the soil can be. */
export const WORN = 400;
export const RICH = 1000;
/** How much one of them does in a day, in tenths. */
const effort = (p: Person, dull: boolean) => Math.floor(((p.wish === p.at ? 12 : 10) * (dull && !p.kept ? SLACK : 10)) / 10);
/** What a day does to the soil. So much comes back by itself, and whoever digs takes some of it out, where nobody waters it. */
const turns = (s: Hamlet, winter: boolean, farmers: number) => Math.max(s.bucket.at === 'field' ? 0 : -Infinity, winter ? 30 : 24 - Math.floor((farmers * 4) / 5));
/**
 * What those who are in the Field now do to the soil when there is no snow: on a day of digging, and in six days, of which one may be too holy
 * to dig on. Below 0 it wears out, above it mends.
 */
export function soilGoes(s: Hamlet): { dug: boolean; day: number; six: number } {
  const dull = wise(s);
  let farmers = 0;
  for (const p of s.people) if (p.at === 'field' && able(s, p)) farmers += effort(p, dull);
  const day = turns(s, false, farmers);
  return { dug: farmers > 0, day, six: 5 * day + (s.holy === 'field' && staffed(s, 'shrine') ? turns(s, false, 0) : day) };
}

/** So many at work on a day, in tenths. */
interface Hands { farmers: number; cutters: number }
/** Who is at work in the Field and in the Wood on this day of the year. Nobody is where it is too holy for it. */
function hands(s: Hamlet, day: number): Hands {
  const holy = s.holy !== '' && day % 6 === 0 && staffed(s, 'shrine') ? s.holy : '';
  const dull = wise(s);
  const all = { farmers: 0, cutters: 0 };
  for (const p of s.people) {
    if (p.at === holy || !able(s, p)) continue;
    if (p.at === 'field') all.farmers += effort(p, dull);
    else if (p.at === 'wood') all.cutters += effort(p, dull);
  }
  return all;
}
/** What is found in the bucket in the evening, in tenths of a sack: enough for three. */
const MUSHROOMS = 30;
/** What is in store, and how the soil is. */
interface Store { grain: number; fuel: number; soil: number }
/** What a day makes of that. Below 0 somebody has gone without. `light` is that of the sky, and `bleak` how much more a cold day burns. */
function aDay(s: Hamlet, was: Store, day: number, { farmers, cutters }: Hands, light: number, bleak: number): Store {
  const winter = season(day) === 3;
  const crop = winter ? 0 : Math.floor((farmers * 40 * was.soil) / 10_000);
  const barn = Math.min(FULL, was.grain + (light < 200 && !custom(s, 'lantern') ? crop >> 1 : crop));
  return {
    grain: (goatAt(s) === 'field' ? Math.max(0, barn - 15) : barn) + Math.floor(cutters / 3) + (cutters > 0 && s.bucket.at === 'wood' ? MUSHROOMS : 0) - s.people.length * 10,
    fuel: Math.min(FULL, was.fuel + Math.floor(cutters * 3)) - (winter ? s.people.length * (7 + Math.floor(bleak / 3)) : 0),
    soil: Math.max(WORN, Math.min(RICH, was.soil + turns(s, winter, farmers))),
  };
}

/** Of a store that has run out, or soon will have: what those who are at it now make of it, as long as nobody comes or goes. */
export interface Outlook {
  /** Whether it is winter now. */
  winter: boolean;
  /** Days until the season changes in which that can be otherwise: until the snow goes, or until it comes. */
  till: number;
  /** What those who are at it bring in on a day on which they can, in hundredths of what they would have to: 100 is enough. */
  share: number;
  /** Days until somebody goes without, and until there is something over again once it has run out. Nothing where that is further off than a year. */
  over?: number;
  out?: number;
  /** Whether it will have run out again by the end of the next winter. */
  again: boolean;
}
export function outlook(s: Hamlet, of: 'grain' | 'fuel', light = 700, bleak = 0): Outlook {
  const n = Math.max(1, s.people.length);
  const winter = season(s.day) === 3;
  const day = s.day % YEAR;
  const enough = n * (of === 'grain' ? 10 : 7);
  let store: Store = { grain: s.grain, fuel: s.fuel, soil: s.soil };
  let [made, needed, days, empty]: [number, number, number, boolean] = [0, 0, 0, s[of] < enough];
  let [over, out, again]: [number | undefined, number | undefined, boolean] = [undefined, undefined, false];
  for (let i = 1; i <= YEAR; i++) {
    const at = hands(s, s.day + i);
    const next = aDay(s, store, s.day + i, at, light, bleak);
    // Six days of the season in which something can be done about it: one of them may be holy.
    if (days < 6 && (of === 'fuel' || season(s.day + i) !== 3)) {
      const none = aDay(s, store, s.day + i, { ...at, [of === 'grain' ? 'farmers' : 'cutters']: 0 }, light, bleak)[of];
      made += next[of] - none;
      // Wood is only burnt in winter, and it is a day in winter that it has to be enough for.
      needed += of === 'grain' ? store.grain - none : n * (7 + Math.floor(bleak / 3));
      days += 1;
    }
    store = { ...next, grain: Math.max(0, next.grain), fuel: Math.max(0, next.fuel) };
    if (store[of] < enough) empty = true;
    else if (empty) over ??= i;
    if (out === undefined && next[of] < 0) out = i;
    else if (over !== undefined && next[of] < 0) again = true;
  }
  return { winter, till: winter ? YEAR - day : 18 - day, share: Math.round((100 * made) / Math.max(1, needed)), ...(over !== undefined && { over }), ...(out !== undefined && { out }), again };
}
/** Who goes without when there is no grain. Nobody asked them to. */
export const eldest = (s: Hamlet): Person | undefined => s.people.reduce<Person | undefined>((a, b) => (a && a.born <= b.born ? a : b), undefined);

/** What becomes of them without grain is said once in a life, to whoever is there, on the day before the first of them goes without. */
function hunger(s: Hamlet, ctx: Ctx) {
  if (s.grain < s.people.length * 10 && ctx.now - ctx.here <= ALONE && ctx.first('rule', 'hunger')) ctx.tell('hunger', 14, eldest(s)!.trait === 'goat' ? { goat: 1 } : {});
}

/** What the dish of the candle holds before it brims. */
const BRIM = 840;
/** `counts`: whether anything of this day leaves the village. */
function work(s: Hamlet, ctx: Ctx, counts: boolean) {
  // After an absence that day may have come already.
  hunger(s, ctx);
  const winter = season(s.day) === 3;
  const holy = s.holy === 'chandlery' && s.day % 6 === 0 && staffed(s, 'shrine');
  const chandlers = holy || !alive(s, 'candles') ? 0 : working(s, 'chandlery');
  const after = aDay(s, s, s.day, hands(s, s.day), ctx.world('light', 700), Math.floor(ctx.world('cold', 0) / 60));
  s.soil = after.soil;
  if (s.soil < 600 && !s.tired) {
    s.tired = true;
    ctx.first('sense', 'soil');
    ctx.tell('tired', 6);
    ctx.signal('tired');
  } else if (s.soil > 800) s.tired = false;
  // A bucket takes what the dish has no room for.
  const room = s.bucket.at === 'chandlery' ? Math.max(0, BRIM - ctx.world('wax', 0)) : Infinity;
  if (counts && chandlers > 0 && room > 0 && goatAt(s) !== 'chandlery') ctx.send('tallow', Math.min(room, chandlers * 50));

  const [starving, freezing] = [after.grain < 0, after.fuel < 0];
  s.grain = Math.max(0, after.grain);
  s.fuel = Math.max(0, after.fuel);
  if (starving) {
    const p = eldest(s)!;
    p.till -= 4;
    if (p.till <= s.day && s.people.length > 3 && !stays(s, p) && !needed(s, p)) die(s, ctx, p, 'starved', 'hungry');
  }
  if (freezing) {
    for (const p of s.people) p.till -= 1;
    ctx.first('failure', 'froze');
    ctx.tell('froze', 8, {}, 'cold');
  }
  hunger(s, ctx);
  const low = s.grain < s.people.length * 30;
  if (low && (!s.short.grain || s.day % 6 === 0)) {
    ctx.first('sense', 'grain');
    ctx.signal('hungry');
  }
  s.short.grain = low;
  if (s.bucket.at === 'watch' && !low && s.day % 6 === 0 && staffed(s, 'watch') && (outlook(s, 'grain', ctx.world('light', 700)).out ?? Infinity) <= WARNED) {
    ctx.tell('beaten', 6);
    ctx.signal('beaten');
  }
  const chilly = season(s.day) >= 2 && s.fuel < s.people.length * 7 * Math.min(6, YEAR - (s.day % YEAR));
  if (chilly && (!s.short.fuel || s.day % 6 === 0) && (winter || alive(s, 'calendar'))) {
    ctx.first('sense', 'fuel');
    ctx.signal('cold');
  }
  s.short.fuel = chilly;
}

/** Whether two people take to each other. Fixed by who they are, so it can be learnt. */
function suits(a: Person, b: Person): boolean {
  if (a.trait === b.trait) return false;
  return (TRAITS.indexOf(a.trait) * 7 + TRAITS.indexOf(b.trait) * 7 + TRAITS.indexOf(a.trait) * TRAITS.indexOf(b.trait)) % 5 !== 2;
}
const sayPlace = (at: Place): string => PLACE_SAY[at];
const kin = (a: Person, b: Person) => a.parents.includes(b.id) || b.parents.includes(a.id) || a.parents.some((x) => b.parents.includes(x));

function company(s: Hamlet, ctx: Ctx, turn: number) {
  const n = s.people.length;
  if (n < 2) return;
  const a = s.people[ctx.roll(10 + turn * 100, n)]!;
  const far = able(s, a) && a.love !== 0 ? find(s, a.love) : undefined;
  if (far && far.at !== a.at && able(s, far)) {
    // Different work, same path home.
    if (n < MOST && s.grain > n * 15 && ctx.roll(13 + turn * 100, 3) === 0) birth(s, ctx, a, far, turn);
    return;
  }
  if (a.at === '' || !able(s, a)) return;
  let b: Person | undefined;
  let near = 0;
  for (const p of s.people) {
    if (p === a || p.at !== a.at || !able(s, p)) continue;
    near += 1;
    if (!b && (p.id === a.hate || p.id === a.love)) b = p;
  }
  if (near === 0) return;
  if (!b) {
    let skip = ctx.roll(11 + turn * 100, near);
    b = s.people.find((p) => p !== a && p.at === a.at && able(s, p) && skip-- === 0)!;
  }
  if (a.hate === b.id) {
    if (s.found.faith !== undefined && staffed(s, 'shrine') && ctx.roll(12, 2) === 0) {
      a.hate = b.hate = 0;
      ctx.tell('mended', 5, { a: a.name, b: b.name });
      return;
    }
    if (gaveWay(s, ctx, a, b, sayPlace)) return;
    const [older, younger] = a.born > b.born ? [b, a] : [a, b];
    younger.hurt = s.day + 3;
    ctx.first('failure', 'fight');
    ctx.tell('fight', 6, { a: older.name, b: younger.name, at: PLACE_SAY[a.at as Place], it: over(s) }, 'grown');
    quarrelled(s, a, b, PLACE_SAY[a.at as Place]);
    ctx.signal('quarrel', `p${younger.id}`);
  } else if (a.love === b.id) {
    if (n < MOST && s.grain > n * 15 && s.day % 3 !== 0) birth(s, ctx, a, b, turn);
  } else if (a.love === 0 && b.love === 0 && a.hate === 0 && b.hate === 0 && !kin(a, b)) {
    if (suits(a, b)) {
      [a.love, b.love] = [b.id, a.id];
      ctx.tell('love', 4, { a: a.name, b: b.name, at: PLACE_SAY[a.at as Place] });
    } else if (s.bucket.whose === 'nobody') cross(s, ctx, a, b);
    else {
      [a.hate, b.hate] = [b.id, a.id];
      if (gaveWay(s, ctx, a, b, sayPlace)) return;
      ctx.tell('hate', 4, { a: a.name, b: b.name, at: PLACE_SAY[a.at as Place], it: over(s) });
      quarrelled(s, a, b, PLACE_SAY[a.at as Place]);
      ctx.signal('quarrel', `p${(a.born > b.born ? a : b).id}`);
    }
  }
}

/** Two who have nothing to fall out over: one of them, who is not where they would like to be, comes and says so. */
function cross(s: Hamlet, ctx: Ctx, a: Person, b: Person) {
  const p = [a, b].find((x) => x.at !== x.wish && s.open.includes(x.wish) && x.wish !== 'edge' && !rooted(x) && x.name !== s.soul);
  if (!p) return;
  ctx.tell('cross', 4, { a: p.name, b: (p === a ? b : a).name, at: PLACE_SAY[p.wish] });
  asks(s, ctx, p);
}

/**
 * The trait the village is still waiting for, if nobody alive has it. Somebody who has it and stands in the wrong place does not keep
 * those from coming whom the next thing needs.
 */
function missing(s: Hamlet): Trait | undefined {
  const all = known(s);
  const due = FINDINGS.filter((f) => !(all & f.bit) && ripe(s, f, 8) && !s.people.some((p) => p.trait === f.trait));
  return (due.find((f) => s.found[f.craft] === undefined) ?? due[0])?.trait;
}

function birth(s: Hamlet, ctx: Ctx, a: Person, b: Person, turn: number) {
  const cast = ctx.roll(20 + turn * 100, 6);
  const trait = cast < 3 ? (cast < 2 ? a : b).trait : (missing(s) ?? BORN[ctx.roll(21, BORN.length)]!);
  const child = join(s, ctx, trait === 'looks' ? 'gentle' : trait, s.day, [a, b], 30 + turn * 100);
  ctx.tell('born', 3, { who: child.name, a: a.name, b: b.name });
  if (!custom(s, 'verses')) return;
  // The craft fewest people have is the one that gets sung.
  const rarest = FINDINGS.filter((f) => (a.knows | b.knows) & f.bit)
    .map((f) => ({ f, n: s.people.filter((p) => p.knows & f.bit).length })).sort((x, y) => x.n - y.n)[0]?.f;
  if (!rarest) return;
  child.knows = rarest.bit;
  ctx.tell('verse', 3, { who: child.name, what: CRAFT_SAY[rarest.craft] });
}

function arrivals(s: Hamlet, ctx: Ctx) {
  const comer = s.day <= 10 && FIRST_COMERS.find(([day, trait]) => day === s.day && !(ctx.again > 0 && WAITING.includes(trait)));
  const n = s.people.length;
  // Nobody comes back in the morning to many fewer than they left.
  const few = n < 5 || (n < 8 && s.day % 4 === 0) || (overnight(ctx) && n < Math.min(s.were, MOST));
  if (n < 7 && s.day > 20 && s.day % 3 === 0) {
    ctx.first('sense', 'people');
    ctx.signal('few');
  } else if (n === 9) ctx.first('sense', 'people');
  // Nobody new comes on most days, and finding out who is missing is slow.
  if (!comer && (s.day <= 10 || (!few && (s.day % 8 !== 0 || s.people.length >= MOST)))) return;
  const need = missing(s);
  if (comer) {
    const p = join(s, ctx, comer[1], s.day - GROWN - ctx.roll(41, 5), [], 40);
    ctx.tell('came', 5, { who: p.name, trait: TRAIT_SAY[p.trait] });
    ctx.signal('grown', `p${p.id}`);
  } else if (few || need) {
    const p = join(s, ctx, need ?? BORN[ctx.roll(42, BORN.length)]!, s.day - GROWN - ctx.roll(41, 5), [], 40);
    ctx.tell('stranger', 5, { who: p.name, trait: TRAIT_SAY[p.trait] });
    ctx.signal('grown', `p${p.id}`);
  }
}

/** Whoever has nobody to tell them does what is written. */
function scripture(s: Hamlet, ctx: Ctx) {
  if (s.written === '') return;
  for (const p of s.people) {
    if (p.at !== '' || !able(s, p) || p.name === s.soul || s.day - Math.max(p.since, p.born + GROWN) < HEED) continue;
    if (p.trait === 'why') {
      if (ctx.first('rule', 'doubt')) ctx.tell('doubt', 9, { who: p.name });
      continue;
    }
    const to = where(s, s.written, ctx, p);
    if (to === '' || !mayStand(s, p, to)) continue;
    p.at = to;
    p.since = s.day;
    p.kept = false;
    p.held = 0;
    if (ctx.first('rule', 'written')) ctx.tell('written', 12, { who: p.name, to: sayWhere(s.written) });
    else ctx.tell('heeds', 2, { who: p.name, at: PLACE_SAY[to] });
  }
}

function goatComes(s: Hamlet, ctx: Ctx) {
  const p = join(s, ctx, 'goat', s.day - 10, [], 45, 'The goat');
  p.till = s.day + 400;
  ctx.first('rule', 'goat');
  ctx.tell(s.odd.includes('goat') ? 'goatagain' : 'goat', 11);
  if (!s.odd.includes('goat')) s.odd.push('goat');
}

function goat(s: Hamlet, ctx: Ctx) {
  const what = s.odd.includes('goat') ? 'goatagain' : 'goat';
  if (s.story >= GOAT_DAY && s.waits === '' && !s.people.some((p) => p.trait === 'goat') && timely(s, ctx, what)) return show(s, ctx, what);
  const at = goatAt(s);
  if (at !== '' && ctx.first('rule', `goat-${at}`)) ctx.tell(`goat-${at}`, 9);
}

function catches(s: Hamlet, ctx: Ctx, p: Person) {
  p.ill = s.day + 5;
  p.had = s.day;
  p.till -= 2;
  ctx.signal('cough', `p${p.id}`);
}

function cough(s: Hamlet, ctx: Ctx) {
  if (s.day >= s.cough) {
    s.cough = s.day + 36 + ctx.roll(90, 20);
    const p = s.people[ctx.roll(91, s.people.length)];
    if (!p || p.trait === 'goat') return;
    ctx.first('failure', 'cough');
    ctx.tell('cough', 9, { who: p.name, at: p.at === '' ? 'their own door' : PLACE_SAY[p.at], ...(!s.people.some((x) => x !== p && x.at === p.at) && { alone: 1 }) });
    catches(s, ctx, p);
    return;
  }
  let spread = 0;
  for (const p of s.people) {
    if (p.ill <= s.day || p.had === s.day || p.at === '') continue;
    const near = s.people.find((q) => q.at === p.at && q.trait !== 'goat' && s.day - q.had > 20);
    if (!near || ctx.roll(92 + p.id % 7, 5) > 2) continue;
    catches(s, ctx, near);
    spread += 1;
    ctx.tell('spread', 5, { a: p.name, b: near.name, at: PLACE_SAY[p.at] }, 'cough');
  }
  if (spread > 0) ctx.first('failure', 'spread');
}

/** Somebody has been as far as the light goes. */
function setPost(s: Hamlet, ctx: Ctx) {
  s.way = POST;
  home(s, ctx);
  if (s.open.includes('edge')) return;
  s.open.push('edge');
  ctx.first('place', 'edge');
}

function discover(s: Hamlet, ctx: Ctx, f: Finding, who: Person) {
  s.brewing[f.craft] = 0;
  who.knows |= f.bit;
  const again = s.found[f.craft] !== undefined;
  if (!again) s.lastFind = s.story;
  // Nobody proposes a feast over an empty barn, so the first can be called at once.
  if (!again && f.craft === 'feasts') s.grain = Math.max(s.grain, 500);
  s.found[f.craft] = s.day;
  s.lost = s.lost.filter((c) => c !== f.craft);
  // Whoever finds the road may have been sent to look for it, and is home a moment later.
  const out = f.craft === 'road' ? s.people.filter((p) => p.at === 'edge').map((p) => ({ ...p })) : [];
  if (f.craft === 'road') setPost(s, ctx);
  if (f.opens && !s.open.includes(f.opens)) {
    s.open.push(f.opens);
    ctx.first('place', f.opens);
  }
  ctx.first('rule', f.craft);
  tellErrand(s, ctx, out, again ? 'again' : `found-${f.craft}`, again ? 6 : 14, { who: who.name, what: CRAFT_SAY[f.craft] });
}

function settleOn(s: Hamlet, ctx: Ctx, key: Custom, who: Person) {
  s.brewing[key] = 0;
  s.lastFind = s.story;
  s.customs.push(key);
  if (key === 'reckoning') ctx.first('sense', 'left');
  ctx.first('rule', key);
  ctx.tell(`custom-${key}`, 14, { who: who.name, ...(who.at !== 'watch' && { elsewhere: 1 }) });
}

/** What fewest people know, of everything that was ever found. */
const rarest = (s: Hamlet): Finding => FINDINGS.filter((f) => s.found[f.craft] !== undefined)
  .map((f) => ({ f, n: s.people.filter((p) => p.knows & f.bit).length })).sort((a, b) => a.n - b.n)[0]?.f ?? FINDINGS[0]!;
function remember(s: Hamlet, p: Person, f: Finding) {
  p.knows |= f.bit;
  s.lost = s.lost.filter((c) => c !== f.craft);
}

/** Days unlike the others. Each comes once in a life, in no fixed order, when it has been quiet for a while. */
const ODD: Readonly<Record<string, (s: Hamlet, ctx: Ctx) => void>> = {
  elder(s, ctx) {
    const rare = rarest(s);
    const p = join(s, ctx, BORN[ctx.roll(96, BORN.length)]!, s.day - 30, [], 97);
    p.till = s.day + 12;
    remember(s, p, rare);
    ctx.tell('odd-elder', 12, { who: p.name, what: CRAFT_SAY[rare.craft] });
    ctx.signal('grown', `p${p.id}`);
  },
  bees(s, ctx) {
    s.spot = crowded(s);
    ctx.tell('odd-bees', 12, { at: PLACE_SAY[s.spot] });
  },
  flood: (_, ctx) => ctx.tell('odd-flood', 12),
  stone(s, ctx) {
    s.spot = crowded(s);
    ctx.tell('odd-stone', 12, { at: PLACE_SAY[s.spot] });
  },
  theatre: (_, ctx) => ctx.tell('odd-theatre', 12),
  twins(s, ctx) {
    const [a, b] = s.people.filter((p) => p.trait !== 'goat' && grown(s, p));
    const trait = BORN[ctx.roll(96, BORN.length)]!;
    const [x, y] = [97, 99].map((salt) => join(s, ctx, trait, s.day - GROWN + 1, a && b ? [a, b] : [], salt)) as [Person, Person];
    s.pair = [x.id, y.id];
    ctx.tell('odd-twins', 12, { a: x.name, b: y.name });
  },
  choir: (_, ctx) => ctx.tell('odd-choir', 12),
  beloved(s, ctx) {
    const fit = s.people.filter((p) => able(s, p));
    const p = fit[ctx.roll(98, Math.max(1, fit.length))] ?? s.people[0]!;
    s.about = p.id;
    ctx.tell('odd-beloved', 12, { who: p.name });
  },
  statue: (_, ctx) => ctx.tell('odd-statue', 12),
};

interface Way {
  key: string;
  say: string;
  go(s: Hamlet, ctx: Ctx): void;
}
/** What can be done about an odd day. The first is what happens when nobody decides. */
const CHOICES: Readonly<Record<string, readonly [Way, Way]>> = {
  bees: [
    {
      key: 'bees-take', say: 'have the honey fetched',
      go(s, ctx) {
        for (const p of s.people) if (p.at === s.spot && p.trait !== 'goat') p.hurt = s.day + 2;
        s.grain = Math.min(FULL, s.grain + 150);
        ctx.tell('bees-take', 9, { at: PLACE_SAY[s.spot] });
      },
    },
    {
      key: 'bees-keep', say: 'let the bees be',
      go(s, ctx) {
        s.soil = Math.min(RICH, s.soil + 250);
        ctx.tell('bees-keep', 9);
      },
    },
  ],
  flood: [
    {
      key: 'flood-field', say: 'send it through the Field',
      go(s, ctx) {
        ctx.tell('flood-field', 9, s.grain < s.people.length * 10 ? { bare: 1 } : {});
        s.grain >>= 1;
        s.soil = RICH;
      },
    },
    {
      key: 'flood-wood', say: 'send it through the Wood',
      go(s, ctx) {
        ctx.tell('flood-wood', 9, s.fuel < s.people.length * 7 ? { bare: 1 } : {});
        s.fuel >>= 1;
        s.grain = Math.min(FULL, s.grain + 100);
      },
    },
  ],
  stone: [
    {
      key: 'stone-back', say: 'have it put back',
      go(s, ctx) {
        for (const p of s.people) if (p.at === s.spot && p.trait !== 'goat') p.till += 4;
        ctx.tell('stone-back', 9);
      },
    },
    {
      key: 'stone-keep', say: 'have it stood up',
      go(s, ctx) {
        const rare = rarest(s);
        const fit = s.people.filter((p) => able(s, p) && !(p.knows & rare.bit));
        const p = fit.find((x) => x.at === s.spot) ?? fit[0];
        if (!p) return ctx.tell('stone-plain', 9);
        remember(s, p, rare);
        ctx.tell('stone-keep', 9, { who: p.name, what: CRAFT_SAY[rare.craft] });
      },
    },
  ],
  theatre: [
    {
      key: 'theatre-still', say: 'hold still until it is over',
      go(s, ctx) {
        for (const p of s.people) p.hate = 0;
        ctx.tell('theatre-still', 9);
      },
    },
    {
      key: 'theatre-wave', say: 'move your hand',
      go(s, ctx) {
        for (const p of s.people) [p.asked, p.sulks] = [0, false];
        ctx.tell('theatre-wave', 9);
      },
    },
  ],
  twins: [
    {
      key: 'twins-alike', say: 'leave them alike',
      go(s, ctx) {
        const [a, b] = s.pair.map((id) => find(s, id));
        if (a && b) ctx.tell('twins-alike', 9, { a: a.name, b: b.name });
      },
    },
    {
      key: 'twins-ribbon', say: 'have a ribbon tied on one',
      go(s, ctx) {
        const p = find(s, s.pair[1]!);
        s.pair = [];
        if (!p) return;
        p.trait = missing(s) ?? scarce(s);
        p.wish = WISH[p.trait];
        ctx.first('sense', `is-${p.trait}`);
        ctx.tell('twins-ribbon', 9, { who: p.name, trait: TRAIT_SAY[p.trait] });
      },
    },
  ],
  choir: [
    {
      key: 'choir-hear', say: 'let them go on',
      go(s, ctx) {
        for (const p of s.people) p.till -= 1;
        ctx.send('tallow', 150);
        ctx.tell('choir-hear', 9);
      },
    },
    {
      key: 'choir-hush', say: 'hush them',
      go(s, ctx) {
        for (const p of s.people) p.till += 2;
        ctx.tell('choir-hush', 9);
      },
    },
  ],
  beloved: [
    {
      key: 'beloved-wait', say: 'let it pass',
      go(s, ctx) {
        const free = s.people.filter((p) => able(s, p) && p.love === 0 && p.hate === 0 && p.name !== s.soul);
        while (free.length > 1) {
          const a = free.shift()!;
          const at = free.findIndex((p) => !kin(a, p));
          if (at < 0) continue;
          const [b] = free.splice(at, 1) as [Person];
          [a.love, b.love] = [b.id, a.id];
        }
        ctx.tell('beloved-wait', 9, { who: find(s, s.about)?.name ?? 'the one they wanted' });
      },
    },
    {
      key: 'beloved-bag', say: 'have a bag put over them',
      go(s, ctx) {
        s.fuel = Math.min(FULL, s.fuel + 120);
        ctx.tell('beloved-bag', 9, { who: find(s, s.about)?.name ?? 'Somebody' });
      },
    },
  ],
  statue: [
    {
      key: 'statue-keep', say: 'be pleased with it',
      go(s, ctx) {
        ctx.tell('statue-keep', 9, s.grain < 20 ? { bare: 1 } : {});
        s.grain = Math.max(0, s.grain - 80);
        for (const p of s.people) if (p.at !== '' && p.at !== 'edge' && p.name !== s.soul) [p.wish, p.asked, p.sulks] = [p.at, 0, false];
      },
    },
    {
      key: 'statue-burn', say: 'have it burnt',
      go(s, ctx) {
        s.fuel = Math.min(FULL, s.fuel + 200);
        ctx.tell('statue-burn', 9);
      },
    },
  ],
};
function choose(s: Hamlet, ctx: Ctx, way: Way) {
  s.choice = '';
  way.go(s, ctx);
}

const crowded = (s: Hamlet): Place => s.open.filter((x) => x !== 'edge').reduce((a, b) => (working(s, b) > working(s, a) ? b : a));

function oddDay(s: Hamlet, ctx: Ctx) {
  if (s.waits !== '' || s.story < 12 || s.story - s.news < 7 || s.people.length < 3) return;
  const left = Object.keys(ODD).filter((k) => !s.odd.includes(k) && timely(s, ctx, k));
  if (left.length === 0) return;
  const key = left[ctx.roll(95, left.length)]!;
  s.odd.push(key);
  show(s, ctx, key);
}

/** Two crafts side by side for three days, in two heads or in one, become a custom. */
function customs(s: Hamlet, ctx: Ctx) {
  if (s.waits !== '' || s.story - s.lastFind < 6) return;
  const all = known(s);
  for (const { custom: key, of, day } of CUSTOMS) {
    const both = BIT[of[0]] | BIT[of[1]];
    if (s.story < day || custom(s, key) || (all & both) !== both) continue;
    const [x, y] = [BIT[of[0]], BIT[of[1]]];
    const fit = s.people.filter((p) => p.knows & both && p.at !== '' && able(s, p));
    const who = fit.find((p) => p.knows & x && fit.some((q) => q.at === p.at && q.knows & y));
    if (who) {
      const days = (s.brewing[key] = (s.brewing[key] ?? 0) + 1);
      const other = fit.find((q) => q.at === who.at && q.knows & y)!;
      if (days === 1) ctx.tell(other === who ? 'mulls' : 'talk', 5, { who: who.name, with: other.name, a: CRAFT_SAY[of[0]], b: CRAFT_SAY[of[1]] });
      if (days > 3 && timely(s, ctx, key)) show(s, ctx, key, who);
      return;
    }
    s.brewing[key] = 0;
    if (s.story % 6 !== 3) continue;
    const [a, b] = of.map((c) => s.people.find((p) => p.knows & BIT[c])) as [Person, Person];
    // One head with both in it is not two people apart.
    if (a === b) continue;
    ctx.tell('apart', 4, { a: a.name, x: CRAFT_SAY[of[0]], b: b.name, y: CRAFT_SAY[of[1]] });
    return;
  }
}

/** Everybody takes the place of the next one. As many stand everywhere as before. */
function procession(s: Hamlet, ctx: Ctx) {
  if (!custom(s, 'procession') || s.day % YEAR !== 1) return;
  const line = s.people.filter((p) => p.at !== '' && p.at !== 'edge' && able(s, p) && p.name !== s.soul);
  if (line.length < 3) return;
  const places = line.map((p) => p.at);
  const dull = wise(s);
  /** Somebody who did a whole day’s work where a hand had put them, and does half of one from now on. */
  let was: { who: string; from: string; at: string } | undefined;
  line.forEach((p, i) => {
    const to = places[(i + 1) % places.length]!;
    if (to === p.at) return;
    if (dull && p.kept) was ??= { who: p.name, from: PLACE_SAY[p.at as Place], at: PLACE_SAY[to as Place] };
    p.at = to;
    p.since = s.day;
    p.kept = false;
    p.held = 0;
    p.lesson = 0;
  });
  if (was) ctx.tell('procession-kept', 8, was);
  else ctx.tell('procession', 6, line.some((p, i) => p.at === 'chandlery' && places[i] === 'field') ? {} : { plain: 1 });
}

/** The temper the village has least of. */
const scarce = (s: Hamlet): Trait =>
  BORN.map((trait) => ({ trait, n: s.people.filter((p) => p.trait === trait).length })).sort((a, b) => a.n - b.n)[0]!.trait;
function guest(s: Hamlet, ctx: Ctx): Person {
  const p = join(s, ctx, scarce(s), s.day - GROWN - ctx.roll(47, 5), [], 46);
  ctx.signal('grown', `p${p.id}`);
  return p;
}

/** So much of it is remembered, and so much of that is about errands. */
const [YOURS_KEPT, ERRANDS_KEPT] = [12, 4];
/** What is only talk, about whomever it is. */
const TALK = /^(wish|love|hate|apart|talk|mulls|last|asked.*|hint-.*|word-asked|born|holds|overdue)$/;
function keepTold(s: Hamlet, told: Heard) {
  s.yours.push(told);
  const errands = s.yours.filter((x) => x.errand);
  const others = s.yours.filter((x) => !x.errand);
  if (errands.length > ERRANDS_KEPT) s.yours.splice(s.yours.indexOf(errands[0]!), 1);
  else if (s.yours.length > YOURS_KEPT) s.yours.splice(s.yours.indexOf(others[0]!), 1);
}
/** With somebody there, what is told of those whom a hand has moved or given its word is kept beside the story. Who they are is known before the day begins: some do not live to its end. */
function heeding(s: Hamlet, ctx: Ctx): Ctx {
  if (ctx.now - ctx.here > ALONE) return ctx;
  const theirs = new Set<TaleData[string]>();
  for (const p of s.people) if (p.kept || (s.word.given && s.word.who === p.id)) theirs.add(p.name);
  if (theirs.size === 0) return ctx;
  const tell: Ctx['tell'] = (kind, w, d = {}, about) => {
    ctx.tell(kind, w, d, about);
    if (!TALK.test(kind) && ['who', 'a', 'b', 'pupil', 'from'].some((x) => theirs.has(d[x]!))) keepTold(s, { at: ctx.now, kind, d });
  };
  return Object.create(ctx, { tell: { value: tell } }) as Ctx;
}
/** What came of an errand is told, and kept if it was a hand that had sent anybody on it. */
function tellErrand(s: Hamlet, ctx: Ctx, out: readonly Person[], kind: string, w: number, d: TaleData) {
  const sent = out.some((p) => p.sent);
  // Whoever has waited for it hears it to the end.
  ctx.tell(kind, sent ? Math.max(w, 12) : w, d);
  const last = s.yours.at(-1);
  // It may have been about somebody whom a hand had put somewhere before that.
  if (sent && last?.at === ctx.now && last.kind === kind) last.errand = true;
  else if (sent) keepTold(s, { at: ctx.now, kind, d, errand: true });
}

/** Those who went to the Edge are back where they were. */
function home(s: Hamlet, ctx: Ctx) {
  for (const p of s.people) {
    if (p.at !== 'edge') continue;
    p.at = p.left && s.open.includes(p.left) ? p.left : '';
    p.since = s.day;
    delete p.left;
    delete p.sent;
    if (p.at === '') ctx.signal('grown', `p${p.id}`);
  }
}

/**
 * Whoever was sent to the Edge goes towards the other light, all of them together, and as far as the first thing that none of them can deal with. In a small
 * village they come back with somebody, and in any once they can write “come here”.
 */
function errands(s: Hamlet, ctx: Ctx) {
  const out = s.people.filter((p) => p.at === 'edge');
  if (out.length === 0 || out.some((p) => p.id === s.holder)) return;
  const since = out.map((p) => p.since);
  if (s.day - Math.max(...since) < WALK && s.day - Math.min(...since) < 2 * WALK) return;
  const first = out[0]!;
  const foe = out.find((p) => out.some((q) => q.id === p.hate));
  const far = reach(s, out);
  if (!foe && far > s.way) {
    if (s.waits === '') show(s, ctx, far === POST ? 'road' : `way-${far}`, first);
    return;
  }
  if (foe) {
    ctx.first('failure', 'way-quarrel');
    tellErrand(s, ctx, out, 'way-quarrel', 7, { a: foe.name, b: find(s, foe.hate)!.name, it: over(s) });
  } else if (s.people.length < MOST && (custom(s, 'post') || s.people.length < HANDFUL)) {
    const other = guest(s, ctx);
    s.grain = Math.min(FULL, s.grain + 60);
    ctx.first('rule', 'brought');
    tellErrand(s, ctx, out, custom(s, 'post') ? 'brought' : 'met', 6, { who: first.name, guest: other.name, trait: TRAIT_SAY[other.trait] });
  } else tellErrand(s, ctx, out, !post(s) ? 'way-same' : s.people.length >= MOST ? 'alone' : 'way-idle', 4, { who: first.name });
  home(s, ctx);
}

function finds(s: Hamlet, ctx: Ctx) {
  const all = known(s);
  for (const f of FINDINGS) {
    if (!ripe(s, f) || all & f.bit) continue;
    if (s.found[f.craft] === undefined && (s.waits !== '' || s.story - s.lastFind < 6)) continue;
    let who: Person | undefined;
    let idler: Person | undefined;
    for (const p of s.people) {
      if (p.trait !== f.trait || !grown(s, p)) continue;
      idler ??= p;
      if (!who && able(s, p) && f.at.includes(p.at as Place)) who = p;
    }
    if (!who) {
      if (s.brewing[f.craft]) s.brewing[f.craft] = 0;
      // Long enough to have had the idea oneself.
      if (s.day % 6 !== 0 || !ripe(s, f, -GOSSIP)) continue;
      const place = f.at.find((x) => s.open.includes(x));
      if (idler && place) ctx.tell(`hint-${f.craft}`, 6, { who: idler.name, at: PLACE_SAY[place] });
      continue;
    }
    const days = (s.brewing[f.craft] = (s.brewing[f.craft] ?? 0) + 1);
    if (days < 3) continue;
    if (s.found[f.craft] !== undefined) discover(s, ctx, f, who);
    else if (timely(s, ctx, f.craft)) show(s, ctx, f.craft, who);
    else continue;
    return;
  }
}

/** What the place is for is taught first, and where the slates are washed what fewest of them know. */
function lessonOf(s: Hamlet, teacher: Person, p: Person): Finding {
  const news = teacher.knows & ~p.knows;
  if (s.bucket.at === 'school' && p.at === 'school') return FINDINGS.filter((f) => news & f.bit).map((f) => ({ f, n: s.people.reduce((n, x) => n + Number((x.knows & f.bit) !== 0), 0) })).reduce((a, b) => (b.n < a.n ? b : a)).f;
  return FINDINGS.find((f) => news & f.bit && f.taught === p.at) ?? FINDINGS.find((f) => news & f.bit)!;
}

/** What somebody is in the middle of learning, for whoever looks at them. */
export function learning(s: Hamlet, p: Person): { from: string; what: Craft; done: number } | undefined {
  if (p.lesson === 0 || p.at === '') return undefined;
  const teacher = s.people.find((t) => t.at === p.at && t.knows & ~p.knows);
  return teacher && { from: teacher.name, what: lessonOf(s, teacher, p).craft, done: p.lesson };
}

function lessons(s: Hamlet, ctx: Ctx) {
  const lettered = (known(s) & BIT.letters) !== 0;
  const dull = wise(s);
  const goat = goatAt(s);
  /** What is known in each place, by any of those who stand there. In most there is nothing that anybody could still learn. */
  const there: Partial<Record<Place | '', number>> = {};
  const tell = (p: Person) => { there[p.at] = (there[p.at] ?? 0) | p.knows; };
  s.people.forEach(tell);
  for (const p of s.people) {
    if (p.at === '' || p.hurt > s.day || p.ill > s.day || p.trait === 'goat' || (dull && !p.kept && s.day % 2 === 0)) continue;
    const school = p.at === 'school' && lettered;
    if (school && goat === 'school') continue;
    let teacher: Person | undefined;
    if (there[p.at]! & ~p.knows) for (const t of s.people) {
      if (t.at !== p.at || (t.knows & ~p.knows) === 0) continue;
      teacher = t;
      break;
    }
    if (!teacher) {
      if (p.at === 'hill' && s.lost.length > 0 && ++p.lesson >= READING) recall(s, ctx, p);
      tell(p);
      continue;
    }
    const lesson = lessonOf(s, teacher, p);
    // Quick at the school, slower on the job, slowest across a hedge.
    p.lesson += school ? 4 : lesson.taught === p.at ? 2 : 1;
    if (p.lesson < 12) continue;
    p.lesson = 0;
    p.knows |= lesson.bit;
    tell(p);
    ctx.tell('learnt', 3, { who: p.name, from: teacher.name, what: CRAFT_SAY[lesson.craft] });
    const twin = s.pair.includes(p.id) && s.people.find((x) => x !== p && s.pair.includes(x.id));
    if (!twin || twin.knows & lesson.bit) continue;
    twin.knows |= lesson.bit;
    tell(twin);
    ctx.tell('twin', 5, { who: p.name, with: twin.name, what: CRAFT_SAY[lesson.craft] });
  }
  if (s.day % 5 !== 0) return;
  const last = fading(s);
  if (!last) return;
  ctx.first('sense', 'knows');
  ctx.tell('last', 5, { who: last.who.name, what: CRAFT_SAY[last.craft] });
  ctx.signal('last', `p${last.who.id}`);
}

/** Somebody old who is the only one to know something. */
function fading(s: Hamlet): { who: Person; craft: Craft } | undefined {
  for (const f of FINDINGS) {
    let last: Person | undefined;
    let knowers = 0;
    for (const p of s.people) if (p.knows & f.bit) [last, knowers] = [p, knowers + 1];
    if (knowers === 1 && last && last.at !== 'edge' && last.till - s.day <= 14) return { who: last, craft: f.craft };
  }
  return undefined;
}

function recall(s: Hamlet, ctx: Ctx, p: Person) {
  p.lesson = 0;
  const craft = s.lost.shift()!;
  p.knows |= BIT[craft];
  ctx.first('rule', 'recalled');
  ctx.tell('recalled', 8, { who: p.name, what: CRAFT_SAY[craft] });
}

function nights(s: Hamlet, ctx: Ctx) {
  const light = ctx.world('light', 700);
  if (light >= 150) {
    if (s.dark >= 2) ctx.signal('dawn');
    s.dark = 0;
    return;
  }
  s.dark += 1;
  if (s.dark === 1) {
    ctx.first('sense', 'light');
    ctx.tell('dark', 7, s.people.some((p) => p.trait === 'goat') ? {} : { goatless: 1 });
    ctx.signal('dark');
  }
  // Those who were going to walk off do it in the first days. After that it is only now and then.
  if (![2, 4, 7].includes(s.dark) && s.dark % 24 !== 0) return;
  if (s.people.length <= 4) return;
  if (custom(s, 'lantern') && staffed(s, 'chandlery')) return;
  if (alive(s, 'lullaby') || (alive(s, 'watching') && (staffed(s, 'watch') || goatAt(s) === 'watch'))) return;
  const lost = s.people[ctx.roll(50, s.people.length)]!;
  if (stays(s, lost) || elsewhere(s, lost) || needed(s, lost)) return;
  die(s, ctx, lost, 'strayed', 'dark');
}

function wishes(s: Hamlet, ctx: Ctx) {
  if (s.day % 4 !== 1) return;
  const asking = s.people.filter((p) => able(s, p) && p.at !== p.wish && p.at !== '' && p.at !== 'edge' && s.open.includes(p.wish) && s.day - p.since > 3
    // Whoever will not be moved again has nothing to ask for.
    && !rooted(p));
  const p = asking[ctx.roll(60, Math.max(1, asking.length))];
  if (!p || p.name === s.soul) return;
  if (sideOf(s, p) === 'others') {
    if (!goes(s, p)) return;
    return ctx.tell('by-themselves', 4, { who: p.name, at: PLACE_SAY[p.at as Place] });
  }
  if (asks(s, ctx, p)) ctx.tell('wish', 3, { who: p.name, at: PLACE_SAY[p.wish], trait: TRAIT_SAY[p.trait] });
}
/** Somebody asks to be elsewhere, and sits down when it has been let pass too often. True when they have only asked. */
function asks(s: Hamlet, ctx: Ctx, p: Person): boolean {
  ctx.first('sense', 'wish');
  p.asked += 1;
  if (p.asked >= 3 && s.day > 60) {
    p.sulks = true;
    ctx.first('failure', 'strike');
    ctx.tell('strike', 7, { who: p.name, at: PLACE_SAY[p.at as Place], to: PLACE_SAY[p.wish] }, 'wish');
    ctx.signal('strike', `p${p.id}`);
    return false;
  }
  ctx.signal('wish', `p${p.id}`);
  return true;
}

/** A grudge is left to the children, with the furniture. */
function inherit(s: Hamlet, ctx: Ctx, p: Person) {
  if (custom(s, 'wake') || s.bucket.whose === 'nobody') return;
  for (const id of p.parents) {
    const foe = find(s, id)?.hate;
    const other = s.people.find((q) => q !== p && q.hate === 0 && grown(s, q) && (q.id === foe || (foe && q.parents.includes(foe))));
    if (!other || p.hate !== 0) continue;
    [p.hate, other.hate] = [other.id, p.id];
    ctx.first('rule', 'feud');
    ctx.tell('feud', 7, { a: p.name, b: other.name });
    quarrelled(s, p, other, '');
    ctx.signal('quarrel', `p${p.id}`);
  }
}

function onPost(s: Hamlet, ctx: Ctx) {
  s.thing = true;
  ctx.signal('post');
}

function omens(s: Hamlet, ctx: Ctx) {
  if (s.left >= LEFT && s.day % 12 === 5) {
    ctx.tell('left-more', 5, { what: THINGS[ctx.roll(48, THINGS.length)]! });
    onPost(s, ctx);
  }
  if (s.waits !== '') return;
  // Somebody out there has noticed the post. The first time there is something to decide about it.
  if (post(s) && s.left < LEFT && s.story - s.lastFind >= 4 && s.story % 4 === 0 && timely(s, ctx, `left-${s.left + 1}`)) {
    s.left += 1;
    return show(s, ctx, `left-${s.left}`);
  }
  // They have made a light of their own, and somebody has seen it.
  if (s.open.includes('edge') || s.story < (s.found.candles === undefined ? 24 : 13) || s.story - s.lastFind < 4 || !timely(s, ctx, 'lights')) return;
  const who = s.people.find((p) => able(s, p) && p.at !== '' && p.name !== s.soul);
  if (!who) return;
  show(s, ctx, 'lights', who);
}

function faith(s: Hamlet, ctx: Ctx) {
  if (s.found.faith === undefined || !staffed(s, 'shrine')) return;
  // The first commandment comes as soon as there is somewhere to say it. After that, one a year.
  if (s.bucket.at === 'shrine' || (s.holy !== '' && (s.day - s.found.faith) % YEAR !== 6)) return;
  const goat = goatAt(s);
  const busiest = goat !== '' && s.people.find((p) => p.trait === 'goat')!.moved > 0 ? goat : s.open.filter((x) => x !== 'edge' && x !== 'shrine')
    .reduce((a, b) => (working(s, b) > working(s, a) ? b : a));
  const was = s.holy;
  s.holy = busiest;
  if (was !== busiest) ctx.tell(`law-${ctx.roll(70, 3)}`, 8, { at: PLACE_SAY[busiest] });
}

function comesBack(s: Hamlet, ctx: Ctx) {
  const m = s.memory;
  const parents = s.people.filter((p) => p.love !== 0 && grown(s, p)).slice(0, 1);
  const p = join(s, ctx, 'looks', s.day - GROWN, parents, 80, s.soul);
  p.till = s.day + 14;
  p.wish = m.to !== '' && s.open.includes(m.to) ? m.to : 'field';
  m.due = 0;
  m.lives += 1;
  m.asking = true;
  ctx.first('rule', `back-${Math.min(m.lives, 3)}`);
  if (m.granted >= 3) p.wish = 'edge';
  ctx.tell(m.granted >= 3 ? 'backlast' : m.lives === 1 ? 'back' : 'backagain', 12, { who: p.name, at: PLACE_SAY[p.wish], lives: m.lives });
  ctx.signal('grown', `p${p.id}`);
}

/** The day of the story from which on they ask about the dead, first in a winter, and the days of a year on which somebody does. Winter evenings are long. */
const ASKING = 30;
const EVENINGS = [2, 8, 14, 19, 22];
/** Of whom there is something to tell. It is not over with the one who comes back, and nobody has understood a goat. */
export const tellable = (s: Hamlet): Dead[] => s.dead.filter((d) => d.trait !== undefined && d.trait !== 'goat' && d.name !== s.soul);
/** A day of theirs takes as long to tell as it took. In winter nobody has to be up in the morning. Whoever had your word is to be told about whole, whatever the season. */
export const price = (s: Hamlet, d: Dead): number => Math.max(3, season(s.day) === 3 && d.id !== s.word.who ? Math.ceil((d.days ?? 0) / 2) : (d.days ?? 0));
/** Whoever has your word, alive or dead. */
export const promised = (s: Hamlet): { name: string } | undefined => (s.word.given ? (find(s, s.word.who) ?? s.dead.find((d) => d.id === s.word.who)) : undefined);
/** What is put by for that. No habit touches it for anybody else: they have been told that somebody is saving. */
function putBy(s: Hamlet): number {
  const [p, d] = s.word.given ? [find(s, s.word.who), s.dead.find((x) => x.id === s.word.who)] : [];
  return p ? age(s, p) : d ? price(s, d) : 0;
}
/** All that no habit spends on anybody else, and whom or what the first of it is for. */
function saved(s: Hamlet, ctx: Ctx): { n: number; say: string } {
  const all = [{ n: putBy(s), say: `${midway(promised(s) ?? { name: '' })}, who had your word` }, { n: setBy(s), say: 'the bucket, which you had said that you would hear about' }, { n: ctx.world('saving', 0), say: 'whoever sat at the table and could not sleep' }, { n: ctx.world('kept', 0), say: 'the candle, which you had said that you would watch' }].filter((x) => x.n > 0);
  return { n: all.reduce((n, x) => n + x.n, 0), say: all[0]?.say ?? '' };
}
/** What waits to be shown, and is an answer to something that was decided before: whoever has seen it may have nothing new to decide. */
const answered = (what: string): boolean => what.startsWith('way-') || FINDINGS.some((f) => f.craft === what);
/** Days for which nobody asks after somebody had their answer, and after a word that was not kept. */
const QUIET = 12;
export const SORRY = 2 * YEAR;
/** Somebody who has not many days left would like to know whether anybody will be told about them. Whoever is there is asked while telling is dear, and whoever comes back when nothing else has waited for them. */
function words(s: Hamlet, ctx: Ctx) {
  const { word } = s;
  const here = ctx.now - ctx.here <= ALONE;
  if (word.who !== 0) {
    const alive = find(s, word.who);
    // Nobody waits for an answer, and no word runs out, while there is nobody to give or to keep it.
    if (!here && (!word.given || !alive)) word.till += 1;
    if (!word.given && s.day >= word.till) Object.assign(word, { who: 0, till: s.day + QUIET });
    else if (word.given && !alive && s.day >= word.till) {
      const of = s.dead.find((d) => d.id === word.who)?.name ?? 'somebody';
      Object.assign(word, { who: 0, given: false, till: s.day + SORRY });
      ctx.first('failure', 'word');
      ctx.tell('word-lost', 12, { of, ...(!s.open.includes('hill') && { bare: 1 }) });
    }
    return;
  }
  if (!s.asks.ever || (matters(s) && s.bucket.put) || ctx.world('saving', 0) > 0 || ctx.world('kept', 0) > 0 || s.day < word.till || s.choice !== '' || (s.waits !== '' && (here || !answered(s.waits))) || (here ? season(s.day) === 3 || s.day % YEAR < 2 : ctx.now - ctx.here < HOUR || (s.waits === '' && s.story - s.seen < UNSEEN))) return;
  let who: Person | undefined;
  for (const p of s.people) if (grown(s, p) && listens(s, p) && p.till - s.day <= 8 && (!who || many(p.knows) > many(who.knows))) who = p;
  if (!who) return;
  Object.assign(word, { who: who.id, given: false, till: s.day + CHOOSING });
  ctx.first('rule', 'word');
  ctx.tell('word-asked', 12, { who: who.name, ...(!s.open.includes('hill') && { bare: 1 }) });
  ctx.signal('word', `p${who.id}`);
}
/** What it takes to tell of those whom a card means, as far as that is known before anybody has called it. */
function takes(s: Hamlet, of: string, ctx: Ctx): string {
  const all = tellable(s);
  const winter = season(s.day) === 3;
  // Who has asked, and whom it is about, is known only then.
  const d = ['@it', '@parent', '@asked'].includes(of) ? undefined : ofWhom(s, of, ctx, undefined);
  const [word, aside] = [promised(s), saved(s, ctx)];
  if (word && (d?.id === s.word.who || of === '@word')) return `${putBy(s)} ennui whenever there is that much, as things stand, for all of ${word.name}, who has your word, and no less in winter`;
  if (of === '@word') return 'one ennui for each day that they had, and no less in winter';
  const costs = (d ? [d] : all).map((x) => price(s, x));
  const [low, high] = [Math.min(...costs), Math.max(...costs)];
  const other = winter ? 'twice that once the snow goes' : 'half of that in winter';
  if (costs.length === 0) return 'one ennui for each day that they had, and half of that in winter';
  return `${low === high ? low : `${low} to ${high}`} ennui whenever there is that much${aside.n > 0 ? ` beside the ${aside.n} that are put by${word ? ` for ${word.name}` : ''}` : ''}, as things stand${d ? `, for all of ${d.name}` : ''}, and ${other}`;
}
/** The day of the year, in the last of winter, on which it is said that the evenings are getting shorter: three days before they are short. */
const SHORTER = 21;
/** Whoever is old enough to listen, also in bed. */
export const listens = (s: Hamlet, p: Person): boolean => p.trait !== 'goat' && p.name !== s.soul && p.at !== 'edge' && !elsewhere(s, p) && age(s, p) >= 2;

/** Who has asked, and is there to be told: whoever has gone to the Edge since is not. */
export const askerOf = (s: Hamlet): Person | undefined => s.people.find((p) => p.id === s.asks.who && listens(s, p));

/** Somebody would like to know what one of the dead was like, and there is nobody else to ask. */
function evening(s: Hamlet, ctx: Ctx) {
  const { asks } = s;
  if (asks.ever && s.day % YEAR === SHORTER && ctx.now - ctx.here <= ALONE && tellable(s).length > 0) ctx.tell('shorter', 9);
  if (asks.who !== 0 && !(s.people.some((p) => p.id === asks.who && listens(s, p)) && s.dead.some((d) => d.id === asks.of))) [asks.who, asks.of] = [0, 0];
  if (s.story < ASKING || !EVENINGS.includes(s.day % YEAR) || (!asks.ever && (season(s.day) !== 3 || ctx.now - ctx.here > ALONE))) return;
  // Whoever would rather have it quiet is asked once in a season, and whoever has answered may be asked again.
  if (asks.who !== 0 && s.day - asks.day < 5) return;
  const all = tellable(s);
  if (all.length === 0) return;
  // The youngest who has a reason to ask, or else anybody, about any of them, and rather somebody else than the last time. No pairs are laid out for it: a month has thousands of evenings.
  let p: Person | undefined;
  let d = all[ctx.roll(100, all.length)]!;
  for (const x of s.people) if (x.id !== asks.who && x.parents.length > 0 && listens(s, x)) {
    const parent = all.find((y) => x.parents.includes(y.id) && y.trait !== x.trait);
    if (parent) [p, d] = [x, parent];
  }
  const from = ctx.roll(101, s.people.length);
  for (let i = 0; !p && i < s.people.length; i++) {
    const x = s.people[(from + i) % s.people.length]!;
    if (x.id !== asks.who && x.trait !== d.trait && listens(s, x)) p = x;
  }
  if (!p) return;
  [asks.who, asks.of, asks.day] = [p.id, d.id, s.day];
  if (!asks.ever) {
    asks.ever = true;
    ctx.first('rule', 'evenings');
    // It can be decided on from now on, also by whoever has to save up for it.
    ctx.first('deed', 'tell');
    ctx.tell('asked-first', 11, { who: p.name, of: d.name });
  } else ctx.tell(p.parents.includes(d.id) ? 'asked-kin' : 'asked', 4, { who: p.name, of: d.name });
  ctx.signal('asked', `p${p.id}`);
}

/** Who will be listening when these two sit up: the one whom the dead one went home with, and the one who could not stand them. */
export function listening(s: Hamlet, p: Person, d: Dead): { widow?: Person; foe?: Person } {
  const [widow, foe] = [find(s, d.love ?? 0), find(s, d.hate ?? 0)];
  if (!grown(s, p)) return {};
  return {
    ...(widow && widow !== p && widow.love === 0 && p.love === 0 && widow.hate !== p.id && !kin(p, widow) && { widow }),
    ...(foe && s.bucket.whose !== 'nobody' && foe !== p && foe.hate === 0 && p.hate === 0 && foe.love !== p.id && { foe }),
  };
}

/** Who is like the dead one already, beside whoever would be told, and what nobody knows any more that takes somebody like that to come up with. */
export function wanting(s: Hamlet, d: Dead, p?: Person): { alike: Person[]; craft?: Craft } {
  const craft = FINDINGS.find((f) => f.trait === d.trait && s.found[f.craft] !== undefined && !(known(s) & f.bit))?.craft;
  return { alike: s.people.filter((x) => x !== p && x.trait === d.trait), ...(craft && { craft }) };
}

/** Whoever has heard all of somebody has something of them from then on, and with it the one they went home with and the one they could not stand. */
function tellAbout(s: Hamlet, ctx: Ctx, p: Person, d: Dead) {
  const trait = d.trait!;
  const { widow, foe } = listening(s, p, d);
  d.told = s.day;
  p.heard = (p.heard ?? 0) + 1;
  const kept = d.id === s.word.who && s.word.given;
  const passes = kept ? (d.knows ?? 0) & ~p.knows : 0;
  Object.assign(p, { trait, wish: WISH[trait], asked: 0, sulks: false, moved: 0 });
  if (s.asks.who === p.id) [s.asks.who, s.asks.of] = [0, 0];
  ctx.first('sense', `is-${trait}`);
  ctx.first('sense', 'purse');
  ctx.first('sense', 'alike');
  const data = { who: p.name, of: d.name, trait: TRAIT_SAY[trait] };
  ctx.first('rule', `told-${trait}`);
  if (kept) {
    // All of somebody: also what they knew.
    p.knows |= passes;
    s.lost = s.lost.filter((c) => !(passes & BIT[c]));
    Object.assign(s.word, { who: 0, given: false, till: s.day + QUIET });
    ctx.first('rule', 'word-kept');
    ctx.tell(passes ? 'word-kept' : 'word-kept-plain', 14, { ...data, what: listed(crafts(passes).map((c) => CRAFT_SAY[c])) });
  } else ctx.tell(`told-${trait}`, ctx.habit === 0 || ctx.now - ctx.here <= ALONE ? 11 : 5, data);
  if (d.love === p.id) ctx.tell('told-own', 8, data);
  if (widow) {
    [p.love, widow.love] = [widow.id, p.id];
    ctx.tell('told-love', 8, { ...data, with: widow.name });
  }
  if (foe) {
    [p.hate, foe.hate] = [foe.id, p.id];
    ctx.tell('told-hate', 8, { ...data, with: foe.name, it: over(s) });
  }
  // A habit gives nobody's word unless a card says so.
  if (p.heard >= 3 && ctx.habit === 0 && s.word.who === 0 && ctx.first('rule', 'thrice')) {
    Object.assign(s.word, { who: p.id, given: true, till: 0 });
    ctx.tell('told-thrice', 12, data);
  }
}

/** How it is written down what somebody was told, and by that it is known again. */
const sayTold = (p: { name: string }, d: { name: string }) => `to tell ${p.name} about ${d.name}`;
const KEPT = 'to keep your word, and tell ';
const sayKept = (p: { name: string }, d: { name: string }) => `${KEPT}${p.name} about ${d.name}`;
/** What came, while nobody was there, of your word and of what `spent` says that somebody was told about one of the dead: whoever had it from you is mostly dead by the morning. A habit may have kept your word meanwhile. */
export function became(was: Hamlet, s: Hamlet, spent: readonly Pick<Spent, 'what' | 'by'>[]): string | undefined {
  const owed = s.word.given && was.word.given && was.word.who === s.word.who && find(was, s.word.who) && s.dead.find((d) => d.id === s.word.who);
  if (owed) return `${owed.name} has died, and has your word. It takes ${price(s, owed)} ennui to keep it, and ${s.word.till - s.day > 1 ? `${s.word.till - s.day} days are` : 'one day is'} left.`;
  // A word is the player's own, whoever has kept it for them.
  const word = spent.findLast(({ what }) => what.startsWith(KEPT))?.what;
  // Whoever was told may have died in the evening already, and is known by name alone.
  const [, who = '', of = ''] = /tell (\S+) about (\S+)$/.exec(word ?? spent.findLast(({ by }) => by === 0)?.what ?? '') ?? [];
  const dead = [...s.dead, ...was.dead].filter((x) => x.name === of);
  // Names are given again, and what somebody knew is written down only of those who had your word.
  const [p, d] = [[...was.people, ...s.people].find((x) => x.name === who), dead.find((x) => word && x.knows !== undefined) ?? dead[0]];
  const there = p && find(s, p.id);
  if (word) {
    const kept = `You kept your word to ${of}.`;
    const mine = d?.knows ?? 0;
    const knew = crafts(mine);
    if (knew.length === 0) return `${kept} ${who} ${there ? 'has not forgotten any of it' : 'heard all of it, and has died since'}.`;
    const since = (say: string) => `${kept} ${there ? say.replace(/^./, (x) => x.toUpperCase()) : `${who} has died since, and ${say}`}.`;
    const lost = knew.find((c) => !alive(s, c));
    if (lost) return since(`nobody knows ${CRAFT_SAY[lost]} any more`);
    const has = [...(there ? [there] : []), ...s.people].find((x) => (x.knows & mine) === mine);
    return since(has ? `${has.name} knows everything that ${of} knew` : `nothing that ${of} knew is lost`);
  }
  if (!p || !d) return undefined;
  if (there) return there.trait === d.trait ? `${p.name} has not forgotten what you said about ${d.name}, and ${TRAIT_SAY[there.trait]}.` : undefined;
  const child = s.people.find((x) => x.parents.includes(p.id) && x.trait === d.trait);
  return `${p.name} has died, who knew from you what ${d.name} was like. ${child ? `${child.name} is their child, and ${TRAIT_SAY[child.trait]}` : 'Now it is only you again'}.`;
}

const listed = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

/** Whether they have been moved the one time that they let anybody move them. */
export const rooted = (p: Person): boolean => p.trait === 'stubborn' && p.moved > 0;

export const wise = (s: Hamlet) => s.years >= WISE;

/** Once a year they compare what they were told. Always the same, and sooner or later somebody sees it coming. */
function noticing(s: Hamlet, ctx: Ctx) {
  if (s.day % YEAR !== 2) return;
  const most = Object.keys(s.uses).reduce((a, b) => ((s.uses[b] ?? 0) > (s.uses[a] ?? 0) ? b : a), s.rule);
  // Two that take turns are still told apart: it takes more than a close year to forget the older one.
  if (most !== s.rule && (s.uses[most] ?? 0) > 2 * (s.uses[s.rule] ?? 0)) [s.rule, s.years] = [most, 0];
  else if (s.uses[s.rule]) s.years += 1;
  else s.years = 0;
  s.uses = {};
  if (s.years !== SUNG) return;
  const [who, to] = s.rule.split('|') as [string, string];
  ctx.tell('seen', 12, { who: who === '@it' ? 'whoever is next' : sayWho(who), to: sayWhere(to) });
}

/** The one who comes back. */
function returns(s: Hamlet, ctx: Ctx) {
  const m = s.memory;
  // The oldest stone has to be there to have their name on it, and at last the post, with somebody at the other end of it.
  const ready = m.granted < 2 ? s.found.graves !== undefined : (post(s) && s.left >= 2) || s.story >= LATE;
  if (m.due > 0 && s.story >= m.due && ready && s.story - s.news >= 2 && s.waits === '') return show(s, ctx, 'back');
  stands(s, ctx);
}

/** Whether they are where they asked to be. */
function stands(s: Hamlet, ctx: Ctx) {
  const m = s.memory;
  if (!m.asking || s.waits !== '') return;
  const p = s.people.find((x) => x.name === s.soul);
  if (!p || p.at !== p.wish) return;
  if (m.lives === 0) m.asking = false;
  else if (m.granted === 2) show(s, ctx, 'asks', p);
  else grant(s, ctx, p);
}

/** They have what they came back for. */
function grant(s: Hamlet, ctx: Ctx, p: Person) {
  const m = s.memory;
  m.asking = false;
  m.granted += 1;
  const what = m.from === '' || m.moves === 0 ? 'quiet' : m.snow ? 'snow' : 'moved';
  ctx.tell(`remembers-${Math.min(m.granted, 3)}-${what}`, 16, {
    who: p.name, from: m.from === '' ? 'my mother' : PLACE_SAY[m.from], to: PLACE_SAY[m.to === '' ? p.wish : m.to], moves: m.moves,
  });
  if (m.granted < 3) return;
  if (!post(s)) setPost(s, ctx);
  p.wish = 'edge';
  ctx.tell('asks', 16, { who: p.name });
}

/** The first in this order of those who fit and can be told where to stand, those a hand has put somewhere last. Nobody is sorted for it: habits ask at every call. */
function pickOf(s: Hamlet, fit: (p: Person) => boolean, order: (a: Person, b: Person) => number): Person | undefined {
  let best: Person | undefined;
  for (const p of s.people)
    if (fit(p) && able(s, p) && (!best || (p.kept === best.kept ? order(p, best) < 0 : best.kept))) best = p;
  return best;
}

/** Who a habit means. */
const WHO: Record<string, { say: string; pick(s: Hamlet, ctx: Ctx): Person | undefined }> = {
  '@it': { say: 'the one it is about', pick: (s, ctx) => find(s, said(ctx.subject)) },
  '@idle': { say: 'whoever is idle', pick: (s) => s.people.find((p) => p.at === '' && able(s, p)) },
  '@youngest': { say: 'the youngest', pick: (s) => pickOf(s, () => true, (a, b) => b.born - a.born) },
  '@oldest': { say: 'the oldest', pick: (s) => pickOf(s, () => true, (a, b) => a.born - b.born) },
  '@heir': {
    say: 'a child of the one it is about',
    pick: (s, ctx) => s.people.find((p) => able(s, p) && p.parents.includes(said(ctx.subject))),
  },
  '@knows': {
    say: 'whoever knows most',
    pick(s) {
      let best: Person | undefined;
      for (const p of s.people)
        if (p.knows !== 0 && p.at !== 'edge' && able(s, p) && (!best || (many(best.knows) - many(p.knows) || best.born - p.born) < 0)) best = p;
      return best;
    },
  },
  '@pupil': {
    say: 'the youngest who knows nothing',
    pick: (s) => pickOf(s, (p) => p.knows === 0, (a, b) => b.born - a.born),
  },
};
/** Where somebody stands, stood or lies, for whoever is to go there as well. Nobody is sent out after those who have gone to the Edge. */
const beside = (one: { at: Place | '' } | undefined): Place | '' => (one && one.at !== 'edge' ? one.at : '');
/** Where a habit means. */
const WHERE: Record<string, { say: string; pick(s: Hamlet, ctx: Ctx, who: Person): Place | '' }> = {
  '@wish': { say: 'where they want to be', pick: (_, __, who) => who.wish },
  '@there': {
    say: 'where the one it is about stands',
    pick: (s, ctx) => beside(find(s, said(ctx.subject)) ?? s.dead.find((d) => d.id === said(ctx.subject))),
  },
  '@parent': {
    say: 'where their parent stood',
    pick: (s, _, who) => beside(s.people.find((p) => who.parents.includes(p.id)) ?? s.dead.find((d) => who.parents.includes(d.id))),
  },
  '@bare': {
    say: 'at the emptiest place',
    pick(s) {
      const n: Partial<Record<Place | '', number>> = {};
      for (const p of s.people) n[p.at] = (n[p.at] ?? 0) + 1;
      return s.open.filter((x) => x !== 'edge').reduce((a, b) => ((n[b] ?? 0) < (n[a] ?? 0) ? b : a));
    },
  },
};
/** The signals that are about somebody who can still be told where to stand. */
const ABOUT_ONE = ['grown', 'quarrel', 'wish', 'strike', 'last', 'cough', 'ending', 'shows'];
const sayWho = (who: string): string => WHO[who]?.say
  ?? (who.startsWith('@from-') ? `someone from ${PLACE_SAY[who.slice(6) as Place]}` : `someone who ${TRAIT_SAY[who.slice(4) as Trait]}`);
/** Everybody a card can be about, and by what they are looked for. */
const whoCan = (s: Hamlet, traits: readonly Trait[]): Option[] => [
  ...Object.keys(WHO).map((value) => ({ value, sort: 'One of them all' })), ...s.open.filter((x) => x !== 'edge').map((x) => ({ value: `@from-${x}`, sort: 'By where they stand' })),
  ...traits.map((t) => ({ value: `@is-${t}`, sort: 'By what they are like' })),
].map((o) => ({ ...o, say: sayWho(o.value) }));
/** Whether it says where to stand without saying who it is about. */
const standing = (to: string) => ['@wish', '@bare', '@parent'].includes(to) || (to !== 'edge' && (PLACES as readonly string[]).includes(to));
const sayWhere = (to: string): string => WHERE[to]?.say ?? `at ${PLACE_SAY[to as Place]}`;
const from = (s: Hamlet, at: string) => pickOf(s, (p) => p.at === at, (a, b) => a.since - b.since || a.id - b.id);

/** Which of the dead a habit means. */
const OF: Record<string, { say: string; pick(all: Dead[], s: Hamlet, ctx: Ctx, who: Person | undefined): Dead | undefined }> = {
  '@asked': { say: 'whoever they have asked about', pick: (all, s, _, who) => (who && s.asks.who === who.id ? all.find((d) => d.id === s.asks.of) : undefined) },
  '@it': { say: 'the one it is about', pick: (all, _, ctx) => all.find((d) => d.id === said(ctx.subject)) },
  '@last': { say: 'whoever died last', pick: (all) => all[0] },
  '@word': { say: 'whoever had your word', pick: (all, s) => (s.word.given ? all.find((d) => d.id === s.word.who) : undefined) },
  '@parent': { say: 'a parent of theirs', pick: (all, _, __, who) => all.find((d) => who?.parents.includes(d.id)) },
};
/** Short enough to be read whole on a phone. */
const sayOf = (of: string) => OF[of]?.say ?? `somebody who ${of === '@is-tells' ? 'kept no secret' : WAS[of.slice(4) as Trait]}`;
const ofWhom = (s: Hamlet, arg: string, ctx: Ctx, p: Person | undefined): Dead | undefined =>
  (arg.startsWith('@is-') ? tellable(s).find((d) => d.trait === arg.slice(4)) : (OF[arg]?.pick(tellable(s), s, ctx, p) ?? tellable(s).find((d) => d.id === said(arg))));
/** Why there is nothing to tell them, or nobody to tell it to. */
function untold(s: Hamlet, args: Args, ctx: Ctx): string {
  const p = who(s, args.who ?? '', ctx);
  const d = ofWhom(s, args.of ?? '', ctx, p);
  if (!s.asks.ever) return 'nobody had asked about the dead yet';
  if (!p) return nobody(s, args.who ?? '', ctx);
  const name = midway(p);
  if (!d && args.of === '@it') {
    const it = find(s, said(ctx.subject));
    return it ? `it was about ${midway(it)}, who was alive` : said(ctx.subject) === 0 ? NOT_ABOUT : 'there was nothing left of them but a name, if that';
  }
  if (!d) return args.of === '@asked' ? `${name} had not asked about anybody` : args.of === '@word' ? (promised(s) ? `${midway(promised(s)!)}, who had your word, was alive` : 'nobody had your word') : args.of === '@parent' ? `no parent of ${name} lay on the Hill, or none with a name left`
    : args.of?.startsWith('@is-') ? `none of the dead whose names are left ${WAS[args.of.slice(4) as Trait]}` : 'there was nothing left of them but a name, if that';
  if (!listens(s, p)) return p.trait === 'goat' ? 'the goat would not listen' : p.name === s.soul ? `${name} knew all that` : p.at === 'edge' || elsewhere(s, p) ? `${name} was not there` : `${name} was too small to sit still for it`;
  if (p.trait === d.trait) return `${name} ${WAS[p.trait]} already, like ${d.name}`;
  if (ctx.habit !== 0 && ctx.ennui >= price(s, d)) return `what there was had been put by for ${saved(s, ctx).say}`;
  return `it takes ${price(s, d)} ennui to tell all of ${d.name}, and there was less than that`;
}

function who(s: Hamlet, arg: string, ctx: Ctx): Person | undefined {
  const one = WHO[arg];
  if (one) return one.pick(s, ctx);
  if (arg.startsWith('@from-')) return from(s, arg.slice(6));
  // The goat never works, and can be put anywhere all the same.
  if (arg === '@is-goat') return s.people.find((p) => p.trait === 'goat' && p.hurt <= s.day);
  if (arg.startsWith('@is-')) {
    const trait = arg.slice(4);
    return pickOf(s, (p) => p.trait === trait, (a, b) => a.id - b.id);
  }
  return find(s, said(arg));
}
/** Whether they stand where a hand has put them only some days ago. */
export const isHeld = (s: Hamlet, p: Person): boolean => p.held > s.day;
/** Whom a card means that says where to stand. For whoever is not told by a hand, those whom one has just put somewhere are not there, unless it is about them. */
function whom(s: Hamlet, arg: string, ctx: Ctx): Person | undefined {
  const free = ctx.habit === 0 || arg === '@it' || arg.startsWith('p') || !s.people.some((p) => isHeld(s, p));
  return who(free ? s : { ...s, people: s.people.filter((p) => !isHeld(s, p)) }, arg, ctx);
}
/** Whether something is wrong with them there that the hand can hardly have meant: a cough, or somebody beside them whom they cannot stand. */
const amiss = (s: Hamlet, p: Person): boolean => p.ill > s.day || (p.hate !== 0 && find(s, p.hate)?.at === p.at);
/** Whether they are left there, also by a card that is about them. */
const leftThere = (s: Hamlet, p: Person, ctx: Ctx): boolean => ctx.habit !== 0 && isHeld(s, p) && !amiss(s, p);
function where(s: Hamlet, arg: string, ctx: Ctx, person: Person): Place | '' {
  return WHERE[arg]?.pick(s, ctx, person) ?? (s.open.includes(arg as Place) ? (arg as Place) : '');
}

/** Who can be put where, as `can` has just found it. What a deed touches is asked right after that, and then it is done: to look for them each time is dear. */
let meant: { s: Hamlet; args: Args; subject: string; p: Person; to: Place } | undefined;
const justMeant = (s: Hamlet, args: Args, ctx: Ctx) => (meant?.s === s && meant.args === args && meant.subject === ctx.subject ? meant : undefined);

/** Whether anybody else can go to the Edge without the rest going hungry. */
export const spared = (s: Hamlet): boolean => s.people.filter((p) => p.at === 'edge').length <= s.people.length >> 2;

/** Children may go to the School early; everyone else waits until they are grown. */
export const mayStand = (s: Hamlet, p: Person, at: Place) =>
  p.at !== at && p.at !== 'edge' && p.hurt <= s.day && s.open.includes(at)
  && (at !== 'edge' || (p.trait !== 'goat' && p.name !== s.soul && s.people.length > 3 && spared(s)))
  && (grown(s, p) || (at === 'school' && age(s, p) >= 2));

const goatless = (s: Hamlet): string => (s.people.some((p) => p.trait === 'goat') ? 'the goat was not in the village' : 'there was no goat');
/** What keeps somebody from being sent anywhere. */
const unfit = (s: Hamlet, p: Person): string => (elsewhere(s, p) ? 'was not in the village' : !grown(s, p) ? 'was still a child' : p.hurt > s.day ? 'was hurt' : p.ill > s.day ? 'was ill' : p.sulks ? 'had sat down and would not work' : 'was waiting to hear about the Edge');
const NOT_ABOUT = 'it was not about anybody there';
/** Why nobody is meant by it. */
function nobody(s: Hamlet, arg: string, ctx: Ctx): string {
  const people = s.people.filter((p) => p.trait !== 'goat');
  /** `some` is what all of them are called together. */
  const why = (all: readonly Person[], none: string, some: string) => {
    const how = new Set(all.map((p) => unfit(s, p)));
    return all.length === 0 ? none : `${all.length === 1 ? midway(all[0]!) : some} ${[...how].join(', or ')}`;
  };
  if (arg === '@is-goat') return goatless(s);
  if (['@it', '@heir'].includes(arg) && said(ctx.subject) === 0) return NOT_ABOUT;
  if (arg.startsWith('@is-')) return why(people.filter((p) => p.trait === arg.slice(4)), `there was nobody who ${WAS[arg.slice(4) as Trait]}`, 'everybody like that');
  if (arg.startsWith('@from-')) return why(people.filter((p) => p.at === arg.slice(6)), `nobody stood at ${PLACE_SAY[arg.slice(6) as Place]}`, `everybody at ${PLACE_SAY[arg.slice(6) as Place]}`);
  if (arg === '@idle') return why(people.filter((p) => p.at === ''), 'everybody had a place already', 'everybody who was idle');
  if (arg === '@heir') return why(people.filter((p) => p.parents.includes(said(ctx.subject))), 'they had no child there', 'every child of theirs');
  if (arg === '@knows') return why(people.filter((p) => p.knows !== 0), 'nobody knew anything', 'everybody who knew something');
  if (arg === '@pupil' && people.some((p) => able(s, p))) return 'everybody who could be sent knew something';
  if (arg === '@it' || arg.startsWith('p')) {
    const dead = s.dead.find((d) => d.id === said(arg === '@it' ? ctx.subject : arg));
    return dead ? `${midway(dead)} was dead` : 'they were not there any more';
  }
  return why(people, 'there was nobody left', 'everybody');
}
/** Why they cannot be put there. */
function hindered(s: Hamlet, p: Person, arg: string, to: Place | '', ctx: Ctx): string {
  const name = midway(p);
  if (to === '') return arg === '@wish' ? `${name} did not want to be anywhere` : arg === '@parent' ? `no parent of ${name} was known to have stood anywhere`
    : arg !== '@there' ? 'there was no such place' : said(ctx.subject) === 0 ? NOT_ABOUT : find(s, said(ctx.subject))?.at === 'edge' ? 'the one it was about had gone to the Edge' : 'the one it was about did not stand anywhere';
  if (!s.open.includes(to)) return arg === '@wish' ? `${name} wanted to be somewhere that was not there yet` : 'there was no such place yet';
  if (elsewhere(s, p)) return `${name} was not in the village`;
  if (p.at === to) return `${name} stood at ${PLACE_SAY[to]} already`;
  if (p.at === 'edge') return `${name} was at the Edge, and nobody could be called back from there`;
  if (p.hurt > s.day) return `${name} was hurt`;
  if (!grown(s, p)) return to === 'school' ? `${name} was too small even for the School` : `${name} was still a child`;
  if (p.trait === 'goat') return 'the goat would not stay at the Edge';
  if (p.name === s.soul) return p.wish === 'edge' ? `${name} was waiting to be let go` : `${name} looked at the light out there, and shook their head: not yet`;
  return s.people.length > 3 ? 'nobody else could be spared' : 'there were too few of them to let one go';
}
/** Why a hand cannot put them there, or why they are still where they were after it has tried. */
export function whyNot(s: Hamlet, p: Person, to: Place): string {
  if (!grown(s, p) && p.trait !== 'goat') return `${p.name} is still a child${!s.open.includes('school') ? ', and stays by the doors' : to === 'school' ? ', and too small even for the School' : age(s, p) < 2 ? ', and does not leave the doors yet' : '. Children go nowhere but to the School'}.`;
  const why = mayStand(s, p, to) ? `${midway(p)} had been moved once, and had decided that was plenty` : hindered(s, p, to, to, { subject: '' } as Ctx);
  return `${why[0]!.toUpperCase()}${why.slice(1)}.`;
}
/** A name inside a sentence. A few begin with an article. */
const midway = (p: { name: string }): string => p.name.replace(/^The /, 'the ');

const subject = (s: Hamlet, ctx: Ctx) => find(s, said(ctx.subject));
/** The word for the soil, in those of the cards. */
export const soilSay = (soil: number): string => (soil >= 900 ? 'black' : soil >= 800 ? 'good' : soil >= 700 ? 'fair' : soil >= 600 ? 'thin' : 'grey');
const TENTHS = [100, 200, 300, 400, 500, 600, 700, 800];

const GIFTS: readonly Option[] = [{ value: 'grain', say: 'grain' }, { value: 'wood', say: 'wood' }, { value: 'goat', say: 'the goat' }];
/** Something of theirs for the thing on the post. What comes of it depends on what it was, and nobody wants the same twice. */
const leave = (gift: string, what: string, can: (s: Hamlet) => boolean, short: (s: Hamlet) => string, go: (s: Hamlet, ctx: Ctx) => void, wasted: (s: Hamlet) => void): DeedSpec<Hamlet> => ({
  say: `leave ${what}`, answers: 'post', about: ['gave'],
  can: (s) => s.thing && can(s),
  because: (s) => (s.thing ? short(s) : 'there was nothing on the post'),
  touches: (s) => [{ what: 'edge', say: `left ${what.replace(/ (on|at) the post$/, '')} there` },
    ...(gift === 'goat' ? [] : [{ what: gift === 'grain' ? 'field' : 'wood', say: `took ${what}`.replace(/ on the post$/, ' to leave them on the post'), less: String(s.day) }])],
  act(s, _, ctx) {
    s.thing = false;
    if (ctx.habit === 0) s.hand = ctx.now;
    ctx.first('sense', 'gave');
    if (s.gave === gift) {
      wasted(s);
      s.same += 1;
      ctx.first('failure', 'same');
      // Whoever is out there helps themselves in the end.
      const near = s.same > 2 && s.people.length > 6 && s.people.filter((p) => grown(s, p) && p.trait !== 'goat' && !elsewhere(s, p) && !stays(s, p) && !needed(s, p) && !p.kept);
      const p = near && near[ctx.roll(49, Math.max(1, near.length))];
      if (p) die(s, ctx, p, 'taken');
      else ctx.tell('leave-same', 5);
      return false;
    }
    [s.gave, s.same] = [gift, 1];
    go(s, ctx);
    return true;
  },
});

/** A habit that has just been written hears of what was so before it was there. */
function waiting(s: Hamlet, ctx: Ctx) {
  for (const p of s.people) {
    const about = `p${p.id}`;
    if (p.trait === 'goat' || p.at === 'edge' || elsewhere(s, p) || !grown(s, p)) continue;
    if (p.sulks) ctx.signal('strike', about);
    else if (p.ill > s.day) ctx.signal('cough', about);
    else if (able(s, p) && p.at === '') ctx.signal('grown', about);
    else if (able(s, p) && p.asked > 0 && p.at !== p.wish) ctx.signal('wish', about);
  }
  if (s.short.grain) ctx.signal('hungry');
  if (s.short.fuel) ctx.signal('cold');
  if (s.tired) ctx.signal('tired');
  if (s.dark > 0) ctx.signal('dark');
  const last = fading(s);
  if (last) ctx.signal('last', `p${last.who.id}`);
  if (s.lost.length > 0) ctx.signal('lost');
  if (s.thing) ctx.signal('post');
  if (s.asks.who !== 0) ctx.signal('asked', `p${s.asks.who}`);
  if (s.word.who !== 0 && !s.word.given) ctx.signal('word', `p${s.word.who}`);
}

export const hamlet: Pastime<Hamlet> = {
  id: 'hamlet',
  no: 2,
  name: 'Hamlet',
  v: 10,
  migrations: {
    1: (old) => ({ ...(old as Hamlet), story: (old as Hamlet).day, waits: '', holder: 0, customs: [], left: 0, news: (old as Hamlet).day, odd: [],
      people: (old as Hamlet).people.map((p) => ({ ...p, kept: false })) }),
    2: (old) => ({ ...(old as Hamlet), choice: '', until: 0, spot: 'field', about: 0, pair: [], thing: false, gave: '', same: 0, seen: (old as Hamlet).story,
      memory: { ...(old as Hamlet).memory, nod: 0, nods: 0 },
      odd: [...(old as Hamlet).odd, ...((old as Hamlet).people.some((p) => p.trait === 'goat') ? ['goat'] : [])] }),
    3: (old) => ({ ...(old as Hamlet), uses: {}, rule: '', years: 0 }),
    4: (old) => ({ ...(old as Hamlet), written: '' }),
    5: (old, life) => ({ ...(old as Hamlet), way: (old as Hamlet).open.includes('edge') ? POST : 0, missed: Math.min((old as Hamlet).deaths, YOURS), were: (old as Hamlet).people.length, grace: 0, dawn: life.now,
      just: { day: -9, moved: [], died: [] } }),
    6: (old) => ({ ...(old as Hamlet), asks: { who: 0, of: 0, day: 0, ever: false } }),
    7: (old) => ({ ...(old as Hamlet), word: { who: 0, given: false, till: 0 } }),
    8: (old) => ({ ...(old as Hamlet), yours: [], people: (old as Hamlet).people.map((p) => ({ ...p, held: p.kept ? p.since + HELD : 0 })) }),
    // They have been at it for as long as anybody has asked about the dead, and nobody has counted. Whoever is not speaking to somebody now is where it is told from.
    9: (old) => {
      const s: Hamlet = { ...(old as Hamlet), bucket: noBucket() };
      for (const p of s.people) {
        const foe = s.people.find((x) => x.id === p.hate && x.id > p.id);
        if (foe) quarrelled(s, p, foe, p.at === '' ? '' : PLACE_SAY[p.at]);
      }
      if (!s.asks.ever) return s;
      s.bucket.n = Math.max(s.bucket.n, 2);
      // Of whoever began it there is a name left, on a stone.
      const [a, ...more] = tellable(s);
      const b = more.find((d) => d.trait !== a!.trait);
      if (s.bucket.sides.length === 0 && b) s.bucket.sides = [a!, b].map(({ name, trait }) => ({ name, trait: trait! }));
      return s;
    },
  },

  begin(ctx) {
    const s: Hamlet = {
      day: 0, story: 0, seen: 0, waits: '', holder: 0, customs: [], left: 0, news: 0, odd: [], choice: '', until: 0, spot: 'field', about: 0, pair: [], thing: false, gave: '', same: 0, hand: ctx.now, idle: 0, next: 1, people: [], dead: [], asks: { who: 0, of: 0, day: 0, ever: false }, word: { who: 0, given: false, till: 0 }, bucket: noBucket(), deaths: 0, grain: 260, fuel: 120, soil: 900, open: ['field', 'wood'],
      found: {}, lost: [], brewing: {}, lastFind: 0, short: { grain: false, fuel: false }, dark: 0, holy: '', cough: 94, tired: false, soul: '',
      memory: { lives: 0, granted: 0, from: '', to: '', snow: false, moves: 0, due: 0, asking: false, nod: 0, nods: 0 },
      uses: {}, rule: '', years: 0, written: '', way: 0, missed: 0, were: 0, grace: 0, dawn: ctx.now, just: { day: 0, moved: [], died: [] }, yours: [],
    };
    const p = join(s, ctx, 'looks', -8, [], 1);
    s.soul = p.name;
    if (ctx.again === 0) {
      ctx.tell('begin', 10, { who: p.name });
      return s;
    }
    // They have been at it for a while, and have kept to what was last said.
    WAITING.forEach((trait, i) => join(s, ctx, trait, 0 - GROWN - ctx.roll(3 + i * 2, 5), [], 2 + i * 3));
    s.memory.granted = 1;
    const orders = ctx.before.flatMap(({ dos, done }) => dos.filter((d) => d.p === 'hamlet' && d.key === 'put' && standing(d.args.to ?? '')).slice(0, 1).map(({ args }) => ({ to: args.to!, done })));
    s.written = orders.sort((a, b) => b.done - a.done)[0]?.to ?? 'field';
    ctx.tell('begin-again', 10, { who: p.name });
    return s;
  },

  beats: { looked: DAY, folded: DAY * SLOW },
  beat(s, plain) {
    const ctx = heeding(s, plain);
    // Beats stay short while days are long, so that the first touch after an absence is felt at once.
    if (!ctx.folded && ctx.now - ctx.here > HOUR && ++s.idle < SLOW) return DAY;
    s.idle = 0;
    // It is one long night on which they tell about the bucket, and nobody grows older or goes hungry over it as long as somebody listens.
    if (matters(s) && s.bucket.told > 0 && ctx.now - s.bucket.when <= LOOKING) return DAY;
    if (ctx.now - ctx.here < HOUR && ctx.written >= s.dawn) waiting(s, ctx);
    s.dawn = ctx.now;
    const counts = ctx.counts(DAY * SLOW);
    s.day += 1;
    tellPlace(s, ctx);
    const settler = ctx.world('settler', 0);
    for (const p of s.people) {
      if (p.trait === 'goat' ? ctx.world('goat', false) : p.id === settler) leaves(s, p);
      else if (elsewhere(s, p)) p.hurt = s.day;
    }
    if (s.waits !== '' && (ctx.folded || ctx.now - s.hand <= LOOKING)) reveal(s, ctx, s.waits, find(s, s.holder));
    if (s.waits === '' && (watched(s, ctx) || s.story - s.seen < UNSEEN)) s.story += ctx.again > 0 ? HURRY : 1;
    if (watched(s, ctx)) s.seen = s.story;
    if (ctx.now - ctx.here <= ALONE) s.were = s.people.length;
    if (s.choice !== '' && s.day >= s.until) choose(s, ctx, CHOICES[s.choice]![0]);
    if (overnight(ctx)) s.grace = s.day + TEACH;
    if (s.day < s.grace) putOff(s, ctx);
    // Backwards, since the dead leave the list.
    for (let i = s.people.length - 1; i >= 0; i--) {
      const p = s.people[i]!;
      if (stays(s, p)) {
        if (s.day === p.till && (p.at !== 'edge' || p.id === s.holder) && p.id !== s.word.who) ctx.tell('overdue', 14, { who: p.name });
      } else if (s.day >= p.till) die(s, ctx, p, 'died');
      else if (custom(s, 'reckoning') && p.till - s.day === 7 && grown(s, p) && p.trait !== 'goat') ctx.signal('ending', `p${p.id}`);
      else if (age(s, p) === GROWN && p.at === '') {
        ctx.tell('grown', 2, { who: p.name, trait: TRAIT_SAY[p.trait] });
        ctx.signal('grown', `p${p.id}`);
        inherit(s, ctx, p);
      }
    }
    // They are there before anybody could have said that they are ready.
    if (s.day === 1 && ctx.again > 0) for (const p of s.people) if (p.at === '' && grown(s, p) && p.name !== s.soul && p.trait !== 'goat') ctx.signal('grown', `p${p.id}`);
    if (s.day % YEAR === 18) {
      ctx.tell('winter', 4, alive(s, 'calendar') ? { known: 1 } : {});
      ctx.signal('snow');
    } else if (s.day % YEAR === 0) ctx.signal('thaw');
    else if (s.day % YEAR === 13 && alive(s, 'calendar')) ctx.signal('frost');
    if (s.people.length > 0) work(s, ctx, counts);
    arrivals(s, ctx);
    scripture(s, ctx);
    for (let turn = 0; turn <= s.people.length >> 3; turn++) company(s, ctx, turn);
    omens(s, ctx);
    goat(s, ctx);
    cough(s, ctx);
    procession(s, ctx);
    errands(s, ctx);
    finds(s, ctx);
    customs(s, ctx);
    oddDay(s, ctx);
    lessons(s, ctx);
    nights(s, ctx);
    wishes(s, ctx);
    faith(s, ctx);
    noticing(s, ctx);
    returns(s, ctx);
    evening(s, ctx);
    words(s, ctx);
    if (ctx.now - ctx.here <= ALONE) matter(s, ctx);
    if (s.lost.length > 0 && s.day % 8 === 0) ctx.signal('lost');
    return ctx.folded && !ctx.looked ? DAY * SLOW : DAY;
  },

  signals: {
    grown: { say: 'someone is ready to work' },
    died: { say: 'someone dies' },
    quarrel: { say: 'two people fall out' },
    wish: { say: 'someone asks to be elsewhere' },
    strike: { say: 'someone sits down and will not work' },
    last: { say: 'the last who knows something grows old' },
    hungry: { say: 'the grain runs low' },
    cold: { say: 'there is not wood enough' },
    tired: { say: 'the field is worn out' },
    cough: { say: 'someone starts to cough' },
    snow: { say: 'the snow comes' },
    frost: { say: 'winter is a week away' },
    thaw: { say: 'the snow goes' },
    dark: { say: 'their sky goes dark' },
    dawn: { say: 'their sky comes back' },
    lost: { say: 'something is forgotten' },
    few: { say: 'there are hardly any of them left' },
    ending: { say: 'someone has a week left' },
    shows: { say: 'someone has something to show you', once: true },
    post: { say: 'there is something on the post at the Edge', once: true },
    asked: { say: 'someone asks about the dead', quiet: true },
    word: { say: 'someone asks for your word', quiet: true },
    beaten: { say: 'the bucket is beaten at the Watch' },
  },

  senses: {
    grain: { say: 'the grain', read: (s) => s.grain, steps: TENTHS, show: (v) => `${Number(v) / 10} sacks` },
    fuel: { say: 'the wood pile', read: (s) => s.fuel, steps: TENTHS, show: (v) => `${Number(v) / 10} armfuls` },
    soil: { say: 'the soil', read: (s) => s.soil, steps: [500, 600, 700, 800, 900], show: (v) => (Number(v) % 100 === 0 && Number(v) >= 500 && Number(v) <= 900 ? soilSay(Number(v)) : String(v)) },
    light: { say: 'their sky', read: (_, ctx) => ctx.world('light', 700), steps: [150, 400, 600, 800], show: (v) => ({ 150: 'dusk', 400: 'grey', 600: 'fair', 800: 'bright' })[Number(v)] ?? String(v) },
    wish: {
      say: 'the mood of the one it is about', read: (s, ctx) => { const p = subject(s, ctx); return p && p.at !== p.wish ? 'unhappy' : 'content'; },
      show: (v) => (v === 'unhappy' ? 'unhappy where they are' : 'content'), options: () => [{ value: 'unhappy', say: 'unhappy where they are' }, { value: 'content', say: 'content' }],
    },
    knows: {
      say: 'the head of the one it is about', read: (s, ctx) => ((subject(s, ctx)?.knows ?? 0) !== 0 ? 'something' : 'nothing'),
      show: (v) => (v === 'something' ? 'full of something' : 'empty'), options: () => [{ value: 'something', say: 'full of something' }, { value: 'nothing', say: 'empty' }],
    },
    people: { say: 'how many people there are', read: (s) => s.people.filter((p) => p.trait !== 'goat').length, steps: [4, 6, 8, 10, 12, 15, 18] },
    rarest: {
      say: 'the number who know the rarest thing',
      read: (s) => Math.min(...FINDINGS.filter((f) => s.found[f.craft] !== undefined).map((f) => s.people.filter((p) => p.knows & f.bit).length), 20),
      steps: [1, 2, 3, 4],
    },
    gave: { say: 'what was last left on the post', read: (s) => s.gave, show: (v) => GIFTS.find((o) => o.value === v)?.say ?? 'nothing', options: () => GIFTS },
    left: { say: 'the days left to the one it is about', read: (s, ctx) => { const p = subject(s, ctx); return p ? Math.max(0, p.till - s.day) : 0; }, steps: [3, 6, 10, 15, 20] },
    purse: { say: 'your ennui', read: (_, ctx) => ctx.ennui, steps: [10, 20, 30, 40, 50, 60, 80, 100, 200] },
    alike: {
      say: 'the number like the one it is about',
      // Somebody who has just died is asked about as well.
      read: (s, ctx) => { const trait = (subject(s, ctx) ?? s.dead.find((d) => d.id === said(ctx.subject)))?.trait; return s.people.filter((x) => x.trait === trait).length; }, steps: [1, 2, 3, 4, 5],
    },
    bucket: bucketSense(() => PLACE_SAY),
    ...Object.fromEntries(TRAITS.map((t) => [`is-${t}`, {
      say: WAY[t], read: (s: Hamlet, ctx: Ctx) => (subject(s, ctx)?.trait === t ? 'yes' : 'no'),
      show: (v: Value) => LIKE[v === 'yes' ? 0 : 1]!, options: () => ['yes', 'no'].map((value, i) => ({ value, say: LIKE[i]! })),
    }])),
    ...Object.fromEntries((['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge'] as const).map((x) => [`at-${x}`, {
      say: `the number at ${PLACE_SAY[x]}`, read: (s: Hamlet) => working(s, x), steps: [1, 2, 3, 4, 5, 6, 8],
    }])),
  },

  deeds: {
    put: {
      say: 'put {who} {to}',
      chore: 'telling people where to stand',
      called: ({ who: whom = '', to = '' }) => `put ${whom.startsWith('p') ? 'somebody' : sayWho(whom)} ${sayWhere(to)}`,
      answers: 'grown',
      about: ['wish', 'knows'],
      starts: (signal = ''): Args => (ABOUT_ONE.includes(signal) ? {} : { who: '@youngest' }),
      slots: [
        {
          name: 'who',
          options: (s, forHabit): readonly Option[] => (forHabit
            ? whoCan(s, TRAITS.filter((t) => t !== 'goat' || s.story >= GOAT_DAY))
            : s.people.map((p) => ({ value: `p${p.id}`, say: p.name }))),
        },
        {
          name: 'to',
          options: (s, forHabit): readonly Option[] => [
            ...s.open.map((x) => ({ value: x, say: `at ${PLACE_SAY[x]}` })),
            ...(forHabit ? Object.entries(WHERE).map(([value, { say }]) => ({ value, say })) : []),
          ],
        },
      ],
      fits(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        if (!p) return [];
        return [
          ...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`),
          `who=@is-${p.trait}`,
          ...(p.at !== '' && from(s, p.at) === p ? [`who=@from-${p.at}`] : []),
          `to=${args.to}`,
          ...Object.keys(WHERE).filter((k) => WHERE[k]!.pick(s, ctx, p) === args.to).map((k) => `to=${k}`),
        ];
      },
      can(s, args: Args, ctx) {
        meant = undefined;
        const p = whom(s, args.who ?? '', ctx);
        const to = p && where(s, args.to ?? '', ctx, p);
        if (!p || !to || !mayStand(s, p, to) || leftThere(s, p, ctx)) return false;
        meant = { s, args, subject: ctx.subject, p, to };
        return true;
      },
      because(s, args, ctx) {
        // Where nobody else would do it is one of those who are left where they are.
        const p = whom(s, args.who ?? '', ctx) ?? who(s, args.who ?? '', ctx);
        const to = p && where(s, args.to ?? '', ctx, p);
        if (p && to && mayStand(s, p, to) && isHeld(s, p)) return `you had put ${midway(p)} at ${PLACE_SAY[p.at as Place]} yourself, and no habit undoes that for some days`;
        return p ? hindered(s, p, args.to ?? '', to ?? '', ctx) : nobody(s, args.who ?? '', ctx);
      },
      touches(s, args, ctx) {
        const just = justMeant(s, args, ctx);
        const p = just?.p ?? whom(s, args.who ?? '', ctx) ?? who(s, args.who ?? '', ctx);
        const to = just?.to ?? (p ? where(s, args.to ?? '', ctx, p) : args.to?.startsWith('@') ? '' : (args.to ?? ''));
        const from = p?.at ?? (args.who?.startsWith('@from-') ? args.who.slice(6) : '');
        if (to === '' || (p && rooted(p))) return [];
        const name = p ? midway(p) : 'somebody';
        return [{ what: to, say: `put ${name} there` }, ...(from !== '' && from !== to ? [{ what: from, say: `took ${name} from ${PLACE_SAY[from as Place]} to ${PLACE_SAY[to as Place]}`, ...(p && able(s, p) && { less: `p${p.id}` }) }] : []),
          ...(p ? [{ what: `p${p.id}`, say: `put them at ${PLACE_SAY[to as Place]}` }] : [])];
      },
      act(s, args, ctx) {
        const just = justMeant(s, args, ctx);
        meant = undefined;
        const p = just?.p ?? whom(s, args.who ?? '', ctx)!;
        const to = just?.to ?? (where(s, args.to ?? '', ctx, p) as Place);
        if (ctx.habit === 0) s.hand = ctx.now;
        if (rooted(p)) {
          ctx.first('failure', 'refused');
          ctx.tell('refused', 5, { who: p.name, at: PLACE_SAY[to] });
          return false;
        }
        // What they ask for is what was done with the last of them, whatever is done with this one meanwhile.
        if (p.name === s.soul && !s.memory.asking) {
          s.memory.from = p.at;
          s.memory.to = to;
          s.memory.snow = season(s.day) === 3;
          s.memory.moves += p.at === '' ? 0 : 1;
        }
        ctx.first('sense', `at-${to}`);
        if (to === 'edge') {
          p.left = p.at;
          if (ctx.habit === 0) p.sent = true;
        }
        if (ctx.habit !== 0) today(s).moved.push({ who: p.name, to });
        p.at = to;
        p.since = s.day;
        p.lesson = 0;
        p.asked = 0;
        p.sulks = false;
        p.moved += 1;
        // Where they are at home is still where they were put before.
        if (to !== 'edge') [p.kept, p.held] = [ctx.habit === 0, ctx.habit === 0 ? s.day + HELD : 0];
        const rule = `${args.who}|${args.to}`;
        if (ctx.habit !== 0 && p.trait !== 'goat') s.uses[rule] = (s.uses[rule] ?? 0) + 1;
        const stale = ctx.habit !== 0 && p.trait !== 'goat' && wise(s) && s.rule === rule;
        if (stale) {
          ctx.first('failure', 'wise');
          ctx.tell('wise', 6, { who: p.name, at: PLACE_SAY[to] });
        }
        // A habit is not thanked at once: that would be over before anybody had read who came.
        if (p.name === s.soul && ctx.habit === 0) stands(s, ctx);
        return !stale;
      },
    },
    tell: {
      say: 'tell {who} of {of}',
      chore: 'telling them about the dead',
      called: ({ who: whom = '', of = '' }) => `tell ${whom.startsWith('p') ? 'somebody' : sayWho(whom)} of ${of.startsWith('p') ? 'one of the dead' : sayOf(of)}`,
      answers: 'asked',
      about: ['purse', 'alike'],
      starts: (signal = ''): Args => (signal === 'asked' ? { who: '@it', of: '@asked' } : signal === 'died' ? { who: '@heir', of: '@it' } : { who: ABOUT_ONE.includes(signal) ? '@it' : '@youngest', of: '@last' }),
      slots: [
        {
          name: 'who',
          options: (s, forHabit): readonly Option[] => (forHabit
            ? whoCan(s, BORN)
            : s.asks.ever ? s.people.filter((p) => listens(s, p)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []),
        },
        {
          name: 'of',
          options: (s, forHabit): readonly Option[] => (forHabit ? [...Object.keys(OF).map((value) => ({ value, say: sayOf(value), sort: 'One of the dead' })), ...BORN.map((t) => ({ value: `@is-${t}`, say: sayOf(`@is-${t}`), sort: 'By what they were like' }))]
            : tellable(s).map((d) => ({ value: `p${d.id}`, say: d.name }))),
        },
      ],
      fits(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        const d = ofWhom(s, args.of ?? '', ctx, p);
        if (!p || !d) return [];
        return [
          ...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`), `who=@is-${p.trait}`,
          ...Object.keys(OF).filter((k) => OF[k]!.pick(tellable(s), s, ctx, p) === d).map((k) => `of=${k}`), ...(ofWhom(s, `@is-${d.trait}`, ctx, p) === d ? [`of=@is-${d.trait}`] : []),
        ];
      },
      can(s, args, ctx) {
        // A hand that nobody told to has nothing to say.
        if (!s.asks.ever || ctx.habit < 0) return false;
        const p = who(s, args.who ?? '', ctx);
        const d = ofWhom(s, args.of ?? '', ctx, p);
        return !!p && !!d && listens(s, p) && p.trait !== d.trait && ctx.ennui >= price(s, d) + (ctx.habit !== 0 ? saved(s, ctx).n - (d.id === s.word.who ? putBy(s) : 0) : 0);
      },
      because: untold,
      costs: (s, args, ctx) => takes(s, args.of ?? '', ctx),
      touches(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        const d = ofWhom(s, args.of ?? '', ctx, p);
        return p && d ? [{ what: `p${p.id}`, say: `told them what ${d.name} was like` }] : [];
      },
      act(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx)!;
        const d = ofWhom(s, args.of ?? '', ctx, p)!;
        ctx.spend(price(s, d), (d.id === s.word.who && s.word.given ? sayKept : sayTold)(p, d));
        if (ctx.habit === 0) s.hand = ctx.now;
        tellAbout(s, ctx, p, d);
        // What a habit has spent is noticed when the next thing is to be paid for.
        if (ctx.habit !== 0 && ctx.ennui < Math.min(...tellable(s).map((x) => price(s, x)))) {
          ctx.first('failure', 'spent');
          ctx.tell('spent', 9, ctx.ennui > 0 ? { some: 1 } : {});
        }
        return true;
      },
    },
    promise: {
      say: 'give them your word', answers: 'word', light: true,
      costs: (s) => { const p = find(s, s.word.who); return `${p ? `about ${Math.max(age(s, p), p.till - p.born)} ennui` : 'one ennui for each day that they had'}, later`; },
      can: (s) => !s.word.given && find(s, s.word.who) !== undefined,
      because: (s) => (promised(s) ? `${midway(promised(s)!)} had it already` : 'nobody had asked for your word'),
      touches: (s) => [{ what: `p${s.word.who}`, say: 'gave them your word' }],
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        s.word.given = true;
        ctx.tell('word-given', 9, { who: promised(s)!.name });
        return true;
      },
    },
    release: {
      say: 'take your word back', light: true, about: ['purse'],
      can: (s) => s.word.given && s.dead.some((d) => d.id === s.word.who),
      because: (s) => (promised(s) ? `${midway(promised(s)!)} was alive, and could have heard it` : 'nobody had your word'),
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        ctx.tell('word-back', 9, { of: promised(s)!.name, ...(!s.open.includes('hill') && { bare: 1 }) });
        Object.assign(s.word, { who: 0, given: false, till: s.day + YEAR });
        return true;
      },
    },
    feast: {
      say: 'call a feast', answers: 'quarrel', about: ['grain'],
      costs: (s) => (s.grain < 250 ? '20 sacks, out of 25 or more' : '20 sacks'),
      can: (s) => alive(s, 'feasts') && s.grain >= 250 && s.people.length >= 4,
      because: (s) => (!alive(s, 'feasts') ? 'nobody alive knew how to give a feast' : s.grain < 250 ? 'there were not even 25 sacks of grain' : 'there were too few of them for a feast'),
      touches: (s) => [{ what: 'field', say: 'took 20 sacks for a feast', less: String(s.day) }],
      act(s, _, ctx) {
        s.grain -= 200;
        if (ctx.habit === 0) s.hand = ctx.now;
        const sour = s.people.filter((p) => p.hate !== 0).length;
        for (const p of s.people) p.hate = 0;
        ctx.tell(sour > 0 ? 'feast' : 'feast-idle', sour > 0 ? 6 : 3, { n: sour });
        return sour > 0;
      },
    },
    see: {
      say: 'see what it is', answers: 'shows', handOnly: true, light: true,
      can: (s) => s.waits !== '',
      act(s, _, ctx) {
        s.hand = ctx.now;
        reveal(s, ctx, s.waits, find(s, s.holder));
        return true;
      },
    },
    // A choice that comes once in a life has nothing for a habit to repeat.
    ...Object.fromEntries(Object.entries(CHOICES).flatMap(([odd, ways]) => ways.map((way): [string, DeedSpec<Hamlet>] => [way.key, {
      say: way.say, handOnly: true, light: true,
      can: (s) => s.choice === odd,
      act(s, _, ctx) {
        s.hand = ctx.now;
        choose(s, ctx, way);
        return true;
      },
    }]))),
    'leave-grain': leave('grain', 'ten sacks on the post', (s) => s.grain >= 200 && s.people.length < MOST, (s) => (s.grain < 200 ? 'there were not even 20 sacks of grain' : 'there was no room for anybody else'), (s, ctx) => {
      s.grain -= 100;
      const other = guest(s, ctx);
      ctx.tell('leave-grain', 6, { guest: other.name, trait: TRAIT_SAY[other.trait] });
    }, (s) => { s.grain -= 100; }),
    'leave-wood': leave('wood', 'ten armfuls on the post', (s) => s.fuel >= 200, () => 'there were not even 20 armfuls of wood', (s, ctx) => {
      s.fuel -= 100;
      s.soil = Math.min(RICH, s.soil + 300);
      ctx.tell('leave-wood', 6);
    }, (s) => { s.fuel -= 100; }),
    'leave-goat': leave('goat', 'the goat at the post', (s) => s.people.some((p) => p.trait === 'goat' && !elsewhere(s, p)), goatless, (s, ctx) => {
      Object.assign(s.people.find((p) => p.trait === 'goat')!, { at: '', kept: false, held: 0 });
      s.grain = Math.min(FULL, s.grain + 50);
      ctx.tell('leave-goat', 6);
    }, (s) => { Object.assign(s.people.find((p) => p.trait === 'goat')!, { at: '', kept: false, held: 0 }); }),
    unwrite: {
      say: 'have the stone by the doors turned round', handOnly: true, light: true,
      can: (s, _, ctx) => s.written !== '' && s.people.some((p) => p.at !== '' && p.name !== s.soul) && s.day > 2 && ctx.again > 0,
      act(s, _, ctx) {
        s.hand = ctx.now;
        ctx.first('rule', 'unwritten');
        ctx.tell('unwritten', 12, { to: sayWhere(s.written) });
        s.written = '';
        return true;
      },
    },
    nod: {
      say: 'nod to the one who came back', handOnly: true, light: true,
      can: (s) => s.memory.lives > s.memory.nod && s.people.some((p) => p.name === s.soul),
      act(s, _, ctx) {
        const p = s.people.find((x) => x.name === s.soul)!;
        s.hand = ctx.now;
        s.memory.nod = s.memory.lives;
        s.memory.nods += 1;
        p.till += 6;
        ctx.tell(`nod-${Math.min(s.memory.nods, 3)}`, 12, { who: p.name });
        return true;
      },
    },
    let: {
      say: 'let them walk past the post', handOnly: true, light: true,
      can: (s) => s.memory.granted >= 3 && s.people.some((p) => p.name === s.soul && p.wish === 'edge'),
      act(s, _, ctx) {
        const p = s.people.find((x) => x.name === s.soul)!;
        s.people.splice(s.people.indexOf(p), 1);
        ctx.tell('gone', 20, { who: p.name, nods: s.memory.nods });
        ctx.crack();
        return true;
      },
    },
    ...bucketDeeds(() => PLACE_SAY),
  },

  memories: {
    offer: (s) => [
      ...s.people.filter((p) => grown(s, p) && !(p.trait === 'goat' && elsewhere(s, p))).sort((a, b) => crafts(b.knows).length - crafts(a.knows).length || a.id - b.id).map((p): Keepsake => ({
        kind: 'person', key: String(p.id), say: p.name, parting: PARTING[p.trait], data: { name: p.name, trait: p.trait, knows: p.knows },
        more: p.trait === 'goat' ? 'Is a goat. It has views.' : `${p.name} ${TRAIT_SAY[p.trait]}${p.knows ? `, and knows ${crafts(p.knows).map((c) => CRAFT_SAY[c]).join(', and ')}` : ''}.${p.name === s.soul ? ' Remembers you.' : ''}`,
      })),
      ...s.customs.map((key): Keepsake => ({ kind: 'law', key, say: CUSTOM_SAY[key], more: 'They do it, and nobody knows why.', data: key })),
    ],
    take(s, { kind, data }, ctx) {
      if (kind === 'law') {
        s.customs.push(data as Custom);
        if (data === 'reckoning') ctx.first('sense', 'left');
        ctx.first('rule', data as Custom);
        return ctx.tell('keptlaw', 9, { what: CUSTOM_SAY[data as Custom] });
      }
      const { name, trait, knows } = data as { name: string; trait: Trait; knows: number };
      // Whoever is here under that name has had it for less long.
      const other = s.people.find((p) => p.name === name && p.name !== s.soul);
      const p = join(s, ctx, trait === 'looks' ? 'gentle' : trait, 0 - GROWN - 1, [], 50, name === s.soul ? `The other ${name}` : name);
      if (other) other.name = NAMES.find((x) => !s.people.some((q) => q.name === x))!;
      p.till = trait === 'goat' ? 400 : 34;
      p.knows = knows;
      if (trait === 'goat') s.odd.push('goat');
      // Whatever they know how to do, they have made room for.
      for (const f of FINDINGS) {
        if (!(knows & f.bit)) continue;
        s.found[f.craft] = 0;
        ctx.first('rule', f.craft);
        if (f.craft === 'road') setPost(s, ctx);
        if (!f.opens || s.open.includes(f.opens)) continue;
        s.open.push(f.opens);
        ctx.first('place', f.opens);
      }
      ctx.first('rule', 'kept');
      ctx.tell(trait === 'goat' ? 'keptgoat' : 'kept', 10, { who: p.name });
    },
  },

  takes: {
    // Seen elsewhere, and from that moment not here.
    goat(s) {
      const p = s.people.find((x) => x.trait === 'goat');
      if (p) leaves(s, p);
    },
    boots: (_, __, ctx) => ctx.tell('boots', 15),
  },

  gives: {
    asking,
    owed: (s) => putBy(s) + setBy(s),
    people: (s) => s.people.filter((p) => p.trait !== 'goat').map((p) => ({ id: p.id, name: p.name, trait: p.trait, at: p.at })),
    deaths: (s) => s.deaths,
    winter: (s) => season(s.day) === 3,
  },

  fares: {
    by: 'who was at work, what was in store and what they knew',
    parts,
    lacks,
    words: {
      people: ['more people', 'fewer people'], up: ['more of them at work', 'fewer of them at work'],
      grain: ['grain for more of them', 'grain for fewer of them'], wood: ['wood for more of them', 'wood for fewer of them'],
      places: ['more places in use', 'fewer places in use'], known: ['more that they knew', 'less that they knew'],
    },
    say: (mean) => (mean < 250 ? 'Not much of a village yet, or not much of one any more.' : mean < 400 ? 'Some people, making do.' : mean < 600 ? 'A village, with some idea of what it was doing.'
      : mean < FULL_VILLAGE ? 'A proper village, with something still missing.' : 'A full village, with something put by for the winter.'),
  },

  tales: {
    ...bucketTales,
    boots: { say: [() => 'Boots have gone through the village, five abreast and in step, without asking the way. Everybody stood in their doors. Afterwards they swept the street, and then swept it again.'] },
    begin: { say: [(d) => `${d.who} has put down what they were carrying. They are still looking at you.`] },
    'begin-again': { say: [(d) => `There are some of them here already. ${d.who} has put down what they were carrying, and says to the others: “There. What did I tell you.”`] },
    written: { say: [(d) => `Nobody told ${d.who} anything, so ${d.who} went to look at the stone by the doors. It says: put them ${d.to}. It is in your words. They have been keeping to it for years.`] },
    heeds: { many: 'people who did what is written', say: [(d) => `${d.who} read the stone, and went to ${d.at}.`] },
    doubt: { say: [(d) => `${d.who} has read the stone by the doors, and asks who wrote it, and when, and whether they are sure.`] },
    unwritten: { say: [(d) => `They have turned the stone round. It no longer says to put anybody ${d.to}. There is something on the back as well, but it is only a drawing of a hand.`] },
    kept: { say: [(d) => `${d.who} is here as well. ${d.who} has come the whole way from the last life on foot, and would like to know where to stand.`] },
    keptgoat: { say: [() => 'There is a goat. It is the same goat. It has not explained how.'] },
    keptlaw: { say: [(d) => `They have a custom, and cannot say who started it. ${d.what}.`] },
    came: { say: [
      (d) => `${d.who} comes out to see what the matter is. ${d.who} ${d.trait}.`,
      (d) => `A door opens. ${d.who}, who ${d.trait}, wants to know who said they could stop working.`,
    ] },
    stranger: { many: 'strangers, one shoe each', say: [
      (d) => `${d.who} walked in out of the dark with one shoe. ${d.who} ${d.trait}.`,
      (d) => `Somebody new. ${d.who}, who ${d.trait}, and does not say where from.`,
    ] },
    grown: { many: 'children who have grown up', say: [
      (d) => `${d.who} is done being a child, and ${d.trait}.`,
      (d) => `${d.who} ${d.trait}, and has started asking what to do all day.`,
    ] },
    born: { many: 'births', say: [
      (d) => `${d.a} and ${d.b} have a child. ${d.who}. Everyone agrees about the name for once.`,
      (d) => `${d.who} is born, loudly. ${d.a} blames ${d.b}.`,
      (d) => `${d.who}. Belongs to ${d.a} and ${d.b}, and has already dropped something.`,
      (d) => `One more: ${d.who}. ${d.b} says it has ${d.a}’s ears. ${d.a} says nothing.`,
      (d) => `${d.a} went home with a stomach ache and came back with ${d.who}.`,
      (d) => `${d.who} was there in the morning. ${d.b} is telling everybody how it was. ${d.a} knows how it was.`,
      (d) => `There is ${/^[AEIOU]/.test(String(d.who)) ? 'an' : 'a'} ${d.who} now. ${d.a} has slept since, and ${d.b} has not.`,
    ] },
    love: { many: 'couples', say: [
      (d) => `${d.a} and ${d.b} have started walking back from ${d.at} the long way.`,
      (d) => `At ${d.at}, ${d.a} laughs at something ${d.b} said. It was not funny.`,
      (d) => `${d.b} has carried the same basket past ${d.a} four times today.`,
      (d) => `${d.a} has washed. At ${d.at} they are all looking at ${d.b}.`,
    ] },
    hate: { many: 'people not speaking to somebody', say: [
      (d) => `${d.a} and ${d.b} are not speaking. It is about a ${d.it ?? 'bucket'}.`,
      (d) => `${d.a} has said something about ${d.b}’s mother. Nobody at ${d.at} is saying anything.`,
      (d) => `${d.a} and ${d.b} are both at ${d.at}, and each of them says that nobody else is.`,
      (d) => `${d.a} has moved a ${d.it ?? 'bucket'} away from ${d.b}’s ${d.it ?? 'bucket'}.`,
    ] },
    mended: { many: 'grudges dropped, on your supposed instructions', say: [(d) => `${d.a} forgave ${d.b}, in front of witnesses, on instructions they believe are yours.`, (d) => `${d.a} has shaken hands with ${d.b}. It is said that you wanted it. Both of them washed afterwards.`] },
    fight: { many: 'fights', bad: true, say: [
      (d) => `${d.a} and ${d.b} came to blows at ${d.at}. Whoever stood them next to each other might have known.`,
      (d) => `Blood at ${d.at}. ${d.a} says ${d.b} started it. ${d.b} cannot say much at the moment.`,
      (d) => `${d.a} hit ${d.b} with the nearest thing at ${d.at}. The nearest thing was a shovel.`,
      (d) => `It was about the ${d.it ?? 'bucket'} after all. ${d.a} and ${d.b} have both let go of it now.`,
    ] },
    'asked-first': { say: [(d) => `${d.who} has asked the light what ${d.of} was like. Nobody down there remembers it as you do. You remember all of it. That is rather the trouble.`] },
    asked: { many: 'questions about the dead', say: [
      (d) => `${d.who} is sitting up late, and would like to hear about ${d.of}.`,
      (d) => `“What was ${d.of} like,” says ${d.who}, to nobody, and waits.`,
      (d) => `${d.who} has found something that belonged to ${d.of}, and is holding it up to the light.`,
      (d) => `Somebody has mentioned ${d.of} at supper. ${d.who} has stopped eating, and is looking up.`,
    ] },
    'asked-kin': { many: 'children asking after their parents', say: [
      (d) => `Everyone says that ${d.who} has ${d.of}’s ears. ${d.who} would like to know about the rest.`,
      (d) => `${d.who} wants to know what ${d.of} did all day, before there was a ${d.who}.`,
    ] },
    'told-thrifty': { many: `evenings about somebody who ${WAS.thrifty}`, say: [
      (d) => `You told ${d.who} about ${d.of} until it was light. ${d.who} has since picked every candle end off the floor, and will not say what for.`,
      (d) => `${d.of} kept the crusts in a tin. ${d.who} wants to know where the tin is.`,
      (d) => `You told ${d.who} how ${d.of} mended the same cup for years. ${d.who} has gone to look for it.`,
    ] },
    'told-counts': { many: `evenings about somebody who ${WAS.counts}`, say: [
      (d) => `${d.who} listened to all of ${d.of}, and says that you have left out a day.`,
      (d) => `${d.who} knows now how many steps it was from ${d.of}’s door to the well, and has gone out to check.`,
      (d) => `You said that ${d.of} had a good many days. ${d.who} asked how many, and was up all night with the answer.`,
    ] },
    'told-afraid': { many: `evenings about somebody who ${WAS.afraid}`, say: [
      (d) => `${d.who} had never thought about the dark. Now ${d.who} has heard what ${d.of} thought about it, and asks for the door to be left open.`,
      (d) => `${d.who} asked how ${d.of} got through the nights. You said: with the door open. ${d.who} got up and opened it.`,
      (d) => `You told ${d.who} what ${d.of} used to hear at night. ${d.who} has begun to hear it.`,
    ] },
    'told-hungry': { many: `evenings about somebody who ${WAS.hungry}`, say: [
      (d) => `You were telling ${d.who} about ${d.of} until the bread was gone. It is ${d.of}’s appetite. ${d.who} looks surprised at it.`,
      (d) => `${d.of} never left a table before it was empty. You told ${d.who} so, at table. It is empty.`,
      (d) => `${d.who} has heard what ${d.of} could eat at one sitting, and is looking into it.`,
    ] },
    'told-gentle': { many: `evenings about somebody who ${WAS.gentle}`, say: [
      (d) => `${d.who} cried at the right places, and at some others, and has been carrying spiders out of doors since, as ${d.of} did.`,
      (d) => `You told ${d.who} how ${d.of} used to close a door. Nobody has heard ${d.who} close one since.`,
      (d) => `${d.of} buried a wren once, under a stone. ${d.who} asked where, and has taken it something.`,
    ] },
    'told-sings': { many: `evenings about somebody who ${WAS.sings}`, say: [
      (d) => `You cannot tell anybody about ${d.of} without doing the song. ${d.who} has been singing it since, and gets it right, which you did not.`,
      (d) => `${d.who} asked how it went, the one that ${d.of} used to sing. You only had the beginning. ${d.who} has found the rest.`,
      (d) => `There is singing from where ${d.who} is. Those who knew ${d.of} have stopped, with a bucket in each hand.`,
    ] },
    'told-why': { many: `evenings about somebody who ${WAS.why}`, say: [
      (d) => `You told ${d.who} how ${d.of} lived, and what ${d.of} died of. “Why,” says ${d.who}. It has not stopped.`,
      (d) => `${d.of} asked things that nobody had an answer to. You passed a few of them on to ${d.who}, who has added some.`,
      (d) => `You had got as far as ${d.of}’s first question. ${d.who} would like to have that one answered before you go on.`,
    ] },
    'told-tells': { many: `evenings about somebody who ${WAS.tells}`, say: [
      (d) => `You told ${d.who} about ${d.of}, in confidence. By breakfast everybody had it, with improvements.`,
      (d) => `${d.who} promised to keep to themselves what you said about ${d.of}. ${d.of} used to promise that as well.`,
      (d) => `You told ${d.who} one thing about ${d.of} that nobody was to know. Somebody has already asked you about it.`,
    ] },
    'told-restless': { many: `evenings about somebody who ${WAS.restless}`, say: [
      (d) => `${d.who} got up in the middle of ${d.of}, and sat down, and got up. They have not sat down properly since.`,
      (d) => `You told ${d.who} how far ${d.of} used to walk of an evening. ${d.who} left before the end, to see how far that is.`,
      (d) => `${d.who} heard all about ${d.of} walking up and down, and is wearing a path in the same place.`,
    ] },
    'told-stubborn': { many: `evenings about somebody who ${WAS.stubborn}`, say: [
      (d) => `You told ${d.who} about ${d.of}, all of it. ${d.who} says that it was not like that, and will hear no more about it.`,
      (d) => `You told ${d.who} that ${d.of} never gave way. ${d.who} said that ${d.of} was right, and will not hear the other side.`,
      (d) => `${d.of} once sat on a chair for two days to make a point. ${d.who} has asked which chair.`,
    ] },
    'told-own': { many: 'evenings with somebody who had been there', say: [(d) => `${d.who} went home with ${d.of}, and knew all of it, and corrected you twice, and asked you to go on.`] },
    'told-love': { many: 'people who had been listening at the door', say: [(d) => `${d.with} went home with ${d.of} once, and had been listening at the door. ${d.with} came in and sat down next to ${d.who}, to hear the end of it.`] },
    'told-hate': { many: 'grudges told along with the rest', say: [(d) => `${d.with} never could stand ${d.of}, heard you through the wall, and is not speaking to ${d.who} now. You ought to have left out the ${d.it ?? 'bucket'}.`] },
    'told-thrice': { many: 'people who asked whether they would be told about', say: [(d) => `${d.who} has heard about a good many people by now, and asks whether anybody will be told about ${d.who}. You said that you would see to it. You have said so out loud, and it counts.`] },
    'word-asked': { many: 'people who wanted to know whether they would be told about', say: [
      (d) => `${d.who} has not many days left, and has been counting who will remember them. Would you tell somebody about ${d.who}, when it is over? They would like to have your word.`,
      (d) => `“When I am ${d.bare ? 'dead' : 'on the Hill'},” says ${d.who}, to the light, “will you tell one of them? All of it?” ${d.who} is waiting for an answer.`,
      (d) => `${d.who} has tidied up, and sat down where you can see them. It is about being told about, afterwards. They would like you to say it out loud.`,
    ] },
    'word-given': { many: 'people who had your word', say: [
      (d) => `You have given ${d.who} your word. ${d.who} has nodded, and gone to tell the others, who do not believe it.`,
      (d) => `“Good,” says ${d.who}. They have begun to talk louder since, and more clearly, so that you get it right.`,
      (d) => `${d.who} has your word, and has asked for nothing else.`,
    ] },
    'word-kept': { many: 'words that were kept', say: [
      (d) => `You had given ${d.of} your word, and ${d.who} has had all of it now. It got light in the middle. At the end ${d.who} knew ${d.what}, and could not say when that had been explained.`,
      (d) => `All of ${d.of}, from the first day on, as you had said you would. ${d.who} did not get up once. ${d.of} is no less dead, and ${d.who} knows ${d.what}.`,
      (d) => `${d.who} knows ${d.what}, in ${d.of}’s own words. You had kept those until somebody could use them.`,
    ] },
    'word-kept-plain': { many: 'words that were kept', say: [
      (d) => `You had given ${d.of} your word, and ${d.who} has had all of it now. ${d.of} never found out anything, and was never bored either. ${d.who} says that this is a lot to know about somebody.`,
      (d) => `All of ${d.of}, from the first day on, as you had said you would. ${d.who} asked whether that was true, about the bucket. You said that you had given your word.`,
    ] },
    'word-back': { many: 'words that were taken back', say: [
      (d) => `You have said that nobody will be told about ${d.of} after all. Somebody down there said that it was decent of you to say so. Nobody else said anything.`,
      (d) => `You have taken it back, about ${d.of}. ${d.bare ? 'They have talked about something else since, and a little louder than they need to.' : 'They have turned the stone a little, so that it does not face you.'}`,
    ] },
    'word-lost': { many: 'words that were not kept', bad: true, say: [
      (d) => `It has been a year, and nobody was told about ${d.of}. Nobody has said anything to you about it. They have only stopped asking for your word.`,
      (d) => `${d.bare ? `Nobody says ${d.of}’s name any more.` : `The name on ${d.of}’s stone can hardly be read any more.`} You were going to tell somebody. It is what everybody says about you now, kindly: that you were going to.`,
    ] },
    shorter: { many: 'winters that were nearly over', say: [
      () => 'The evenings are getting shorter. In three days they have to be up in the morning again, and it takes twice as long to tell anybody anything.',
      () => 'The icicles have begun to drip. Three more long evenings. After that you will have to tell most of it twice.',
      () => 'Somebody has looked at the seed, and then at the door. Three long evenings are left, for whoever has something to tell.',
    ] },
    spent: { many: 'nights on which there was nothing left to tell it with', bad: true, say: [(d) => (d.some ? 'That was nearly the last of it. You are still a little tired of something, and it is not enough to tell them about anybody.' : 'That was the last of it. You have told them everything you were tired of, and for the moment you are not tired of anything.')] },
    died: { many: 'funerals', say: [
      (d) => `${d.who} died at ${d.at}, after ${d.days} days. ${d.early ? 'That is not many, even as they count.' : 'That is a long life. They count differently.'}`,
      (d) => `${d.who} is dead. ${d.who} ${d.trait}, to the end.`,
      (d) => `They carried ${d.who} back from ${d.at}. It did not take many of them.`,
      (d) => `${d.who} lay down at ${d.at} and did not mind it.`,
    ] },
    yours: { many: 'people you had put somewhere yourself', say: [
      (d) => `${d.who} is dead, who ${d.trait}. It was you who sent ${d.who} to ${d.at}. They were still there.`,
      (d) => `${d.who} died at ${d.at}, where you had put them. Nobody has taken the place yet. They are leaving that to you.`,
      (d) => `They found ${d.who} at ${d.at} in the morning. Nobody had ever told ${d.who} that you do not mean it for ever.`,
    ] },
    'yours-1': { say: [(d) => `${d.who} is dead, who ${d.trait}. It was you who sent ${d.who} to ${d.at}. They were still there.`] },
    'yours-2': { say: [(d) => `They found ${d.who} at ${d.at} in the morning. Nobody had ever told ${d.who} that you do not mean it for ever.`] },
    'yours-3': { say: [(d) => `${d.who} died at ${d.at}, where you had put them. ${d.others ? 'Somebody else is standing there, and has not asked whose place it was.' : 'Nobody has taken the place yet. They are leaving that to you.'}`] },
    'yours-4': { say: [(d) => `${d.who} is dead. They had asked at ${d.at}, now and then, whether you still looked. They were always told yes.`] },
    'yours-5': { say: [(d) => `${d.who} died on the way to ${d.at}, early, so as not to keep you waiting.`] },
    'yours-6': { say: [(d) => `Nobody has moved ${d.who} away from ${d.at} yet. They thought that you would want to do it.`] },
    'soul-1': { say: [(d) => `${d.who} is dead again. They lay down at ${d.at} like somebody who knows the bed.`] },
    'soul-2': { say: [(d) => `${d.who} has died once more, at ${d.at}, without any fuss. They looked up first, to see whether you were there.`] },
    putoff: { many: 'mornings on which somebody put off dying', say: [
      (d) => `${d.who} ought to be dead, and ${d.others ? `nobody who knows ${d.what} has long left` : `is the only one who knows ${d.what}`}. They have asked whether it can wait until you are back.`,
      (d) => `${d.who} is holding on to the doorpost, and to ${d.what}. ${d.others ? 'Whoever else has it has not long left either' : 'Nobody else has it'}, and you are not there.`,
    ] },
    'way-1': { say: [(d) => `${d.who} went to look for the other light, and walked until they could not see their own feet. It is further off than the dark is. Nobody had a candle with them.`] },
    'way-2': { say: [(d) => `${d.who} had a light along, and got as far as the second night, and sat down for a moment. They woke up by the doors, facing the wrong way. It was nearer, they say. They could have done with somebody who does not sleep.`] },
    'way-3': { say: [(d) => `${d.who} was awake the whole way, and turned round when the bread was gone. It is three days to the light, or nine. Nobody had counted.`] },
    'way-4': { say: [(d) => `${d.who} had counted right, and was nearly there. Then somebody out there was humming, quite close, and it was not a tune that ${d.who} knew. ${d.who} says they did not run.`] },
    'way-same': { many: 'walks into the dark and back', say: [
      (d) => `${d.who} went as far as the last ones did, and looked at it, and came back.`,
      (d) => `${d.who} is back from the dark, and has nothing to add.`,
    ] },
    'way-idle': { many: 'evenings at the post', say: [(d) => `${d.who} sat by the post for some days. Nobody came. It is a good post, they say.`] },
    'way-quarrel': { many: 'walks cut short by an old story', bad: true, say: [
      (d) => `${d.a} and ${d.b} were sent out together. They got as far as the first hill before one of them mentioned the ${d.it ?? 'bucket'}. They came back by different ways.`,
      (d) => `${d.a} and ${d.b} each say that they would have got there, by themselves.`,
    ] },
    met: { many: 'people found in the dark', say: [
      (d) => `${d.who} did not find the light. ${d.who} found ${d.guest}, sitting on a sack, and brought back both. ${d.guest} ${d.trait}.`,
      (d) => `${d.who} came back with somebody who had been looking for a light as well, and had taken yours for it. ${d.guest} ${d.trait}.`,
    ] },
    hunger: { say: [(d) => `The last sack is empty. From now on the oldest goes without, so that the others need not. ${d.goat ? 'The oldest is the goat. It has eaten the sack.' : 'The oldest never go without for long.'}`] },
    starved: { many: 'people who said they had already eaten', bad: true, say: [
      (d) => `${d.who} said they had already eaten. They had not.`,
      (d) => `There was no grain, and ${d.who} was the oldest. They have a rule about that.`,
      (d) => `${d.who} gave their bread away, and said it was the crust they minded.`,
      (d) => `${d.who} was not hungry any more, and then was not there any more.`,
    ] },
    strayed: { many: 'people gone to look for the sky', bad: true, say: [
      (d) => `The sky was out, and ${d.who} walked off to find it.`,
      (d) => `Nobody was awake to stop ${d.who} walking into the dark.`,
      (d) => `${d.who} was last seen walking quite calmly in the wrong direction. It was too dark for there to be a right one.`,
    ] },
    froze: { many: 'days of burning furniture', bad: true, say: [() => 'They burnt the chairs. Then they sat on the floor and got older.', () => 'No wood, and snow to the sills.'] },
    winter: { say: [
      () => 'Snow. The field shuts.',
      (d) => (d.known ? 'It snows, on the day on which it was going to. Everyone has gone out to look at it all the same.' : 'It snows, as it does, to everyone’s surprise.'),
      () => 'The snow has come. By noon it has the place to itself.',
    ] },
    tired: { say: [
      () => 'The field gives less each time it is asked. It might like to be left alone.',
      () => 'The Field has gone the colour of the sky on a bad day. They keep asking it for more.',
    ] },
    goat: { stays: (s) => s.people.some((p) => p.trait === 'goat'), say: [() => 'There is a goat. Nobody brought it. It has looked at everyone in turn and seems to be waiting to be told what to do.'] },
    'goat-field': { say: [() => 'The goat has been put in charge of the Field, as it understands it. The Field is getting shorter.'] },
    'goat-wood': { say: [() => 'The goat walked into the Wood and climbed it. Nobody has an explanation they are happy with.'] },
    'goat-chandlery': { say: [() => 'The goat eats candles. It has eaten all of the candles. The sun will have to manage.'] },
    'goat-watch': { say: [() => 'The goat stands Watch. It does not blink. Everyone sleeps very well and does not discuss it.'] },
    'goat-hill': { say: [() => 'The goat has eaten the flowers off the Hill, one grave at a time, like someone reading.'] },
    'goat-school': { say: [() => 'The goat ate the alphabet. Lessons are suspended while they try to remember what was on it.'] },
    'goat-shrine': { say: [() => 'The goat stood in the Shrine for a whole day without moving. There has been a meeting about it, and it is now holy.'] },
    cough: { many: 'coughs that came from nowhere', say: [(d) => `${d.who} has a cough. ${d.alone ? `There is nobody else at ${d.at} to ask whether it is catching.` : `At ${d.at} they are all standing very close and asking whether it is catching.`}`] },
    spread: { many: 'coughs passed on', bad: true, say: [
      (d) => `${d.b} has the cough now. ${d.b} was standing next to ${d.a}.`,
      (d) => `The cough has gone round ${d.at}, from ${d.a} to ${d.b}, like good news.`,
      (d) => `${d.b} has caught it from ${d.a}. They share everything at ${d.at}.`,
    ] },
    dark: { say: [() => 'The sun has gone out. You know why. They have theories.', (d) => `Dark at noon. Down there they are blaming ${d.goatless ? 'each other' : 'the goat'}.`] },
    lost: { many: 'things nobody knows any more', bad: true, say: [
      (d) => `${d.who} was the last who knew ${d.what}. Nobody had thought to ask.`,
      (d) => `Nobody alive knows ${d.what} any more. It went with ${d.who}.`,
      (d) => `${d.who} has gone, and has taken ${d.what} along. It was probably not on purpose.`,
      (d) => `They are standing round ${d.away ? `where ${d.who} used to be` : d.who}, trying to remember ${d.what}. It was ${d.who} who used to remember.`,
    ] },
    lostnear: { many: 'things nearly passed on', bad: true, say: [
      (d) => `${d.who} was the last who knew ${d.what}, and was teaching ${d.pupil}. ${d.pupil} ${d.far}.`,
      (d) => `${d.who} ${d.away ? 'was gone' : 'died'} in the middle of explaining ${d.what} to ${d.pupil}, who ${d.far}.`,
    ] },
    'lost-many': { many: 'people who took all they knew along', bad: true, say: [
      (d) => `${d.who} was the last who knew ${d.what}. Nobody had thought to ask, not even once.`,
      (d) => `With ${d.who} went ${d.what}. They are standing round the place where it all was.`,
      (d) => `${d.who} knew ${d.what}, and nobody else did. It has got very quiet at supper.`,
    ] },
    'lostnear-many': { many: 'lives that were nearly explained in time', bad: true, say: [
      (d) => `${d.who} was the last who knew ${d.what}, and was teaching ${d.pupil}. ${d.pupil} ${d.far}, and that was with the first of them.`,
      (d) => `${d.who} ${d.away ? 'was gone' : 'died'} in the middle of explaining things to ${d.pupil}, who ${d.far}. That was the last of ${d.what}.`,
    ] },
    last: { many: 'people who were the last to know something', say: [
      (d) => `${d.who} is the only one left who knows ${d.what}, and has begun to lose their keys.`,
      (d) => `If anything happens to ${d.who}, nobody will know ${d.what}. Things do happen to ${d.who}.`,
      (d) => `Only ${d.who} knows ${d.what}, and explains it every evening to a chair.`,
      (d) => `${d.who} knows ${d.what}. Nobody else does, and ${d.who} has started sitting down halfway up things.`,
    ] },
    learnt: { many: 'lessons, mostly in getting it wrong', say: [
      (d) => `${d.who} has learnt ${d.what} from ${d.from}, mostly by getting it wrong.`,
      (d) => `${d.from} has explained ${d.what} to ${d.who} until ${d.who} gave in.`,
      (d) => `${d.who} knows ${d.what} now, nearly the way ${d.from} does. ${d.from} has noticed the nearly.`,
    ] },
    recalled: { many: 'things read off a stone', say: [
      (d) => `${d.who} spent so long reading the stones on the Hill that they worked out ${d.what} again.`,
      (d) => `It was on the stones the whole time: ${d.what}. ${d.who} is the first to have read to the end.`,
    ] },
    again: { many: 'discoveries, all of them made before', say: [
      (d) => `${d.who} has discovered ${d.what}, for the first time ever, again.`,
      (d) => `${d.who} has come up with ${d.what}. Whoever came up with it before could say something about that, and is not there any more.`,
    ] },
    wish: { many: 'requests', say: [
      (d) => `${d.who} ${d.trait}, and would like it noted that there is work at ${d.at}.`,
      (d) => `${d.who} keeps looking over at ${d.at}.`,
      (d) => `${d.who} has mentioned ${d.at}, and later mentioned having mentioned it.`,
    ] },
    strike: { many: 'people sitting down on purpose', bad: true, say: [
      (d) => `${d.who} asked for ${d.to} three times. Now ${d.who} is sitting down at ${d.at} until somebody moves them, and is quite good at it.`,
      (d) => `${d.who} has sat down at ${d.at} and will not work there. There was a request, about ${d.to}. There were several.`,
      (d) => `${d.who} is sitting at ${d.at} with their back to it. It is about ${d.to}. It has been about ${d.to} for some time.`,
    ] },
    feud: { many: 'grudges inherited with the furniture', say: [(d) => `${d.a} has never spoken to ${d.b}, but was brought up to hate them, and has started.`, (d) => `${d.a} has inherited a chair, a pot, and not speaking to ${d.b}.`] },
    lights: { say: [(d) => `${d.who} says there was another light last night, a long way out, going up and down. It is agreed that there was not.`] },
    'left-1': { say: [() => 'There is a button on the post at the Edge this morning. Everyone has counted their buttons. It is nobody’s.'] },
    'left-2': { say: [() => 'The button is gone from the post. There is an onion there now. It is felt that this was a good button.'] },
    'left-3': { say: [(d) => `They left a ${d.bare ? 'crust' : 'candle'} where the onion was. This morning there is a goose, tied by one leg, and very angry.`] },
    'left-4': { say: [() => 'The goose has been left out again, with a ribbon on. In the morning: a jar of muddy water. Nobody will say whose idea the ribbon was.'] },
    'odd-elder': { say: [(d) => `${d.who} walked in out of the dark, very old, and knows ${d.what}. ${d.who} says there are not two weeks left in them, and asks who is listening.`] },
    'odd-bees': { stays: (s) => s.choice === 'bees', say: [(d) => `Bees have come to ${d.at}, and there is already honey. Everybody there is standing extremely still.`] },
    'bees-take': { say: [(d) => `They fetched the honey out of ${d.at}. They are all lying down now, with a wet cloth. It is very good honey.`] },
    'bees-keep': { say: [() => 'Nobody has touched the bees. They have moved in, and everything that grows is a little beside itself.'] },
    'odd-flood': { stays: (s) => s.choice === 'flood', say: [() => 'There is a river at the end of the Field that was not there yesterday. It has stopped, and seems to be asking the way.'] },
    'flood-field': { say: [(d) => (d.bare ? 'The river went through the Field, found nothing there to take, and left the ground black. It seemed embarrassed.' : 'The river went through the Field, took half the grain and left the ground black. It did not look back.')] },
    'flood-wood': { say: [(d) => `The river went round by the Wood${d.bare ? ', where there was no pile for it to take. It' : ' and took half the pile with it. It'} left fish, which nobody had ordered.`] },
    'odd-stone': { stays: (s) => s.choice === 'stone', say: [(d) => `At ${d.at} they have dug up a stone with writing on it. It is older than writing. They are all standing round it with their hands behind their backs.`] },
    'stone-back': { say: [() => 'They have put the stone back and patted the earth flat. Everyone who touched it says they have not felt so well in years.'] },
    'stone-keep': { say: [(d) => `${d.who} sat in front of the stone until it was dark, and got up knowing ${d.what}. That is not what the stone says. ${d.who} is sure of that much.`] },
    'stone-plain': { say: [() => 'They have stood the stone up, and look at it in the evenings. It has not said anything they did not know.'] },
    'odd-theatre': { stays: (s) => s.choice === 'theatre', say: [() => 'They have hung up a sheet, with a candle behind it, and are making shadows. It is about somebody very large who looks after a candle. It is nearly the end.'] },
    'theatre-still': { say: [() => 'The large one on the sheet put the candle down. They all cried, and went home with people they had not been speaking to.'] },
    'theatre-wave': { say: [() => 'You moved, and so did the sheet. Nobody screamed. Everyone who had been sitting down is standing up, and has remembered a great deal of work.'] },
    'odd-twins': { stays: (s) => s.choice === 'twins', say: [(d) => `${d.a} and ${d.b} were found by the doors this morning, exactly alike and nearly grown. They finish each other’s bread.`] },
    'twins-alike': { say: [(d) => `Nobody can tell ${d.a} from ${d.b}, so nobody tries. You tell one of them something, and the other one nods.`] },
    'twins-ribbon': { say: [(d) => `${d.who} has a ribbon now, and has become somebody else to go with it. ${d.who} ${d.trait}.`] },
    'odd-choir': { stays: (s) => s.choice === 'choir', say: [() => 'They have begun to sing at night, all of them, on one note. Your candle leans over to hear it.'] },
    'choir-hear': { say: [() => 'They sang until it was light. Nobody has slept, and there is a good deal more candle than there was. It is best not to ask how.'] },
    'choir-hush': { say: [() => 'You said hush, or the draught did. They went to bed, and have slept so well that they look younger.'] },
    'odd-beloved': { stays: (s) => s.choice === 'beloved', say: [(d) => `Everybody is in love with ${d.who} this week. ${d.who} has not done anything, and would like it to stop.`] },
    'beloved-wait': { say: [(d) => `It passed. They could not all have ${d.who}, and are making do with each other. There will be children.`] },
    'beloved-bag': { say: [(d) => `${d.who} wears a bag now. Everyone has come to their senses and gone to chop wood, a little too hard.`] },
    'odd-statue': { stays: (s) => s.choice === 'statue', say: [() => 'They have built you, out of straw and worse. It is only the hand. It is very large, and it is upwind.'] },
    'statue-keep': { say: [(d) => `It is felt that you are pleased. Everyone has decided that where they stand is where they always wanted to be. It took a good deal of ${d.bare ? 'their own hair' : 'grain'} to stiffen it.`] },
    'statue-burn': { say: [() => 'They burnt the hand, in armfuls, once somebody had mentioned the snow. There was a smell. Nobody is looking up.'] },
    twin: { many: 'lessons nobody gave', say: [
      (d) => `${d.who} was taught ${d.what}. ${d.with} was not there, and knows it too.`,
      (d) => `Somebody asked ${d.with} about ${d.what}, to be funny. ${d.with} knew. It is ${d.who} who was taught.`,
    ] },
    'left-more': { many: 'things on the post', say: [(d) => `On the post this morning: ${d.what}.`] },
    'leave-same': { many: 'things left twice running, and taken without a word', bad: true, say: [() => 'They left the same as last time. It has been taken, and there is nothing there now but a feeling of having been a disappointment.'] },
    taken: { many: 'people taken along with the rest', bad: true, say: [(d) => `They left the same again. It has been taken, and so has ${d.who}, who was only standing next to it.`] },
    'leave-grain': { many: 'people paid for in grain', say: [
      (d) => `They left ten sacks at the post. In the morning the sacks were gone and ${d.guest} was there, brushing off crumbs. ${d.guest} ${d.trait}.`,
      (d) => `Ten sacks went in the night, and ${d.guest} came. It has been agreed not to call that a price. ${d.guest} ${d.trait}.`,
    ] },
    'leave-wood': { many: 'heaps of good earth', say: [
      () => 'They left ten armfuls at the post. Now there is a heap of black earth there, still warm. The Field has been told.',
      () => 'The wood was gone in the morning, and there was earth in its place, black and very tidy. It has been carried to the Field.',
    ] },
    'leave-goat': { many: 'nights the goat spent elsewhere', say: [
      () => 'They tied the goat to the post. In the morning it was back, fed, with a bell on. There had been a note. The goat has eaten the note.',
      () => 'The goat spent the night at the post and has come back rounder. It has somebody’s glove.',
    ] },
    seen: { say: [
      (d) => `They have worked you out. You put ${d.who} ${d.to}. There is a children’s song about it.`,
      (d) => `Somebody has chalked on a door what you are going to say next. It says: ${d.who}, ${d.to}. It has been right for years.`,
    ] },
    wise: { many: 'people who knew what you were going to say', bad: true, say: [
      (d) => `${d.who} was at ${d.at} before being told, with folded arms, and that is all ${d.who} is doing there.`,
      (d) => `${d.who} said it along with you, and went to ${d.at}, and stands there.`,
      (d) => `Nobody is surprised to find ${d.who} at ${d.at}, least of all ${d.who}. Very little is getting done.`,
    ] },
    refused: { many: 'refusals to be moved', say: [(d) => `${d.who} was moved once, and has decided that was plenty.`] },
    feast: { say: [() => 'They ate far too much and forgave each other. By tomorrow they will have forgotten why.'] },
    'feast-idle': { say: [() => 'A feast, for no reason at all. The best kind, they say. The grain has no opinion.'] },
    'hint-candles': { many: 'remarks about string', say: [(d) => `${d.who} saves string. There is a good deal of fat going to waste at ${d.at}.`, (d) => `${d.who} has a pocket full of string, and asks what is done with the fat at ${d.at}. Nothing is done with it.`] },
    'hint-watching': { many: 'nights lain awake', say: [(d) => `${d.who} does not sleep. If they were out at ${d.at} at night they could at least be useful.`, (d) => `${d.who} was up again all night, listening. It would be all the same to ${d.who} to do that at ${d.at}.`] },
    'hint-calendar': { many: 'complaints of having nothing left to count', say: [(d) => `${d.who} has run out of spoons to count, and has heard that ${d.at} is full of things.`, (d) => `${d.who} has counted everybody twice, and there are still as many. At ${d.at} there would be more to count.`] },
    'hint-feasts': { many: 'opinions about dinner', say: [(d) => `${d.who} has opinions about dinner, and would sooner tell them to ${d.at} than to the wall.`, (d) => `${d.who} has described a dinner, from the soup on. At ${d.at} they might have listened to the end.`] },
    'hint-graves': { many: 'thoughts about the dead behind the houses', say: [(d) => `There are dead behind the houses with nothing over them. ${d.who} thinks about it. It would be on the way to ${d.at}.`, (d) => `${d.who} went round behind the houses again, and stood there. There is nothing to read. It is a short way from there to ${d.at}.`] },
    'hint-lullaby': { many: 'songs at noon', say: [(d) => `${d.who} sings at noon, when nobody needs it. The nights at ${d.at} are very quiet.`, (d) => `${d.who} has been asked to sing somewhere else, or later. At ${d.at} it is late already.`] },
    'hint-letters': { many: 'questions, all of them why', say: [(d) => `${d.who} asked why four times before breakfast. Somebody at ${d.at} might be bored enough to answer.`, (d) => `${d.who} wants to know why it is called a why. They have more time for that at ${d.at}.`] },
    'hint-faith': { many: 'rumours about you', say: [(d) => `${d.who} says they know something about you, and will tell anyone at ${d.at}.`, (d) => `${d.who} has begun a sentence about you, and stopped. It would be finished at ${d.at}, if anybody asked.`] },
    'hint-road': { many: 'walks round the houses', say: [(d) => `${d.who} has walked round the houses eleven times, and has started looking at how far ${d.at} goes on.`, (d) => `${d.who} has been to the end of the street and back, to see whether it was still the end. Nobody has seen the end of ${d.at}.`] },
    'found-candles': { say: [(d) => `${d.who} boiled down the fat they had been saving. They have made a small sun. They look at it, and then at you, and you can see them thinking.`] },
    'found-watching': { say: [(d) => `${d.who} was not going to sleep anyway, and offers to do it on purpose. There is a Watch now.`] },
    'found-calendar': { say: [(d) => `${d.who} has cut a notch for every day, and says the snow is not a surprise at all. It keeps appointments.`] },
    'found-feasts': { say: [(d) => `${d.who} proposes that everyone eat at the same time, on purpose, too much. It is put to the vote with mouths full.`] },
    'found-graves': { say: [(d) => `${d.who} has put a stone on each of them, with a name. There is a Hill now, where there was only behind the houses.`] },
    'found-lullaby': { say: [(d) => `${d.who} sang on the Watch until it was light. Nobody will ever be quite so afraid of the dark again, while somebody knows the tune.`] },
    'found-letters': { say: [(d) => `${d.who} scratched a mark that means candle, and another that means why. Children are being made to copy them.`] },
    'found-faith': { say: [(d) => `${d.who} has told everyone what you want. You have not told ${d.who} anything.`] },
    'found-road': { say: [(d) => `${d.who} went to see where the light stops. It stops. There is a post there now, so that nobody has to check.`] },
    'law-0': { many: 'commandments', say: [(d) => `It is now known that you wish nobody to work at ${d.at} every sixth day. They are very sure.`] },
    'law-1': { many: 'commandments, holier', say: [(d) => `A commandment: ${d.at} is holy. One day in six it is too holy to do anything at.`] },
    'law-2': { many: 'commandments, in your honour', say: [(d) => `They have watched what you do with them, and concluded that ${d.at} is your favourite. It gets a day off in your honour.`] },
    holds: { say: [
      (d) => `${d.who} has something to show you, and is not going to do it to an empty sky.`,
      (d) => `${d.who} has thought of something. They keep looking up to see whether you are there.`,
    ] },
    outside: { say: [
      () => 'There is something just outside the light. It seems to be waiting for you to look.',
      () => 'Something has come as far as the light goes, and stopped. It is being polite about it.',
    ] },
    overdue: { say: [(d) => `${d.who} ought to be dead by now, and has put it off. There is something they want you to see first.`] },
    goatgone: { say: [() => 'The goat is dead. Nobody will say who cried. It has been given the largest stone.'] },
    goatagain: { say: [() => 'There is a goat. It is not the same goat. It looks at you as if it were.'] },
    apart: { many: 'people who ought to have met', say: [
      (d) => `${d.a} knows ${d.x}. ${d.b} knows ${d.y}. Nobody has thought of standing them together.`,
      (d) => `There is one head down there with ${d.x} in it, and another with ${d.y}. ${d.a} and ${d.b} nod to each other, at a distance.`,
    ] },
    talk: { say: [(d) => `${d.who} knows ${d.a}. ${d.with} knows ${d.b}. They have been talking since breakfast, and drawing in the dirt.`] },
    mulls: { say: [(d) => `${d.who} knows ${d.a}, and now ${d.b} as well, and has stopped in the middle of a sentence.`] },
    'custom-lantern': { stays: (s) => s.customs.includes('lantern'), say: [(d) => `${d.who} ${d.elsewhere ? 'stayed up with a candle, to see what there was to stay up for' : 'carried a candle on the Watch, to see what was being watched'}. Now everyone has one. It does not matter so much, down there, whether you are lit.`] },
    'custom-wake': { stays: (s) => s.customs.includes('wake'), say: [(d) => `${d.who} says the dead would want everyone to have something to eat. Funerals are now well attended. It is difficult to hate anyone with your mouth full.`] },
    'custom-reckoning': { stays: (s) => s.customs.includes('reckoning'), say: [(d) => `${d.who} compared the notches with the stones and has worked out how long everyone has. It was asked not to be read aloud. It was read aloud.`] },
    'custom-verses': { stays: (s) => s.customs.includes('verses'), say: [(d) => `${d.who} has put everything worth knowing into songs for children. They do not rhyme. The children know them before they know what they are about.`] },
    'custom-procession': { stays: (s) => s.customs.includes('procession'), say: [(d) => `${d.who} announces that on the first day of spring everyone is to change places, in your honour. You have never said a word about spring.`] },
    'custom-post': { stays: (s) => s.customs.includes('post'), say: [(d) => `${d.who} has written “come here” on a piece of bark. Anybody you put at the Edge will take it out there and see who can read.`] },
    procession: { many: 'processions', say: [
      (d) => `Spring. Everyone has gone round one place, singing. ${d.plain ? 'Whatever anybody was good at is now one place further on.' : 'The candles are being made by somebody who has only ever dug.'}`,
      () => 'The procession. They all changed places, and are being very patient with each other.',
    ] },
    'procession-kept': { many: 'springs that undid what you had done by hand', say: [
      (d) => `Spring. Everyone has gone round one place, and ${d.who} is not where you had put them any more. There ${d.who} had worked. At ${d.at} they hum along with the others, and not much gets done.`,
      (d) => `The procession has taken ${d.who} along to ${d.at}. You had put them at ${d.from} yourself, and nobody had seen that coming. This, everybody had.`,
    ] },
    wake: { many: 'grudges buried with somebody', say: [(d) => `They ate for ${d.who}, at ${d.at}, and the ones who were not speaking passed each other the bread.`, (d) => `There was enough to eat for ${d.who}, at ${d.at}, and by the end somebody had asked somebody how they were.`] },
    verse: { many: 'children born singing instructions', say: [
      (d) => `${d.who} was sung to, and knows ${d.what}. ${d.who} cannot walk yet.`,
      (d) => `${d.who} was born humming, and what they hum is ${d.what}. Nobody has told them that it is useful.`,
    ] },
    brought: { many: 'people fetched out of the dark', say: [
      (d) => `${d.who} is back, with somebody. ${d.guest} ${d.trait}, and could read the sign.`,
      (d) => `${d.who} came back out of the dark holding ${d.guest} by the sleeve. ${d.guest} ${d.trait}.`,
      (d) => `Two sets of footprints from the Edge. One is ${d.who}. The other is ${d.guest}, who ${d.trait}.`,
    ] },
    alone: { many: 'people who came back from the Edge by themselves', say: [
      (d) => `${d.who} is back, alone. Somebody came along as far as the last hill, counted the heads, and thought better of it.`,
      (d) => `${d.who} came back from the Edge with nobody. There is no bed left to offer anybody, and it shows from out there.`,
    ] },
    back: { say: [(d) => `${d.who} is the name on the oldest stone on the Hill. It is also the name of someone who arrived this morning and asked for ${d.at}. “Where I was,” they said.`] },
    backagain: { say: [(d) => `Another ${d.who}. The same way of standing. They want ${d.at}, please, as before.`] },
    backlast: { say: [(d) => `${d.who} again. They do not ask for work this time. They look past you, at ${d.at}.`] },
    'remembers-1-quiet': { say: [(d) => `${d.who} stands at ${d.to} as if it had been kept warm for them. “You left me be, before,” they say, to the ceiling. “I did wonder.”`] },
    'remembers-1-moved': { say: [(d) => `“You put me at ${d.to}, before,” says ${d.who}, not to anyone down there. “I had only just got used to ${d.from}.”`] },
    'remembers-1-snow': { say: [(d) => `“You moved me from ${d.from} in the snow,” says ${d.who}, looking up. “I was somebody else then. I was not warm.”`] },
    'remembers-2-quiet': { say: [(d) => `${d.who} waves. Nobody down there is where they are waving to.`] },
    'remembers-2-moved': { say: [(d) => `“Do you do this with all of them,” ${d.who} asks the light, “or do you just forget which one I am?”`] },
    'remembers-2-snow': { say: [(d) => `${d.who} holds a hand up to the light, to feel whether it is warm today. “Better,” they say.`] },
    'remembers-3-quiet': { say: [(d) => `${d.who} has scratched a small candle on a stone, with a hand round it. The hand has the right number of fingers.`] },
    'remembers-3-moved': { say: [(d) => `${d.who} has drawn you. It is mostly a hand. It is not a bad likeness.`] },
    'remembers-3-snow': { say: [(d) => `${d.who} has drawn you, in the snow, with a stick. It is mostly a hand.`] },
    'nod-1': { say: [(d) => `You nodded. ${d.who} has not told anybody. They would only ask what with.`] },
    'nod-2': { say: [(d) => `You nodded. ${d.who} had already nodded back.`] },
    'nod-3': { say: [(d) => `You nodded. ${d.who} says that it is all right, and that you were never any good at this part.`] },
    asks: { say: [(d) => `“There is a post at the Edge,” says ${d.who}. “Somebody ought to see what it is a post for. I have done all this before.”`] },
    gone: { say: [(d) => `${d.who} walked past the post without slowing down${Number(d.nods) > 1 ? ', and looked back once, and nodded' : ''}. For a while there was a small light out there that was not yours. Then it stopped, and there were voices, and one of them named a price.`] },
  },
};
