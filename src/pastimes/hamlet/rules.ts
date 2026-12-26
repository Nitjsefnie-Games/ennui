import { but, NOBODY_NOW } from '../../core/habits.ts';
import type { Args, Ctx, DeedSpec, Habit, Lack, Life, Memory as Keepsake, Option, Part, Pastime, Spent, TaleData, Value } from '../../core/types.ts';
import { putByElsewhere } from '../gifts.ts';
import { benchDeeds, benched, benchTales, noBench, sits, type Bench } from './bench.ts';
import { awaitsCount, dayDeeds, daysAlong, daySignals, dayTales, isDays, keepsDays, noCalendar, setAside, takeDays, wonders, type Calendar } from './named.ts';
import { aboutButtons, buttonDeeds, buttonGoes, buttonSense, buttonTales, hasGiven, heldBy, placed, standsThere, takesPlace, wantsSewing, wears as hasButton, type Taken } from './button.ts';
import { asked, asking, bucketDeeds, bucketSense, bucketTales, gaveWay, goes, inYear, matter, matters, noBucket, over, quarrelled, setBy, sideOf, WARNED, type Bucket } from './bucket.ts';
import { earDeeds, earSignals, earTales, gathers, type Ears } from './ears.ts';
import { pleaDeeds, pleads, pleaTales, priceOf, standing as atDoors, type Pleas } from './pleas.ts';
import { coatDay, coatDeeds, coatTales, costs as wearing, hangs, isOn, madeUp, saysSo, SETTLED, type Coat } from './coat.ts';
import { breaking, breaksOff, brokenBy, goesWith, lettered as canRead, pace, type Near } from './craft.ts';
import { beside as match, betweenDeeds, betweenTales, courts, meets, single, would, type Courts } from './between.ts';
import { cradleTales, noCradle, type Cradle } from './cradle.ts';
import { hungerTales, livedBy, noHunger, saidWhy, type Hunger, type Why } from './hunger.ts';
import { noFlow, pushes, turnsYear, type Flow } from './flow.ts';
import { blames, loses, noSince, readLosses, sinceTales, type Loss, type Share, type Since, weigh } from './since.ts';
import { borrowed, DAYS, lendDeeds, lendTales, repaid, thinksOfDays, type Loan } from './lend.ts';
import { fallowDeeds, fallows, fallowTales, lies, noFallow, seenTo, type Fallow } from './fallow.ts';
import { empty, isFewer, missed as missedAt, starved, table, wears } from './table.ts';
import { lifeOf, lifeTales, seen, type Seen } from './lives.ts';
import { cap, tales } from './tales.ts';
import { tasks } from './tasks.ts';
import { keeps, noVow, took, vowTales, type Vow } from './vow.ts';
import { ALONE, attend, tell, told } from './tongue.ts';
import { comesNow, isFresh, isThere, queue, sooner, type Turn, type Queue } from './turn.ts';
import { takesBack, takesNote, undoing, type Undo } from './undo.ts';
import { waits } from './waits.ts';
import { bearsOut, plightTales, seesTo, unsees, waitsTurn, weighsPlight, type Plight } from './plight.ts';
import { whose, type Went } from './whose.ts';
import { eases, spared as sparedFor, wanes, wantsHands } from './wanes.ts';

/** A day is twenty seconds, and six times that once folded and not looked at, or when nobody has been here for an hour. */
export const DAY = 20;
export const SLOW = 6;
const HOUR = 3600;
/** A night, and somebody who sleeps late: for so long nothing is lost that was there. */
const NIGHT = 12 * HOUR;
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
/** So many days more somebody may have had of days that were added for all of them. */
const ADDED = 10;
export const MOST = 20;
const FULL = 900;
/** What the barn holds: a winter for as many of them as there can be. */
export const BARN = 1200;

export const TRAITS = [
  'looks', 'thrifty', 'counts', 'afraid', 'hungry', 'gentle', 'sings', 'why', 'tells', 'restless', 'stubborn', 'goat',
] as const;
export type Trait = (typeof TRAITS)[number];
export const PLACES = ['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge'] as const;
export type Place = (typeof PLACES)[number];
export type Craft = 'candles' | 'watching' | 'calendar' | 'feasts' | 'graves' | 'lullaby' | 'letters' | 'faith' | 'road';
/** What comes of two crafts in one place. Unlike a craft it is never lost: everybody does it and nobody knows why. */
export type Custom = 'lantern' | 'wake' | 'reckoning' | 'verses' | 'procession' | 'post';

/** Everybody has all of these from the first day, in the order of `newcomer`, and `null` where there is nothing: once the people are of more than four shapes the engine looks up every field of each by its name, and a night takes half as long again. */
export interface Person {
  id: number;
  name: string;
  /** Days. */
  born: number;
  till: number;
  /** The day on which they would have died if they had not put it off. */
  due: number | null;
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
  /** Put where they are by a habit, in other words than those that have moved most of them for years: these they do not know by heart. */
  fresh: boolean;
  /** The day until which habits leave them where a hand has put them, or 0. */
  held: number;
  /** The habit that has put them where they are, or 0. */
  by: number;
  /** What has moved them there by itself, where neither a habit nor a hand has done anything of the kind since. */
  went: Went | null;
  /** The day on which they last left the Field, or -1, and the habit that took them from there, or 0. Everybody has these from the first day: who has a field more than the others takes longer to look at. */
  dugTill: number;
  leftBy: number;
  /** Whether it has been said that they are the last to know something, and are old. */
  warned: boolean;
  /** Where they stood before they went to the Edge. */
  left: Place | '' | null;
  /** It was a hand that sent them there, and is waiting to hear what came of it. */
  sent: true | null;
  /** They have set out to ask others who are getting fewer, and those will come, whatever becomes of the village meanwhile. */
  seeks: true | null;
  /** Of how many of the dead they have been told, all of it, and of which of those who have a name left. */
  heard: number | null;
  /** Whom they were told about last, and have taken after since, and of whom a hand has paid to tell them. */
  after: string | null;
  paid: string | null;
  stories: number[] | null;
  /** Whom they have been put beside, so that the two of them come to it. */
  beside: number | null;
  /** On the Hill: what is on the stone that they read, and whether somebody has said so (`meant`), who does not want them to learn anything else meanwhile. */
  stone: Craft | '' | null;
  meant: boolean | null;
  /** They have a button off the coat: '' from a hand, or the name of whoever had it from one and has died since with nobody there. */
  button: string | null;
  /** Where whoever has a button stands for as long as they have it, since a hand has put them there or somebody before them: no habit takes them away, but one that is about whoever has a button. */
  stay: Place | null;
}

/** What is left of somebody. Of those who died before anybody asked about them there is only the name. */
/** Whoever has outlived the one they went home with (`who`), and who that was. It is kept with what is asked of an evening, and neither with them nor with the village: either is looked at all night, and a field more makes that slower. */
interface Outlived { who: number; id: number; name: string }
export interface Dead {
  id: number;
  name: string;
  at: Place | '';
  trait?: Trait;
  /** How many days they had, and how many more they only waited for somebody to be back. */
  days?: number;
  waited?: number;
  /** Whom they had been told about, and took after. */
  after?: string;
  love?: number;
  hate?: number;
  /** The last day on which they were told about. */
  told?: number;
  /** The last day on which somebody asked about them. */
  asked?: number;
  /** What they knew, of somebody who had your word. */
  knows?: number;
  /** The day on which they died. */
  day?: number;
  /** They had a button off the coat. */
  button?: true;
  /** What there was to see of their life. Nobody knows it of whoever died before it was written down. */
  seen?: Seen;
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
  /** They have taken a button off the coat along, and bring it back. */
  button: boolean;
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
  asks: { who: number; of: number; day: number; ever: boolean; widowed?: Outlived[] };
  /**
   * Somebody who has asked for your word that they will be told about, or who had it (`given`), alive or dead, or 0. `till` is the day until which they wait to
   * hear, then the one by which it is to be kept, and with nobody the one from which on somebody may ask again.
   */
  /** `more` is by how many days they have had more since they had it. */
  word: { who: number; given: boolean; till: number; more?: number };
  bucket: Bucket;
  bench: Bench;
  /** Not there before it has hung by the doors for the first time. */
  coat: Coat | null;
  /** Two who want something in the morning, and whoever has a long story for somebody who is saving. Not there before the first of them have come. */
  pleas: Pleas | null;
  ears: Ears | null;
  /** What came last of all that wants something of a hand. Not there in a save from before anything waited for that. */
  turn: Turn | null;
  /** The days of the year that are called after somebody. */
  calendar: Calendar;
  /** Days that somebody has given somebody else, the last few times. */
  loans: Loan[];
  deaths: number;
  grain: number;
  fuel: number;
  soil: number;
  /** Since when somebody has been digging, and until when nobody does. */
  fallow: Fallow;
  tired: boolean;
  open: Place[];
  /** The day each craft was found. */
  found: Partial<Record<Craft, number>>;
  lost: Craft[];
  /** Days in a row that someone fit to find it has stood in the right place. */
  brewing: Partial<Record<Craft | Custom, number>>;
  lastFind: number;
  /** What runs low: of `winter`, whether the grain will hardly last until the snow goes, of `heads`, whether fewer of them are coming than going, and of `soil`, whether it has been said that it gives less. */
  short: { grain: boolean; winter: boolean; fuel: boolean; heads: boolean; soil: boolean };
  /** Who goes without while there is no grain: '' for the oldest, 'all', or somebody by their id, on how many days they have, and whether a hand has said so. It holds until there is something over again or the snow goes. While nobody has said anything `till` is the day until which they wait for it, or 0 where nobody has been asked. `by` is the habit that has said so, or 0, as it was written then (`made`), and `ate` whether the goat had been told, and has eaten that. */
  without: { who: string; days: number; hand: boolean; till: number; by: number; made: number; ate: boolean };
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
  /** The most of them that there have been in these last years, on which day, for how many days yet that is remembered, and what has become of them since. The goat does not count. `low` is how few there have been since, and on which day it first came to that. */
  most: { n: number; day: number; left: number; low: { n: number; day: number }; since: Since };
  /** Those whom a hand had paid for or put somewhere, and who have died, until that has been read. */
  losses: Loss[];
  /** The day on which the bowls were put out without anybody having asked, the first time that the soil went, or 0. */
  laid: number;
  hunger: Hunger;
  vow: Vow;
  flow: Flow;
  cradle: Cradle;
  /** Evenings on which somebody has held a candle for two of them. */
  courts: Courts | null;
  /** The day on which all who were left of some other village last came along with somebody from the Edge. */
  kin: number | null;
  /** What they lack most, while they get fewer or are about to with somebody there. */
  plight: Plight | null;
  /** Whom a habit has taken from where a hand had put them last, for whoever is to be offered a button for it. */
  sewing: Taken | null;
  /** For how many days running somebody has had this page before them. */
  looked: number;
  /** Whom a hand has put somewhere last, and how they were before that. */
  undo: Undo | null;
  /** Whom nobody can lose just now: whoever is in hand, for as long as they are (`till` 0), and whoever a hand has only just put somewhere, until that day. Nobody is among them once nobody is there. */
  eyes: { who: number; till: number }[];
  /** Until which day the last to know something puts off dying, after a night. */
  grace: number;
  /** When the last day began. */
  dawn: number;
  /** What befell people on one day: whom a habit has put where, and who has died. */
  /** Of whoever a hand had put somewhere `from` is where, or of whoever has died there `place`, as long as it is still to be said whether anybody has taken it. */
  just: { day: number; moved: { who: string; to: Place; from?: Place; beside?: string }[]; died: { who: string; at: string; place?: Place }[] };
  /** The last of what befell somebody whom a hand had put somewhere or sent, or who has your word, the oldest first. The narrator goes on to the next thing, and this can be read again. */
  yours: Heard[];
  /** For how many seconds somebody has been here, odd while nobody is: see `wording`. */
  company: number;
  /** Of each kind of tale how many there have been, the day of the last, and when each of its tellings was last heard, by `company`. */
  told: Record<string, number[]>;
  /** How often each craft has been lost. */
  gone: Partial<Record<Craft, number>>;
  /** How far anybody has got with what only one of them knew, and what came between. */
  near: Partial<Record<Craft, Near>>;
}
/** Something that was told, and when. An `errand` is what a hand has waited for, and stays longest. */
export interface Heard {
  at: number;
  kind: string;
  d: TaleData;
  way?: number;
  errand?: true;
  /** It is about somebody with a button off the coat, and is read before the rest. */
  first?: true;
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
export const WALK = 4;
/** Below so many, whoever goes out finds somebody on the way. */
export const HANDFUL = 9;
/** Things found on the post at the Edge. */
const LEFT = 4;
/** And after those, for as long as there is a post. */
const THINGS = ['half a chair', 'a key', 'a very small hat', 'a letter for somebody else', 'three spoons', 'a bell with no tongue', 'the same button', 'a shut jar', 'a map', 'one glove', 'an empty sack'];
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
/** So many days are left at most to keep a word when somebody who is on another page is told of it. */
export const HASTE = 6;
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
/** Follows “if somebody who sings is …”, or whatever else they do. */
const WHOM = ['the one it is about', 'not the one it is about'];
export const WAS: Record<Trait, string> = {
  looks: 'looked up', thrifty: 'threw nothing away', counts: 'counted everything', afraid: 'was afraid of the dark',
  hungry: 'was hungry', gentle: 'was gentle with things', sings: 'sang', why: 'asked why', tells: 'told everyone everything',
  restless: 'never sat still', stubborn: 'would not be told', goat: 'was a goat',
};
/** With more places than that, the edge among them, the emptiest one is hardly ever the Field. */
const SPREAD = 4;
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
/** Whether they have the player's word, and are alive. */
export const hasWord = (s: Hamlet, p: Pick<Person, 'id'>): boolean => s.word.given && s.word.who === p.id;
/** Somebody is given days by a hand. A word that they have is dearer by as many, and what that comes from is said with the price. */
export function givesMore(s: Hamlet, p: Person, days: number) {
  gives(p, days);
  if (hasWord(s, p)) s.word.more = (s.word.more ?? 0) + days;
}
/** What makes a word dearer than was said as it was given, after what it takes. */
export const dearer = (s: Hamlet): string => `${s.word.more ? `, ${spelt(s.word.more)} of them for the days that you gave them` : ''}`;
/** How many days somebody has to live. Whatever comes after those is waiting, and there is nothing to tell about that. */
export const span = (p: Person): number => (p.due ?? p.till) - p.born;
/** How many are left of those, for whoever says it: whoever has none left and is alive only waits, for so long as it takes, and that is no number of days. */
export const daysOf = (s: Hamlet, p: Person): number => (p.due ?? p.till) - s.day;
/** How many of them they have lived. */
export const lived = (s: Hamlet, p: Person): number => Math.min(age(s, p), Math.max(1, span(p)));
/** They do not die before that day. What comes after the one on which they would have is waiting. */
export function putsOff(p: Person, till: number) {
  if (till <= p.till) return;
  p.due ??= p.till;
  p.till = till;
}
/** So many days more to live, also for whoever only waits by now. */
export function gives(p: Person, days: number) {
  p.till += days;
  if (p.due !== null) p.due += days;
}
/** From so many days on it is said that somebody has waited: a few are only the time that it takes to get up. */
export const WAITED = 12;
export const grown = (s: Hamlet, p: Person): boolean => age(s, p) >= GROWN;
const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
/** Where the bucket is wanted in each season, for whoever asks that it goes round. */
export const BUCKET_ROUND: readonly Place[] = ['field', 'wood', 'chandlery', 'watch'];
export const season = (day: number): number => Math.floor((day % YEAR) / 6);
export const spring = (s: Hamlet): boolean => season(s.day) === 0;
const able = (s: Hamlet, p: Person, day = s.day) =>
  grown(s, p) && p.hurt <= day && p.ill <= day && !p.sulks && p.trait !== 'goat' && p.wish !== 'edge';
/** For whoever says who is at work. */
export const isAble = able;
/** Days of being away that no blow accounts for. */
const AWAY = 99;
/** Whether they are at some other pastime, and so not here. */
export const elsewhere = (s: Hamlet, p: Person): boolean => p.hurt > s.day + AWAY - 9;
/** Nobody can be in two places. While they are elsewhere they are here only as somebody who grows older and cannot be moved. */
function leaves(s: Hamlet, p: Person) {
  p.went = 'away';
  p.at = '';
  p.kept = false;
  p.held = 0;
  p.hurt = s.day + AWAY;
}
export function goatAt(s: Hamlet): Place | '' {
  for (const p of s.people) if (p.trait === 'goat') return p.at;
  return '';
}
/** Written out: it is asked a quarter of a million times in a month. */
export function find(s: Hamlet, id: number): Person | undefined {
  for (const p of s.people) if (p.id === id) return p;
  return undefined;
}
const said = (id: string) => (id.startsWith('p') ? Number(id.slice(1)) : 0);
function working(s: Hamlet, at: Place): number {
  let n = 0;
  for (const p of s.people) if (p.at === at && able(s, p)) n += 1;
  return n;
}
function someAt(s: Hamlet, at: Place): boolean {
  for (const p of s.people) if (p.at === at) return true;
  return false;
}
function staffed(s: Hamlet, at: Place): boolean {
  for (const p of s.people) if (p.at === at && able(s, p)) return true;
  return false;
}
export const BIT = Object.fromEntries(FINDINGS.map((f) => [f.craft, f.bit])) as Record<Craft, number>;
/** How many crafts that is. */
export function many(knows: number): number {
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
/** What each of them adds to how well it does. */
const HEAD = 8;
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
  const limit = (low ? FULL_VILLAGE - 1 : 1000) - (n * HEAD + up * 10 + grain + wood + places * 20 + knows);
  return [
    { key: 'people', n: folk(s) * HEAD }, { key: 'up', n: up * 10 }, { key: 'grain', n: grain }, { key: 'wood', n: wood }, { key: 'places', n: places * 20 }, { key: 'known', n: knows },
    // The goat counts, and is nobody.
    { n: Math.min(0, limit) + (n - folk(s)) * HEAD },
  ];
}
/** Days for which what was taken out of a store is still felt. */
const FELT = 6;
/** Whether they would have brought anything in since they left the Field: not while it has been shut, and nobody knows of those who left before anybody took note. */
function missed(s: Hamlet, p: Person): boolean {
  if (p.dugTill < 0) return true;
  for (let day = Math.max(p.dugTill + 1, s.day - YEAR); day <= s.day; day++) if (season(day) !== 3) return true;
  return false;
}
/** Nobody has a child while there is bread for no longer than this: tenths of a sack for each of them. */
export const BREAD = 15;
/** So many days without a child, where there is one every other day in a good year, and so many hundredths of them who will not be there in a week, and it is said that it is getting quiet. */
const CHILDLESS = 5;
const WEEK = 9;
const LEAVING = 30;
/** Days since the last child was born, by those who are there. Nobody is born to fewer days than it takes to forget. */
export function childless(s: Hamlet): number {
  let last = 0;
  for (const p of s.people) if (p.parents.length > 0 && p.name !== s.soul && p.born > last) last = p.born;
  return s.day - last;
}
/** How many of them have hardly more than a week left. */
export const leaving = (s: Hamlet): number => { let n = 0; for (const p of s.people) if (p.trait !== 'goat' && p.till - s.day <= WEEK) n += 1; return n; };
/** Whether it would be missed: a place there is for nothing without it, or it is on no stone and nobody has ever found it again. */
const dearly = (s: Hamlet, f: Finding): boolean => (f.opens ? s.open.includes(f.opens) : !s.open.includes('hill') && !s.gone[f.craft]);
/** Whether somebody stands beside them who could learn from them, or could be sent there, and nobody is learning this yet. */
const untaught = (s: Hamlet, p: Person, craft: Craft): boolean => p.at !== '' && !s.people.some((x) => learning(s, x)?.what === craft)
  && s.people.some((x) => x !== p && x.trait !== 'goat' && x.name !== s.soul && x.hurt <= s.day && x.ill <= s.day && (x.at === p.at || (mayStand(s, x, p.at as Place) && !rooted(x))));
/** Days for which the page says that somebody is the last to know something, from when they are old: for so long there is time for anybody to learn it, and after that it is no news. */
const URGED = 5;
/** Whether it is time that somebody learnt from them what would be missed: nobody is learning it, although somebody could. */
const urged = (s: Hamlet, p: Person, f: Finding): boolean => p.till - s.day > OLD - URGED && dearly(s, f) && untaught(s, p, f.craft);
export const urgent = (s: Hamlet, p: Person): boolean => p.knows !== 0 && fading(s, (x, f) => x === p && urged(s, p, f), true) !== undefined;
/** What will be gone before long although it is there still, in a sentence, and whom or which place it is about: what the last one knows who knows it, while something can be done about it, or a soil that gives less every day. Where anything is lacking that comes first, and one thing is enough. */
export function ending(s: Hamlet): { say: string; of: Person | Place } | undefined {
  if (lacks(s).length > 0 || ebbs(s)) return undefined;
  const last = fading(s, (p, f) => urged(s, p, f), true);
  if (last) return { say: `${last.who.name} is the last who knows ${CRAFT_SAY[last.craft]}, and has not long left.`, of: last.who };
  return s.soil < THIN && season(s.day) !== 3 && soilGoes(s).six < 0 && !lies(s) ? { say: `The soil is ${soilSay(s.soil)}, and getting worse.`, of: 'field' } : undefined;
}
/** Why more of them are going than coming, where they are: there is not bread enough for a child, or nobody goes home with anybody. */
export function ebbs(s: Hamlet): 'bread' | 'apart' | undefined {
  // In its first year a village is not old enough for that.
  if (s.day < YEAR) return undefined;
  let [folk, old, pair] = [0, 0, false];
  // Asked every day, and mostly it is not so.
  for (const p of s.people) {
    if (p.love !== 0) pair = true;
    if (p.parents.length > 0 && p.name !== s.soul && s.day - p.born < CHILDLESS) return undefined;
    if (p.trait === 'goat') continue;
    folk += 1;
    if (p.till - s.day <= WEEK) old += 1;
  }
  return old < 2 || old * 100 < folk * LEAVING ? undefined : !feedsOne(s) ? 'bread' : pair ? undefined : 'apart';
}
/** What there is none of in the village, as the places say it to whoever asks there. */
export function lacks(s: Hamlet): Lack[] {
  const n = s.people.length;
  const winter = season(s.day) === 3;
  const nobody = !winter && !s.people.some((p) => p.at === 'field' && p.trait !== 'goat');
  /** Whoever was sent away from there is somewhere else, and is missed there, or it was taken out of the store in these last days. */
  const still = (at: Place, key: string) => (less: string) => (less.startsWith('p') ? s.people.some((p) => `p${p.id}` === less && p.at !== at && (at !== 'field' || key === 'hands' || missed(s, p))) : s.day - Number(less) < FELT);
  // In the snow nobody can do anything about it any more: it has to be seen to before.
  const hungry = season(s.day) >= 2 && s.hunger.foreseen ? 'scant' : 'hungry';
  const at = (what: Place, key: string, say: string, when = hungry): Lack => ({ key, say, what, still: still(what, key), when });
  return [
    ...(s.grain < n * 10 ? [at('field', 'grain', 'There is no grain.')] : []),
    ...(nobody && s.grain < n * 30 ? [at('field', 'hands', s.grain < n * 10 ? 'There is nobody in the Field.' : 'There is nobody in the Field, and little grain.')] : []),
    ...(ebbs(s) === 'bread' ? [at('field', 'children', 'Nobody has a child any more.', 'ebb')] : []),
    ...(s.fuel < n * 7 && winter ? [at('wood', 'wood', 'There is no wood, and it is winter.', 'cold')] : []),
  ];
}
/** What is well there by now and was not: what is known again, whether every place has somebody, and whether there is something to eat. */
function mended(was: Hamlet, now: Hamlet): string[] {
  const back = was.lost.filter((c) => !now.lost.includes(c));
  const empty = (s: Hamlet) => s.open.filter((at) => at !== 'edge' && !inUse(s, at, known(s))).length;
  const hungry = (s: Hamlet) => lacks(s).some((x) => x.what === 'field' && x.key !== 'children');
  return [
    ...(back.length === 0 ? [] : now.lost.length === 0 ? ['Nothing is forgotten any more.'] : [`They know ${back.length > NAMED ? `${NUMBER[back.length]} things` : listed(back.map((c) => CRAFT_SAY[c]))} again.`]),
    ...(empty(was) > 0 && empty(now) === 0 ? ['No place stands empty any more.'] : []),
    ...(now.day - was.day > YEAR && now.hunger.bare <= was.day && was.day - was.hunger.bare <= YEAR ? [`There has been bread on every day${settled(now) ? ', and they are getting choosy' : ''}.`] : hungry(was) && now.grain >= now.people.length * 30 ? ['There is grain again.'] : []),
    ...(ebbs(was) && childless(now) < CHILDLESS ? ['They have children again.'] : []),
  ];
}
const alive = (s: Hamlet, craft: Craft): boolean => {
  const bit = BIT[craft];
  for (const p of s.people) if (p.knows & bit) return true;
  return false;
};
export const custom = (s: Hamlet, key: Custom) => s.customs.includes(key);

const post = (s: Hamlet) => s.way >= POST;
/** What stopped the last who went to look at the other light. */
export const stop = (s: Hamlet) => (s.way > 0 ? STOPS[s.way - 1] : undefined);
export const passes = (s: Hamlet, x: (typeof STOPS)[number], p: Person): boolean => (p.knows & BIT[x.craft]) !== 0 || p.trait === x.trait || (x.custom !== undefined && custom(s, x.custom));
/** Whoever would come up with what stopped the last who went, where nobody knows it yet. */
export const wouldPass = (s: Hamlet, x: (typeof STOPS)[number]): Person | undefined => { const f = FINDINGS.find((y) => y.craft === x.craft)!; return s.people.find((p) => p.trait === f.trait && grown(s, p) && !elsewhere(s, p)); };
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
export const TEACH = 12;
/** What nobody else knows who has the time to teach it. */
function alone(s: Hamlet, p: Person): number {
  let all = p.knows;
  for (const x of s.people) if (x !== p && x.till - s.day >= TEACH) all &= ~x.knows;
  return all;
}
/** What nobody else knows at all. */
function onlyTheirs(s: Hamlet, p: Person): number {
  let all = p.knows;
  for (const x of s.people) if (x !== p) all &= ~x.knows;
  return all;
}
/** What somebody knows who has your word is safe with you, and they need not wait for anybody. */
const needed = (s: Hamlet, p: Person) => p.knows !== 0 && !(s.word.given && s.word.who === p.id) && s.day < s.grace && alone(s, p) !== 0;
/** For a night and the first days after it, whoever is the last to know something puts off dying, so that there is time to hand it on. */
function putOff(s: Hamlet, ctx: Ctx) {
  for (const p of s.people) {
    if (p.till - s.day >= TEACH || !needed(s, p)) continue;
    putsOff(p, s.day + TEACH + 6);
    // Of whoever goes on putting it off that is said once.
    if (age(s, p) <= OLDEST || age(s, p) > OLDEST + 7 || !overnight(ctx)) continue;
    const craft = crafts(alone(s, p))[0]!;
    tell(s, ctx, 'putoff', 10, { who: p.name, what: CRAFT_SAY[craft], ...(s.people.some((x) => x !== p && x.knows & BIT[craft]) && { others: 1 }) });
  }
}

/** Whoever comes back is told who has been waiting for them longest, and with what. */
function waited(s: Hamlet, ctx: Ctx) {
  // Only where somebody has put it off since that was last told.
  if ((s.told.putoff?.[1] ?? -1) <= (s.told.waited?.[1] ?? -1)) return;
  let who: Person | undefined;
  for (const p of s.people) if (p.trait !== 'goat' && p.name !== s.soul && age(s, p) > OLDEST + 10 && (!who || p.born < who.born)) who = p;
  const own = who && onlyTheirs(s, who);
  if (who && own) tell(s, ctx, 'waited', 12, { who: who.name, days: age(s, who), what: CRAFT_SAY[crafts(own)[0]!] });
}

/** Whether there is anybody to show this to. */
const watched = (s: Hamlet, ctx: Ctx, what = '') =>
  ctx.folded || (what === 'asks' || (what === 'back' && s.memory.granted >= 2) ? ctx.now - s.hand <= LOOKING : ctx.now - ctx.here <= ALONE);
/** Who does not die yet: they have something to show, or somewhere to go, or are on their way. */
const stays = (s: Hamlet, p: Person) =>
  p.id === s.holder || (p.id === s.word.who && !s.word.given) || p.at === 'edge' || (p.name === s.soul && (s.memory.granted >= 3 || (s.memory.granted === 2 && s.memory.asking)));

/** Whether somebody has them in hand, or has only just put them down somewhere. */
export const isSeen = (s: Hamlet, p: Person): boolean => s.eyes.length > 0 && s.eyes.some((x) => x.who === p.id && (x.till === 0 || s.day < x.till));
/** For so many days whoever a hand has put somewhere is there to be seen. */
const ARRIVES = 3;
/** Whoever has gone away, or looks at something else, has nobody before them. */
function watches(s: Hamlet, ctx: Ctx) {
  if (s.eyes.length > 0) s.eyes = ctx.looked ? s.eyes.filter((x) => x.till === 0 || s.day < x.till) : [];
}
/** The day of the year from which on what only happens in winter does not wait for anything else any more. */
const LAST_CALL = 21;
/** Whom the village has to be told of that the player has in hand (`chosen`, or 0 for nobody), and nothing where it knows. A page that lies open with nobody before it says nothing, since a hand that does something is somebody who is there. */
export function tellsEye(life: Pick<Life, 'at' | 'pastimes'>, chosen: number): number | undefined {
  if (life.at !== 'hamlet') return undefined;
  const held = (life.pastimes.hamlet!.s as Hamlet).eyes.find((x) => x.till === 0)?.who ?? 0;
  return held === chosen ? undefined : chosen;
}
/** Nobody dies under a finger. They do as soon as it has gone. */
const holdsOut = (s: Hamlet, p: Person) => putsOff(p, s.day + 1);
/** Of old age one of them dies at a time, and nobody on the day after a funeral, unless somebody has waited for so many days by then. */
const TURN = 8;
/** Whose turn it is to die of old age today: whoever has waited longest, and nobody while the last one is still being talked about. The one who comes back keeps no order. */
function whoseTurn(s: Hamlet): Person | undefined {
  let first: Person | undefined;
  for (const p of s.people) if (s.day >= p.till && p.name !== s.soul && !stays(s, p) && !isSeen(s, p) && (!first || p.born + span(p) < first.born + span(first))) first = p;
  return first && s.day - (s.dead[0]?.day ?? -YEAR) >= (s.day - first.born - span(first) >= TURN ? 1 : 2) ? first : undefined;
}

/** News that changes how things go and asks nothing of anybody. */
const TO_READ = ['calendar', 'lullaby', 'road', 'lantern', 'wake', 'reckoning', 'verses', 'procession', 'lights', 'elder', 'goatagain', 'left-2', 'left-3', 'left-4'];
/** Whether this can happen now. What is only to be read is not worth coming back to, so it does not come to an empty room. */
const timely = (s: Hamlet, ctx: Ctx, what: string) => watched(s, ctx) || !TO_READ.includes(what);

/** Days for which somebody is there after they have shown what they had waited with, and those that somebody has the page before them before anything is shown that they have not asked to see. */
const [LINGERS, SETTLES] = [5, 3];
/** Shows something new now if somebody is here. If not, it waits, and the story with it. */
function show(s: Hamlet, ctx: Ctx, what: string, holder?: Person) {
  if (watched(s, ctx, what)) return reveal(s, ctx, what, holder);
  s.waits = what;
  s.holder = holder?.id ?? 0;
  if (holder) tell(s, ctx, 'holds', 15, { who: holder.name });
  else tell(s, ctx, 'outside', 15);
  ctx.signal('shows', holder && `p${holder.id}`);
}

function reveal(s: Hamlet, ctx: Ctx, what: string, holder?: Person) {
  // Those who have seen what there is to tell of the road: whoever has waited with it, or all who are just back with it.
  const saw = holder && s.holder === holder.id ? [holder] : s.people.filter((p) => p.at === 'edge');
  // Whoever has put it off for this is there for some days yet, to be looked at.
  if (holder && s.holder === holder.id) putsOff(holder, s.day + LINGERS);
  s.waits = '';
  s.holder = 0;
  s.news = s.story;
  const kind = what in ODD ? 'odd' : what === 'back' ? 'back' : what === 'lights' ? 'edge' : what.startsWith('left-') ? 'left' : what.startsWith('goat') ? 'goat' : undefined;
  if (kind) comesNow(s, kind);
  if (what in ODD) {
    ODD[what]!(s, ctx);
    if (what in CHOICES) [s.choice, s.until] = [what, s.day + CHOOSING];
    return;
  }
  if (what.startsWith('goat')) return goatComes(s, ctx);
  if (what === 'back') return comesBack(s, ctx);
  if (what.startsWith('left-')) {
    tell(s, ctx, what, 12, s.found.candles === undefined ? { bare: 1 } : {});
    return onPost(s, ctx);
  }
  if (what.startsWith('way-')) {
    s.way = Number(what.slice(4));
    ctx.first('rule', what);
    return tellErrand(s, ctx, saw, what, 14, { who: holder?.name ?? 'Somebody' });
  }
  if (!holder) return;
  if (what === 'asks') return grant(s, ctx, holder);
  if (what === 'lights') {
    s.open.push('edge');
    ctx.first('place', 'edge');
    if (ctx.first('rule', 'lights')) tell(s, ctx, 'lights', LARGE, { who: holder.name });
    return;
  }
  const f = FINDINGS.find((x) => x.craft === what);
  if (f) discover(s, ctx, f, holder, what === 'road' ? saw : []);
  else settleOn(s, ctx, what as Custom, holder);
}

/** For so many days after somebody has died nobody is given their name. */
const SPOKEN_OF = 6;
/** One of the dead by their name, and by what they were like where somebody is there who has the same. Of a loss from an older save that may not be known. */
export function late(s: Hamlet, { name, trait = s.dead.find((d) => d.name === name)?.trait }: { name: string; trait?: Trait | undefined }): string {
  return !s.people.some((p) => p.name === name) ? name : trait ? `the ${name} who ${WAS[trait]}` : `an earlier ${name}`;
}

/** Somebody of whom there is nothing to say yet, with every field that anybody has. */
export const newcomer = (): Person => ({
  id: 0, name: '', born: 0, till: 0, due: null, trait: 'gentle', at: '', since: 0, parents: [], love: 0, hate: 0, knows: 0, lesson: 0, wish: 'field', hurt: 0, ill: 0, had: -99, asked: 0, sulks: false, moved: 0, kept: false, fresh: false, held: 0, by: 0,
  dugTill: -1, leftBy: 0, warned: false, left: null, sent: null, seeks: null, heard: null, after: null, paid: null, stories: null, beside: null, stone: null, meant: null, went: null, button: null, stay: null,
});
function join(s: Hamlet, ctx: Ctx, trait: Trait, bornDay: number, parents: Person[], salt: number, name?: string): Person {
  let n = ctx.roll(salt, NAMES.length);
  // Names are handed on, and not before whoever had this one is out of everybody's mouth: or two of them are talked about, and nobody can say which is dead.
  const taken = (x: string) => x === s.soul || s.people.some((p) => p.name === x) || s.dead.some((d) => d.name === x && s.day - (d.day ?? -99) < SPOKEN_OF) || s.losses.some((d) => d.who === x);
  // When every name is taken, two of them share one.
  for (let i = 0; i < NAMES.length && taken(NAMES[n]!); i++) n = (n + 1) % NAMES.length;
  const person: Person = { ...newcomer(), id: s.next++, name: name ?? NAMES[n]!, born: bornDay, till: bornDay + 26 + ctx.roll(salt + 1, 10), trait, since: s.day, parents: parents.map((p) => p.id), wish: WISH[trait] };
  s.people.push(person);
  if (trait !== 'goat') s.most.since[bornDay === s.day ? 'born' : 'came'] += 1;
  ctx.first('sense', `is-${trait}`);
  return person;
}

/** How many of the dead have a name still, and how many of those because somebody was told about them. */
const STONES = 6;
/** And where they are washed. */
const WASHED = 9;
const REMEMBERED = 3;
/** Whom somebody has asked about has a stone of their own for a year, so that whoever waits for a winter finds them there. There are no more evenings in a year on which somebody asks. */
const ASKED = 5;
const NO_DEAD: readonly Dead[] = [];
const awaited = (s: Hamlet): readonly Dead[] => (s.dead.every((d) => d.asked === undefined) ? NO_DEAD : s.dead.filter((d) => d.asked !== undefined && d.told === undefined && s.day - d.asked < YEAR).sort((a, b) => b.asked! - a.asked!).slice(0, ASKED));
const remembered = (s: Hamlet): readonly Dead[] => (s.dead.every((d) => d.told === undefined && d.id !== s.word.who) ? NO_DEAD : [...s.dead.filter((d) => d.id === s.word.who), ...s.dead.filter((d) => d.told !== undefined && d.id !== s.word.who).sort((a, b) => b.told! - a.told!)].slice(0, REMEMBERED));
/** So many who go home alone since are remembered with whom they went before. */
const WIDOWED = 12;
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
  const as = tell(s, ctx, `yours-${LEFT_EMPTY}`, 12, d);
  // Whoever it is about is not there any more to be known by.
  if (ctx.now - ctx.here <= ALONE) keepTold(s, { at: ctx.now, kind: `yours-${LEFT_EMPTY}`, ...as });
}
/** What there is to say of somebody at the moment at which they die, while everybody is still where they were. */
function occasion(s: Hamlet, p: Person): TaleData {
  const near = (x: Person | undefined) => (x && x.at !== 'edge' && !elsewhere(s, x) ? x : undefined);
  const [widow, foe, kid] = [near(s.people.find((x) => x.love === p.id)), near(find(s, p.hate)), near(s.people.find((x) => x.parents.includes(p.id)))];
  const there = !elsewhere(s, p);
  return {
    place: there ? p.at || 'doors' : 'shore', ...inWinter(s), ...(able(s, p) && { up: 1 }), ...(widow && { widow: widow.name }), ...(foe && { foe: foe.name }), ...(kid && { kid: kid.name }),
    ...(there && p.at !== '' && !s.people.some((x) => x !== p && x.at === p.at) && { alone: 1 }), ...(p.moved > 3 && { moved: 1 }), ...(many(p.knows) > 3 && { wise: 1 }),
  };
}
/** Whoever has said that somebody is to go without hears what came of it before anything else, also before what was lost with them. */
const HEAVY = 17;
/** What somebody has worked towards for long, or will not forget: a handful in an hour (docs/PASTIMES.md). */
export const LARGE = 16;
const diedAt = (s: Hamlet, p: Person): string => (elsewhere(s, p) ? 'at the shore' : p.at === '' ? 'by the doors' : `at ${PLACE_SAY[p.at]}`);
function die(s: Hamlet, ctx: Ctx, p: Person, how: string, about?: string) {
  const more = heard(ctx) && occasion(s, p);
  const owes = how === 'died' ? repaid(s, p) : undefined;
  /** Whoever was being taught just now by somebody who is the last to know something, and what. */
  const pupils = p.at === '' || p.knows === 0 || onlyTheirs(s, p) === 0 ? [] : s.people.filter((x) => x !== p && x.at === p.at && x.lesson > 2).map((x) => ({ x, lesson: learning(s, x) })).filter(({ lesson }) => lesson?.from === p.name);
  brokenBy(s, p);
  s.people.splice(s.people.indexOf(p), 1);
  if (how === 'fasted-habit') blames(s, s.without.by, s.without.made, 'dead');
  if (s.without.who === `p${p.id}`) s.without = { ...NOBODY };
  s.deaths += 1;
  const { since } = s.most;
  if (p.trait !== 'goat') since[how === 'strayed' ? 'dark' : how === 'taken' ? 'taken' : how === 'died' ? 'old' : 'hungry'] += 1;
  // Of a button that has been through several hands with nobody there it is only said who had it first.
  const chain = hasButton(p) ? p.button || p.name : undefined;
  if (p.trait !== 'goat' && p.name !== s.soul && (chain ? !s.losses.some((x) => x.chain === chain) : p.paid || (p.kept && p.at !== ''))) {
    const from = p.at === '' ? '' : ` from ${PLACE_SAY[p.at]}`;
    loses(s, { who: p.name, trait: p.trait, how: how === 'strayed' ? `walked off into the dark${from}` : how === 'taken' ? `been taken along${from}` : `died ${diedAt(s, p)}`, ...(p.paid && { of: p.paid }), ...(chain && { chain }) });
  }
  const promised = p.id === s.word.who && s.word.given;
  // One after the other: to spread what is mostly not there into it takes longer than all the rest.
  const [days, waited] = [lived(s, p), age(s, p) - lived(s, p)];
  const dead: Dead = { id: p.id, name: p.name, day: s.day, at: p.at, trait: p.trait, days };
  if (waited > 0) dead.waited = waited;
  dead.love = p.love;
  dead.hate = p.hate;
  if (p.trait !== 'goat' && p.name !== s.soul) dead.seen = seen(s, p);
  if (p.after) dead.after = p.after;
  if (promised) dead.knows = p.knows;
  if (hasButton(p)) dead.button = true;
  s.dead.unshift(dead);
  if (promised) s.word.till = s.day + YEAR;
  const waits = awaited(s);
  const [others, most] = [remembered(s), Math.min(WASHED, (s.bucket.at === 'hill' ? WASHED : STONES) + waits.length)];
  while (s.dead.length > most) s.dead.splice(s.dead.findLastIndex((d) => !others.includes(d) && !waits.includes(d)), 1);
  today(s).died.push({ who: p.name, at: how === 'strayed' ? 'into the dark' : how === 'taken' ? '' : diedAt(s, p) });
  for (const other of s.people) {
    if (other.love === p.id) {
      other.love = 0;
      (s.asks.widowed ??= []).push({ who: other.id, id: p.id, name: p.name });
      if (s.asks.widowed.length > WIDOWED) s.asks.widowed.shift();
    }
    if (other.hate === p.id) other.hate = 0;
  }
  ctx.first('failure', how);
  // Nobody gives a feast out of what they need themselves.
  if (custom(s, 'wake') && p.at !== '' && s.grain >= 50 + s.people.length * 10 * LOW && spares(s, 50 + s.people.length * 10 * TIGHT)) {
    s.grain -= 50;
    const sour = s.people.filter((x) => x.at === p.at && x.hate !== 0);
    for (const x of sour) x.hate = 0;
    if (sour.length > 0) tell(s, ctx, 'wake', 5, { who: p.name, at: PLACE_SAY[p.at] });
  }
  if (p.name === s.soul) {
    s.memory.due = s.story + 10;
    s.memory.asking = false;
  }
  // Whomever the player has picked out is spoken of before anything else, and at length.
  const told = hasButton(p) && buttonGoes(s, ctx, p, how, { days, at: diedAt(s, p), trait: WAS[p.trait], ...more }, (x) => keepTold(s, { at: ctx.now, first: true, ...x }));
  if (told) { /* That is all of it. */ }
  else if (p.trait === 'goat') tell(s, ctx, 'goatgone', 10);
  else if (how === 'died' && p.name === s.soul && s.memory.lives > 0) tell(s, ctx, s.memory.lives === 1 ? 'soul-1' : 'soul-2', s.memory.lives === 1 ? LARGE : 14, { who: p.name, at: p.at === '' ? 'their own door' : PLACE_SAY[p.at] });
  else if (owes) tell(s, ctx, owes.kind, 14, owes.d, about);
  // Whoever it has cost something hears of it, wherever they are.
  else if (how === 'died' && p.paid && ctx.now - ctx.here <= ALONE) tell(s, ctx, 'yours-told', 12, { who: p.name, of: p.paid, at: diedAt(s, p), ...(p.after === p.paid && { still: 1 }) }, about);
  // Whom a hand has put somewhere is somebody the player knows. Each time it is said in other words, and in the end it is what happens to people.
  else if (how === 'died' && p.kept && p.at !== '' && !elsewhere(s, p) && s.missed < YOURS) {
    // Whether anybody has taken their place is known once whoever sees to that has been asked, and that is said the day after.
    if (++s.missed === LEFT_EMPTY) today(s).died.at(-1)!.place = p.at;
    else tell(s, ctx, `yours-${s.missed}`, s.missed === 1 ? LARGE : 12, { who: p.name, at: PLACE_SAY[p.at], trait: WAS[p.trait] }, about);
  }
  else {
    const d: Record<string, string | number> = { who: p.name, days, at: elsewhere(s, p) ? 'the shore' : p.at === '' ? 'their own door' : PLACE_SAY[p.at], trait: WAS[p.trait] };
    if (days < LONG) d.early = 1;
    if (how === 'taken' && s.gave === 'goat') d.goat = 1;
    d.temper = p.trait;
    // What there is to say to somebody who is there. Of a night this is told three thousand times in a month, in general words.
    if (more) Object.assign(d, more, { here: 1, ...(waited >= WAITED && { waited }), ...(s.just.died.length > 1 && { second: 1 }), ...(alive(s, 'candles') && { candle: 1 }), ...(s.grain >= s.people.length * 10 && { bread: 1 }) });
    tell(s, ctx, how, how === 'died' ? (p.name === s.soul ? 10 : 5) : how.startsWith('fasted') ? HEAVY : 9, d, about);
  }
  ctx.signal('died', `p${p.id}`);
  const gone = p.knows & ~known(s);
  if (gone === 0) return;
  const all = crafts(gone);
  ctx.first('failure', 'lost');
  ctx.first('sense', 'rarest');
  const pupil = pupils.filter(({ lesson }) => all.includes(lesson!.what)).sort((a, b) => b.x.lesson - a.x.lesson)[0]?.x;
  const what = listed(all.length > NAMED ? [...all.slice(0, NAMED - 1).map((c) => CRAFT_SAY[c]), `${NUMBER[all.length - NAMED + 1]} other things`] : all.map((c) => CRAFT_SAY[c]));
  // The first time nobody knows what that means.
  const first = Object.keys(s.gone).length === 0;
  for (const c of all) {
    s.gone[c] = (s.gone[c] ?? 0) + 1;
    goesWith(s, c, p);
  }
  // Whatever goes with them goes in one sentence, however much it is.
  tell(s, ctx, `lost${pupil ? 'near' : ''}${all.length > 1 ? '-many' : ''}`, all.length >= NAMED || first ? LARGE : 12,
    { who: p.name, what, ...(all.length === 1 && { craft: all[0]!, times: s.gone[all[0]!]! }), ...(s.open.includes('hill') && { hill: 1 }), ...((how === 'strayed' || how === 'taken' || elsewhere(s, p)) && { away: 1 }), ...(pupil && { pupil: pupil.name, far: pupil.lesson < 6 ? 'had only just begun' : pupil.lesson < 10 ? 'was halfway' : 'was a day or two away' }) }, 'last');
  for (const craft of all) {
    s.lost.unshift(craft);
    ctx.signal('lost');
  }
}

