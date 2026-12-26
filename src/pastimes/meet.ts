import type { Args, Ctx, Tale } from '../core/types.ts';
// Their parts need the rules that they belong to, which begin here.
import './index.ts';
import { met as bazaar } from './bazaar/met.ts';
import { met as cipher } from './cipher/met.ts';
import { met as ember } from './ember/met.ts';
import { met as hamlet } from './hamlet/met.ts';
import { met as skirmish } from './skirmish/met.ts';
import { met as statute } from './statute/met.ts';
import { met as tide } from './tide/met.ts';
import { met as understudy } from './understudy/met.ts';

/** What a hand does about something, as deeds of the pastime one after the other, and what is pressed for it. */
export interface Doing {
  say: string;
  deeds: readonly { key: string; args?: Args }[];
}
/** What has come of it: a tale that says so, or a sentence, or both. Where something has come between it is what can be done about that (`does`), and which habit it was (`by`). */
export interface Came { well: boolean; tale?: Tale; say?: string; does?: Doing; by?: number }
/** Somebody or something in a pastime that has something at stake at this moment, for whoever has been given a life that somebody else has lived and knows nobody in it. */
export interface Meeting {
  /** How much that is: 3 where it is lost if nobody does anything, 2 where somebody waits for it, 1 for what there nearly always is, and 0 where there is nothing. */
  w: number;
  /** Whom it is about, by name: what is said after it is about them again where it can be. */
  who: readonly string[];
  /** In a sentence or two, in the voice of the place. */
  say: string;
  does: Doing;
  /** What is said as soon as it is done, where the place does not say enough by itself. */
  then?: string;
  /** What has come of it, once anything has, by what it is like now and what has been told since. Without it that is seen at once. */
  came?(s: unknown, told: readonly Tale[]): Came | undefined;
}

/** Where there are people comes first, and last where it takes the most to know what is going on. */
const MEETS: { readonly [id: string]: (s: never, ctx: Ctx) => readonly Meeting[] } = { hamlet, ember, statute, skirmish, bazaar, cipher, tide, understudy };
export const MET = Object.keys(MEETS);
/** Where nobody lacks anything it is worth seeing whose doing that is. */
const WELL: Meeting = { w: 0, who: [], say: 'Nothing is wrong here, for once. It is not you who sees to that, and it is not nobody either.', does: { say: 'Look on for a while', deeds: [] } };
/** Whom there is to meet in a pastime, the best first. There is always something. */
export const meetingsIn = (id: string, s: unknown, ctx: Ctx): readonly Meeting[] => (id in MEETS ? [...MEETS[id]!(s as never, ctx), WELL] : []);

/** What each page is about, in a sentence or two, for whoever turns to it for the first time in a life that somebody else has begun. */
export const ABOUT: Readonly<Record<string, string>> = {
  ember: 'This is the candle, and it was here first. It wants a hand round it, scissors, tallow and a match, and everything on the other pages is seen by its light.',
  hamlet: 'These are the shadows on a wall. Each of them lives for about ten minutes, and what you can do for them is to say who stands where.',
  bazaar: 'A table on a road, and no money. Whoever stops has one thing and wants another, and what you give them comes back as something else.',
  tide: 'A shore, seen from above. You dig in one place and heap it up in another, and the water makes of that what it likes, and so does everybody who would like to live there.',
  skirmish: 'Somebody is coming to put out the candle. You say beforehand who stands where and what they do, and after that you keep your hands off.',
  statute: 'They have asked for laws, and they keep them to the letter. So it all depends on what a word is taken to mean.',
  cipher: 'Whatever is said aloud in this yard happens. It has to be said in a language that nobody has explained to you.',
  understudy: 'Next door they have your candle and your cards. You change one of those so that it goes dark there, and they are not to find out why.',
};