/** The worst and the best that the soil can be. */
export const WORN = 480;
export const RICH = 1000;
/** Whether nobody has said anything else to them than what everybody knows by heart, once it is known. */
export const isTold = (p: Person): boolean => !p.kept && !p.fresh;
/** How much one of them does in a day, in tenths. */
const effort = (p: Person, dull: boolean) => Math.floor(((p.wish === p.at ? 12 : 10) * (dull && isTold(p) ? SLACK : 10)) / 10);
/** What a day under the snow gives back to the soil, and twice as much to one that is thin or worse: nobody has worn it out for good. */
const [SNOWED, THINNER] = [30, 700];
/** What it gets back on a day on which nobody digs. */
export const BREATH = 200;
/** What a day does to the soil. So much comes back by itself, and whoever digs takes some of it out, where nobody waters it. */
export const turns = (s: Hamlet, winter: boolean, farmers: number, soil = s.soil) => Math.max(s.bucket.at === 'field' ? 0 : -Infinity, winter ? (soil < THINNER ? 2 * SNOWED : SNOWED) : farmers === 0 ? BREATH : 24 - Math.floor((farmers * 4) / 5));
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

/** Below this it is only fair, and gives a fifth less than it did. */
export const THIN = 800;
/** That it gives less is said long before it is worn out, once, until it has had its rest: by how many it is, and by which habit, where it would not be so without those whom that one has sent. */
function thins(s: Hamlet, ctx: Ctx) {
  if (s.soil >= 900) s.short.soil = false;
  if (s.soil >= THIN || lies(s) || soilGoes(s).six >= 0) return;
  if (s.short.soil) {
    // Whoever had no bread for it the first time is asked again, and whoever has done something about it is not.
    if (s.day % 6 !== 0 || seenTo(s, ctx)) return;
    s.fallow.told = s.day;
    ctx.signal('thins');
    return;
  }
  s.fallow.told = s.day;
  s.short.soil = true;
  ctx.first('sense', 'soil');
  const there = s.people.filter((p) => p.at === 'field' && able(s, p));
  const habit = [...new Set(there.map((p) => p.by))].find((by) => by !== 0 && soilGoes({ ...s, people: s.people.filter((p) => p.at !== 'field' || p.by !== by) }).six >= 0);
  tell(s, ctx, 'thins', 12, { n: spelt(there.length), soil: soilSay(s.soil), ...(s.fallow.run > 2 && { run: spelt(s.fallow.run) }), ...(wantsHands(s, ctx.world('light', 700)) && { more: 1 }) }, habit);
  ctx.signal('thins');
}

/** Whether they spend this day in bed: they have been told that it is the winter. */
export const asleep = (s: Hamlet, day = s.day): boolean => s.hunger.why === 'winter' && season(day) === 3;
/** So many at work on a day, in tenths. */
interface Hands { farmers: number; cutters: number }
const NOBODY_UP: Hands = { farmers: 0, cutters: 0 };
/** Who is at work in the Field and in the Wood on this day of the year, of those who are well by the day `up`. Nobody is where it is too holy for it. */
export function hands(s: Hamlet, day: number, up = s.day): Hands {
  const holy = s.holy !== '' && day % 6 === 0 && staffed(s, 'shrine') ? s.holy : '';
  const dull = wise(s);
  const all = { farmers: 0, cutters: 0 };
  if (asleep(s, day)) return all;
  for (const p of s.people) {
    if (p.at === holy || !able(s, p, up)) continue;
    if (p.at === 'field') all.farmers += effort(p, dull);
    else if (p.at === 'wood') all.cutters += effort(p, dull);
  }
  return all;
}
/** What is found in the bucket in the evening, in tenths of a sack: enough for three. */
export const MUSHROOMS = 30;
/**
 * A day on which work was left undone, seen as it began, with everybody where they had been told to stand: nobody in the Wood, nobody in the Field although there is no snow, or somebody by the doors
 * who could have been in either. That is what came of placing them. Over 160 habits and other ways to write them in two old villages, each tried on twelve nights, there were clearly more of these days with 15 of 30
 * that did harm and fewer with 5 of 11 that did good, and never the other way about. Days without grain spoke against what did good as often as for it in one of the two: a village that does well has more mouths.
 */
function undone(s: Hamlet, ctx: Ctx, { farmers, cutters }: Hands, winter: boolean) {
  // In its first year a village is still finding out what there is to do.
  if (s.day < YEAR || asleep(s)) return;
  const holy = s.day % 6 === 0 && staffed(s, 'shrine') ? s.holy : '';
  const at = cutters === 0 && holy !== 'wood' ? 'wood' : farmers === 0 && !winter && holy !== 'field' && !lies(s, s.day) ? 'field' : '';
  // Whoever has only just come, or grown up, has not been asked yet.
  if (at === '' && !s.people.some((p) => p.at === '' && p.since < s.day && age(s, p) > GROWN && able(s, p))) return;
  // Who stands by the doors is to be seen there, and of a night it is only counted.
  if (at !== '' && heard(ctx)) tell(s, ctx, 'undone', 3, { place: at, ...(winter && { winter: 1 }) });
  else ctx.tell('undone', 0, undefined, undefined, COUNTED);
}
const COUNTED = { way: 0, quiet: true } as const;
/** What is in store, and how the soil is. */
interface Store { grain: number; fuel: number; soil: number }
/** What a day makes of that. Below 0 somebody has gone without. `light` is that of the sky, and `bleak` how much more a cold day burns. */
function aDay(s: Hamlet, was: Store, day: number, at: Hands, light: number, bleak: number, goat = goatAt(s)): Store {
  const winter = season(day) === 3;
  const { cutters } = at;
  const farmers = lies(s, day) ? 0 : at.farmers;
  const { sown } = s.hunger;
  const full = Math.floor((farmers * 40 * was.soil) / 10_000);
  const crop = winter ? 0 : day >= sown.from && day < sown.till ? Math.floor((full * sown.of) / 10) : full;
  const bed = winter && asleep(s, day);
  // Whoever has only half of it in the bowl is as good as in bed.
  const thin = bed || (winter && s.without.who === 'all');
  const barn = Math.min(BARN, was.grain + (light < THIN_SKY && !custom(s, 'lantern') ? crop >> 1 : crop));
  return {
    grain: (goat === 'field' ? Math.max(0, barn - 15) : barn) + Math.floor(cutters / 3) + (cutters > 0 && s.bucket.at === 'wood' ? MUSHROOMS : 0) - s.people.length * (thin ? 5 : 10),
    fuel: Math.min(FULL, was.fuel + Math.floor(cutters * 3)) - (winter ? Math.floor((s.people.length * (7 + Math.floor(bleak / 3))) / (bed ? 2 : 1)) : 0),
    soil: Math.max(WORN, Math.min(RICH, was.soil + turns(s, winter, farmers, was.soil))),
  };
}

/** What a year from today on comes to, with everybody where they stand now: on which days somebody goes without, and how much the Field brings in, whether the barn has room for it or not. */
export function ahead(s: Hamlet, light: number): { bare: number[]; crop: number } {
  let store: Store = { grain: s.grain, fuel: s.fuel, soil: s.soil };
  const bare: number[] = [];
  let crop = 0;
  for (let day = s.day + 1; day <= s.day + YEAR; day++) {
    const at = hands(s, day);
    if (season(day) !== 3 && !lies(s, day)) crop += at.farmers * store.soil;
    const next = aDay(s, store, day, at, light, 0);
    if (next.grain < 0) bare.push(day);
    store = { ...next, grain: Math.max(0, next.grain), fuel: Math.max(0, next.fuel) };
  }
  return { bare, crop };
}

/** By a sky darker than that half as much grows, without lanterns. */
export const THIN_SKY = 200;

/** Days’ worth of grain below which they begin to ask who is to go without. */
export const LOW = 3;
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
  /** On which of the days to come somebody goes without, and on which there is so much again that nobody is held to it any more. */
  bare: number[];
  fed?: number;
}
export function outlook(s: Hamlet, of: 'grain' | 'fuel', light = 700, bleak = 0): Outlook {
  const n = Math.max(1, s.people.length);
  const winter = season(s.day) === 3;
  const day = s.day % YEAR;
  const enough = n * (of === 'grain' ? 10 : 7);
  let store: Store = { grain: s.grain, fuel: s.fuel, soil: s.soil };
  let [made, needed, days, empty]: [number, number, number, boolean] = [0, 0, 0, s[of] < enough];
  let [over, out, again]: [number | undefined, number | undefined, boolean] = [undefined, undefined, false];
  const bare: number[] = [];
  let fed: number | undefined;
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
    if (fed === undefined && next[of] < 0) bare.push(i);
    if (store[of] >= enough * LOW) fed ??= i;
    if (store[of] < enough) empty = true;
    else if (empty) over ??= i;
    if (out === undefined && next[of] < 0) out = i;
    else if (over !== undefined && next[of] < 0) again = true;
  }
  return { winter, till: winter ? YEAR - day : 18 - day, share: Math.round((100 * made) / Math.max(1, needed)), ...(over !== undefined && { over }), ...(out !== undefined && { out }), again, bare, ...(fed !== undefined && { fed }) };
}
/** The day of the year from which on it can be seen what the winter will be like, and the one on which the snow comes: until then there is something to be done about it in the Field. */
const [HARVEST, SNOW] = [10, 18];
/** For so many days they have to go without, and so many of those have to be spared them by a few more hands, or it is not worth a word. */
const [WANTING, SPARED] = [3, 2];
/** Days on which somebody goes without before the snow has gone. */
const bareDays = (s: Hamlet): number => { const [{ out }, left] = [outlook(s, 'grain'), YEAR - (s.day % YEAR)]; return out === undefined ? 0 : Math.max(0, left - out + 1); };
/** Whether the grain will not last until the snow goes, and would last longer if a few more of them went to the Field now. */
export function scant(s: Hamlet): boolean {
  const day = s.day % YEAR;
  if (day < HARVEST || day >= SNOW) return false;
  const bare = bareDays(s);
  if (bare < WANTING) return false;
  const few = s.people.filter((p) => p.at !== 'field' && able(s, p) && !rooted(p) && mayStand(s, p, 'field')).slice(0, Math.max(2, Math.ceil(s.people.length / 4)));
  return bare - bareDays({ ...s, people: s.people.map((p) => (few.includes(p) ? { ...p, at: 'field' as const } : p)) }) >= SPARED;
}
/** In how many days there will be bread enough for a child, with everybody where they stand now: 0 where there is today, and nothing where that is further off than a year. Whoever asks for a later day says from which one on (`from`). */
export function breadIn(s: Hamlet, light = 700, from = 0): number | undefined {
  for (const [i, bread] of breadAhead(s, light)) if (i >= from && bread) return i;
  return undefined;
}
/** Whether there is bread enough for a child on each day from today on until a year from now, with everybody where they stand now. */
function* breadAhead(s: Hamlet, light: number): Generator<[number, boolean]> {
  let store: Store = { grain: s.grain, fuel: s.fuel, soil: s.soil };
  for (let i = 0; i <= YEAR; i++) {
    const then = { ...s, ...store, day: s.day + i };
    yield [i, feedsOne(then)];
    const next = aDay(s, store, then.day + 1, hands(s, then.day + 1), light, 0);
    store = { ...next, grain: Math.max(0, next.grain), fuel: Math.max(0, next.fuel) };
  }
}
/** On how many days of the year to come there is bread for a child, and nobody minds that there are too many of them. */
export function breadDays(s: Hamlet, light = 700): number {
  if (s.hunger.why === 'mouths' && table(s, light).full <= s.people.length) return 0;
  let n = 0;
  for (const [i, bread] of breadAhead(s, light)) n += Number(i > 0 && bread);
  return n;
}
/** What each of them needs in a day, in tenths. Where there is less than that for all of them the page says that there is none. */
const DAILY = { grain: 10, fuel: 7 } as const;
/** Days after the snow has gone that belong to the winter for whoever reads that it lasts. */
const SPROUTS = 3;
/** Goes through the days until so many after the snow, with everybody where they stand now, and shows what there is on each, until that is enough. */
function wintered(s: Hamlet, bleak: number, light: number, enough: (store: Store) => boolean | void, after = 0): void {
  let store: Store = { grain: s.grain, fuel: s.fuel, soil: s.soil };
  // One day is like another, but for those that are holy and those in bed, and for whoever gets up meanwhile.
  let down = false;
  for (const p of s.people) if ((p.hurt > s.day || p.ill > s.day) && (p.at === 'field' || p.at === 'wood')) down = true;
  const plain = hands(s, 13);
  const holy = s.holy === '' ? plain : hands(s, 12);
  const [goat, end] = [goatAt(s), s.day - (s.day % YEAR) + YEAR + after];
  for (let day = s.day + 1; day < end; day++) {
    store = aDay(s, store, day, asleep(s, day) ? NOBODY_UP : down ? hands(s, day, day) : day % 6 === 0 ? holy : plain, light, bleak, goat);
    if (enough(store)) return;
  }
}
/**
 * Tenths of a sack, or of an armful, that will be lacking before the snow goes, or below 0 what will be left over, with so much to be there on every evening (`least`). Nothing outside of autumn and winter: before that a
 * harvest is still to come.
 */
function lacking(s: Hamlet, of: 'grain' | 'fuel', least = 0, bleak = 0, light = 700): number | undefined {
  if (season(s.day) < 2) return undefined;
  let [short, last] = [0, s[of]];
  wintered(s, bleak, light, (store) => {
    if (store[of] < least) {
      short += least - store[of];
      store[of] = least;
    }
    last = store[of];
  });
  return short || least - last;
}
/** Whether there is none in the first days after the snow, although it lasts until then: what is dug by those who are there now is not enough from the first day on. */
export function bareAfter(s: Hamlet, light = 700): boolean {
  if (season(s.day) < 2) return false;
  let bare = false;
  wintered(s, 0, light, ({ grain }) => (bare = grain < s.people.length * DAILY.grain), SPROUTS);
  return bare;
}
/** Days for which something has to be left over, or it is only just enough: in 41 autumns of old saves that were to last by that little, 16 of 22 ended with somebody going without, and 6 of the 19 others. */
const TIGHT = 2;
/** Whether what there is lasts until the snow goes, and there is no day before that on which the page would say that there is none. Nothing outside of autumn and winter. */
export function lasting(s: Hamlet, of: 'grain' | 'fuel', bleak = 0, light = 700): { short: number; just: boolean } | undefined {
  const need = s.people.length * DAILY[of];
  const short = lacking(s, of, need, bleak, light);
  return short === undefined ? undefined : { short: Math.max(0, Math.ceil(short / 10)), just: short <= 0 && -short < need * (TIGHT - 1) };
}
/** Whether nobody goes without until the snow goes, with so much less, in tenths of a sack, and without water in the soup: what that saves is not there to be given away. Before autumn nobody has to think of that. */
const spares = (s: Hamlet, less: number): boolean => (lacking(s.without.who === 'all' ? { ...s, without: NOBODY } : s, 'grain') ?? -Infinity) + less <= 0;
/** From autumn on the habits hear every other day that it will hardly last, for as long as there is something to be done about it, and for the last time when the snow comes. */
function wintry(s: Hamlet, ctx: Ctx) {
  const day = s.day % YEAR;
  s.short.winter = day <= SNOW && (lacking(s, 'grain') ?? -Infinity) > -s.people.length * DAILY.grain * TIGHT;
  if (!s.short.winter || day % 2 !== 0) return;
  // A night that is only tried leaves nobody any wiser.
  if (ctx.looked) s.hunger.foreseen = true;
  ctx.signal('scant');
}
/** Sacks that they eat between them while nothing grows. */
export const wintering = (s: Hamlet): number => Math.ceil((s.people.length * WINTER) / (s.hunger.why === 'winter' ? 2 : 1));
/** Whoever is on another page hears of it once, while something can still be done about it. Whoever looks sees the barn. */
function foreseen(s: Hamlet, ctx: Ctx) {
  if (ctx.looked || ctx.now - ctx.here > ALONE) return;
  const { word } = s;
  const left = word.till - s.day;
  // Whoever has only just turned away hears of it as well, once for each word.
  const d = word.given && left > 1 && left <= HASTE && (s.told['word-soon']?.[1] ?? -YEAR) < word.till - HASTE && s.dead.find((x) => x.id === word.who);
  if (d) tell(s, ctx, 'word-soon', 12, { of: d.name, days: NUMBER[left]! });
  if (s.day - (s.told.scant?.[1] ?? -YEAR) < YEAR / 2 || !scant(s)) return;
  const at = (x: Place) => working(s, x);
  const most = s.open.filter((x) => x !== 'field' && x !== 'wood' && x !== 'edge').reduce<Place | undefined>((a, b) => (a && at(a) >= at(b) ? a : b), undefined);
  tell(s, ctx, 'scant', 14, { ...(season(s.day) === 2 && { autumn: 1 }), ...(at('field') === 0 ? { idle: 1 } : most && at(most) > at('field') && { n: spelt(at(most)), at: PLACE_SAY[most], few: spelt(at('field')) }) });
}
/** Who goes without when there is no grain, if nobody says anything. */
export const eldest = (s: Hamlet): Person | undefined => s.people.reduce<Person | undefined>((a, b) => (a && a.born <= b.born ? a : b), undefined);

/** For so many days they wait to be told who goes without, and for so many more once a hand has done something. */
export const PATIENT = 4;
const MOMENT = 2;
/** For how many days yet nobody goes without, since they are waiting to be told who. */
export const patient = ({ day, without: { who, hand, till } }: Hamlet): number => (who === '' && !hand ? Math.max(0, till - day) : 0);
/** Whoever is there is asked who goes without, on whatever page they are, and until they have had time to say so nobody does. That time does not run out over another question, nor while a hand is seeing to it. */
function asksBread(s: Hamlet, ctx: Ctx) {
  const { without: w } = s;
  if (w.who !== '' || w.hand || s.grain >= s.people.length * 10 || !heard(ctx)) return;
  if (w.till === 0) {
    if (eldest(s)!.trait !== 'goat' && goesShort(outlook(s, 'grain', ctx.world('light', 700)))) w.till = s.day + PATIENT;
  } else if (s.day <= w.till) w.till = Math.max(w.till, s.day + (s.choice !== '' || asked(s) ? PATIENT : ctx.now - s.hand <= LOOKING ? MOMENT : 0));
}

/** What becomes of them without grain is said once in a life, to whoever is there, on the day before the first of them goes without. */
function hunger(s: Hamlet, ctx: Ctx) {
  // Where the Field feeds them from day to day nobody goes without, and it is not said.
  if (s.grain < s.people.length * 10 && s.without.who === '' && ctx.now - ctx.here <= ALONE && goesShort(outlook(s, 'grain', ctx.world('light', 700))) && ctx.first('rule', 'hunger')) tell(s, ctx, 'hunger', 14, eldest(s)!.trait === 'goat' ? { goat: 1 } : {});
}

const runsLow = (s: Hamlet): boolean => s.grain < s.people.length * 10 * LOW;
/** Whether somebody can be told to go without: nobody tells a goat, a child, or the one who comes back. */
export const fasts = (s: Hamlet, p: Person): boolean => grown(s, p) && p.trait !== 'goat' && p.name !== s.soul && p.at !== 'edge' && !elsewhere(s, p);
/** Whether the goat can: it does what it is told until it has eaten what it was told with, and once for each time that there is nothing. */
const goatFasts = (s: Hamlet, p: Person): boolean => p.trait === 'goat' && !s.without.ate && !elsewhere(s, p);
/** Why somebody cannot be told to go without, for whoever has touched them. */
export const whyFull = (s: Hamlet, p: Person): string | undefined => (fasts(s, p) || goatFasts(s, p) ? undefined
  : elsewhere(s, p) || p.at === 'edge' ? `${p.name} is not there.` : p.trait === 'goat' ? 'The goat has been told already, and has eaten that. It cannot be told twice.' : p.name === s.soul ? `Nobody can bring themselves to say it to ${p.name}.` : `${p.name} is still a child.`);
/** Nobody has said anything about it. */
const NOBODY: Hamlet['without'] = { who: '', days: 0, hand: false, till: 0, by: 0, made: 0, ate: false };
/** Who has been told to go without, if they are there still. */
export const faster = (s: Hamlet): Person | undefined => (s.without.who.startsWith('p') ? s.people.find((p) => `p${p.id}` === s.without.who && (fasts(s, p) || goatFasts(s, p))) : undefined);
/** So many days without anything, and somebody is never quite full again. */
export const HUNGERED = 3;
/** What somebody dies of who had been told to go without, whoever had said it. */
const fastedBy = (s: Hamlet) => (s.without.hand ? 'fasted' : 'fasted-habit');
/** Days that a day without anything takes off a life, beside itself. */
const TOLL = 4;
/** In how many days somebody would die of it who goes without from now on, by the same rules as they would. Nothing where they would live, or die of something else. */
export function spent(s: Hamlet, p: Person, { bare, fed = YEAR }: Outlook): number | undefined {
  if (stays(s, p) || needed(s, p)) return undefined;
  let [till, gone] = [p.till, false];
  for (let i = 1; i <= fed; i++) {
    if (s.day + i >= till) return gone ? i : undefined;
    // Once the snow goes nobody is held to it any more.
    if ((s.day + i) % YEAR === 0) return undefined;
    if (!bare.includes(i)) continue;
    [till, gone] = [till - TOLL, true];
    if (till <= s.day + i && s.people.length > 3) return i;
  }
  return undefined;
}
/** In so many days it is the same trouble still, and not once more. */
const ONCE = 18;
/** That it comes to that is counted where somebody sees it, and they remember. A night has a dozen years in it, and nobody could have done anything about those. */
function comesAgain(s: Hamlet, ctx: Ctx) {
  const { hunger: h } = s;
  h.fed = 0;
  if (!heard(ctx)) return;
  if (s.day - h.last >= ONCE) {
    h.times += 1;
    h.last = s.day;
    if (h.times === 2) h.due = 'seed';
    else if (h.times > 2 && (h.why === '' || h.times - h.told > 2)) h.due = 'why';
  }
  if (h.due === '' || s.choice !== '' || s.waits !== '' || asked(s)) return;
  const what = h.due;
  h.due = '';
  const askers = s.people.filter((p) => able(s, p) && p.name !== s.soul);
  // The oldest remembers, and why is asked by whoever always does.
  const p = (what === 'why' && askers.find((x) => x.trait === 'why')) || askers.reduce<Person | undefined>((a, b) => (a && a.born <= b.born ? a : b), undefined);
  if (!p) return;
  [s.choice, s.until, s.about] = [what, s.day + CHOOSING, p.id];
  comesNow(s, 'odd');
  ctx.signal(what);
  tell(s, ctx, what, 14, { who: p.name, temper: p.trait, ...(h.why !== '' && { was: saidWhy(h.why) }) });
}
/** A year with a winter in it in which nobody has gone without, whoever was there to see it, and it is over with that. What they were told they go on living by. Whoever has never been hungry has settled nothing. */
export const settled = (s: Hamlet): boolean => s.hunger.fed > YEAR && s.hunger.bare >= 0;
function fed(s: Hamlet, ctx: Ctx) {
  const { hunger: h } = s;
  h.fed += 1;
  if (h.times < 1 || !settled(s) || !heard(ctx)) return;
  Object.assign(h, { times: 0, told: 0, due: '' });
  const p = s.people.find((x) => able(s, x) && x.name !== s.soul);
  if (!p) return;
  tell(s, ctx, 'fed', 14, { who: p.name });
}
/** What they have been told it comes from, and live by, on the day on which the snow comes or goes. */
function livesBy(s: Hamlet, ctx: Ctx) {
  const day = s.day % YEAR;
  const { hunger: h } = s;
  if (s.day === h.sown.from && h.sown.of !== 10) tell(s, ctx, h.sown.of < 10 ? 'seed-gone' : 'seed-came', 8);
  if (h.why === 'winter' && day === SNOW) tell(s, ctx, 'why-bed', 6);
  if (h.why !== 'hands' || day !== 0) return;
  let n = 0;
  const from = new Set<Place>();
  while (n < s.people.length >> 1 && starved(s, ctx.world('light', 700))) {
    const at = (x: Place) => working(s, x);
    const p = s.people.filter((x) => x.at !== '' && x.at !== 'field' && able(s, x) && !rooted(x) && !isHeld(s, x) && x.name !== s.soul && mayStand(s, x, 'field'))
      .reduce<Person | undefined>((a, b) => (a && at(a.at as Place) >= at(b.at as Place) ? a : b), undefined);
    if (!p) break;
    from.add(p.at as Place);
    breaksOff(s, p, 'field', 'went');
    Object.assign(p, { at: 'field', since: s.day, by: 0, went: 'bread', kept: false, held: 0, lesson: 0, asked: 0 });
    unread(p);
    n += 1;
  }
  if (n > 0) tell(s, ctx, 'why-went', 6, { n: spelt(n), ...(from.size === 1 && { from: PLACE_SAY[[...from][0]!] }) });
}
/** What came of what they were told is said once, to whoever is there, when they have lived by it for a year. */
function weighs(s: Hamlet, ctx: Ctx) {
  const { hunger: h } = s;
  if (h.weighed || h.why === '' || s.day - h.since <= YEAR || !heard(ctx) || s.choice !== '') return;
  h.weighed = true;
  const p = s.people.find((x) => able(s, x) && x.name !== s.soul);
  if (p) tell(s, ctx, 'why-worth', 12, { who: p.name, was: saidWhy(h.why), so: weigh(s, ctx.world('light', 700)) });
}
/** Days between two errands of the goat. */
const ERRAND = 12;
function sendGoat(s: Hamlet, ctx: Ctx) {
  const { hunger: h } = s;
  if (h.why !== 'goat' || s.day - h.goat < ERRAND || !s.people.some((x) => x.trait === 'goat' && !elsewhere(s, x))) return;
  h.goat = s.day;
  s.grain = Math.min(BARN, s.grain + 50);
  tell(s, ctx, 'why-errand', 6);
}
/** With water in the soup it lasts twice as long, and takes a day off each of them. */
function thinSoup(s: Hamlet) {
  for (const p of s.people) if (p.trait !== 'goat') p.till -= 1;
  s.most.since.soup += 1;
  s.hunger.fed = 0;
}
/** A day on which there was not enough for everybody. */
function goWithout(s: Hamlet, ctx: Ctx) {
  comesAgain(s, ctx);
  asksBread(s, ctx);
  if (heard(ctx) && patient(s) > 0) return;
  if (s.without.who === 'all') {
    // Shared like that it kills nobody, and is more in all.
    return thinSoup(s);
  }
  const told = faster(s);
  if (told?.trait === 'goat') {
    if (++s.without.days < HUNGERED) return;
    // They have been asked, and have had an answer. It is only that nobody can read it any more.
    s.without = { ...NOBODY, till: s.day, ate: true };
    return tell(s, ctx, 'goat-ate', 12, { old: eldest(s)!.name });
  }
  const p = told ?? eldest(s)!;
  p.till -= TOLL;
  if (p.till <= s.day && s.people.length > 3 && !stays(s, p) && !needed(s, p) && !isSeen(s, p)) {
    die(s, ctx, p, told ? fastedBy(s) : 'starved', 'hungry');
  } else if (told && ++s.without.days === HUNGERED && p.trait !== 'hungry') {
    const was = WAS[p.trait];
    Object.assign(p, { trait: 'hungry', wish: WISH.hungry });
    // Nobody had told them that.
    p.after = null;
    ctx.first('sense', 'is-hungry');
    ctx.first('rule', 'fasting');
    tell(s, ctx, 'fasting', 12, { who: p.name, was });
  }
}
/** There is something over again, and whatever was said about who goes without is over as well. */
function eatAgain(s: Hamlet, ctx: Ctx) {
  const p = faster(s);
  if (p && p.trait !== 'goat' && s.without.days > 0) tell(s, ctx, 'ate', 6, { who: p.name });
  s.without = { ...NOBODY };
}
/** Whether somebody goes without in these days: where the Field feeds them on the same day nobody does, however empty the sacks are. */
export const goesShort = (o: Outlook): boolean => o.out !== undefined && o.out <= 2;
/** Who goes without if nobody says anything, while nobody has and it comes to that. The goat does not mind, and nobody has to be asked. */
export function starves(s: Hamlet, light: number, bleak: number): Person | undefined {
  if (s.grain >= s.people.length * 10 || s.without.who !== '' || s.without.hand) return undefined;
  const p = eldest(s);
  return p && p.trait !== 'goat' && goesShort(outlook(s, 'grain', light, bleak)) ? p : undefined;
}
/** Whether something is asked on the page that has to be answered before anything else is read or answered there. */
export const inquires = (s: Hamlet, light: number, bleak: number): boolean => s.choice !== '' || asked(s) || starves(s, light, bleak) !== undefined;
/** What waits behind that does not run out: whoever has died is spoken of, and the one who came back lives to be nodded to. */
function waitsFor(s: Hamlet, ctx: Ctx) {
  if (!heard(ctx) || !ctx.looked) return;
  const soul = s.memory.lives > s.memory.nod ? s.people.find((p) => p.name === s.soul) : undefined;
  if (s.losses.length === 0 && !soul) return;
  if (!inquires(s, ctx.world('light', 700), Math.floor(ctx.world('cold', 0) / 60))) readLosses(s);
  else if (soul) putsOff(soul, soul.till + 1);
}
/** What was said in the snow was said about the snow: whoever goes without in spring is asked about again. */
function thaws(s: Hamlet, ctx: Ctx) {
  if (s.without.hand && s.grain < s.people.length * 10 && goesShort(outlook(s, 'grain', ctx.world('light', 700)))) tell(s, ctx, 'without-thaw', 9, { ...(s.without.who === 'all' && { all: 1 }) });
  s.without = { ...NOBODY };
}
/** Whom a card means that says who is to go without, as it is kept: '' for the oldest, and undefined for nobody. */
function withoutWhom(s: Hamlet, arg: string, ctx: Ctx): string | undefined {
  if (arg === '@oldest') return '';
  if (arg === '@all') return 'all';
  const p = who(s, arg, ctx);
  // The goat eats the sacks where it is the oldest, and nobody has to tell it anything.
  if (p?.trait === 'goat' && p === eldest(s)) return '';
  return p && whyFull(s, p) === undefined ? `p${p.id}` : undefined;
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
  const all = hands(s, s.day);
  undone(s, ctx, all, winter);
  // They only water the soup for as long as the sacks would not last without that, as the page says it of a winter.
  const today = (of: Hamlet) => aDay(of, s, s.day, all, ctx.world('light', 700), Math.floor(ctx.world('cold', 0) / 60));
  const full = today(s.without.who === 'all' ? { ...s, without: NOBODY } : s);
  const thin = winter && s.without.who === 'all' && (full.grain < 0 || (lacking({ ...s, ...full, without: NOBODY }, 'grain', s.people.length * DAILY.grain) ?? 0) > 0);
  const after = thin ? today(s) : full;
  s.soil = after.soil;
  thins(s, ctx);
  // The first time that it goes whoever is looking is shown what will come of it.
  if (s.laid === 0 && ctx.looked && ctx.now - ctx.here <= ALONE && wears(s, ctx.world('light', 700))) s.laid = s.day;
  if (s.soil < 600 && !s.tired) {
    s.tired = true;
    ctx.first('sense', 'soil');
    tell(s, ctx, 'tired', 6);
    ctx.signal('tired');
  } else if (s.soil > 800) s.tired = false;
  // A bucket takes what the dish has no room for.
  const room = s.bucket.at === 'chandlery' ? Math.max(0, BRIM - ctx.world('wax', 0)) : Infinity;
  if (counts && chandlers > 0 && room > 0 && goatAt(s) !== 'chandlery') ctx.send('tallow', Math.min(room, chandlers * 50));

  const [starving, freezing] = [after.grain < 0, after.fuel < 0];
  s.grain = Math.max(0, after.grain);
  s.fuel = Math.max(0, after.fuel);
  fallows(s, ctx, !winter && all.farmers > 0 && !lies(s, s.day), starving);
  // It is only counted: what comes of it is told.
  if (starving) {
    ctx.tell('bare', 0, undefined, undefined, COUNTED);
    s.hunger.bare = s.day;
  }
  if (starving) goWithout(s, ctx);
  else {
    if (thin) thinSoup(s);
    else fed(s, ctx);
    asksBread(s, ctx);
  }
  if (freezing) {
    for (const p of s.people) p.till -= 1;
    s.most.since.cold += 1;
    ctx.first('failure', 'froze');
    tell(s, ctx, 'froze', 8, s.people.some((p) => p.trait === 'goat' && !elsewhere(s, p)) ? { goat: 1 } : {}, 'cold');
  }
  hunger(s, ctx);
  const low = runsLow(s);
  if (!low && !(s.without.who === 'all' && season(s.day) >= 2) && (s.without.who !== '' || s.without.hand || s.without.till !== 0)) eatAgain(s, ctx);
  if (low) sendGoat(s, ctx);
  if (low && (!s.short.grain || s.day % 6 === 0)) {
    ctx.first('sense', 'grain');
    ctx.signal('hungry');
  }
  s.short.grain = low;
  if (s.bucket.at === 'watch' && !low && s.day % 6 === 0 && staffed(s, 'watch') && (outlook(s, 'grain', ctx.world('light', 700)).out ?? Infinity) <= WARNED) {
    tell(s, ctx, 'beaten', 6);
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
export function suits(a: Pick<Person, 'trait'>, b: Pick<Person, 'trait'>): boolean {
  if (a.trait === b.trait) return false;
  const [i, j] = [TRAITS.indexOf(a.trait), TRAITS.indexOf(b.trait)];
  return (i * 7 + j * 7 + i * j) % 5 !== 2;
}
const sayPlace = (at: Place): string => PLACE_SAY[at];
/** Whether the sky is out. */
const night = (ctx: Ctx) => ctx.world('light', 700) < 150 && { night: 1 };
const inWinter = (s: Hamlet) => season(s.day) === 3 && { winter: 1 };
/** Whether anybody hears what is only so on some occasions. Of a night it is told in general words, and nobody has to find all of that out ten thousand times a month. */
const heard = (ctx: Ctx): boolean => ctx.now - ctx.here <= ALONE;
/** What is so of two of them and where they stand, for whoever tells of it. */
const both = (s: Hamlet, ctx: Ctx, a: Person, b: Person): TaleData | false => heard(ctx) && { ta: a.trait, tb: b.trait, place: a.at || 'doors', ...inWinter(s), ...night(ctx) };
/** With whom each of them holds, about the bucket, and whether it is older than both. */
function party(s: Hamlet, ctx: Ctx, a: Person, b: Person): TaleData | false {
  if (!heard(ctx)) return false;
  const { sides, past, whose } = s.bucket;
  const of = (p: Person) => sides.find((x) => x.trait === p.trait)?.name ?? '';
  return { sa: of(a), sb: of(b), whose, ...(past[0] && Math.min(a.born, b.born) > past[0].year * YEAR && { late: 1 }) };
}
export const kin = (a: Person, b: Person) => a.parents.includes(b.id) || b.parents.includes(a.id) || a.parents.some((x) => b.parents.includes(x));

/** Whether there is bread enough for somebody to have a child, and room for one. */
const cradled = (s: Hamlet, ctx: Ctx): boolean => s.people.length < MOST && feedsOne(s) && !crowdedOut(s, ctx);
/** So many small children they can look after at once, and for so many days each of them is one. */
const [LAPS, SMALL] = [7, 8];
/** Those who go home together and are both well, the older one of each two. */
export function homes(s: Hamlet): Person[] {
  const all: Person[] = [];
  for (const p of s.people) {
    if (p.love <= p.id || !able(s, p)) continue;
    const other = find(s, p.love);
    if (other && able(s, other)) all.push(p);
  }
  return all;
}
/**
 * Whether somebody has a child today, wherever they work: sooner with every couple, and with every lap that is free. So there are always some who are small, and not all of them at once, or whoever is born in one good year grows old in one bad one.
 */
function expects(s: Hamlet, ctx: Ctx) {
  let small = 0;
  for (const p of s.people) if (p.parents.length > 0 && age(s, p) < SMALL && p.name !== s.soul) {
    // One is enough to talk about for a day.
    if (p.born === s.day) return;
    small += 1;
  }
  if (small >= LAPS) return;
  const all = homes(s);
  // Whether there is bread takes longest to find out.
  if (ctx.roll(13, 8) >= all.length * (LAPS - small) || !cradled(s, ctx)) return;
  const a = all[ctx.roll(15, all.length)]!;
  birth(s, ctx, a, find(s, a.love)!, 0);
}
/** Whether there is bread for one more of them, in autumn and winter until the snow goes. */
const feedsOne = (s: Hamlet): boolean => s.grain > s.people.length * BREAD && spares(s, 10 * (YEAR - (s.day % YEAR)));
/** They have been told that there are too many of them, and there is no bowl over. */
const crowdedOut = (s: Hamlet, ctx: Ctx): boolean => { if (s.hunger.why !== 'mouths') return false; const { full, mouths } = table(s, ctx.world('light', 700)); return full <= mouths; };
function company(s: Hamlet, ctx: Ctx, turn: number) {
  const n = s.people.length;
  if (n < 2) return;
  const a = s.people[ctx.roll(10 + turn * 100, n)]!;
  if (a.at === '' || !able(s, a)) return;
  const far = a.love !== 0 ? find(s, a.love) : undefined;
  // Different work, same path home.
  if (far && far.at !== a.at && able(s, far)) return;
  let b: Person | undefined;
  let near = 0;
  for (const p of s.people) {
    if (p === a || p.at !== a.at || !able(s, p)) continue;
    near += 1;
    if (!b && (p.id === a.hate || p.id === a.love)) b = p;
  }
  if (near === 0) return;
  // Whoever goes home alone has been told that somebody looks at them, and looks round for who that is.
  const looked = !b && saysSo(s, 'look') && single(s, a) && a.hate === 0 ? s.people.find((p) => p !== a && p.at === a.at && able(s, p) && p.hate === 0 && single(s, p) && !madeUp(s, a, p) && would(s, a, p)) : undefined;
  b ??= looked;
  if (!b) {
    let skip = ctx.roll(11 + turn * 100, near);
    b = s.people.find((p) => p !== a && p.at === a.at && able(s, p) && skip-- === 0)!;
  }
  if (benched(s, a) && a.love !== b.id && (a.hate === b.id || (a.love === 0 && b.love === 0 && !kin(a, b) && !suits(a, b)))) {
    // Who cannot stand each other sits at either end of it.
    if (a.hate === b.id) tell(s, ctx, 'bench-apart', 3, { a: a.name, b: b.name });
    return;
  }
  if (a.hate === b.id) {
    if (s.found.faith !== undefined && staffed(s, 'shrine') && ctx.roll(12, 2) === 0) {
      a.hate = b.hate = 0;
      tell(s, ctx, 'mended', 5, { a: a.name, b: b.name });
      return;
    }
    // By a chance of its own, or it would never come to anything where they have a Shrine as well.
    if (saysSo(s, 'mend') && ctx.roll(14, 2) === 0) {
      a.hate = b.hate = 0;
      return tell(s, ctx, 'said-mend', 5, { a: a.name, b: b.name });
    }
    if (gaveWay(s, ctx, a, b, sayPlace)) return;
    const [older, younger] = a.born > b.born ? [b, a] : [a, b];
    const hurt = younger.hurt > 0 && { hurt: 1 };
    younger.hurt = s.day + 3;
    ctx.first('failure', 'fight');
    tell(s, ctx, 'fight', 6, { a: older.name, b: younger.name, at: PLACE_SAY[a.at as Place], it: over(s), ...both(s, ctx, older, younger), ...hurt }, 'grown');
    quarrelled(s, a, b, PLACE_SAY[a.at as Place]);
    ctx.signal('quarrel', `p${younger.id}`);
  } else if (a.love === 0 && b.love === 0 && a.hate === 0 && b.hate === 0 && !kin(a, b)) {
    if (meets(s, ctx, a, b)) return;
    if (madeUp(s, a, b)) return;
    if (suits(a, b)) {
      [a.love, b.love] = [b.id, a.id];
      if (b === looked) return tell(s, ctx, 'said-look', 5, { a: a.name, b: b.name });
      tell(s, ctx, 'love', 4, { a: a.name, b: b.name, at: PLACE_SAY[a.at as Place], ...both(s, ctx, a, b), ...(near > 1 && { others: 1 }) });
    } else if (s.bucket.whose === 'nobody') cross(s, ctx, a, b);
    else {
      [a.hate, b.hate] = [b.id, a.id];
      if (gaveWay(s, ctx, a, b, sayPlace)) return;
      tell(s, ctx, 'hate', 4, { a: a.name, b: b.name, at: PLACE_SAY[a.at as Place], it: over(s), ...both(s, ctx, a, b), ...party(s, ctx, a, b) });
      quarrelled(s, a, b, PLACE_SAY[a.at as Place]);
      ctx.signal('quarrel', `p${(a.born > b.born ? a : b).id}`);
    }
  }
}

/** Whether somebody has been where they are for long enough to want nothing else, where one says so. */
function settles(s: Hamlet, ctx: Ctx, p: Person): boolean {
  if (!saysSo(s, 'stay') || p.at === '' || s.day - p.since < SETTLED) return false;
  Object.assign(p, { wish: p.at, asked: 0 });
  tell(s, ctx, 'said-stay', 3, { who: p.name, at: PLACE_SAY[p.at] });
  return true;
}
/** Two who have nothing to fall out over: one of them, who is not where they would like to be, comes and says so. */
function cross(s: Hamlet, ctx: Ctx, a: Person, b: Person) {
  const p = [a, b].find((x) => x.at !== x.wish && s.open.includes(x.wish) && x.wish !== 'edge' && !rooted(x) && x.name !== s.soul);
  if (!p || settles(s, ctx, p)) return;
  tell(s, ctx, 'cross', 4, { a: p.name, b: (p === a ? b : a).name, at: PLACE_SAY[p.wish] });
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

/** Whether one of the stones on the Hill has the same name on it. */
const named = (s: Hamlet, p: Person) => s.open.includes('hill') && s.dead.some((d) => d.name === p.name) && { stone: 1 };
export function birth(s: Hamlet, ctx: Ctx, a: Person, b: Person, turn: number, candle = false) {
  const cast = ctx.roll(20 + turn * 100, 6);
  const trait = cast < 3 ? (cast < 2 ? a : b).trait : (missing(s) ?? BORN[ctx.roll(21, BORN.length)]!);
  const child = join(s, ctx, trait === 'looks' ? 'gentle' : trait, s.day, [a, b], 30 + turn * 100);
  // One after the other: to spread what is mostly not there into it takes longer than all the rest.
  const d: Record<string, string | number> = candle ? { candle: 1, who: child.name, a: a.name, b: b.name } : { who: child.name, a: a.name, b: b.name };
  const more = both(s, ctx, a, b);
  if (more) Object.assign(d, more);
  if (s.deaths === 0 && !s.people.some((p) => p !== child && p.parents.length > 0)) d.first = 1;
  if (named(s, child)) d.stone = 1;
  for (const p of s.people) if (p !== child && p.parents.length > 0 && p.parents.includes(a.id) && p.parents.includes(b.id)) {
    d.more = 1;
    break;
  }
  tell(s, ctx, 'born', candle ? 12 : 3, d);
  if (!custom(s, 'verses')) return;
  // The craft fewest people have is the one that gets sung.
  const rarest = FINDINGS.filter((f) => (a.knows | b.knows) & f.bit)
    .map((f) => ({ f, n: s.people.filter((p) => p.knows & f.bit).length })).sort((x, y) => x.n - y.n)[0]?.f;
  if (!rarest) return;
  child.knows = rarest.bit;
  tell(s, ctx, 'verse', 3, { who: child.name, what: CRAFT_SAY[rarest.craft] });
}

function arrivals(s: Hamlet, ctx: Ctx) {
  const comer = s.day <= 10 && FIRST_COMERS.find(([day, trait]) => day === s.day && !(ctx.again > 0 && WAITING.includes(trait)));
  const n = s.people.length;
  // Nobody comes back in the morning to many fewer than they left. The last quarter of them only come to where there is bread for one more until the snow goes, or a village of twenty on grey soil would be kept hungry by whoever takes the place of the dead.
  const few = n < 5 || (n < 8 && s.day % 4 === 0 && !crowdedOut(s, ctx)) || (overnight(ctx) && n < Math.min(s.were, MOST) && (n * 4 < s.were * 3 || feedsOne(s)));
  if (n < 7 && s.day > 20 && s.day % 3 === 0) {
    ctx.first('sense', 'people');
    ctx.signal('few');
  } else if (n === 9) ctx.first('sense', 'people');
  // Nobody new comes on most days, and finding out who is missing is slow.
  if (!comer && (s.day <= 10 || (!few && (s.day % 8 !== 0 || s.people.length >= MOST)))) return;
  const need = missing(s);
  if (comer) {
    const p = join(s, ctx, comer[1], s.day - GROWN - ctx.roll(41, 5), [], 40);
    tell(s, ctx, 'came', 12, { who: p.name, trait: TRAIT_SAY[p.trait], temper: p.trait, heads: NUMBER[s.people.length] ?? '' });
    ctx.signal('grown', `p${p.id}`);
  } else if (few || need) {
    const p = join(s, ctx, need ?? BORN[ctx.roll(42, BORN.length)]!, s.day - GROWN - ctx.roll(41, 5), [], 40);
    tell(s, ctx, 'stranger', 5, { who: p.name, trait: TRAIT_SAY[p.trait], temper: p.trait, ...named(s, p), ...(n < 5 && { few: 1 }), ...(s.grain >= n * 10 && { bread: 1 }) });
    ctx.signal('grown', `p${p.id}`);
  }
}

/** That fewer of them are coming than going is said while most of them are there still, on the day on which it begins, and once a week for as long as it goes on. */
function quiet(s: Hamlet, ctx: Ctx) {
  const why = ebbs(s);
  const begins = why !== undefined && !s.short.heads;
  // It is over once a week has begun without it, and not on one good day.
  if (why || s.day % 6 === 0) s.short.heads = why !== undefined;
  if (!why || !(begins || s.day % 6 === 0)) return;
  ctx.first('sense', 'cradle');
  const [folk, winter] = [s.people.filter((p) => p.trait !== 'goat'), season(s.day) === 3];
  const young = folk.reduce((a, b) => (b.born > a.born ? b : a));
  const took = why === 'bread' ? blame(s) : undefined;
  // It speaks of the soup where no habit has taken the bread, and whoever asks about it hears about what it speaks of.
  const thin = s.without.who === 'all' && took === undefined;
  tell(s, ctx, why === 'bread' ? 'ebb' : 'ebb-apart', begins ? 14 : 8, {
    old: NUMBER[leaving(s)] ?? 'ten or so', ...(s.grain < s.people.length * 10 && { bare: 1 }), ...(winter ? { winter: 1 } : !folk.some((p) => p.at === 'field') && { idle: 1 }), ...(thin && { all: 1, ...(!s.without.hand && { habit: 1 }) }),
    ...(grown(s, young) && { young: young.name }), ...(folk.length < s.people.length && { goat: 1 }),
  }, took ?? (why === 'bread' && thin && s.without.by > 0 ? s.without.by : undefined));
  ctx.signal('ebb');
}
/** For so many days they remember how many of them there were. */
const RECALLED = 2 * YEAR;
const mostOf = (n: number, day: number): Hamlet['most'] => ({ n, day, left: RECALLED, low: { n, day }, since: noSince() });
/** Of eight of them so many are left, and it is told, once for each time that there were so many. */
const LEFTOVER = 5;
export const folk = (s: Hamlet): number => { let n = 0; for (const p of s.people) if (p.trait !== 'goat') n += 1; return n; };
/** There are clearly fewer of them than there were not long ago. */
export const fewer = (s: Hamlet): boolean => s.most.n >= 8 && folk(s) * 8 <= s.most.n * LEFTOVER;
function counted(s: Hamlet, ctx: Ctx) {
  const n = folk(s);
  // What was before a night is remembered on the morning after it.
  if (heard(ctx)) s.most.left -= 1;
  if (n >= s.most.n || s.most.left <= 0) s.most = mostOf(n, s.day);
  else if (s.grain <= s.people.length * BREAD) s.most.since.lean += 1;
  else if (crowdedOut(s, ctx)) s.most.since.hushed += 1;
  if (n < s.most.low.n) s.most.low = { n, day: s.day };
  if (!fewer(s) || !heard(ctx) || (s.told.fewer?.[1] ?? -1) >= s.most.day) return;
  const { full } = table(s, ctx.world('light', 700));
  tell(s, ctx, 'fewer', 14, { n: spelt(n), most: spelt(s.most.n), year: inYear(Math.floor(s.most.day / YEAR) + 1), ...(full < n && full > 1 && { bowls: spelt(full) }) });
}
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** A number of them in words. */
export const spelt = (n: number): string => NUMBER[n] ?? TEENS[n - 10] ?? String(n);
/** What becomes of the cradle on a day of winter, and on the day on which it is over. */
function rocks(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  const { cradle: c } = s;
  const day = s.day % YEAR;
  if (!c.made) {
    if (season(s.day) !== 3 || !heard(ctx) || s.waits !== '') return;
    const idle = s.people.filter((p) => able(s, p) && p.at !== '' && p.name !== s.soul);
    const p = idle.find((x) => x.at === 'wood') ?? idle[0];
    if (!p || idle.length < 2) return;
    return comes('cradle', () => {
      c.made = true;
      // It can be decided on from now on.
      ctx.first('deed', 'cradle');
      tell(s, ctx, 'cradle-made', 14, { who: p.name });
    }, s.day % YEAR >= LAST_CALL);
  }
  const p = find(s, c.who);
  if (c.who !== 0 && (!p || elsewhere(s, p) || p.at === 'edge')) {
    const had = (p ?? s.dead.find((d) => d.id === c.who))?.name ?? 'Somebody';
    c.who = 0;
    return tell(s, ctx, 'cradle-back', 9, { who: had, day: s.day });
  }
  if (day === SNOW) c.idle = true;
  if (day !== 0) return;
  c.who = 0;
  if (!p) return c.idle ? tell(s, ctx, 'cradle-idle', 4, s.people.some((x) => x.trait === 'goat' && !elsewhere(s, x)) ? { goat: 1 } : {}) : undefined;
  const other = find(s, p.love);
  if (!other || s.people.length >= MOST) return tell(s, ctx, 'cradle-none', 8, { who: p.name, day: s.day, why: whyEmpty(s, p, other) });
  const child = join(s, ctx, p.trait === 'looks' ? 'gentle' : p.trait, s.day, [p, other], 170);
  const what = FINDINGS.filter((f) => p.knows & f.bit).map((f) => ({ f, n: s.people.filter((x) => x.knows & f.bit).length })).sort((a, b) => a.n - b.n)[0]?.f;
  if (what) child.knows = what.bit;
  tell(s, ctx, 'cradle-born', 12, { who: child.name, a: p.name, b: other.name, trait: TRAIT_SAY[child.trait], ...(what && { what: CRAFT_SAY[what.craft] }), ...(s.grain < s.people.length * 10 && { bare: 1 }) });
}
/** What was in the way of a child for whoever had the cradle: that nobody is left to have it with, or that there are as many of them as there can be. */
export function whyEmpty(s: Hamlet, p: Person, other = find(s, p.love)): string {
  if (other) return `There are ${spelt(s.people.length)} of them, and there was nowhere to put one more`;
  const gone = s.dead.find((d) => d.love === p.id && s.day - (d.day ?? -YEAR) <= WINTER + 1);
  return gone ? `It takes two, and ${gone.name} was gone before the snow was` : `It takes two, and ${p.name} has nobody to go home with`;
}
/** Whether they could have the cradle. */
export const rocker = (s: Hamlet, p: Person): boolean => grown(s, p) && p.trait !== 'goat' && p.name !== s.soul && p.at !== 'edge' && !elsewhere(s, p);
/** Why they cannot, for whoever has tried. */
export const whyNoCradle = (s: Hamlet, p: Person): string => (elsewhere(s, p) || p.at === 'edge' ? `${p.name} is not there.` : p.trait === 'goat' ? 'The goat has looked into the cradle, and is chewing. It had better be somebody else.'
  : p.name === s.soul ? `${p.name} looks at the cradle for a long time, and shakes their head.` : `${p.name} is still a child, and has only just got out of one.`);
/** Whether there is a cradle to be given to somebody, or it has been. */
export const cradles = (s: Hamlet): boolean => s.cradle.made && season(s.day) === 3;
/** Whether no bowl is over is looked at every day, and said to the habits: where every bowl is only just filled there is soon no bread for a child, and whoever waits for one to stay empty is a life too late. */
function bowls(s: Hamlet, ctx: Ctx) {
  if (s.day < YEAR || table(s, ctx.world('light', 700)).full > s.people.length) return;
  ctx.first('sense', 'bowls');
  ctx.signal('bowl');
}
/** The habit that took from the Field those who would have brought in what is lacking for a child, where they would have. */
function blame(s: Hamlet): number | undefined {
  const lack = s.people.length * BREAD - s.grain;
  const took = new Map<number, number>();
  for (const { at, dugTill, leftBy } of s.people) if (leftBy !== 0 && at !== 'field') {
    let days = 0;
    for (let day = Math.max(dugTill + 1, s.day - WEEK); day <= s.day; day++) if (season(day) !== 3) days += 1;
    took.set(leftBy, (took.get(leftBy) ?? 0) + Math.floor((days * s.soil * 4) / 100));
  }
  return [...took].filter(([, n]) => n > lack).sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Whoever has nobody to tell them does what is written. */
function scripture(s: Hamlet, ctx: Ctx) {
  if (s.written === '') return;
  for (const p of s.people) {
    if (p.at !== '' || !able(s, p) || p.name === s.soul || s.day - Math.max(p.since, p.born + GROWN) < HEED) continue;
    if (p.trait === 'why') {
      if (ctx.first('rule', 'doubt')) tell(s, ctx, 'doubt', 9, { who: p.name });
      continue;
    }
    const to = where(s, s.written, ctx, p);
    if (to === '' || !mayStand(s, p, to)) continue;
    p.at = to;
    p.since = s.day;
    p.kept = false;
    p.held = 0;
    p.by = 0;
    p.went = 'written';
    if (ctx.first('rule', 'written')) tell(s, ctx, 'written', 12, { who: p.name, to: sayWhere(s.written) });
    else tell(s, ctx, 'heeds', 2, { who: p.name, at: PLACE_SAY[to] });
  }
}

function goatComes(s: Hamlet, ctx: Ctx) {
  const p = join(s, ctx, 'goat', s.day - 10, [], 45, 'The goat');
  p.till = s.day + 400;
  ctx.first('rule', 'goat');
  tell(s, ctx, s.odd.includes('goat') ? 'goatagain' : 'goat', 11);
  if (!s.odd.includes('goat')) s.odd.push('goat');
}

function goat(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  const what = s.odd.includes('goat') ? 'goatagain' : 'goat';
  if (s.story >= GOAT_DAY - sooner(s, ctx) && s.waits === '' && !s.people.some((p) => p.trait === 'goat') && timely(s, ctx, what)) return comes('goat', () => show(s, ctx, what));
  const at = goatAt(s);
  if (at !== '' && ctx.first('rule', `goat-${at}`)) tell(s, ctx, `goat-${at}`, 9);
}

function catches(s: Hamlet, ctx: Ctx, p: Person) {
  p.ill = s.day + 5;
  p.had = s.day;
  p.till -= 2;
  ctx.signal('cough', `p${p.id}`);
}

function healthy(s: Hamlet, at: Place): Person | undefined {
  return s.people.find((q) => q.at === at && q.trait !== 'goat' && s.day - q.had > 20);
}
function cough(s: Hamlet, ctx: Ctx) {
  if (s.day >= s.cough) {
    s.cough = s.day + 36 + ctx.roll(90, 20);
    const p = s.people[ctx.roll(91, s.people.length)];
    if (!p || p.trait === 'goat') return;
    ctx.first('failure', 'cough');
    tell(s, ctx, 'cough', 9, { who: p.name, at: p.at === '' ? 'their own door' : PLACE_SAY[p.at], ...(!s.people.some((x) => x !== p && x.at === p.at) && { alone: 1 }) });
    catches(s, ctx, p);
    return;
  }
  let spread = 0;
  for (const p of s.people) {
    if (p.ill <= s.day || p.had === s.day || p.at === '') continue;
    const near = healthy(s, p.at);
    if (!near || ctx.roll(92 + p.id % 7, 5) > 2) continue;
    catches(s, ctx, near);
    spread += 1;
    tell(s, ctx, 'spread', 5, { a: p.name, b: near.name, at: PLACE_SAY[p.at], ...(p.love === near.id && { love: 1 }), ...((p.hate === near.id || near.hate === p.id) && { hate: 1 }) }, 'cough');
  }
  if (spread > 0) ctx.first('failure', 'spread');
}

/** Somebody has been as far as the light goes. */
function setPost(s: Hamlet, ctx: Ctx) {
  s.way = POST;
  if (s.open.includes('edge')) return;
  s.open.push('edge');
  ctx.first('place', 'edge');
}

/** `out` are those who were sent to look for it. */
function discover(s: Hamlet, ctx: Ctx, f: Finding, who: Person, out: readonly Person[] = []) {
  s.brewing[f.craft] = 0;
  who.knows |= f.bit;
  const again = s.found[f.craft] !== undefined;
  if (!again) s.lastFind = s.story;
  // Nobody proposes a feast over an empty barn, so the first can be called at once.
  if (!again && f.craft === 'feasts') s.grain = Math.max(s.grain, 500);
  s.found[f.craft] = s.day;
  s.lost = s.lost.filter((c) => c !== f.craft);
  if (f.craft === 'road') setPost(s, ctx);
  if (f.opens && !s.open.includes(f.opens)) {
    s.open.push(f.opens);
    ctx.first('place', f.opens);
  }
  ctx.first('rule', f.craft);
  tellErrand(s, ctx, out, again ? 'again' : `found-${f.craft}`, again ? 6 : f.craft === 'road' ? LARGE : 14, { who: who.name, what: CRAFT_SAY[f.craft], ...(again && { craft: f.craft }) });
}

function settleOn(s: Hamlet, ctx: Ctx, key: Custom, who: Person) {
  s.brewing[key] = 0;
  s.lastFind = s.story;
  s.customs.push(key);
  if (key === 'reckoning') ctx.first('sense', 'left');
  ctx.first('rule', key);
  tell(s, ctx, `custom-${key}`, 14, { who: who.name, ...(who.at !== 'watch' && { elsewhere: 1 }) });
}

/** The other of two who were found alike and left so, for as long as both are there. What one of them is taught the other one knows, and nothing else. */
export const twinOf = (s: Hamlet, p: Person): Person | undefined => (s.pair.includes(p.id) ? s.people.find((x) => x !== p && s.pair.includes(x.id)) : undefined);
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
    tell(s, ctx, 'odd-elder', 12, { who: p.name, what: CRAFT_SAY[rare.craft] });
    ctx.signal('grown', `p${p.id}`);
  },
  bees(s, ctx) {
    s.spot = crowded(s);
    tell(s, ctx, 'odd-bees', 12, { at: PLACE_SAY[s.spot], ...inWinter(s) });
  },
  flood: (s, ctx) => tell(s, ctx, 'odd-flood', 12),
  stone(s, ctx) {
    s.spot = crowded(s);
    tell(s, ctx, 'odd-stone', 12, { at: PLACE_SAY[s.spot] });
  },
  theatre: (s, ctx) => tell(s, ctx, 'odd-theatre', 12),
  twins(s, ctx) {
    const [a, b] = s.people.filter((p) => p.trait !== 'goat' && grown(s, p));
    const trait = BORN[ctx.roll(96, BORN.length)]!;
    const [x, y] = [97, 99].map((salt) => join(s, ctx, trait, s.day - GROWN + 1, a && b ? [a, b] : [], salt)) as [Person, Person];
    s.pair = [x.id, y.id];
    tell(s, ctx, 'odd-twins', 12, { a: x.name, b: y.name });
  },
  choir: (s, ctx) => tell(s, ctx, 'odd-choir', 12),
  beloved(s, ctx) {
    const fit = s.people.filter((p) => able(s, p));
    const p = fit[ctx.roll(98, Math.max(1, fit.length))] ?? s.people[0]!;
    s.about = p.id;
    tell(s, ctx, 'odd-beloved', 12, { who: p.name });
  },
  statue: (s, ctx) => tell(s, ctx, 'odd-statue', 12),
};

interface Way {
  key: string;
  say: string;
  /** What it is called on a card, where that is not the same. */
  card?: string;
  /** What anybody there could guess would come of it, before it is said. */
  guess: string | ((s: Hamlet) => string);
  /** Of that what is lost by it, in a few words. */
  cost?: string | ((s: Hamlet) => string);
  go(s: Hamlet, ctx: Ctx): void;
  /** Whether there is any sense in it as things are. */
  may?(s: Hamlet): boolean;
}
/** For how long fifteen sacks are enough for all of them. */
const fifteen = (s: Hamlet): string => (s.people.length > 15 ? 'not even a day' : s.people.length > 9 ? 'a day and a bit' : 'two days or so');
/** What is no odd day, and is asked again. */
const AGAIN = ['seed', 'why'];
/** What can be done about an odd day. The first is what happens when nobody decides. */
const CHOICES: Readonly<Record<string, readonly [Way, Way, ...Way[]]>> = {
  bees: [
    {
      key: 'bees-take', say: 'have the honey fetched',
      cost: (s) => `${PLACE_SAY[s.spot].replace(/^./, (x) => x.toUpperCase())} would be in bed with it for a day or two.`,
      guess: (s) => `As much as fifteen sacks. That is ${fifteen(s)}, and ${PLACE_SAY[s.spot]} would be in bed with it for a day or two.`,
      go(s, ctx) {
        for (const p of s.people) if (p.at === s.spot && p.trait !== 'goat') p.hurt = s.day + 2;
        s.grain = Math.min(BARN, s.grain + 150);
        tell(s, ctx, 'bees-take', 9, { at: PLACE_SAY[s.spot], long: fifteen(s) });
      },
    },
    {
      key: 'bees-keep', say: 'let the bees be',
      cost: 'Nothing to eat.',
      guess: (s) => `Nothing to eat. ${season(s.day) === 3 ? 'Whatever grows once the snow has gone' : 'Whatever grows'} would do better for having them.`,
      go(s, ctx) {
        s.soil = Math.min(RICH, s.soil + 250);
        tell(s, ctx, 'bees-keep', 9, { ...inWinter(s) });
      },
    },
  ],
  flood: [
    {
      key: 'flood-field', say: 'send it through the Field',
      cost: (s) => (s.grain < s.people.length * 10 ? '' : 'It would take a good part of the grain along.'),
      guess: (s) => (s.grain < s.people.length * 10 ? 'There is no grain there for it to take. Mud is good for a field.' : 'It would take a good part of the grain along. Mud is good for a field.'),
      go(s, ctx) {
        tell(s, ctx, 'flood-field', 9, s.grain < s.people.length * 10 ? { bare: 1 } : {});
        s.grain >>= 1;
        took(s, 'the river has been through the barn');
        s.soil = RICH;
      },
    },
    {
      key: 'flood-wood', say: 'send it through the Wood',
      cost: (s) => (s.fuel < s.people.length * 7 ? '' : 'It would take a good part of the pile along.'),
      guess: (s) => (s.fuel < s.people.length * 7 ? 'There is no pile there for it to take. There may be fish in it.' : 'It would take a good part of the pile along. There may be fish in it.'),
      go(s, ctx) {
        tell(s, ctx, 'flood-wood', 9, s.fuel < s.people.length * 7 ? { bare: 1 } : {});
        s.fuel >>= 1;
        s.grain = Math.min(BARN, s.grain + 100);
      },
    },
  ],
  stone: [
    {
      key: 'stone-back', say: 'have it put back',
      guess: (s) => `It was not doing anybody at ${PLACE_SAY[s.spot]} any harm down there. They would sleep better.`,
      go(s, ctx) {
        for (const p of s.people) if (p.at === s.spot && p.trait !== 'goat') gives(p, 4);
        tell(s, ctx, 'stone-back', 9);
      },
    },
    {
      key: 'stone-keep', say: 'have it stood up', cost: 'Somebody would sit in front of it.',
      guess: 'Somebody would sit in front of it until they had got something out of it.',
      go(s, ctx) {
        const rare = rarest(s);
        const fit = s.people.filter((p) => able(s, p) && !(p.knows & rare.bit));
        const p = fit.find((x) => x.at === s.spot) ?? fit[0];
        if (!p) return tell(s, ctx, 'stone-plain', 9);
        remember(s, p, rare);
        tell(s, ctx, 'stone-keep', 9, { who: p.name, what: CRAFT_SAY[rare.craft] });
      },
    },
  ],
  theatre: [
    {
      key: 'theatre-still', say: 'hold still until it is over',
      guess: 'It is sad, at the end. People make up over things like that.',
      go(s, ctx) {
        for (const p of s.people) p.hate = 0;
        tell(s, ctx, 'theatre-still', 9);
      },
    },
    {
      key: 'theatre-wave', say: 'move your hand',
      guess: 'They would jump. Whoever has sat down would be on their feet.',
      go(s, ctx) {
        for (const p of s.people) [p.asked, p.sulks] = [0, false];
        tell(s, ctx, 'theatre-wave', 9);
      },
    },
  ],
  twins: [
    {
      key: 'twins-alike', say: 'leave them alike',
      guess: (s) => `Whatever one of them is taught, the other one knows as well.${s.asks.ever ? ' What you tell one of them about the dead only that one has heard.' : ''}`,
      go(s, ctx) {
        const [a, b] = s.pair.map((id) => find(s, id));
        if (a && b) tell(s, ctx, 'twins-alike', 9, { a: a.name, b: b.name });
      },
    },
    {
      key: 'twins-ribbon', say: 'have a ribbon tied on one',
      guess: 'That one would become somebody else, and very likely somebody whom they have not got.',
      go(s, ctx) {
        const p = find(s, s.pair[1]!);
        s.pair = [];
        if (!p) return;
        p.trait = missing(s) ?? scarce(s);
        p.wish = WISH[p.trait];
        ctx.first('sense', `is-${p.trait}`);
        tell(s, ctx, 'twins-ribbon', 9, { who: p.name, trait: TRAIT_SAY[p.trait] });
      },
    },
  ],
  choir: [
    {
      key: 'choir-hear', say: 'let them go on', cost: 'None of them would sleep, and that adds up.',
      guess: 'More candle, by the look of it. None of them would sleep, and that adds up.',
      go(s, ctx) {
        for (const p of s.people) p.till -= 1;
        ctx.send('tallow', 150);
        tell(s, ctx, 'choir-hear', 9);
      },
    },
    {
      key: 'choir-hush', say: 'hush them',
      guess: 'Everybody would get some sleep, and be the younger for it.',
      go(s, ctx) {
        for (const p of s.people) gives(p, 2);
        tell(s, ctx, 'choir-hush', 9);
      },
    },
  ],
  beloved: [
    {
      key: 'beloved-wait', say: 'let it pass',
      guess: 'They cannot all have the same one. There would be couples, and then children.',
      go(s, ctx) {
        const free = s.people.filter((p) => able(s, p) && p.love === 0 && p.hate === 0 && p.name !== s.soul);
        while (free.length > 1) {
          const a = free.shift()!;
          const at = free.findIndex((p) => !kin(a, p));
          if (at < 0) continue;
          const [b] = free.splice(at, 1) as [Person];
          [a.love, b.love] = [b.id, a.id];
        }
        tell(s, ctx, 'beloved-wait', 9, { who: find(s, s.about)?.name ?? 'the one they wanted' });
      },
    },
    {
      key: 'beloved-bag', say: 'have a bag put over them', cost: 'They would be cross.',
      guess: 'They would be cross, and take it out on the wood.',
      go(s, ctx) {
        s.fuel = Math.min(FULL, s.fuel + 120);
        tell(s, ctx, 'beloved-bag', 9, { who: find(s, s.about)?.name ?? 'Somebody' });
      },
    },
  ],
  seed: [
    {
      key: 'seed-keep', say: 'leave it there',
      guess: 'It is for the spring. More would come up than they have ever seen, for whoever is there by then.',
      go(s, ctx) {
        sow(s, 15);
        tell(s, ctx, 'seed-keep', 9, { who: (find(s, s.about) ?? s.people.find((p) => able(s, p)) ?? s.people[0]!).name });
      },
    },
    {
      key: 'seed-eat', say: 'have it eaten',
      cost: (s) => `In ${season(s.day) === 3 ? 'spring' : 'these next days'} the Field would give half.`,
      guess: (s) => `Fifteen sacks. That is ${fifteen(s)}, and in ${season(s.day) === 3 ? 'spring' : 'these next days'} the Field would give half.`,
      go(s, ctx) {
        sow(s, 5);
        s.grain = Math.min(BARN, s.grain + 150);
        tell(s, ctx, 'seed-eat', 9);
      },
    },
  ],
  why: [
    { key: 'why-mouths', say: 'there are too many of you', card: 'say that there are too many of them', cost: 'Nobody would have a child, unless a bowl is over.', guess: 'Nobody would have a child, or let a stranger in, unless a bowl is over for them.', go: because('mouths') },
    { key: 'why-hands', say: 'too few of you dig', card: 'say that too few of them dig', cost: 'In spring as many as can be spared would go and dig.', guess: 'In spring as many as can be spared would go there by themselves, unless you had only just put them somewhere.', go: because('hands') },
    { key: 'why-winter', say: 'it is the winter', card: 'say that it is the winter', cost: 'Nobody would cut wood in it, or learn.', guess: 'They would spend it in bed, on half of everything. Nobody would cut any wood in it, or learn anything.', go: because('winter') },
    { key: 'why-goat', say: 'it is the goat', card: 'say that it is the goat', cost: 'Away each time the grain runs low.', guess: 'It would have to go and see to it, each time the grain runs low. The goat has not been asked.', go: because('goat'), may: (s) => post(s) && s.people.some((p) => p.trait === 'goat') },
  ],
  statue: [
    {
      key: 'statue-keep', say: 'be pleased with it', cost: 'It takes grain to stiffen it.',
      guess: 'It takes grain to stiffen it. Whoever is where you have put them would be glad to be there.',
      go(s, ctx) {
        tell(s, ctx, 'statue-keep', 9, s.grain < 20 ? { bare: 1 } : {});
        s.grain = Math.max(0, s.grain - 80);
        took(s, 'a good deal of it is in the straw hand');
        for (const p of s.people) if (p.at !== '' && p.at !== 'edge' && p.name !== s.soul) [p.wish, p.asked, p.sulks] = [p.at, 0, false];
      },
    },
    {
      key: 'statue-burn', say: 'have it burnt', cost: 'They would not look up for a while.',
      guess: 'It is a great deal of straw, and warm. They would not look up for a while.',
      go(s, ctx) {
        s.fuel = Math.min(FULL, s.fuel + 200);
        tell(s, ctx, 'statue-burn', 9);
      },
    },
  ],
};
/** The next six days on which something grows, and how much of it, in tenths. */
function sow(s: Hamlet, of: number) {
  const from = season(s.day) === 3 ? s.day - (s.day % YEAR) + YEAR : s.day + 1;
  s.hunger.sown = { from, till: from + 6, of };
}
/** They have asked why, and live by what they are told. */
function because(why: Why): Way['go'] {
  return (s, ctx) => {
    Object.assign(s.hunger, { why, told: s.hunger.times, since: s.day, weighed: false });
    const young = s.people.filter((p) => p.trait !== 'goat').reduce<Person | undefined>((a, b) => (a && a.born >= b.born ? a : b), undefined);
    tell(s, ctx, `why-${why}`, 12, { ...(young && { young: young.name }) });
  };
}
/** What nobody else can answer. It is let go again, and comes up the next time. */
export const LAPSES = 'why';
function choose(s: Hamlet, ctx: Ctx, way: Way) {
  s.choice = '';
  way.go(s, ctx);
}

const saidOf = (x: string | ((s: Hamlet) => string), s: Hamlet): string => (typeof x === 'string' ? x : x(s));
/** The answers to what they are waiting to be told, and what anybody there could guess about each. */
export const answers = (s: Hamlet): { key: string; say: string; guess: string; cost?: string }[] =>
  (CHOICES[s.choice] ?? []).filter((x) => x.may?.(s) ?? true).map(({ key, say, guess, cost }) => ({ key, say, guess: saidOf(guess, s), ...(cost && { cost: saidOf(cost, s) }) }));

const crowded = (s: Hamlet): Place => s.open.filter((x) => x !== 'edge').reduce((a, b) => (working(s, b) > working(s, a) ? b : a));

function oddDay(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  if (s.waits !== '' || s.story < 12 || s.story - s.news < (isThere(ctx) ? 5 : 7) || s.people.length < 3) return;
  const left = Object.keys(ODD).filter((k) => !s.odd.includes(k) && timely(s, ctx, k));
  if (left.length === 0) return;
  const key = left[ctx.roll(95, left.length)]!;
  comes('odd', () => {
    s.odd.push(key);
    show(s, ctx, key);
  });
}

/** Two crafts side by side for three days, in two heads or in one, become a custom. */
function customs(s: Hamlet, ctx: Ctx) {
  if (s.waits !== '' || s.story - s.lastFind < 6) return;
  const all = known(s);
  for (const { custom: key, of, day } of CUSTOMS) {
    if (s.story < day || custom(s, key)) continue;
    const [x, y] = [BIT[of[0]], BIT[of[1]]];
    const both = x | y;
    if ((all & both) !== both) continue;
    const fit = s.people.filter((p) => p.knows & both && p.at !== '' && able(s, p));
    const who = fit.find((p) => p.knows & x && fit.some((q) => q.at === p.at && q.knows & y));
    if (who) {
      const days = (s.brewing[key] = (s.brewing[key] ?? 0) + 1);
      const other = fit.find((q) => q.at === who.at && q.knows & y)!;
      if (days === 1) tell(s, ctx, other === who ? 'mulls' : 'talk', 5, { who: who.name, with: other.name, a: CRAFT_SAY[of[0]], b: CRAFT_SAY[of[1]] });
      if (days > 3 && timely(s, ctx, key)) show(s, ctx, key, who);
      return;
    }
    s.brewing[key] = 0;
    if (s.story % 6 !== 3) continue;
    const [a, b] = of.map((c) => s.people.find((p) => p.knows & BIT[c])) as [Person, Person];
    // One head with both in it is not two people apart.
    if (a === b) continue;
    tell(s, ctx, 'apart', 4, { a: a.name, x: CRAFT_SAY[of[0]], b: b.name, y: CRAFT_SAY[of[1]] });
    return;
  }
}

/** Everybody takes the place of the next one, but for those whom a hand has put somewhere in these last days. As many stand everywhere as before. */
function procession(s: Hamlet, ctx: Ctx) {
  if (!custom(s, 'procession') || s.day % YEAR !== 1) return;
  const line = s.people.filter((p) => p.at !== '' && p.at !== 'edge' && able(s, p) && p.name !== s.soul && !isHeld(s, p));
  if (line.length < 3) return;
  const places = line.map((p) => p.at);
  const dull = wise(s);
  /** Somebody who did a whole day’s work where a hand had put them, and does half of one from now on. */
  let was: { who: string; from: string; at: string } | undefined;
  // Asked while everybody still stands where they were.
  line.forEach((p, i) => breaksOff(s, p, places[(i + 1) % places.length] as Place, 'spring'));
  line.forEach((p, i) => {
    const to = places[(i + 1) % places.length]!;
    if (to === p.at) return;
    if (dull && p.kept) was ??= { who: p.name, from: PLACE_SAY[p.at as Place], at: PLACE_SAY[to as Place] };
    if (p.at === 'field') [p.dugTill, p.leftBy] = [s.day, 0];
    p.at = to;
    p.by = 0;
    p.went = 'spring';
    p.since = s.day;
    p.kept = false;
    p.held = 0;
    p.lesson = 0;
  });
  if (was) tell(s, ctx, 'procession-kept', 8, was);
  else tell(s, ctx, 'procession', 6, line.some((p, i) => p.at === 'chandlery' && places[i] === 'field') ? {} : { plain: 1 });
}

/** The temper the village has least of, of those that `by` would take to, where somebody is named. */
const scarce = (s: Hamlet, by?: Person): Trait =>
  BORN.filter((trait) => !by || suits(by, { trait })).map((trait) => ({ trait, n: s.people.filter((p) => p.trait === trait).length })).sort((a, b) => a.n - b.n)[0]!.trait;
function guest(s: Hamlet, ctx: Ctx): Person {
  const p = join(s, ctx, scarce(s), s.day - GROWN - ctx.roll(47, 5), [], 46);
  ctx.signal('grown', `p${p.id}`);
  return p;
}

/** Whether whoever goes to the Edge would find others who have been getting fewer as well: they wait at the post, only a village that has been larger has beds for all of them, and it is once a year at most. */
export const kinOut = (s: Hamlet): boolean => post(s) && isFewer(s) && s.day - (s.kin ?? -YEAR) >= YEAR;
/** All who are left of some other village: two who go home together, and a child. An errand for one more of them was no help: in 32 villages that were getting fewer it came to 0.4 of one over the next year, and this one to more than two. */
function household(s: Hamlet, ctx: Ctx): [Person, Person, Person] {
  const a = guest(s, ctx);
  const b = join(s, ctx, scarce(s, a), s.day - GROWN - ctx.roll(80, 5), [], 81);
  [a.love, b.love, s.kin] = [b.id, a.id, s.day];
  ctx.signal('grown', `p${b.id}`);
  return [a, b, join(s, ctx, ctx.roll(83, 2) === 0 ? a.trait : b.trait, s.day - 2, [a, b], 84)];
}

/** So much of it is remembered, and so much of that is about errands. */
const [YOURS_KEPT, ERRANDS_KEPT] = [12, 4];
/** What is only talk, about whomever it is. */
const TALK = /^(wish|love|hate|apart|talk|mulls|last|asked.*|hint-.*|word-asked|born|holds|overdue)$/;
/** Under what a tale names those whom it is about, and by how much more it is worth of somebody with a button off the coat, up to what is no large thing yet. */
const NAMES_IN = ['who', 'a', 'b', 'pupil', 'from'];
const [DEARER, SOONER] = [4, 15];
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
  for (const p of s.people) if (p.kept || p.sent || hasButton(p) || (s.word.given && s.word.who === p.id)) theirs.add(p.name);
  if (theirs.size === 0) return ctx;
  const picked = new Set<TaleData[string]>();
  for (const p of s.people) if (hasButton(p)) picked.add(p.name);
  const heed: Ctx['tell'] = (kind, w, d = {}, about, how) => {
    const first = picked.size > 0 && NAMES_IN.some((x) => picked.has(d[x]!));
    ctx.tell(kind, first && w < SOONER ? Math.min(SOONER, w + DEARER) : w, d, about, how);
    if (TALK.test(kind) || !NAMES_IN.some((x) => theirs.has(d[x]!))) return;
    keepTold(s, { at: ctx.now, kind, d, ...(how && { way: how.way }), ...(first && { first }) });
    // It can be read in the Chronicle, also where nobody has said it aloud, so it has been heard.
    if (how) s.told[kind]![how.way + 2] = s.company;
  };
  return but(ctx, { tell: heed });
}
/** Whoever has yet to show what they found on the road: until then it is known of them whether a hand had sent them there, whatever other walks they go on. */
const carries = (s: Hamlet, p: Person): boolean => p.id === s.holder && /^(way-|road$)/.test(s.waits);
/** What came of an errand is told, and kept if it was a hand that had sent anybody on it. */
function tellErrand(s: Hamlet, ctx: Ctx, out: readonly Person[], kind: string, w: number, d: TaleData) {
  const mine = out.filter((p) => p.sent && !carries(s, p));
  const sent = mine.length > 0;
  for (const p of mine) p.sent = null;
  // Whoever has waited for it hears it to the end.
  const as = tell(s, ctx, kind, sent ? Math.max(w, 12) : w, d);
  const last = s.yours.at(-1);
  // It may have been about somebody whom a hand had put somewhere before that.
  if (sent && last?.at === ctx.now && last.kind === kind) last.errand = true;
  else if (sent) keepTold(s, { at: ctx.now, kind, ...as, errand: true });
}

/** Those who went to the Edge are back where they were. */
function home(s: Hamlet, ctx: Ctx) {
  for (const p of s.people) {
    if (p.at !== 'edge') continue;
    p.at = p.left && s.open.includes(p.left) ? p.left : '';
    p.went = 'edge';
    p.since = s.day;
    [p.left, p.seeks] = [null, null];
    if (!carries(s, p)) p.sent = null;
    if (p.at === '') ctx.signal('grown', `p${p.id}`);
  }
}

/**
 * Whoever was sent to the Edge goes towards the other light, all of them together, and as far as the first thing that none of them can deal with. In a small
 * village they come back with somebody, and in any once they can write “come here”. Nobody stays out for anything that waits to be shown: whoever has something to show has it at home.
 */
function errands(s: Hamlet, ctx: Ctx) {
  // Mostly nobody is.
  if (!someAt(s, 'edge')) return;
  const out = s.people.filter((p) => p.at === 'edge');
  const since = out.map((p) => p.since);
  if (s.day - Math.max(...since) < WALK && s.day - Math.min(...since) < 2 * WALK) return;
  const first = out.find((p) => p.sent) ?? out[0]!;
  const foe = out.find((p) => out.some((q) => q.id === p.hate));
  const far = reach(s, out);
  const news = far === POST ? 'road' : `way-${far}`;
  if (!foe && far > s.way && s.waits === '') show(s, ctx, news, first);
  else if (foe) {
    ctx.first('failure', 'way-quarrel');
    tellErrand(s, ctx, out, 'way-quarrel', 7, { a: foe.name, b: find(s, foe.hate)!.name, it: over(s) });
  } else if (out.some((p) => p.seeks) && s.people.length + 3 <= MOST) {
    const [a, b, child] = household(s, ctx);
    s.grain = Math.min(BARN, s.grain + 60);
    ctx.first('rule', 'kin');
    tellErrand(s, ctx, out, 'kin', 12, { who: first.name, a: a.name, b: b.name, child: child.name });
  } else if (s.people.length < MOST && (custom(s, 'post') || s.people.length < HANDFUL)) {
    const other = guest(s, ctx);
    s.grain = Math.min(BARN, s.grain + 60);
    ctx.first('rule', 'brought');
    tellErrand(s, ctx, out, custom(s, 'post') ? 'brought' : 'met', 6, { who: first.name, guest: other.name, trait: TRAIT_SAY[other.trait] });
  } else tellErrand(s, ctx, out, !post(s) ? (far > s.way && s.waits !== news ? 'way-later' : 'way-same') : s.people.length >= MOST ? 'alone' : 'way-idle', 4, { who: first.name });
  home(s, ctx);
}

/** Put together once: a name that is new each time is looked up far more slowly, and this is told five thousand times in a month. */
const HINT = Object.fromEntries(FINDINGS.map(({ craft }) => [craft, `hint-${craft}`])) as Record<Craft, string>;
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
      if (idler && place) tell(s, ctx, HINT[f.craft], 6, { who: idler.name, at: PLACE_SAY[place], ...(staffed(s, place) && { others: 1 }) });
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
  let any: Finding | undefined;
  for (const f of FINDINGS) {
    if ((news & f.bit) === 0) continue;
    if (f.taught === p.at) return f;
    any ??= f;
  }
  return any!;
}

/** What somebody is in the middle of learning, for whoever looks at them. */
export function learning(s: Hamlet, p: Person): { from: string; what: Craft; done: number } | undefined {
  if (p.lesson === 0 || p.at === '' || bent(s, p)) return undefined;
  const teacher = teacherOf(s, p);
  return teacher && { from: teacher.name, what: lessonOf(s, teacher, p).craft, done: p.lesson };
}
/** The first who stands where they do and knows anything that they do not. */
function teacherOf(s: Hamlet, p: Person): Person | undefined {
  for (const t of s.people) if (t.at === p.at && (t.knows & ~p.knows) !== 0) return t;
  return undefined;
}

function unread(p: Person) {
  // Not deleted: whoever has lost a field that way takes much longer to look at ever after.
  if (p.stone) [p.stone, p.meant] = ['', false];
}
function lessons(s: Hamlet, ctx: Ctx) {
  if (asleep(s)) return;
  const lettered = canRead(s);
  const dull = wise(s);
  for (const p of s.people) {
    // Whoever has gone from there, or has been told by somebody else, has no stone any more.
    if (p.stone && (p.at !== 'hill' || !s.lost.includes(p.stone))) unread(p);
    if (p.at === '' || p.hurt > s.day || p.ill > s.day || p.trait === 'goat' || (dull && isTold(p) && s.day % 2 === 0)) continue;
    if (p.at === 'school' && lettered && goatAt(s) === 'school') continue;
    const teacher = bent(s, p) ? undefined : teacherOf(s, p);
    if (!teacher) {
      if (p.at === 'hill' && s.lost.length > 0) {
        p.stone = stoneOf(s, p)!;
        if (++p.lesson >= READING) recall(s, ctx, p);
      }
      continue;
    }
    const lesson = lessonOf(s, teacher, p);
    // Quick at the school, slower on the job, slowest across a hedge.
    p.lesson += pace(s, p, lesson.taught, lettered);
    if (p.lesson < TEACH) continue;
    p.lesson = 0;
    if (s.near[lesson.craft]) delete s.near[lesson.craft];
    p.knows |= lesson.bit;
    tell(s, ctx, 'learnt', 3, { who: p.name, from: teacher.name, what: CRAFT_SAY[lesson.craft], craft: lesson.craft, temper: p.trait, ...(p.parents.includes(teacher.id) && { child: 1 }) });
    const other = saysSo(s, 'teach') && s.people.find((x) => x.at === p.at && x !== p && (x.knows & lesson.bit) === 0 && x.trait !== 'goat' && able(s, x) && !bent(s, x));
    if (other) {
      other.knows |= lesson.bit;
      other.lesson = 0;
      tell(s, ctx, 'said-teach', 3, { who: other.name, from: teacher.name, what: CRAFT_SAY[lesson.craft] });
    }
    const twin = s.pair.includes(p.id) && s.people.find((x) => x !== p && s.pair.includes(x.id));
    if (!twin || twin.knows & lesson.bit) continue;
    twin.knows |= lesson.bit;
    tell(s, ctx, 'twin', 5, { who: p.name, with: twin.name, what: CRAFT_SAY[lesson.craft] });
  }
  // Whoever is there hears of each on the day on which the page begins to say it, and of any of them every fifth day.
  const due = s.day % 5 === 0;
  if (!due && !heard(ctx)) return;
  // Each of them has their turn before anybody is told of the first one again.
  const last = fading(s, (p) => !p.warned, !due);
  if (!last) return;
  const news = !last.who.warned;
  last.who.warned = true;
  ctx.first('sense', 'knows');
  const at = last.who.at;
  const pupil = at !== '' && s.people.find((p) => p.at === at && p.lesson > 0 && learning(s, p)?.from === last.who.name && learning(s, p)?.what === last.craft);
  // What would hardly be missed is told once.
  if (news || dearly(s, FINDINGS.find((f) => f.craft === last.craft)!)) tell(s, ctx, 'last', news && !pupil ? 12 : 5, { who: last.who.name, what: CRAFT_SAY[last.craft], craft: last.craft, ...(pupil && { pupil: pupil.name }), ...(at !== '' && !elsewhere(s, last.who) && !s.people.some((p) => p !== last.who && p.at === at) && { at: PLACE_SAY[at], alone: 1 }) });
  ctx.signal('last', `p${last.who.id}`);
}

/**
 * What this one reads on the Hill, or would: what somebody has said, or what is most missed of all that nobody else there is reading. That is what has stopped the last who went to look for the
 * other light, and then whatever a village needs first.
 */
export function stoneOf(s: Hamlet, p?: Person): Craft | undefined {
  if (p?.stone && s.lost.includes(p.stone)) return p.stone;
  const all = FINDINGS.map((f) => f.craft).filter((c) => s.lost.includes(c)).sort((a, b) => Number(stop(s)?.craft === b) - Number(stop(s)?.craft === a));
  return all.find((c) => !s.people.some((x) => x !== p && x.at === 'hill' && x.stone === c)) ?? all[0];
}
/** Whether they are there for that stone and for nothing else. */
const bent = (s: Hamlet, p: Person) => p.at === 'hill' && p.meant === true && !!p.stone && s.lost.includes(p.stone);

/** So many days before their last somebody is old enough for that. */
const OLD = 14;
/** Somebody old who is the only one to know something: one of these, if there is one, and otherwise the first, or nobody where it has to be one of them (`only`). */
export function fading(s: Hamlet, rather: (p: Person, f: Finding) => boolean = () => true, only = false): { who: Person; craft: Craft } | undefined {
  let first: { who: Person; craft: Craft } | undefined;
  // Mostly there is nothing that only one of them knows, and nobody is looked for.
  let [once, twice] = [0, 0];
  for (const p of s.people) [once, twice] = [once | p.knows, twice | (once & p.knows)];
  const single = once & ~twice;
  if (single === 0) return undefined;
  for (const f of FINDINGS) {
    if ((single & f.bit) === 0) continue;
    const last = s.people.find((p) => p.knows & f.bit)!;
    if (last.at === 'edge' || last.till - s.day > OLD) continue;
    if (rather(last, f)) return { who: last, craft: f.craft };
    if (!only) first ??= { who: last, craft: f.craft };
  }
  return first;
}

function recall(s: Hamlet, ctx: Ctx, p: Person) {
  p.lesson = 0;
  const craft = p.stone as Craft;
  s.lost = s.lost.filter((c) => c !== craft);
  p.knows |= BIT[craft];
  ctx.first('rule', 'recalled');
  tell(s, ctx, 'recalled', 8, { who: p.name, what: CRAFT_SAY[craft], ...(p.meant && { meant: 1 }) });
  unread(p);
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
    tell(s, ctx, 'dark', 7, { ...(!s.people.some((p) => p.trait === 'goat') && { goatless: 1 }), ...(custom(s, 'lantern') && { lantern: 1 }), ...(staffed(s, 'watch') && { watch: 1 }) });
    ctx.signal('dark');
  }
  // Those who were going to walk off do it in the first days. After that it is only now and then.
  if (![2, 4, 7].includes(s.dark) && s.dark % 24 !== 0) return;
  if (s.people.length <= 4) return;
  if (custom(s, 'lantern') && staffed(s, 'chandlery')) return;
  if (alive(s, 'lullaby') || (alive(s, 'watching') && (staffed(s, 'watch') || goatAt(s) === 'watch'))) return;
  const lost = s.people[ctx.roll(50, s.people.length)]!;
  if (stays(s, lost) || elsewhere(s, lost) || needed(s, lost) || isSeen(s, lost)) return;
  die(s, ctx, lost, 'strayed', 'dark');
}

function wishes(s: Hamlet, ctx: Ctx) {
  // Whoever is hungry does not ask for much. Once nobody has been for a year they come twice as often, and those who dig have had enough of it first.
  const choosy = settled(s);
  if (s.day % (choosy ? 2 : 4) !== 1) return;
  const all = s.people.filter((p) => p.at !== p.wish && s.day - p.since > 3 && able(s, p) && p.at !== '' && p.at !== 'edge' && s.open.includes(p.wish)
    // Whoever will not be moved again has nothing to ask for.
    && !rooted(p) && !standsThere(p));
  const dig = choosy ? all.filter((p) => p.at === 'field') : [];
  const asking = dig.length > 0 ? dig : all;
  if (choosy && dig.length > 1 && heard(ctx) && s.day - (s.told.choosy?.[1] ?? -99) > YEAR) tell(s, ctx, 'choosy', 12, { a: dig[0]!.name, at: PLACE_SAY[dig[0]!.wish], b: dig[1]!.name, to: PLACE_SAY[dig[1]!.wish] });
  const p = asking[ctx.roll(60, Math.max(1, asking.length))];
  if (!p || p.name === s.soul || settles(s, ctx, p)) return;
  if (sideOf(s, p) === 'others') {
    if (!goes(s, p)) return;
    return tell(s, ctx, 'by-themselves', 4, { who: p.name, at: PLACE_SAY[p.at as Place] });
  }
  const [love, foe] = [find(s, p.love), find(s, p.hate)];
  if (asks(s, ctx, p)) tell(s, ctx, 'wish', 3, { who: p.name, at: PLACE_SAY[p.wish], trait: TRAIT_SAY[p.trait], ...(p.wish === WISH[p.trait] && { temper: p.trait }), from: PLACE_SAY[p.at as Place], ...(love?.at === p.wish && { love: love.name }), ...(foe?.at === p.at && { foe: foe.name }),
    ...(s.people.some((x) => x !== p && x.at === p.at && able(s, x)) && { others: 1 }), ...(p.asked === 2 && s.day > 60 && { twice: 1 }) });
}
/** Somebody asks to be elsewhere, and sits down when it has been let pass too often. True when they have only asked. */
function asks(s: Hamlet, ctx: Ctx, p: Person): boolean {
  ctx.first('sense', 'wish');
  p.asked += 1;
  if (p.asked >= 3 && s.day > 60 && saysSo(s, 'hand')) {
    p.asked = 0;
    tell(s, ctx, 'said-hand', 4, { who: p.name, at: PLACE_SAY[p.wish] });
    ctx.signal('wish', `p${p.id}`);
    return false;
  }
  if (p.asked >= 3 && s.day > 60) {
    p.sulks = true;
    ctx.first('failure', 'strike');
    tell(s, ctx, 'strike', 7, { who: p.name, at: PLACE_SAY[p.at as Place], to: PLACE_SAY[p.wish], temper: p.trait }, 'wish');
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
    if (!foe || p.hate !== 0) continue;
    const other = s.people.find((q) => q !== p && q.hate === 0 && grown(s, q) && (q.id === foe || q.parents.includes(foe)));
    if (!other) continue;
    [p.hate, other.hate] = [other.id, p.id];
    ctx.first('rule', 'feud');
    tell(s, ctx, 'feud', 7, { a: p.name, b: other.name, it: over(s) });
    quarrelled(s, p, other, '');
    ctx.signal('quarrel', `p${p.id}`);
  }
}

function onPost(s: Hamlet, ctx: Ctx) {
  s.thing = true;
  ctx.signal('post');
}

function omens(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  if (s.day % 12 === 5 && s.left >= LEFT) {
    tell(s, ctx, 'left-more', 5, { what: THINGS[ctx.roll(48, THINGS.length)]! });
    onPost(s, ctx);
    // The first few have a story, which waits for somebody to hear it. What comes meanwhile is for the habits.
  } else if (s.day % 12 === 5 && s.left > 0 && !heard(ctx)) onPost(s, ctx);
  if (s.waits !== '') return;
  // Somebody out there has noticed the post. The first time there is something to decide about it.
  // The first of them lies there on the very next morning: whoever has looked for the end of it all this time sees that something begins there.
  if (post(s) && s.left < LEFT && (s.left === 0 ? s.story > s.lastFind : s.story - s.lastFind >= 4 && (isThere(ctx) || s.story % 4 === 0)) && timely(s, ctx, `left-${s.left + 1}`)) {
    return comes('left', () => {
      s.left += 1;
      show(s, ctx, `left-${s.left}`);
    }, s.left === 0);
  }
  // They have made a light of their own, and somebody has seen it.
  if (s.open.includes('edge') || s.story < (s.found.candles === undefined ? 24 : 13) || s.story - s.lastFind < 4 || !timely(s, ctx, 'lights')) return;
  const who = s.people.find((p) => able(s, p) && p.at !== '' && p.name !== s.soul);
  if (!who) return;
  comes('edge', () => show(s, ctx, 'lights', who));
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
  if (was !== busiest) tell(s, ctx, `law-${ctx.roll(70, 3)}`, 8, { at: PLACE_SAY[busiest], ...(goat === busiest && { goat: 1 }), ...(was !== '' && { was: 1 }) });
}

function comesBack(s: Hamlet, ctx: Ctx) {
  const m = s.memory;
  const parents = s.people.filter((p) => p.love !== 0 && grown(s, p)).slice(0, 1);
  const p = join(s, ctx, 'looks', s.day - GROWN, parents, 80, s.soul);
  p.till = s.day + 14;
  p.wish = m.to !== '' && s.open.includes(m.to) ? m.to : 'field';
  if (m.button) [p.button, m.button] = ['', false];
  m.due = 0;
  m.lives += 1;
  m.asking = true;
  ctx.first('rule', `back-${Math.min(m.lives, 3)}`);
  if (m.granted >= 3) p.wish = 'edge';
  tell(s, ctx, m.granted >= 3 ? 'backlast' : m.lives === 1 ? 'back' : 'backagain', 12, { who: p.name, at: PLACE_SAY[p.wish], lives: m.lives });
  ctx.signal('grown', `p${p.id}`);
}

/** The day of the story from which on they ask about the dead, first in a winter, and the days of a year on which somebody does. Winter evenings are long. */
const ASKING = 30;
const EVENINGS = [2, 8, 14, 19, 22];
/** Of whom there is something to tell. It is not over with the one who comes back, and nobody has understood a goat. */
export const tellable = (s: Hamlet): Dead[] => s.dead.filter((d) => d.trait !== undefined && d.trait !== 'goat' && d.name !== s.soul);
/** Nobody is told of for less ennui than that. */
const CHEAPEST = 3;
/** A day of theirs takes as long to tell as it took. In winter nobody has to be up in the morning. Whoever had your word is to be told about whole, whatever the season. */
export const price = (s: Hamlet, d: Dead): number => Math.max(CHEAPEST, season(s.day) === 3 && d.id !== s.word.who ? Math.ceil((d.days ?? 0) / 2) : (d.days ?? 0));
/** Whoever has your word, alive or dead. */
export const promised = (s: Hamlet): { name: string } | undefined => (s.word.given ? (find(s, s.word.who) ?? s.dead.find((d) => d.id === s.word.who)) : undefined);
/** What is put by for that. No habit touches it for anybody else: they have been told that somebody is saving. */
export function putBy(s: Hamlet): number {
  const [p, d] = s.word.given ? [find(s, s.word.who), s.dead.find((x) => x.id === s.word.who)] : [];
  return p ? lived(s, p) : d ? price(s, d) : 0;
}
/** What it is going to take: all the days that somebody who is alive has, as far as anybody knows. */
export function keeping(s: Hamlet): number {
  const p = s.word.given && find(s, s.word.who);
  return p ? Math.max(3, span(p)) : putBy(s);
}
/** All that no habit spends on anybody else, and whom or what the first of it is for. */
export function saved(s: Hamlet, ctx: Ctx): { n: number; say: string } {
  const all = [{ n: putBy(s), say: `${midway(promised(s) ?? { name: '' })}, who had your word` }, { n: setBy(s), say: 'the bucket, which you had said that you would hear about' }, { n: setAside(s), say: 'a day that you had said you would give to somebody' }, { n: ctx.world('reserved', 0), say: 'yourself' }, { n: ctx.world('saving', 0), say: 'whoever sat at the table and could not sleep' }, { n: ctx.world('kept', 0), say: 'something that you had said you would see to beside the candle' }, { n: ctx.world('pledged', 0), say: 'a day by your own laws, which you had promised' }, { n: ctx.world('chalked', 0), say: 'something that you had said you would do at the wall of the yard' }, { n: ctx.world('ebbed', 0), say: 'the sea, which you had said that you would come in for' }, { n: ctx.world('served', 0), say: 'the table, to which you had said that you would ask them all' }].filter((x) => x.n > 0);
  return { n: all.reduce((n, x) => n + x.n, 0), say: all[0]?.say ?? '' };
}
/** What waits to be shown, and is an answer to something that was decided before: whoever has seen it may have nothing new to decide. */
const answered = (what: string): boolean => what.startsWith('way-') || FINDINGS.some((f) => f.craft === what);
/** Days for which nobody asks after somebody had their answer, and after a word that was not kept. */
const QUIET = 12;
export const SORRY = 2 * YEAR;
/** Somebody who has not many days left would like to know whether anybody will be told about them. Whoever is there is asked while telling is dear, and whoever comes back when nothing else has waited for them. */
function words(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  const { word } = s;
  const here = ctx.now - ctx.here <= ALONE;
  if (word.who !== 0) {
    const alive = find(s, word.who);
    // Nobody waits for an answer, and no word runs out, while there is nobody to give or to keep it, nor does the one while something else is asked, and this is not on the page.
    if (!word.given ? !here || s.choice !== '' : !here && !alive) word.till += 1;
    if (!word.given && s.day >= word.till) Object.assign(word, { who: 0, till: s.day + QUIET });
    else if (word.given && !alive && s.day >= word.till) {
      const of = s.dead.find((d) => d.id === word.who)?.name ?? 'somebody';
      Object.assign(word, { who: 0, given: false, till: s.day + SORRY });
      ctx.first('failure', 'word');
      tell(s, ctx, 'word-lost', 12, { of, ...(!s.open.includes('hill') && { bare: 1 }) });
    }
    return;
  }
  if (!s.asks.ever || (matters(s) && s.bucket.put) || setAside(s) > 0 || putByElsewhere(ctx, 'owed') > 0 || s.day < word.till || s.choice !== '' || (s.waits !== '' && (here || !answered(s.waits))) || (here ? season(s.day) === 3 || s.day % YEAR < 2 : ctx.now - ctx.here < HOUR || (s.waits === '' && s.story - s.seen < UNSEEN))) return;
  let who: Person | undefined;
  for (const p of s.people) if (grown(s, p) && listens(s, p) && p.till - s.day <= 8 && (!who || many(p.knows) > many(who.knows))) who = p;
  if (!who) return;
  const p = who;
  comes('word', () => {
    Object.assign(word, { who: p.id, given: false, till: s.day + CHOOSING });
    ctx.first('rule', 'word');
    tell(s, ctx, 'word-asked', 12, { who: p.name, temper: p.trait, ...(!s.open.includes('hill') && { bare: 1 }) });
    ctx.signal('word', `p${p.id}`);
  }, p.till - s.day <= 2);
}
/** What it takes to tell of those whom a card means, as far as that is known before anybody has called it. */
function takes(s: Hamlet, of: string, ctx: Ctx): string {
  const all = tellable(s);
  const winter = season(s.day) === 3;
  // Who has asked, and whom it is about, is known only then.
  const d = ['@it', '@parent', '@asked'].includes(of) ? undefined : ofWhom(s, of, ctx, undefined);
  const [word, aside] = [promised(s), saved(s, ctx)];
  if (word && (d?.id === s.word.who || of === '@word')) return `${keeping(s)} ennui whenever there is that much, as things stand, for all of ${word.name}, who has your word, and no less in winter`;
  if (of === '@word') return 'one ennui for each day that they had, and no less in winter';
  const costs = (d ? [d] : all).map((x) => price(s, x));
  const [low, high] = [Math.min(...costs), Math.max(...costs)];
  const other = winter ? 'twice that once the snow goes' : 'half of that in winter';
  if (costs.length === 0) return `one ennui for each day that they had, and half of that in winter. ${ONLY_TEMPER}`;
  return `${low === high ? low : `${low} to ${high}`} ennui whenever there is that much${aside.n > 0 ? ` beside the ${aside.n} that are put by${word ? `${aside.n > putBy(s) ? `, ${putBy(s)} of them` : ''} for ${word.name}` : ''}` : ''}, as things stand${d ? `, for all of ${d.name}` : ''}, and ${other}. ${ONLY_TEMPER}`;
}
/** What is not handed on, for whoever is about to pay for it. */
const ONLY_TEMPER = 'It hands on what they were like, and not what they knew';
/** The day of the year, in the last of winter, on which it is said that the evenings are getting shorter: three days before they are short. */
const SHORTER = 21;
/** Whoever is old enough to listen, also in bed. */
export const listens = (s: Hamlet, p: Person): boolean => p.trait !== 'goat' && p.name !== s.soul && p.at !== 'edge' && !elsewhere(s, p) && age(s, p) >= 2;

/** Whether they have been told all of that already: nobody hears it twice. */
export const heardAll = (p: Person, d: Pick<Dead, 'id'>): boolean => p.stories?.includes(d.id) === true;
/** Whether there is anything in it for them: what they have not heard, about somebody whom they are not like. */
export const news = (p: Person, d: Dead): boolean => p.trait !== d.trait && !heardAll(p, d);

/** Who has asked, and is there to be told: whoever has gone to the Edge since is not. */
export const askerOf = (s: Hamlet): Person | undefined => s.people.find((p) => p.id === s.asks.who && listens(s, p));

/** Somebody would like to know what one of the dead was like, and there is nobody else to ask. */
function evening(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  const { asks } = s;
  if (asks.ever && s.day % YEAR === SHORTER && ctx.now - ctx.here <= ALONE && tellable(s).length > 0) tell(s, ctx, 'shorter', 9);
  if (asks.who !== 0 && !(s.people.some((p) => p.id === asks.who && listens(s, p)) && s.dead.some((d) => d.id === asks.of))) [asks.who, asks.of] = [0, 0];
  // The first of them is asked for on any evening of the snow.
  const first = !asks.ever && isThere(ctx) && s.day % YEAR > SNOW;
  if (s.story < ASKING || (!first && !EVENINGS.includes(s.day % YEAR)) || (!asks.ever && (season(s.day) !== 3 || !heard(ctx)))) return;
  // Whoever would rather have it quiet is asked once in a season, and whoever has answered may be asked again.
  if (asks.who !== 0 && s.day - asks.day < 5) return;
  const unheard = asks.who !== 0 && { unheard: 1 };
  const all = tellable(s);
  if (all.length === 0) return;
  // The youngest who has a reason to ask, or else anybody, about any of them, and rather somebody else than the last time. No pairs are laid out for it: a month has thousands of evenings.
  let p: Person | undefined;
  let d = all[ctx.roll(100, all.length)]!;
  for (const x of s.people) if (x.id !== asks.who && x.parents.length > 0 && listens(s, x)) {
    const parent = all.find((y) => x.parents.includes(y.id) && news(x, y));
    if (parent) [p, d] = [x, parent];
  }
  const from = ctx.roll(101, s.people.length);
  for (let i = 0; !p && i < s.people.length; i++) {
    const x = s.people[(from + i) % s.people.length]!;
    if (x.id !== asks.who && news(x, d) && listens(s, x)) p = x;
  }
  if (!p) return;
  const asker = p;
  const asked = () => {
    [asks.who, asks.of, asks.day, d.asked] = [asker.id, d.id, s.day, s.day];
    ctx.signal('asked', `p${asker.id}`);
  };
  if (!asks.ever) return comes('evenings', () => {
    asks.ever = true;
    ctx.first('rule', 'evenings');
    // It can be decided on from now on, also by whoever has to save up for it.
    ctx.first('deed', 'tell');
    tell(s, ctx, 'asked-first', 11, { who: asker.name, of: d.name });
    asked();
  }, s.day % YEAR >= LAST_CALL);
  const [foe, old] = [find(s, d.hate ?? 0), age(s, p)];
  tell(s, ctx, p.parents.includes(d.id) ? 'asked-kin' : 'asked', 4, { who: p.name, of: d.name, dt: d.trait!, ...inWinter(s), ...(foe && foe !== p && { foe: foe.name }), ...unheard, ...(old < GROWN && { child: 1 }), ...(old > (d.days ?? 99) && { older: 1 }) });
  asked();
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
  p.stories = [...(p.stories ?? []).filter((id) => s.dead.some((x) => x.id === id)), d.id];
  const kept = d.id === s.word.who && s.word.given;
  const passes = kept ? (d.knows ?? 0) & ~p.knows : 0;
  Object.assign(p, { trait, wish: WISH[trait], asked: 0, sulks: false, moved: 0, after: d.name });
  if (ctx.habit === 0) p.paid = d.name;
  if (s.asks.who === p.id) [s.asks.who, s.asks.of] = [0, 0];
  ctx.first('sense', `is-${trait}`);
  ctx.first('sense', 'purse');
  ctx.first('sense', 'alike');
  const data = { who: p.name, of: d.name, trait: TRAIT_SAY[trait] };
  // Before anything of it has changed anybody.
  const life = ctx.now - ctx.here <= ALONE ? lifeOf(s, d, p) : {};
  ctx.first('rule', `told-${trait}`);
  if (kept) {
    // All of somebody: also what they knew.
    p.knows |= passes;
    s.lost = s.lost.filter((c) => !(passes & BIT[c]));
    Object.assign(s.word, { who: 0, given: false, till: s.day + QUIET });
    ctx.first('rule', 'word-kept');
    tell(s, ctx, passes ? 'word-kept' : 'word-kept-plain', 14, { ...data, ...life, what: listed(crafts(passes).map((c) => CRAFT_SAY[c])) });
  } else tell(s, ctx, `told-${trait}`, ctx.habit === 0 || ctx.now - ctx.here <= ALONE ? 11 : 5, data);
  if (d.love === p.id) tell(s, ctx, 'told-own', 8, data);
  if (widow) {
    [p.love, widow.love] = [widow.id, p.id];
    tell(s, ctx, 'told-love', 8, { ...data, with: widow.name });
  }
  if (foe) {
    [p.hate, foe.hate] = [foe.id, p.id];
    tell(s, ctx, 'told-hate', 8, { ...data, with: foe.name, it: over(s) });
  }
  // Whoever has paid for it hears one thing more, that was so of this one alone, where nobody else has had anything to add.
  if (!kept && ctx.habit === 0 && d.love !== p.id && !widow && !foe) tell(s, ctx, 'told-life', 8, { ...data, ...life });
  // A habit gives nobody's word unless a card says so.
  if (p.heard >= 3 && ctx.habit === 0 && s.word.who === 0 && ctx.first('rule', 'thrice')) {
    Object.assign(s.word, { who: p.id, given: true, till: 0, more: 0 });
    tell(s, ctx, 'told-thrice', 12, data);
  }
}

/** How it is written down what somebody was told, and by that it is known again. */
const sayTold = (p: { name: string }, d: { name: string }) => `to tell ${p.name} about ${d.name}`;
const KEPT = 'to keep your word, and tell ';
const sayKept = (p: { name: string }, d: { name: string }) => `${KEPT}${p.name} about ${d.name}`;
/** Whoever has waited longest of those whom a hand had to do with, who were told about somebody or put somewhere, and had to be dead long ago. One who had waited for as long in the evening has been told of. */
export function waitedFor(was: Hamlet, s: Hamlet): string | undefined {
  const over = (s: Hamlet, p: Person) => age(s, p) - lived(s, p);
  const [p] = was.people.filter((x) => (x.paid || x.kept || hasButton(x)) && x.trait !== 'goat' && over(was, x) < WAITED).flatMap((x) => find(s, x.id) ?? []).filter((x) => over(s, x) >= WAITED).sort((a, b) => over(s, b) - over(s, a));
  if (!p) return undefined;
  const n = over(s, p);
  return [`${p.name} would have died ${n} days ago, and has waited for you instead.`, `${p.name} has been meaning to die for ${n} days, and wanted to see you first.`, `They came for ${p.name} ${n} days ago, and were told that you would be back.`][p.id % 3]!;
}
/** Those who have died where a hand had put them. */
function diedThere(was: Hamlet, s: Hamlet): string | undefined {
  // Of whoever had a button off the coat it has been said already.
  const lost = s.losses.filter((x) => x.of === undefined && x.chain === undefined && was.people.some((y) => y.kept && y.name === x.who));
  const name = (x: Loss) => late(s, { name: x.who, trait: x.trait });
  return lost.length > 1 ? `${cap(listed(lost.map(name)))} are gone from where you had put them.` : lost[0] && `${cap(name(lost[0]))} has ${lost[0].how}, where you had put them.`;
}
/** That there is no goat any more, for whoever had one as they left: it is on cards, and there is nothing else to be seen of it. */
export const goatGone = (was: Hamlet, s: Hamlet): string | undefined => { const [had, has] = [was, s].map((x) => x.people.some((p) => p.trait === 'goat')); return had && !has ? 'The goat has died, and there is no other one yet.' : undefined; };
/** What came, while nobody was there, of your word, of whoever has died where a hand had put them, and of what `spent` says that somebody was told about one of the dead: whoever had it from you is mostly dead by the morning. A habit may have kept your word meanwhile. */
export function became(was: Hamlet, s: Hamlet, spent: readonly Pick<Spent, 'what' | 'by'>[]): string | undefined {
  const owed = s.word.given && was.word.given && was.word.who === s.word.who && find(was, s.word.who) && s.dead.find((d) => d.id === s.word.who);
  if (owed) return `${owed.name} has died, and has your word. It takes ${price(s, owed)} ennui to keep it${dearer(s)}, with ${s.word.till - s.day > 1 ? `${s.word.till - s.day} days` : 'one day'} left as you came back.`;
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
  if (!p || !d) return diedThere(was, s);
  if (there) return there.trait !== d.trait ? diedThere(was, s) : `${p.name} has not forgotten what you said about ${d.name}, and ${TRAIT_SAY[there.trait]}.`;
  const child = s.people.find((x) => x.parents.includes(p.id) && x.trait === d.trait);
  return `${p.name} has died, who knew from you what ${d.name} was like. ${child ? `${child.name} is their child, and ${TRAIT_SAY[child.trait]}` : 'Now it is only you again'}.`;
}

export const listed = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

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
  tell(s, ctx, 'seen', 12, { who: who === '@it' ? 'whoever is next' : sayWho(who), to: sayWhere(to) });
}

/** The one who comes back. */
function returns(s: Hamlet, ctx: Ctx, { comes }: Queue) {
  const m = s.memory;
  // The oldest stone has to be there to have their name on it, and at last the post, with somebody at the other end of it.
  const ready = m.granted < 2 ? s.found.graves !== undefined : (post(s) && s.left >= 2) || s.story >= LATE;
  if (m.due > 0 && s.story >= m.due && ready && s.story - s.news >= 2 && s.waits === '') return comes('back', () => show(s, ctx, 'back'));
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
  tell(s, ctx, `remembers-${Math.min(m.granted, 3)}-${what}`, m.granted === 1 ? LARGE : 14, {
    who: p.name, from: m.from === '' ? 'my mother' : PLACE_SAY[m.from], to: PLACE_SAY[m.to === '' ? p.wish : m.to], moves: m.moves, ...(season(s.day) !== 3 && { dry: 1 }),
  });
  if (m.granted < 3) return;
  if (!post(s)) setPost(s, ctx);
  p.wish = 'edge';
  tell(s, ctx, 'asks', 15, { who: p.name });
}

/** The first in this order of those who fit and can be told where to stand, those a hand has put somewhere last. Nobody is sorted for it: habits ask at every call. */
function pickOf(s: Hamlet, fit: (p: Person) => boolean, order: (a: Person, b: Person) => number): Person | undefined {
  let best: Person | undefined;
  for (const p of s.people)
    if (fit(p) && able(s, p) && (!best || (p.kept === best.kept ? order(p, best) < 0 : best.kept))) best = p;
  return best;
}

/** Who a habit means. */
export const WHO: Record<string, { say: string; pick(s: Hamlet, ctx: Ctx): Person | undefined }> = {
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
  // Whom the page would send to the Field, by hand or not.
  '@spare': { say: 'whoever can best be spared', pick: (s) => sparedFor(s, 'field')[0] },
  '@button': { say: 'whoever has a button off the coat', pick: (s) => pickOf(s, hasButton, (a, b) => a.id - b.id) },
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
  '@missed': { say: 'where they are missed the most', pick: (s, ctx) => missedAt(s, ctx.world('light', 700)) },
  '@parent': {
    say: 'where their parent stood',
    pick: (s, _, who) => beside(s.people.find((p) => who.parents.includes(p.id)) ?? s.dead.find((d) => who.parents.includes(d.id))),
  },
  '@match': { say: 'beside somebody they would take to', pick: (s, _, who) => match(s, who)?.at ?? '' },
  '@bare': {
    say: 'at the emptiest place',
    pick(s) {
      const n: Partial<Record<Place | '', number>> = {};
      for (const p of s.people) n[p.at] = (n[p.at] ?? 0) + 1;
      return s.open.filter((x) => x !== 'edge').reduce((a, b) => ((n[b] ?? 0) < (n[a] ?? 0) ? b : a));
    },
  },
};
/** Whether somebody has seen that those who are missed are not missed where there is most room, or has had a day without bread, and so has a word for it. */
const knowsLack = (s: Hamlet): boolean => s.told.thinly !== undefined || s.hunger.bare >= 0;
/** Those there is a word for. */
const wheres = (s: Hamlet): string[] => Object.keys(WHERE).filter((x) => (x === '@missed' ? knowsLack(s) : x !== '@match' || s.told.beside));
/** Beside whom, where a hand has said that: “@by-p12”. */
const besideWhom = (s: Hamlet, to: string): Person | undefined => (to.startsWith('@by-') ? find(s, said(to.slice(4))) : undefined);
/** The signals that are about somebody who can still be told where to stand. */
const ABOUT_ONE = ['grown', 'quarrel', 'wish', 'strike', 'last', 'cough', 'ending', 'shows'];
export const sayWho = (who: string): string => WHO[who]?.say
  ?? (who.startsWith('@from-') ? `someone from ${PLACE_SAY[who.slice(6) as Place]}` : `someone who ${TRAIT_SAY[who.slice(4) as Trait]}`);
/** Everybody a card can be about, and by what they are looked for. */
export const whoCan = (s: Hamlet, traits: readonly Trait[] = BORN): Option[] => [
  ...Object.keys(WHO).filter((x) => (x === '@spare' ? knowsLack(s) : x !== '@button' || hasGiven(s))).map((value) => ({ value, sort: 'One of them all' })), ...s.open.filter((x) => x !== 'edge').map((x) => ({ value: `@from-${x}`, sort: s.people.some((p) => p.at === x) ? 'By where they stand' : NOBODY_NOW })),
  ...traits.map((t) => ({ value: `@is-${t}`, sort: s.people.some((p) => p.trait === t) ? 'By what they are like' : NOBODY_NOW })),
].map((o) => ({ ...o, say: sayWho(o.value) }));
/** Whether it says where to stand without saying who it is about. */
const standing = (to: string) => ['@wish', '@bare', '@missed', '@parent'].includes(to) || (to !== 'edge' && (PLACES as readonly string[]).includes(to));
/** Where it is, and which stone they are to read there, if a card or a hand has said that: “hill.calendar”. */
const placeIn = (to: string): string => (to.startsWith('hill.') ? 'hill' : to);
const stoneIn = (to: string): Craft | undefined => (to.startsWith('hill.') ? (to.slice(5) as Craft) : undefined);
const sayWhere = (to: string): string => { const [at, stone] = [to.startsWith('@by-') ? '@match' : placeIn(to), stoneIn(to)]; return WHERE[at]?.say ?? `at ${PLACE_SAY[at as Place]}${stone ? `, to read ${CRAFT_SAY[stone]}` : ''}`; };
/** Whether they are there already, and are to read another stone, which is begun from the beginning. */
const another = (s: Hamlet, p: Person, to: string): boolean => { const stone = stoneIn(to); return !!stone && p.at === 'hill' && p.trait !== 'goat' && p.hurt <= s.day && !(p.stone === stone && p.meant); };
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
  if (!s.people.some((x) => listens(s, x) && news(x, d))) return `there was nobody left to tell about ${d.name}: whoever would listen had heard it, or was like that already`;
  if (heardAll(p, d)) return `${name} had heard all of ${d.name} already`;
  if (p.trait === d.trait) return `${name} ${WAS[p.trait]} already, like ${d.name}`;
  if (ctx.habit !== 0 && ctx.ennui >= price(s, d)) return `what there was had been put by for ${saved(s, ctx).say}`;
  return `it takes ${price(s, d)} ennui to tell all of ${d.name}, and there was less than that`;
}

export function who(s: Hamlet, arg: string, ctx: Ctx): Person | undefined {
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
/** Whether they stand where a hand has put them only some days ago, or have a button for it. */
export const isHeld = (s: Hamlet, p: Person): boolean => p.held > s.day || standsThere(p);
function anyHeld(s: Hamlet): boolean {
  for (const p of s.people) if (isHeld(s, p)) return true;
  return false;
}
/** Whom a card means that says where to stand. For whoever is not told by a hand, those whom one has just put somewhere are not there, unless it is about them. */
function whom(s: Hamlet, arg: string, ctx: Ctx): Person | undefined {
  const free = ctx.habit === 0 || arg === '@it' || arg.startsWith('p') || !anyHeld(s);
  return who(free ? s : { ...s, people: s.people.filter((p) => !isHeld(s, p)) }, arg, ctx);
}
/** Whoever is to be put somewhere. Of those with a button off the coat it is the first who is not there already: there can be three of them. */
function mover(s: Hamlet, args: Args, ctx: Ctx): Person | undefined {
  if (args.who !== '@button') return whom(s, args.who ?? '', ctx);
  return pickOf(s, (p) => hasButton(p) && (ctx.habit === 0 || p.held <= s.day) && mayStand(s, p, where(s, args.to ?? '', ctx, p) as Place), (a, b) => a.id - b.id) ?? whom(s, args.who, ctx);
}
/** Whether something is wrong with them there that the hand can hardly have meant: a cough, or somebody beside them whom they cannot stand. */
export const amiss = (s: Hamlet, p: Person): boolean => p.ill > s.day || (p.hate !== 0 && find(s, p.hate)?.at === p.at);
/** Whether no habit takes them away for the button that they have. One that is about whoever has a button does, and the one who comes back goes where they have come back for. */
const sewnOn = (s: Hamlet, p: Person, to: Place, args: Args, ctx: Ctx): boolean => standsThere(p) && !aboutButtons(args, ctx) && !(p.name === s.soul && s.memory.asking && to === p.wish);
/** Whether they are left there, also by a card that is about them. */
const leftThere = (s: Hamlet, p: Person, to: Place, args: Args, ctx: Ctx): boolean => ctx.habit !== 0 && ((p.held > s.day && !amiss(s, p)) || sewnOn(s, p, to, args, ctx));
function where(s: Hamlet, to: string, ctx: Ctx, person: Person): Place | '' {
  const by = besideWhom(s, to);
  if (by) return by.at;
  const arg = placeIn(to);
  return WHERE[arg]?.pick(s, ctx, person) ?? (s.open.includes(arg as Place) ? (arg as Place) : '');
}

/** What somebody is told by whom, in one word. Put together once for each: a string that is new every time is looked up far more slowly, and this is told eight hundred times in a night. */
const RULES: Record<string, Record<string, string>> = {};
const ruleOf = ({ who: whom = '', to = '' }: Args): string => ((RULES[whom] ??= {})[to] ??= `${whom}|${to}`);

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

/** Whether they are still too small to be put anywhere at all. */
export const tooSmall = (s: Hamlet, p: Person): boolean => p.trait !== 'goat' && !grown(s, p) && !(s.open.includes('school') && age(s, p) >= 2);

const goatless = (s: Hamlet): string => (s.people.some((p) => p.trait === 'goat') ? 'the goat was not in the village' : 'there was no goat');
/** What keeps somebody from being sent anywhere. */
const unfit = (s: Hamlet, p: Person): string => (elsewhere(s, p) ? 'was not in the village' : !grown(s, p) ? 'was still a child' : p.hurt > s.day ? 'was hurt' : p.ill > s.day ? 'was ill' : p.sulks ? 'had sat down and would not work' : 'was waiting to hear about the Edge');
const NOT_ABOUT = 'it was not about anybody there';
/** Why nobody is meant by it. */
export function nobody(s: Hamlet, arg: string, ctx: Ctx): string {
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
  if (arg === '@button') return why(people.filter(hasButton), 'nobody had a button off the coat', 'everybody with a button off the coat');
  if (arg === '@pupil' && people.some((p) => able(s, p))) return 'everybody who could be sent knew something';
  if (arg === '@it' || arg.startsWith('p')) {
    const dead = s.dead.find((d) => d.id === said(arg === '@it' ? ctx.subject : arg));
    return dead ? `${midway(dead)} was dead` : 'they were not there any more';
  }
  return why(people, 'there was nobody left', 'everybody');
}
/** What the one who comes back waits for, before they go to the Edge. */
function notYet(s: Hamlet): string {
  const { lives, granted, asking } = s.memory;
  if (!post(s) && lives === 0) return s.way === 0 ? 'Somebody else has to go and look first, and come back' : 'Nobody has got as far as that light, and they mean to hear from somebody who has';
  if (lives === 0) return 'Not in this life';
  return asking && s.people.some((p) => p.name === s.soul && p.at !== p.wish) ? 'First they want to be where they have asked to be' : `They mean to come back ${granted >= 2 ? 'once' : 'twice'} more before that`;
}
/** That there is no such place yet, by its name where it has one. */
const unfound = (at: string): string => (at in PLACE_SAY ? `there was no ${PLACE_SAY[at as Place].replace(/^the /, '')} yet` : 'there was no such place');
/** Why they cannot be put there. */
function hindered(s: Hamlet, p: Person, arg: string, to: Place | '', ctx: Ctx): string {
  const name = midway(p);
  if (to === '' && arg === '@match') return p.hate !== 0 ? `${name} was busy with a grudge` : `there was nobody whom ${name} would have taken to, and who was not busy with a grudge`;
  if (to === '') return arg === '@wish' ? `${name} did not want to be anywhere` : arg === '@parent' ? `no parent of ${name} was known to have stood anywhere`
    : arg !== '@there' ? unfound(placeIn(arg)) : said(ctx.subject) === 0 ? NOT_ABOUT : find(s, said(ctx.subject))?.at === 'edge' ? 'the one it was about had gone to the Edge' : 'the one it was about did not stand anywhere';
  if (!s.open.includes(to)) return arg === '@wish' ? `${name} wanted to be somewhere that was not there yet` : unfound(to);
  if (elsewhere(s, p)) return `${name} was not in the village`;
  if (p.at === to) return `${name} stood at ${PLACE_SAY[to]} already`;
  if (p.at === 'edge') return `${name} was out at the Edge, for ${spelt(WALK)} days, and nobody could be called back from there`;
  if (p.hurt > s.day) return `${name} was hurt`;
  if (!grown(s, p)) return to === 'school' ? `${name} was too small even for the School` : `${name} was still a child`;
  if (p.trait === 'goat') return 'the goat would not stay at the Edge';
  if (p.name === s.soul) return p.wish === 'edge' ? `${name} was waiting to be let go` : `${name} looked at the light out there, and shook their head: not yet. ${notYet(s)}`;
  return s.people.length > 3 ? 'nobody else could be spared' : 'there were too few of them to let one go';
}
/** When those who have gone to the Edge are back where they were: all of them together. */
export const backIn = (s: Hamlet): string => { const out = s.people.filter((p) => p.at === 'edge'); const since = out.map((p) => p.since); const days = Math.min(WALK - (s.day - Math.max(...since)), 2 * WALK - (s.day - Math.min(...since))); return `Back in ${days <= 1 ? 'a day' : `${spelt(days)} days`}.`; };
/** Why a hand cannot put them there, or why they are still where they were after it has tried. */
export function whyNot(s: Hamlet, p: Person, to: Place): string {
  if (!grown(s, p) && p.trait !== 'goat') return `${p.name} is still a child${!s.open.includes('school') ? ', and stays by the doors' : to === 'school' ? ', and too small even for the School' : age(s, p) < 2 ? ', and does not leave the doors yet' : '. Children go nowhere but to the School'}.`;
  if (p.at === 'edge') return undoing(s) === p ? `${p.name} has only just set out for the Edge, and can be put back where they were, and nowhere else.` : `${p.name} is out at the Edge, and nobody can be called back from there. ${backIn(s)}`;
  const why = mayStand(s, p, to) ? `${midway(p)} had been moved once, and had decided that was plenty` : hindered(s, p, to, to, { subject: '' } as Ctx);
  return `${why[0]!.toUpperCase()}${why.slice(1)}.`;
}
/** A name inside a sentence. A few begin with an article. */
export const midway = (p: { name: string }): string => p.name.replace(/^The /, 'the ');

const subject = (s: Hamlet, ctx: Ctx) => find(s, said(ctx.subject));
/** The word for the soil, in those of the cards. */
export const soilSay = (soil: number): string => (soil >= 900 ? 'black' : soil >= 800 ? 'good' : soil >= 700 ? 'fair' : soil >= 600 ? 'thin' : 'grey');
const TENTHS = [100, 200, 300, 400, 500, 600, 700, 800];

const GIFTS: readonly Option[] = [{ value: 'grain', say: 'grain' }, { value: 'wood', say: 'wood' }, { value: 'goat', say: 'the goat' }];
/** What every deed of one of these kinds needs. */
const chooses = (s: Hamlet): boolean => s.choice !== '';
const posted = (s: Hamlet): boolean => s.thing;
/** It is back in the morning, by the doors, or where a hand has only just put it. */
function goatBack(s: Hamlet) {
  const p = s.people.find((x) => x.trait === 'goat')!;
  if (!isHeld(s, p)) Object.assign(p, { at: '', went: null, kept: false });
}
/** When the habit that is doing something was written as it is now, or 0. */
export function madeOf(ctx: Ctx): number {
  const { habit, habits } = ctx;
  if (habit > 0) for (const h of habits) if (h.id === habit) return h.made;
  return 0;
}
/** Something of theirs for the thing on the post. What comes of it depends on what it was, and nobody wants the same twice. */
const leave = (gift: string, what: string, can: (s: Hamlet) => boolean, short: (s: Hamlet) => string, go: (s: Hamlet, ctx: Ctx) => void, wasted: (s: Hamlet) => void): DeedSpec<Hamlet> => ({
  say: `leave ${what}`, answers: 'post', about: ['gave'],
  // What somebody has left for it the next time.
  comes: () => ['left-2', 'left-3', 'left-4', 'left-more'],
  needs: posted, can: (s) => s.thing && can(s),
  because: (s) => (s.thing ? short(s) : 'there was nothing on the post'),
  touches: (s) => [{ what: 'edge', say: `left ${what.replace(/ (on|at) the post$/, '')} there` },
    ...(gift === 'goat' ? [] : [{ what: gift === 'grain' ? 'field' : 'wood', say: `took ${what}`.replace(/ on the post$/, ' to leave them on the post'), less: String(s.day) }])],
  act(s, _, ctx) {
    s.thing = false;
    if (ctx.habit === 0) s.hand = ctx.now;
    if (gift === 'grain') {
      blames(s, ctx.habit, madeOf(ctx), 'sacks', 10);
      took(s, 'ten sacks have been left on the post');
    }
    ctx.first('sense', 'gave');
    if (s.gave === gift) {
      wasted(s);
      s.same += 1;
      ctx.first('failure', 'same');
      // Whoever is out there helps themselves every third time.
      const near = s.same % 3 === 0 && s.people.length > 6 && s.people.filter((p) => grown(s, p) && p.trait !== 'goat' && !elsewhere(s, p) && !stays(s, p) && !needed(s, p) && !p.kept && !hasButton(p) && !isSeen(s, p));
      const p = near && near[ctx.roll(49, Math.max(1, near.length))];
      if (p) die(s, ctx, p, 'taken');
      else tell(s, ctx, 'leave-same', 5, { ...(gift === 'goat' ? { goat: 1 } : { what: what.replace(/ on the post$/, '') }), ...(s.same > 2 && { twice: 1 }) });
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
    if (custom(s, 'reckoning') && p.till - s.day <= 7) ctx.signal('ending', about);
    if (p.sulks) ctx.signal('strike', about);
    else if (p.ill > s.day) ctx.signal('cough', about);
    else if (able(s, p) && p.at === '') ctx.signal('grown', about);
    else if (able(s, p) && p.asked > 0 && p.at !== p.wish) ctx.signal('wish', about);
  }
  if (s.short.grain) ctx.signal('hungry');
  if (s.short.winter) ctx.signal('scant');
  if (s.short.fuel) ctx.signal('cold');
  if (s.tired) ctx.signal('tired');
  else if (s.short.soil) ctx.signal('thins');
  if (s.short.heads) ctx.signal('ebb');
  if (s.dark > 0) ctx.signal('dark');
  const last = fading(s);
  if (last) ctx.signal('last', `p${last.who.id}`);
  if (s.lost.length > 0) ctx.signal('lost');
  if (s.thing) ctx.signal('post');
  if (s.asks.who !== 0) ctx.signal('asked', `p${s.asks.who}`);
  if (AGAIN.includes(s.choice)) ctx.signal(s.choice);
  if (s.word.who !== 0 && !s.word.given) ctx.signal('word', `p${s.word.who}`);
}

/** A village in which there is nobody yet, with every field that any has: like people, villages are to be of one shape, whether they are new or were saved. */
export const village = (): Hamlet => ({
  day: 0, story: 0, seen: 0, waits: '', holder: 0, customs: [], left: 0, news: 0, odd: [], choice: '', until: 0, spot: 'field', about: 0, pair: [], thing: false, gave: '', same: 0, hand: 0, idle: 0, next: 1, people: [], dead: [], asks: { who: 0, of: 0, day: 0, ever: false }, word: { who: 0, given: false, till: 0 }, bucket: noBucket(), bench: noBench(), calendar: noCalendar(), loans: [], deaths: 0, grain: 260, fuel: 120, soil: 900, fallow: noFallow(), open: ['field', 'wood'],
  found: {}, lost: [], brewing: {}, lastFind: 0, short: { grain: false, winter: false, fuel: false, heads: false, soil: false }, without: { ...NOBODY }, dark: 0, holy: '', cough: 94, tired: false, soul: '',
  memory: { lives: 0, granted: 0, from: '', to: '', snow: false, moves: 0, due: 0, asking: false, nod: 0, nods: 0, button: false },
  uses: {}, rule: '', years: 0, written: '', way: 0, missed: 0, were: 0, grace: 0, dawn: 0, just: { day: 0, moved: [], died: [] }, yours: [], company: 0, told: {}, gone: {}, near: {}, most: { ...mostOf(0, 0), left: 0 }, losses: [], laid: 0, looked: 0, undo: null, eyes: [], hunger: noHunger(), vow: noVow(), flow: noFlow(), cradle: noCradle(),
  coat: null, pleas: null, ears: null, turn: null, courts: null, kin: null, plight: null, sewing: null,
});

export const hamlet: Pastime<Hamlet> = {
  id: 'hamlet',
  no: 2,
  name: 'Hamlet',
  v: 29,
  whose,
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
    10: (old) => ({ ...(old as Hamlet), company: 0, told: {}, gone: {} }),
    // Nobody has written down for how long anybody only waited. Whoever is older than anybody gets was born to as many days as anybody can be.
    11(old) {
      const s = old as Hamlet;
      const most = OLDEST + 7;
      return {
        ...s, without: { ...NOBODY },
        people: s.people.map((p) => (p.trait !== 'goat' && p.till - p.born > most ? { ...p, due: p.born + OLDEST } : p)),
        dead: s.dead.map((d) => (d.trait !== 'goat' && (d.days ?? 0) > most ? { ...d, days: OLDEST, waited: d.days! - OLDEST } : d)),
      };
    },
    // A soil that gives less already has been seen to.
    12: (old) => ({ ...(old as Hamlet), people: (old as Hamlet).people.map((p) => ({ ...p, by: 0, dugTill: -1, leftBy: 0, warned: false })), short: { ...(old as Hamlet).short, heads: false, soil: (old as Hamlet).soil < THIN } }),
    // A card that takes a word back says whose. Nobody has written down who has heard what.
    13: (old, life) => {
      for (const { dos } of [...life.habits, ...(life.before as Habit[])]) dos.forEach((d, i) => { if (d.p === 'hamlet' && d.key === 'release') dos[i] = { ...d, args: { of: '@word' } }; });
      return old;
    },
    // Whoever has buried a good many has gone without before, and remembers it.
    14: (old) => ({ ...(old as Hamlet), most: { n: folk(old as Hamlet), day: (old as Hamlet).day, left: RECALLED, since: noSince() }, hunger: { ...noHunger(), times: Number((old as Hamlet).deaths > 20) }, cradle: noCradle() }),
    15: (old) => ({ ...(old as Hamlet), without: { ...(old as Hamlet).without, till: 0 } }),
    // Nobody has written down what became of those who were there, and it is counted from now on.
    16: (old) => ({ ...(old as Hamlet), without: { ...NOBODY, ...(old as Hamlet).without }, most: { ...(old as Hamlet).most, since: { ...noSince(), late: true } }, losses: [], laid: 0 }),
    // What a habit did is told apart from now on by how it was written. One that has done less since it was written than it is blamed for has been written anew. Since when there are so few of them nobody knows, and it is said once there are fewer.
    17(old, life) {
      const s = old as Hamlet;
      const { since } = s.most;
      const by: Since['by'] = {};
      let then: Share | undefined;
      for (const [id, x] of Object.entries(since.by)) {
        const h = life.habits.find((y) => y.id === Number(id));
        if (h && x.hands + Number(x.sacks > 0) > h.done) then = { sacks: x.sacks + (then?.sacks ?? 0), hands: x.hands + (then?.hands ?? 0), dead: x.dead + (then?.dead ?? 0) };
        else by[id] = { ...x, made: h?.made ?? 0 };
      }
      return { ...s, looked: 0, undo: null, without: { ...s.without, made: life.habits.find((h) => h.id === s.without.by)?.made ?? 0 }, most: { ...s.most, low: { n: folk(s), day: s.most.day }, since: { ...since, by, ...(then && { then }) } } };
    },
    // Nobody has written down since when they have lived by what they were told, so it is as if they had been told today.
    18: (old) => { const s = old as Hamlet; return { ...s, eyes: [], hunger: { ...s.hunger, since: s.day, weighed: s.hunger.why === '' }, most: { ...s.most, since: { ...s.most.since, hushed: 0 } } }; },
    // On which day there was last no bread nobody has written down, nor whether the winter had been going to be long enough.
    19: (old) => { const s = old as Hamlet; return { ...s, vow: noVow(), flow: noFlow(), short: { ...s.short, winter: false }, hunger: { ...s.hunger, bare: s.day, foreseen: false } }; },
    // Whoever has seen snow knows what a season is.
    20: (old, life) => {
      const s = old as Hamlet;
      if (s.day >= 18) life.firsts['sense:hamlet.season'] ??= life.now;
      return { ...s, loans: [] };
    },
    21: (old) => ({ ...(old as Hamlet), bench: noBench(), calendar: noCalendar() }),
    // Nobody has written down how it came that something was lost, and it is said of what is lost from now on.
    22: (old) => ({ ...(old as Hamlet), near: {} }),
    // Whoever had waited to show something had all of those days counted as lived. Beyond what anybody is born to, what they were lent and what a feast, a quiet night or a stone put back adds, they can only have been waiting.
    23(old) {
      const s = old as Hamlet;
      const had = (id: number) => OLDEST + DAYS * s.loans.filter((x) => x.who === id).length;
      return {
        ...s,
        people: s.people.map((p) => (p.trait !== 'goat' && span(p) > had(p.id) + ADDED ? { ...p, due: p.born + had(p.id) } : p)),
        dead: s.dead.map((d) => (d.trait !== 'goat' && (d.days ?? 0) > had(d.id) + ADDED ? { ...d, days: had(d.id), waited: d.days! - had(d.id) + (d.waited ?? 0) } : d)),
      };
    },
    // A field that nobody had anything in was not there, and each save had its own order of them.
    24: (old) => ({ ...village(), ...(old as Hamlet), people: (old as Hamlet).people.map((p) => ({ ...newcomer(), ...p })) }),
    // Of whoever went anywhere by themselves before this nobody has written down why, and they go on having the number of the habit before that. A hand is known.
    25: (old) => ({ ...(old as Hamlet), people: (old as Hamlet).people.map((p) => ({ ...newcomer(), ...p, went: p.at === '' || (p.at === 'edge' ? p.sent : p.kept) ? null : 'before' })) }),
    // For how long they have been at it nobody has written down, and it is counted from now on.
    26: (old) => ({ ...village(), ...(old as Hamlet), fallow: noFallow() }),
    27: (old) => ({ ...(old as Hamlet), memory: { ...(old as Hamlet).memory, button: false }, people: (old as Hamlet).people.map((p) => ({ ...newcomer(), ...p })) }),
    // Whoever has a button and stands where a hand has put them, or where a habit has just been told to keep them, stays there from now on.
    28(old) {
      const s = old as Hamlet;
      return { ...village(), ...s, people: s.people.map((p) => ({ ...newcomer(), ...p, stay: !hasButton(p) ? null : placed(p) ?? (p.held > s.day && p.at !== 'edge' ? p.at || null : null) })) };
    },
  },

  begin(ctx) {
    const s: Hamlet = { ...village(), hand: ctx.now, dawn: ctx.now };
    const p = join(s, ctx, 'looks', -8, [], 1);
    s.soul = p.name;
    if (ctx.again === 0) {
      tell(s, ctx, 'begin', 10, { who: p.name });
      return s;
    }
    // They have been at it for a while, and have kept to what was last said.
    WAITING.forEach((trait, i) => join(s, ctx, trait, 0 - GROWN - ctx.roll(3 + i * 2, 5), [], 2 + i * 3));
    s.memory.granted = 1;
    const orders = ctx.before.flatMap(({ dos, done }) => dos.filter((d) => d.p === 'hamlet' && d.key === 'put' && standing(d.args.to ?? '')).slice(0, 1).map(({ args }) => ({ to: args.to!, done })));
    s.written = orders.sort((a, b) => b.done - a.done)[0]?.to ?? 'field';
    tell(s, ctx, 'begin-again', 10, { who: p.name });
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
    // And one long day for whoever is one of them.
    if (isOn(s) && ctx.now - s.coat!.when <= LOOKING) return DAY;
    if (ctx.now - ctx.here < HOUR && ctx.written >= s.dawn) waiting(s, ctx);
    const back = s.company % 2 === 1 && ctx.now - ctx.here <= ALONE;
    attend(s, ctx, Math.min(ctx.now - s.dawn, DAY * SLOW));
    s.dawn = ctx.now;
    const counts = ctx.counts(DAY * SLOW);
    s.day += 1;
    const due = queue(s, ctx);
    watches(s, ctx);
    tellPlace(s, ctx);
    const settler = ctx.world('settler', 0);
    for (const p of s.people) {
      if (p.trait === 'goat' ? ctx.world('goat', false) : p.id === settler) leaves(s, p);
      else if (elsewhere(s, p)) p.hurt = s.day;
    }
    takesPlace(s, ctx);
    s.looked = ctx.looked && heard(ctx) ? s.looked + 1 : 0;
    if (s.waits !== '' && (ctx.folded || (ctx.now - s.hand <= LOOKING && s.looked > SETTLES))) reveal(s, ctx, s.waits, find(s, s.holder));
    if (s.waits === '' && (watched(s, ctx) || s.story - s.seen < UNSEEN)) s.story += ctx.again > 0 ? HURRY : 1;
    if (watched(s, ctx)) s.seen = s.story;
    if (ctx.now - ctx.here <= ALONE) s.were = s.people.length;
    if (s.choice !== '' && s.day >= s.until) {
      if (s.choice !== LAPSES) choose(s, ctx, CHOICES[s.choice]![0]);
      else {
        s.choice = '';
        tell(s, ctx, 'why-unsaid', 6);
      }
    }
    if (overnight(ctx)) s.grace = s.day + TEACH;
    if (s.day < s.grace) putOff(s, ctx);
    if (back) waited(s, ctx);
    if (s.loans.length > 0) borrowed(s, ctx);
    if (s.calendar.days.length > 0) awaitsCount(s);
    const turn = whoseTurn(s);
    // Backwards, since the dead leave the list.
    for (let i = s.people.length - 1; i >= 0; i--) {
      const p = s.people[i]!;
      // Most have days left, and it is no day of theirs on which anything is said.
      if (s.day < p.till && p.till - s.day !== 7 && age(s, p) !== GROWN) continue;
      if (stays(s, p)) {
        if (s.day === p.till && (p.at !== 'edge' || p.id === s.holder) && p.id !== s.word.who) tell(s, ctx, 'overdue', 14, { who: p.name, ...(s.open.includes('hill') && { hill: 1 }) });
      // It may be the day after that it is too much for them.
      } else if (s.day >= p.till && isSeen(s, p)) holdsOut(s, p);
      else if (s.day >= p.till && faster(s) === p && s.without.days > 0) die(s, ctx, p, fastedBy(s), 'hungry');
      else if (s.day >= p.till && p !== turn && p.name !== s.soul) {
        if (p.due === null && heard(ctx)) waitsTurn(s, ctx, p, turn);
        putsOff(p, s.day + 1);
      }
      else if (s.day >= p.till) die(s, ctx, p, 'died');
      else if (p.till - s.day === 7 && p.trait !== 'goat' && grown(s, p) && custom(s, 'reckoning')) ctx.signal('ending', `p${p.id}`);
      else if (age(s, p) === GROWN && p.at === '') {
        tell(s, ctx, 'grown', 3, { who: p.name, trait: TRAIT_SAY[p.trait], temper: p.trait });
        ctx.signal('grown', `p${p.id}`);
        inherit(s, ctx, p);
      }
    }
    // They are there before anybody could have said that they are ready.
    if (s.day === 1 && ctx.again > 0) for (const p of s.people) if (p.at === '' && grown(s, p) && p.name !== s.soul && p.trait !== 'goat') ctx.signal('grown', `p${p.id}`);
    if (s.day % YEAR === 18) {
      tell(s, ctx, 'winter', 4, { ...(alive(s, 'calendar') && { known: 1 }), ...(s.grain < s.people.length * 10 && { bare: 1 }), ...(s.fuel < s.people.length * 7 && { cold: 1 }), ...(s.people.some((p) => p.trait === 'goat' && !elsewhere(s, p)) && { goat: 1 }) });
      ctx.first('sense', 'season');
      ctx.signal('snow');
    } else if (s.day % YEAR === 0) {
      thaws(s, ctx);
      turnsYear(s);
      ctx.signal('thaw');
    }
    else if (s.day % YEAR === 13 && alive(s, 'calendar')) ctx.signal('frost');
    if (s.people.length > 0) work(s, ctx, counts);
    arrivals(s, ctx);
    scripture(s, ctx);
    for (let turn = 0; turn <= s.people.length >> 3; turn++) company(s, ctx, turn);
    courts(s, ctx, () => cradled(s, ctx), (a, b) => birth(s, ctx, a, b, 7, true));
    expects(s, ctx);
    // Whoever was in the cradle is there before anybody says that there are no children.
    rocks(s, ctx, due);
    quiet(s, ctx);
    bowls(s, ctx);
    wintry(s, ctx);
    keeps(s, ctx, lasting(s, 'grain', 0, ctx.world('light', 700)));
    counted(s, ctx);
    weighsPlight(s, ctx.world('light', 700), heard(ctx));
    bearsOut(s, ctx);
    sits(s, ctx, due);
    coatDay(s, ctx, due);
    pleads(s, ctx, due);
    gathers(s, ctx);
    keepsDays(s, ctx, DAY, counts);
    waitsFor(s, ctx);
    livesBy(s, ctx);
    weighs(s, ctx);
    foreseen(s, ctx);
    omens(s, ctx, due);
    goat(s, ctx, due);
    cough(s, ctx);
    procession(s, ctx);
    errands(s, ctx);
    finds(s, ctx);
    customs(s, ctx);
    oddDay(s, ctx, due);
    lessons(s, ctx);
    nights(s, ctx);
    wishes(s, ctx);
    faith(s, ctx);
    noticing(s, ctx);
    returns(s, ctx, due);
    evening(s, ctx, due);
    words(s, ctx, due);
    thinksOfDays(s, ctx, due);
    if (heard(ctx)) matter(s, ctx, due);
    due.over();
    if (s.lost.length > 0 && s.day % 8 === 0) ctx.signal('lost');
    return ctx.folded && !ctx.looked ? DAY * SLOW : DAY;
  },

  signals: {
    grown: { say: 'someone is ready to work', shows: ['undone'] },
    died: { say: 'someone dies', shows: ['undone'] },
    quarrel: { say: 'two people fall out', shows: ['fight'] },
    wish: { say: 'someone asks to be elsewhere', shows: ['strike'] },
    strike: { say: 'someone sits down and will not work' },
    last: { say: 'the last who knows something grows old', shows: ['lost', 'lostnear', 'lost-many', 'lostnear-many'] },
    hungry: { say: 'the grain runs low', shows: ['bare'] },
    scant: { say: 'the grain will hardly last the winter', shows: ['bare'] },
    cold: { say: 'there is not wood enough', shows: ['froze'] },
    thins: { say: 'the field begins to give less', shows: ['tired'] },
    tired: { say: 'the field is worn out' },
    ebb: { say: 'nobody has a child any more', part: 'people' },
    ...earSignals,
    cough: { say: 'someone starts to cough', shows: ['spread'] },
    snow: { say: 'the snow comes', shows: ['froze'] },
    frost: { say: 'winter is a week away', shows: ['froze'] },
    thaw: { say: 'the snow goes', shows: ['undone'] },
    dark: { say: 'their sky goes dark', shows: ['strayed'] },
    dawn: { say: 'their sky comes back' },
    lost: { say: 'something is forgotten', shows: ['again', 'recalled'] },
    bowl: { say: 'no bowl is over', part: 'people' },
    seed: { say: 'somebody remembers the seed', once: true },
    why: { say: 'they ask why there is never enough', once: true },
    few: { say: 'there are hardly any of them left', shows: ['born'] },
    ending: { say: 'someone has a week left', shows: ['undone'] },
    shows: { say: 'someone has something to show you', once: true },
    post: { say: 'there is something on the post at the Edge', once: true },
    asked: { say: 'someone asks about the dead', quiet: true },
    word: { say: 'someone asks for your word', quiet: true, shows: ['word-lost'] },
    beaten: { say: 'the bucket is beaten at the Watch' },
    ...daySignals,
  },

  senses: {
    grain: { say: 'the grain', read: (s) => s.grain, steps: TENTHS, show: (v) => `${Number(v) / 10} sacks` },
    fuel: { say: 'the wood pile', read: (s) => s.fuel, steps: TENTHS, show: (v) => `${Number(v) / 10} armfuls` },
    soil: { say: 'the soil', read: (s) => s.soil, steps: [500, 600, 700, 800, 900], show: (v) => (Number(v) % 100 === 0 && Number(v) >= 500 && Number(v) <= 900 ? soilSay(Number(v)) : String(v)) },
    light: { say: 'their sky', means: 'The flame of your candle, as it looks from down there.', read: (_, ctx) => ctx.world('light', 700), steps: [150, 400, 600, 800], show: (v) => ({ 150: 'dusk', 400: 'grey', 600: 'fair', 800: 'bright' })[Number(v)] ?? String(v) },
    wish: {
      say: 'the mood of the one it is about', means: 'Whether they stand where they would like to stand.', read: (s, ctx) => { const p = subject(s, ctx); return p && p.at !== p.wish ? 'unhappy' : 'content'; },
      show: (v) => (v === 'unhappy' ? 'unhappy where they are' : 'content'), options: () => [{ value: 'unhappy', say: 'unhappy where they are' }, { value: 'content', say: 'content' }],
    },
    knows: {
      say: 'the head of the one it is about', means: 'Whether they know anything that could be forgotten.', read: (s, ctx) => ((subject(s, ctx)?.knows ?? 0) !== 0 ? 'something' : 'nothing'),
      show: (v) => (v === 'something' ? 'full of something' : 'empty'), options: () => [{ value: 'something', say: 'full of something' }, { value: 'nothing', say: 'empty' }],
    },
    season: { say: 'the season', read: (s) => SEASONS[season(s.day)]!, show: String, options: () => SEASONS.map((value) => ({ value, say: value })) },
    // Nobody meets these: they are only for what a night is asked to be.
    sat: { say: 'the time that somebody has sat at the Watch without a break', read: (s) => s.people.reduce((n, p) => (p.at === 'watch' && able(s, p) ? Math.max(n, s.day - p.since) : n), 0), show: (v) => `${v} days` },
    behind: { say: 'the goat', read: (s) => (goatAt(s) === BUCKET_ROUND[(season(s.day) + 3) % 4] ? 'yes' : 'no'), show: (v) => (v === 'yes' ? 'where the bucket belonged the season before' : 'somewhere else') },
    'at-doors': { say: 'the number by the doors who could work', read: (s) => s.people.reduce((n, p) => (p.at === '' && able(s, p) ? n + 1 : n), 0) },
    // Whoever sits asks for nothing any more.
    waits: {
      say: 'whoever has asked to be elsewhere and is waiting', show: String,
      read(s) { let most = 0; for (const p of s.people) if (p.asked > most && !p.sulks && p.at !== '' && p.at !== 'edge' && p.at !== p.wish) most = p.asked; return most === 0 ? 'nobody' : most === 1 ? 'once' : 'twice'; },
    },
    people: { say: 'how many people there are', read: (s) => s.people.filter((p) => p.trait !== 'goat').length, steps: [4, 6, 8, 10, 12, 15, 18] },
    bowls: { say: 'the number of empty bowls', read: (s, ctx) => empty(s, ctx.world('light', 700)), steps: [1, 2, 3, 4, 6, 8] },
    cradle: { say: 'the days since the last child', read: childless, steps: [3, 6, 9, 12, 18, 24] },
    rarest: {
      say: 'the number who know the rarest thing',
      means: 'Of all that has ever been found out down there it is whatever the fewest of them know. Once something is forgotten, nobody knows it.',
      read: (s) => Math.min(...FINDINGS.filter((f) => s.found[f.craft] !== undefined).map((f) => s.people.filter((p) => p.knows & f.bit).length), 20),
      steps: [1, 2, 3, 4],
    },
    gave: { say: 'what was last left on the post', read: (s) => s.gave, show: (v) => GIFTS.find((o) => o.value === v)?.say ?? 'nothing', options: () => GIFTS },
    left: { say: 'the days left to the one it is about', read: (s, ctx) => { const p = subject(s, ctx); return p ? Math.max(0, daysOf(s, p)) : 0; }, steps: [3, 6, 10, 15, 20] },
    purse: { say: 'your ennui', read: (_, ctx) => ctx.ennui, steps: [10, 20, 30, 40, 50, 60, 80, 100, 200] },
    alike: {
      say: 'the number like the one it is about',
      means: 'How many of them have the same about them, and sing, say, or are always hungry. That one is counted as well, for as long as they live.',
      // Somebody who has just died is asked about as well.
      read: (s, ctx) => { const trait = (subject(s, ctx) ?? s.dead.find((d) => d.id === said(ctx.subject)))?.trait; return s.people.filter((x) => x.trait === trait).length; }, steps: [1, 2, 3, 4, 5],
    },
    bucket: bucketSense(() => PLACE_SAY),
    button: buttonSense,
    ...Object.fromEntries(TRAITS.map((t) => [`is-${t}`, {
      say: `somebody who ${TRAIT_SAY[t]}`, read: (s: Hamlet, ctx: Ctx) => (subject(s, ctx)?.trait === t ? 'yes' : 'no'),
      show: (v: Value) => WHOM[v === 'yes' ? 0 : 1]!, options: () => ['yes', 'no'].map((value, i) => ({ value, say: WHOM[i]! })),
    }])),
    ...Object.fromEntries((['field', 'wood', 'chandlery', 'watch', 'hill', 'school', 'shrine', 'edge'] as const).map((x) => [`at-${x}`, {
      say: `the number at ${PLACE_SAY[x]}`, read: (s: Hamlet) => working(s, x), steps: [1, 2, 3, 4, 5, 6, 8],
    }])),
  },

  deeds: {
    put: {
      say: 'put {who} {to}',
      comes: ({ to }) => (to === 'edge' ? ['way-1', 'way-2', 'way-3', 'way-4', 'found-road', 'way-quarrel', 'way-same', 'way-later', 'way-idle', 'alone', 'brought', 'met', 'kin'] : to?.startsWith('@by-') ? ['beside-love'] : []),
      costs: (_, { to }) => (to === 'edge' ? `${spelt(WALK)} days each time, on which nobody can call them back, also whoever is the last to know something. After that they stand where they stood before` : undefined),
      chore: 'telling people where to stand',
      called: ({ who: whom = '', to = '' }) => `put ${whom.startsWith('p') ? 'somebody' : sayWho(whom)} ${sayWhere(to)}`,
      answers: 'grown',
      about: ['wish', 'knows'],
      starts: (signal = ''): Args => (ABOUT_ONE.includes(signal) ? {} : { who: '@youngest' }),
      slots: [
        {
          name: 'who',
          options: (s, forHabit): readonly Option[] => (forHabit
            ? whoCan(s, TRAITS.filter((t) => t !== 'goat' || s.story >= GOAT_DAY || s.odd.includes('goat')))
            : s.people.map((p) => ({ value: `p${p.id}`, say: p.name }))),
        },
        {
          name: 'to',
          options: (s, forHabit): readonly Option[] => [
            // On the Hill also what is on a stone at this moment.
            ...s.open.flatMap((x) => [x, ...(forHabit && x === 'hill' ? FINDINGS.filter((f) => s.lost.includes(f.craft)).map((f) => `hill.${f.craft}`) : [])]).map((value) => ({ value, say: sayWhere(value) })),
            ...(forHabit ? wheres(s).map((value) => ({ value, say: WHERE[value]!.say })) : []),
          ],
        },
      ],
      fits(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        if (!p) return [];
        const at = placeIn(args.to ?? '');
        return [
          ...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`),
          `who=@is-${p.trait}`,
          ...(p.at !== '' && from(s, p.at) === p ? [`who=@from-${p.at}`] : []),
          ...(args.to!.startsWith('@by-') ? ['to=@match'] : [`to=${args.to}`]), ...(at !== args.to ? [`to=${at}`] : []),
          ...wheres(s).filter((k) => WHERE[k]!.pick(s, ctx, p) === at).map((k) => `to=${k}`),
        ];
      },
      can(s, args: Args, ctx) {
        meant = undefined;
        const p = mover(s, args, ctx);
        const to = p && where(s, args.to ?? '', ctx, p);
        const stone = stoneIn(args.to ?? '');
        if (!p || !to || (stone && !s.lost.includes(stone)) || !(mayStand(s, p, to) || another(s, p, args.to!)) || leftThere(s, p, to, args, ctx)) return false;
        meant = { s, args, subject: ctx.subject, p, to };
        return true;
      },
      because(s, args, ctx) {
        const stone = stoneIn(args.to ?? '');
        if (stone && !s.lost.includes(stone)) return `nobody had forgotten ${CRAFT_SAY[stone]}`;
        // Where nobody else would do it is one of those who are left where they are.
        const p = mover(s, args, ctx) ?? who(s, args.who ?? '', ctx);
        const to = p && where(s, args.to ?? '', ctx, p);
        if (p && to && (mayStand(s, p, to) || another(s, p, args.to!)) && isHeld(s, p)) return sewnOn(s, p, to, args, ctx) ? `${midway(p)} had a button off the coat, and no habit took them from ${PLACE_SAY[p.at as Place]}` : p.kept ? `you had put ${midway(p)} at ${PLACE_SAY[p.at as Place]} yourself, and no habit undoes that for some days` : `${midway(p)} was to be kept at ${PLACE_SAY[p.at as Place]}`;
        return p ? hindered(s, p, args.to ?? '', to ?? '', ctx) : nobody(s, args.who ?? '', ctx);
      },
      touches(s, args, ctx) {
        const just = justMeant(s, args, ctx);
        const p = just?.p ?? mover(s, args, ctx) ?? who(s, args.who ?? '', ctx);
        const to = just?.to ?? (p ? where(s, args.to ?? '', ctx, p) : args.to?.startsWith('@') ? '' : placeIn(args.to ?? ''));
        const from = p?.at ?? (args.who?.startsWith('@from-') ? args.who.slice(6) : '');
        const name = p ? midway(p) : 'somebody';
        const stone = stoneIn(args.to ?? '');
        if (p && stone && from === to) return [{ what: to, say: `had ${name} read ${CRAFT_SAY[stone]} there` }, { what: `p${p.id}`, say: `had them read ${CRAFT_SAY[stone]}` }];
        if (to === '' || (p && rooted(p))) return [];
        const broken = p && breaking(s, p, to as Place);
        return [{ what: to, say: `put ${name} there` }, ...(from !== '' && from !== to ? [{ what: from, say: `took ${name} from ${PLACE_SAY[from as Place]} to ${PLACE_SAY[to as Place]}`, ...(p && able(s, p) && { less: `p${p.id}` }), ...(broken && { breaks: broken }) }] : []),
          ...(p ? [{ what: `p${p.id}`, say: `put them at ${PLACE_SAY[to as Place]}` }] : [])];
      },
      act(s, args, ctx) {
        const just = justMeant(s, args, ctx);
        meant = undefined;
        const p = just?.p ?? mover(s, args, ctx)!;
        const to = just?.to ?? (where(s, args.to ?? '', ctx, p) as Place);
        const stone = stoneIn(args.to ?? '');
        const { habit } = ctx;
        const made = madeOf(ctx);
        if (habit === 0) s.hand = ctx.now;
        if (stone && p.at === to) {
          Object.assign(p, { stone, meant: true, lesson: p.stone === stone && !learning(s, p) ? p.lesson : 0, ...(habit === 0 && { kept: true, held: s.day + HELD }) });
          return true;
        }
        if (rooted(p)) {
          ctx.first('failure', 'refused');
          tell(s, ctx, 'refused', 5, { who: p.name, at: PLACE_SAY[to], ...(habit > 0 && { habit: 1 }) });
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
        if (habit === 0) {
          // Whoever is put back has not been let be, with a button or without.
          if (s.sewing?.who === p.id) s.sewing = null;
          s.undo = p.name === s.soul ? null : takesNote(s, p, to);
          s.eyes = [...s.eyes.filter((x) => x.who !== p.id), { who: p.id, till: s.day + ARRIVES }];
        }
        // It is in the way of what a hand has said, and only so because something is wrong there that the hand can hardly have meant: that is said with it.
        const torn = habit > 0 && p.kept && p.held > s.day && p.at !== 'edge' && amiss(s, p);
        if (torn) tell(s, ctx, 'torn', 12, { who: p.name, from: PLACE_SAY[p.at as Place], to: PLACE_SAY[to], ...(p.ill > s.day ? { ill: 1 } : { foe: find(s, p.hate)!.name }) });
        p.beside = null;
        const by = args.to === '@match' ? match(s, p) : besideWhom(s, args.to ?? '');
        breaksOff(s, p, to, 'put', Math.max(0, habit), made);
        if (to === 'edge') {
          p.left = p.at;
          if (habit === 0) p.sent = true;
          if (kinOut(s)) p.seeks = true;
        }
        if (to === 'field' && p.trait !== 'goat') pushes(s, habit, made, 'put');
        // Whoever a hand has put beside them stays behind, and that is what is undone by it. Only somebody who is there is told of that, and a night has other things to do.
        const alone = p.at === '' || habit === 0 || !heard(ctx) ? undefined : s.people.find((x) => x.beside === p.id && x.at === p.at && isHeld(s, x) && x.love !== p.id);
        if (habit !== 0) today(s).moved.push({ who: p.name, to, ...((alone || (p.kept && p.at !== '')) && { from: p.at as Place }), ...(alone && !p.kept && { beside: alone.name }) });
        if (habit > 0 && p.at !== '' && (alone || p.kept)) wantsSewing(s, p, to, p.kept ? 0 : alone!.id);
        if (p.at === 'field') {
          [p.dugTill, p.leftBy] = [s.day, habit];
          if (season(s.day) !== 3 && able(s, p)) {
            blames(s, habit, made, 'hands');
            pushes(s, habit, made, 'took');
          }
        }
        // Whom a hand has put somewhere, or a habit that may, stays there with a button.
        if (hasButton(p) && to !== 'edge' && (habit === 0 || standsThere(p) || aboutButtons(args, ctx))) p.stay = to;
        p.at = to;
        p.by = habit;
        p.went = null;
        unread(p);
        // What they were said to read there is what they read, whatever is forgotten meanwhile.
        if (to === 'hill' && s.lost.length > 0 && p.trait !== 'goat') Object.assign(p, stone ? { stone, meant: true } : { stone: stoneOf(s, p) });
        p.since = s.day;
        if (by) {
          p.beside = by.id;
          tell(s, ctx, 'beside', habit === 0 ? 9 : 3, { who: p.name, with: by.name, at: `at ${PLACE_SAY[to]}` });
        }
        p.lesson = 0;
        p.asked = 0;
        p.sulks = false;
        p.moved += 1;
        // Where they are at home is still where they were put before.
        if (to !== 'edge') [p.kept, p.held] = [habit === 0, habit === 0 ? s.day + HELD : 0];
        // It was the emptiest place, and they are missed where the bread is made: that card was written for fewer places.
        const spread = habit > 0 && args.to === '@bare' && to !== 'field' && s.open.length > SPREAD && p.trait !== 'goat' && starved(s, ctx.world('light', 700));
        if (spread) {
          tell(s, ctx, 'thinly', s.told.thinly ? 5 : 12, { who: p.name, at: PLACE_SAY[to], places: spelt(s.open.length - Number(s.open.includes('edge'))) });
        }
        const rule = habit === 0 ? '' : ruleOf(args);
        p.fresh = habit !== 0 && s.rule !== rule;
        if (habit !== 0 && p.trait !== 'goat') s.uses[rule] = (s.uses[rule] ?? 0) + 1;
        const stale = habit !== 0 && p.trait !== 'goat' && wise(s) && s.rule === rule;
        if (stale) {
          ctx.first('failure', 'wise');
          tell(s, ctx, 'wise', 6, { who: p.name, at: PLACE_SAY[to], ...(s.people.some((x) => x !== p && x.at === to && able(s, x)) && { others: 1 }) });
        }
        // A habit is not thanked at once: that would be over before anybody had read who came.
        if (p.name === s.soul && habit === 0) stands(s, ctx);
        if (habit === 0) seesTo(s, ctx.world('light', 700));
        return !stale && !spread;
      },
    },
    eye: {
      say: 'keep an eye on {who}', handOnly: true, light: true,
      // The page does it with whoever is in hand, and with nobody once they are put down.
      slots: [{ name: 'who', options: () => [] }],
      can: () => true,
      act(s, { who: whom = '' }) {
        s.eyes = [...s.eyes.filter((x) => x.till !== 0), ...(find(s, said(whom)) ? [{ who: said(whom), till: 0 }] : [])];
        return true;
      },
    },
    undo: {
      say: 'put {who} back where they were', handOnly: true, light: true, needs: (s) => s.undo !== null,
      // It is among nothing that there is to do: the page has it where it says whom that would be.
      slots: [{ name: 'who', options: () => [] }],
      can: (s, args) => args.who === `p${undoing(s)?.id}`,
      act(s, _, ctx) {
        s.hand = ctx.now;
        takesBack(s);
        unsees(s);
        return true;
      },
    },
    tell: {
      say: 'tell {who} of {of}', needs: (s, ctx) => s.asks.ever && ctx.ennui >= CHEAPEST,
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
          options: (s, forHabit): readonly Option[] => (forHabit ? [...Object.keys(OF).map((value) => ({ value, say: sayOf(value), sort: 'One of the dead' })), ...BORN.map((t) => ({ value: `@is-${t}`, say: sayOf(`@is-${t}`), sort: tellable(s).some((d) => d.trait === t) ? 'By what they were like' : NOBODY_NOW }))]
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
        return !!p && !!d && listens(s, p) && news(p, d) && ctx.ennui >= price(s, d) + (ctx.habit !== 0 ? saved(s, ctx).n - (d.id === s.word.who ? putBy(s) : 0) : 0);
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
          tell(s, ctx, 'spent', 9, ctx.ennui > 0 ? { some: 1 } : {});
        }
        return true;
      },
    },
    promise: {
      say: 'give them your word', answers: 'word', light: true,
      costs: (s) => { const p = find(s, s.word.who); return `${p ? `about ${span(p)} ennui` : 'one ennui for each day that they had'}, later`; },
      can: (s) => !s.word.given && s.word.who !== 0 && find(s, s.word.who) !== undefined,
      because: (s) => (promised(s) ? `${midway(promised(s)!)} had it already` : 'nobody had asked for your word'),
      touches: (s) => [{ what: `p${s.word.who}`, say: 'gave them your word' }],
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        Object.assign(s.word, { given: true, more: 0 });
        tell(s, ctx, 'word-given', 9, { who: promised(s)!.name });
        return true;
      },
    },
    ...fallowDeeds,
    ...lendDeeds,
    release: {
      say: 'take your word back about {of}', light: true, about: ['purse'], needs: (s) => s.word.given,
      called: () => 'take your word back',
      // It is not among what there is to do: the page has it where it is said what would come of it.
      slots: [{
        name: 'of',
        options: (s, forHabit) => (forHabit ? [{ value: '@word', say: 'whoever has it and has died' }, { value: '@alive', say: 'whoever has it and is alive' }] : promised(s) ? [{ value: `p${s.word.who}`, say: promised(s)!.name }] : []),
      }],
      can: (s, { of = '@word' }) => s.word.given && (of === '@alive' || of === '@word' ? !!find(s, s.word.who) === (of === '@alive') && !!promised(s) : of === `p${s.word.who}` && !!promised(s)),
      because: (s) => (promised(s) ? `${midway(promised(s)!)} ${find(s, s.word.who) ? 'was alive, and could have heard it' : 'was dead already'}` : 'nobody had your word'),
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        tell(s, ctx, find(s, s.word.who) ? 'word-unsaid' : 'word-back', 9, { of: promised(s)!.name, ...(!s.open.includes('hill') && { bare: 1 }) });
        Object.assign(s.word, { who: 0, given: false, till: s.day + YEAR });
        return true;
      },
    },
    feast: {
      say: 'call a feast', answers: 'quarrel', about: ['grain'],
      costs: (s) => `20 sacks${s.grain < 250 ? ', out of 25 or more' : lasting(s, 'grain')?.short === 0 && lasting({ ...s, grain: s.grain - 200 }, 'grain')!.short > 0 ? ' that the winter needs' : ''}, and ${s.people.some((p) => p.hate !== 0) ? 'ends every grudge' : 'nobody has a grudge now'}`,
      can: (s) => s.grain >= 250 && s.people.length >= 4 && alive(s, 'feasts'),
      because: (s) => (!alive(s, 'feasts') ? 'nobody alive knew how to give a feast' : s.grain < 250 ? 'there were not even 25 sacks of grain' : 'there were too few of them for a feast'),
      touches: (s) => [{ what: 'field', say: 'took 20 sacks for a feast', less: String(s.day) }],
      act(s, _, ctx) {
        s.grain -= 200;
        took(s, 'there has been a feast');
        blames(s, ctx.habit, madeOf(ctx), 'sacks', 20);
        if (ctx.habit === 0) s.hand = ctx.now;
        const sour = s.people.filter((p) => p.hate !== 0).length;
        for (const p of s.people) p.hate = 0;
        tell(s, ctx, sour > 0 ? 'feast' : 'feast-idle', sour > 0 ? 6 : 3, { n: sour, it: over(s) });
        return sour > 0;
      },
    },
    cradle: {
      say: 'give the cradle to {who}',
      comes: () => ['cradle-born', 'cradle-none', 'cradle-back'],
      chore: 'deciding who gets the cradle',
      called: ({ who: whom = '' }) => `give the cradle to ${whom.startsWith('p') ? 'somebody' : sayWho(whom)}`,
      answers: 'snow',
      starts: (): Args => ({ who: '@youngest' }),
      slots: [{ name: 'who', options: (s, forHabit): readonly Option[] => (forHabit ? whoCan(s, BORN) : cradles(s) ? s.people.filter((p) => rocker(s, p)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []) }],
      needs: cradles,
      fits(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        return p ? [...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`), `who=@is-${p.trait}`] : [];
      },
      can(s, args, ctx) {
        if (!cradles(s) || s.cradle.who !== 0) return false;
        const p = who(s, args.who ?? '', ctx);
        return !!p && rocker(s, p);
      },
      because(s, args, ctx) {
        if (!s.cradle.made) return 'nobody had made a cradle yet';
        if (season(s.day) !== 3) return 'it was not winter, and nobody had time for that';
        const [has, p] = [find(s, s.cradle.who), who(s, args.who ?? '', ctx)];
        if (has) return `${midway(has)} had it already`;
        if (!p) return nobody(s, args.who ?? '', ctx);
        return p.name === s.soul ? `${p.name} looked at it for a long time, and shook their head` : `${midway(p)} ${p.trait === 'goat' ? 'would have eaten it' : unfit(s, p)}`;
      },
      touches(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        return p ? [{ what: `p${p.id}`, say: 'gave them the cradle' }] : [];
      },
      act(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx)!;
        if (ctx.habit === 0) s.hand = ctx.now;
        Object.assign(s.cradle, { who: p.id, idle: false });
        // Whoever has nobody finds somebody over it, rather where they are.
        const free = p.love !== 0 ? [] : s.people.filter((x) => x !== p && x.love === 0 && able(s, x) && x.name !== s.soul && x.at !== 'edge' && x.id !== p.hate && !kin(p, x) && suits(p, x));
        const other = free.find((x) => x.at === p.at) ?? free[0];
        if (other) [p.love, other.love] = [other.id, p.id];
        tell(s, ctx, 'cradle', 9, { who: p.name, temper: p.trait, ...(other && { with: other.name }), ...(p.love === 0 && { none: 1 }), ...(s.people.length >= MOST && { full: spelt(s.people.length) }) });
        return true;
      },
    },
    without: {
      say: 'let {who} go without',
      chore: 'saying who goes without',
      called: ({ who: whom = '' }) => `let ${whom === '@all' ? 'everybody' : whom.startsWith('p') ? 'somebody' : sayWho(whom)} go without`,
      answers: 'hungry',
      about: ['grain'],
      starts: (): Args => ({ who: '@all' }),
      slots: [{
        name: 'who',
        options: (s, forHabit): readonly Option[] => [
          { value: '@all', say: 'everybody, a little', ...(forHabit && { sort: 'One of them all' }) },
          ...(forHabit ? whoCan(s, BORN) : runsLow(s) ? [{ value: '@oldest', say: 'the oldest' }, ...s.people.filter((p) => whyFull(s, p) === undefined).map((p) => ({ value: `p${p.id}`, say: p.name }))] : []),
        ],
      }],
      fits(s, args, ctx) {
        const p = who(s, args.who ?? '', ctx);
        return [`who=${args.who}`, ...(p && args.who!.startsWith('p') ? [...Object.keys(WHO).filter((k) => WHO[k]!.pick(s, ctx) === p).map((k) => `who=${k}`), `who=@is-${p.trait}`] : [])];
      },
      can(s, args, ctx) {
        // What a hand has said about it stands.
        if (ctx.habit !== 0 && s.without.hand) return false;
        const whom = runsLow(s) ? withoutWhom(s, args.who ?? '', ctx) : undefined;
        // That it is to be the oldest can be said by hand, and then nobody asks any more.
        return whom !== undefined && (whom !== s.without.who || (ctx.habit === 0 && !s.without.hand));
      },
      because(s, args, ctx) {
        if (!runsLow(s)) return 'there was grain for everybody';
        if (s.without.hand) return 'you had said yourself who was to go without';
        const p = args.who === '@all' || args.who === '@oldest' ? undefined : who(s, args.who ?? '', ctx);
        if (withoutWhom(s, args.who ?? '', ctx) !== undefined) return `${args.who === '@all' ? 'everybody' : p ? midway(p) : 'the oldest'} went without already`;
        if (!p) return nobody(s, args.who ?? '', ctx);
        return p.trait === 'goat' ? 'the goat had eaten what it was told the last time' : p.name === s.soul ? `nobody could bring themselves to say it to ${p.name}` : !grown(s, p) ? `${p.name} was still a child` : `${p.name} was not there`;
      },
      touches(s, args, ctx) {
        const whom = withoutWhom(s, args.who ?? '', ctx);
        return whom?.startsWith('p') ? [{ what: whom, say: 'let them go without' }] : whom === 'all' ? [{ what: 'field', say: 'let everybody go without, a little', less: String(s.day) }] : [];
      },
      act(s, args, ctx) {
        const whom = withoutWhom(s, args.who ?? '', ctx)!;
        if (ctx.habit === 0) s.hand = ctx.now;
        s.without = { ...s.without, who: whom, days: 0, hand: ctx.habit === 0, till: 0, by: ctx.habit, made: madeOf(ctx) };
        const [p, old, habit] = [faster(s), eldest(s)!, ctx.habit !== 0 && { habit: 1 }];
        if (p?.trait === 'goat') tell(s, ctx, 'without-goat', 9);
        else if (p) tell(s, ctx, 'without', 9, { who: p.name, temper: p.trait, ...(p.kept && { kept: 1 }), ...(old !== p && old.trait !== 'goat' && { old: old.name }), ...habit });
        else tell(s, ctx, whom === 'all' ? 'without-all' : 'without-oldest', 9, { ...(old.trait === 'goat' && { goat: 1 }), ...habit });
        return true;
      },
    },
    thin: {
      say: 'make the soup thin, once it snows', chore: 'making the soup thin', answers: 'scant', about: ['grain'],
      costs: () => 'a day off each of them for every day that needs it',
      needs: (s) => s.short.winter,
      can: (s, _, ctx) => s.short.winter && s.without.who !== 'all' && (ctx.habit === 0 || !s.without.hand),
      because: (s) => (!s.short.winter ? 'the grain was going to last the winter' : s.without.who === 'all' ? 'they were going to have thin soup already' : 'you had said yourself who was to go without'),
      touches: (s) => [{ what: 'field', say: 'had the soup made thin for the winter', less: String(s.day) }],
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        s.without = { ...NOBODY, who: 'all', hand: ctx.habit === 0, by: ctx.habit, made: madeOf(ctx) };
        tell(s, ctx, 'thin', 9, { ...(ctx.habit !== 0 && { habit: 1 }) });
        return true;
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
    // A choice that comes once in a life has nothing for a habit to repeat. What is asked again whenever there is nothing to eat can be left to one.
    ...Object.fromEntries(Object.entries(CHOICES).flatMap(([odd, ways]) => ways.map((way): [string, DeedSpec<Hamlet>] => [way.key, {
      say: way.card ?? way.say, light: true, needs: chooses, ...(AGAIN.includes(odd) ? { answers: odd, because: (s: Hamlet) => (s.choice === odd ? 'there was no goat, or nowhere to send it' : odd === 'why' ? 'nobody had asked why' : 'nobody had asked about the seed') } : { handOnly: true }),
      can: (s) => s.choice === odd && (way.may?.(s) ?? true),
      act(s, _, ctx) {
        if (ctx.habit === 0) s.hand = ctx.now;
        choose(s, ctx, way);
        return true;
      },
    }]))),
    'leave-grain': leave('grain', 'ten sacks on the post', (s) => s.grain >= 200 && s.people.length < MOST, (s) => (s.grain < 200 ? 'there were not even 20 sacks of grain' : 'there was no room for anybody else'), (s, ctx) => {
      s.grain -= 100;
      const other = guest(s, ctx);
      tell(s, ctx, 'leave-grain', 6, { guest: other.name, trait: TRAIT_SAY[other.trait] });
    }, (s) => { s.grain -= 100; }),
    'leave-wood': leave('wood', 'ten armfuls on the post', (s) => s.fuel >= 200, () => 'there were not even 20 armfuls of wood', (s, ctx) => {
      s.fuel -= 100;
      s.soil = Math.min(RICH, s.soil + 300);
      tell(s, ctx, 'leave-wood', 6);
    }, (s) => { s.fuel -= 100; }),
    'leave-goat': leave('goat', 'the goat at the post', (s) => s.people.some((p) => p.trait === 'goat' && !elsewhere(s, p)), goatless, (s, ctx) => {
      goatBack(s);
      s.grain = Math.min(BARN, s.grain + 50);
      tell(s, ctx, 'leave-goat', 6);
    }, goatBack),
    unwrite: {
      say: 'have the stone by the doors turned round', handOnly: true, light: true,
      can: (s, _, ctx) => s.written !== '' && s.people.some((p) => p.at !== '' && p.name !== s.soul) && s.day > 2 && ctx.again > 0,
      act(s, _, ctx) {
        s.hand = ctx.now;
        ctx.first('rule', 'unwritten');
        tell(s, ctx, 'unwritten', 12, { to: sayWhere(s.written) });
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
        gives(p, 6);
        tell(s, ctx, `nod-${Math.min(s.memory.nods, 3)}`, 12, { who: p.name });
        return true;
      },
    },
    let: {
      say: 'let them walk past the post', handOnly: true, light: true,
      can: (s) => s.memory.granted >= 3 && s.people.some((p) => p.name === s.soul && p.wish === 'edge'),
      act(s, _, ctx) {
        const p = s.people.find((x) => x.name === s.soul)!;
        s.people.splice(s.people.indexOf(p), 1);
        tell(s, ctx, 'gone', 20, { who: p.name, nods: s.memory.nods });
        ctx.crack();
        return true;
      },
    },
    ...bucketDeeds(() => PLACE_SAY),
    ...benchDeeds,
    ...coatDeeds,
    ...pleaDeeds,
    ...earDeeds,
    ...betweenDeeds,
    ...dayDeeds,
    ...buttonDeeds,
  },

  waits,
  memories: {
    along: daysAlong,
    offer: (s) => [
      ...s.people.filter((p) => grown(s, p) && !(p.trait === 'goat' && elsewhere(s, p))).sort((a, b) => crafts(b.knows).length - crafts(a.knows).length || a.id - b.id).map((p): Keepsake => ({
        kind: 'person', key: String(p.id), say: p.name, parting: PARTING[p.trait], data: { name: p.name, trait: p.trait, knows: p.knows },
        more: p.trait === 'goat' ? 'Is a goat. It has views.' : `${p.name} ${TRAIT_SAY[p.trait]}${p.knows ? `, and knows ${crafts(p.knows).map((c) => CRAFT_SAY[c]).join(', and ')}` : ''}.${p.name === s.soul ? ' Remembers you.' : ''}`,
      })),
      ...s.customs.map((key): Keepsake => ({ kind: 'law', key, say: CUSTOM_SAY[key], more: 'They do it, and nobody knows why.', data: key })),
    ],
    take(s, { kind, data }, ctx) {
      if (isDays(data)) return takeDays(s, data);
      if (kind === 'law') {
        s.customs.push(data as Custom);
        if (data === 'reckoning') ctx.first('sense', 'left');
        ctx.first('rule', data as Custom);
        return tell(s, ctx, 'keptlaw', 9, { what: CUSTOM_SAY[data as Custom] });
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
      tell(s, ctx, trait === 'goat' ? 'keptgoat' : 'kept', 10, { who: p.name });
    },
  },

  takes: {
    // Seen elsewhere, and from that moment not here.
    goat(s) {
      const p = s.people.find((x) => x.trait === 'goat');
      if (p) leaves(s, p);
    },
    boots: (s, _, ctx) => tell(s, ctx, 'boots', 15),
  },

  sends: { tallow: { what: 'chandlery', say: 'It is made at the Chandlery, by whoever stands there.', less: [{ key: 'put', args: { who: '@from-chandlery', to: 'field' } }] } },

  gives: {
    asking: (s) => asking(s) || wonders(s),
    offered: (s) => isFresh(s, true),
    telling: (s) => (s.ears?.who ?? 0) !== 0,
    priced: (s) => [...(hangs(s) ? [wearing(s)] : []), ...atDoors(s).map(priceOf)],
    owed: (s) => putBy(s) + setBy(s) + setAside(s),
    people: (s) => s.people.filter((p) => p.trait !== 'goat').map((p) => ({ id: p.id, name: p.name, trait: p.trait, at: p.at })),
    deaths: (s) => s.deaths,
    winter: (s) => season(s.day) === 3,
  },

  tasks,

  chosen: (s) => [...livedBy(s), ...heldBy(s)],

  fares: {
    by: 'who was at work, what was in store and what they knew',
    parts,
    lacks,
    eases: (s, at, ctx) => eases(s, at, ctx.world('light', 700), Math.floor(ctx.world('cold', 0) / 60), ctx.ennui),
    moves: Object.fromEntries(PLACES.filter((x) => x !== 'edge').map((x) => [x, { take: `people out of ${PLACE_SAY[x]}`, put: 'people there', is: (less: string) => less.startsWith('p') }])),
    dear: [{ part: 'people' }, { tale: 'born' }, { tale: 'strayed', bad: true }, { tale: 'starved', bad: true }, { tale: 'fasted-habit', bad: true }, { tale: 'fasted', bad: true }, { tale: 'taken', bad: true }, { part: 'known' }, { part: 'places' }],
    mended,
    counted: { people: { each: HEAD, many: 'people', wanes: (s) => wanes(s) !== undefined || (s.plight !== null && !s.plight.done && isFewer(s)) } },
    words: {
      people: ['more people', 'fewer people'], up: ['more of them at work', 'fewer of them at work'],
      grain: ['grain for more of them', 'grain for fewer of them'], wood: ['wood for more of them', 'wood for fewer of them'],
      places: ['more places in use', 'more places standing empty'], known: ['more that they knew', 'less that they knew'],
    },
    say: (mean) => (mean < 250 ? 'Not much of a village yet, or not much of one any more.' : mean < 400 ? 'Some people, making do.' : mean < 600 ? 'A village, with some idea of what it was doing.'
      : mean < FULL_VILLAGE ? 'A proper village, with something still missing.' : 'A full village, with something put by for the winter.'),
  },

  tales: told({ ...benchTales, ...buttonTales, ...betweenTales, ...coatTales, ...earTales, ...pleaTales, ...bucketTales, ...dayTales, ...cradleTales, ...fallowTales, ...hungerTales, ...lendTales, ...lifeTales, ...plightTales, ...sinceTales, ...vowTales, ...tales(WAS) }),
};
