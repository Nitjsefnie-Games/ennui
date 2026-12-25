import type { Ctx, DeedSpec, TaleSpec } from '../../core/types.ts';
import { hears } from '../tongue.ts';
import type { Post } from './post.ts';
import type { Ember } from './rules.ts';

/**
 * What somebody has kept in a box for a few hundred years, and could burn. It takes ennui to part with it, more each time, and what goes with each is something that had always been so here. What comes of that is told
 * as it happens. It is there once in a life.
 */
export type Kept = 'map' | 'almanac' | 'letter';
export interface Box {
  /** Seconds of company when it was opened, or -1, and when something out of it was burnt last. */
  open: number;
  at: number;
  burnt: Kept[];
  /** Of those who come up here, whether the next one gets lost. */
  stray: boolean;
  /** Beats for which nobody knows what season comes next. */
  still: number;
  /** How many words of the letter have come back. */
  words: number;
}
export const noBox = (): Box => ({ open: -1, at: 0, burnt: [], stray: false, still: 0, words: 0 });

/** Seconds of company before it is thought of, and between two things out of it. */
const [FROM, REST] = [780, 1200];
const [FIRST, MORE] = [25, 10];
/** For so many seconds nobody asks for anything else that takes any. */
const NEW = 120;
/** Beats of a season, of ten seconds: a day and a night. */
const STILL = 8640;
/** What the letter says, a word on each moth. */
const LETTER = ['I', 'have', 'only', 'gone', 'to', 'get', 'matches'] as const;

/** How each of them comes. */
const WINGS: readonly ((word: string) => string)[] = [
  (x) => `A moth has come to the light, and there is writing on its wing. It says “${x}”. You know that hand. It is not yours.`,
  (x) => `The next moth. “${x}”, says the wing. The ink has not run in all that time.`,
  (x) => `There was a word on that one as well: “${x}”. You have begun to put them in a row.`,
  (x) => `“${x}”. It was on the left wing, and on the right one there was the rest of the g.`,
  (x) => `A small moth, with a small word: “${x}”. It has flown round the flame twice, as if there were more to it.`,
  (x) => `“${x}”, says the next one, and sits still for it to be read. There cannot be many more.`,
  (x) => `A large one, singed at the edge. “${x}”. After that there is a full stop, or a speck of soot.`,
];

export const burning = ({ burnt }: Box): number => FIRST + MORE * burnt.length;
/** What can be burnt just now. */
export const keeps = ({ box, said, post }: Ember): Kept[] => (box.open < 0 || (box.burnt.length > 0 && said.company - box.at < REST) ? NONE : left(box, post));
const ALL: readonly Kept[] = ['map', 'almanac', 'letter'];
const NONE: Kept[] = [];
/** Nobody burns the letter once there is another in the same hand, or once it has been read. */
const left = ({ burnt }: Box, { open, read }: Pick<Post, 'open' | 'read'>): Kept[] => ALL.filter((x) => !burnt.includes(x) && (x !== 'letter' || (open < 0 && !read)));
/** The letter has been burnt, and not every word of it has come back yet. */
export const isLost = ({ box }: Ember): boolean => box.burnt.includes('letter') && box.words < LETTER.length;
const has = ({ box }: Ember, what: Kept): boolean => box.burnt.includes(what);

/** One more beat with somebody there. */
export function thinksOfIt(s: Ember, ctx: Ctx): void {
  if (s.box.open >= 0 || !ctx.folded || !ctx.looked || !s.lit || s.said.company < FROM || !s.met.people || ctx.world('offered', false)) return;
  s.box.open = s.said.company;
  ctx.tell('box', 14, s.post.read ? { read: 1 } : {});
}
/** Whether it was thought of only just now, and nothing has come of it. */
export const justOpened = ({ box, said }: Ember): boolean => box.open >= 0 && box.burnt.length === 0 && said.company - box.open < NEW;
/** Whether whoever is on the way up here with something has lost it. Without the map it is every second one. */
export function strays(s: Ember, ctx: Ctx, kind: 'lost-tallow' | 'lost-breath'): boolean {
  if (!has(s, 'map')) return false;
  s.box.stray = !s.box.stray;
  if (s.box.stray && hears(ctx)) ctx.tell(kind, ctx.first('rule', kind) ? 12 : 1);
  return s.box.stray;
}
/** Whether the season stays what it is for one beat more. */
export function standsStill(s: Ember, ctx: Ctx): boolean {
  if (s.box.still === 0) return false;
  if (--s.box.still === 0) ctx.tell('new-almanac', 16);
  return true;
}
/** Whether the next to come to the light is a moth with a word on it. */
export const hasWords = (s: Ember, ctx: Ctx): boolean => has(s, 'letter') && s.box.words < LETTER.length && ctx.looked && hears(ctx);
export function brings(s: Ember, ctx: Ctx): void {
  // Each is told by itself: of several of a kind the later ones would be worth less, and be left out.
  ctx.tell(`word-${++s.box.words}`, 12);
  if (s.box.words === LETTER.length) ctx.tell('letter-read', 16, { all: `${LETTER.join(' ')}.` });
}

/** What each is, and what would be otherwise without it, for whoever is about to decide. */
export const IN_IT: Readonly<Record<Kept, { say: string; note(s: Ember): string }>> = {
  map: { say: 'a map', note: () => 'It shows the way up here. Without it every second one of those who come up to the candle would not find it: whoever brings tallow, and whoever comes to blow it out.' },
  almanac: { say: 'an almanac', note: (s) => `It says what comes after ${s.warming ? 'a winter' : 'a summer'}. Without it the draughts would stay as they are today for a day and a night, ${s.far ? 'slow, and heard at the door first' : 'quick, and here at once'}. After that somebody else would have to think of something.` },
  letter: { say: 'a letter that you have never opened', note: () => 'You would never know what it says. Paper like that brings moths, and for as long as there is any of it nobody else would come to the light while you look.' },
};

export const isUnpacked = (s: Ember): boolean => s.box.open >= 0 && left(s.box, s.post).length > 0;
export const boxDeeds: Readonly<Record<string, DeedSpec<Ember>>> = {
  burn: {
    say: 'burn {what}', handOnly: true, light: true, needs: isUnpacked,
    slots: [{ name: 'what', options: (s) => keeps(s).map((value) => ({ value, say: IN_IT[value].say })) }],
    costs: (s) => `${burning(s.box)} ennui`,
    can: (s, { what }, ctx) => ctx.ennui >= burning(s.box) && keeps(s).includes(what as Kept),
    because: (s) => `it takes ${burning(s.box)} ennui to part with it, and there was less than that`,
    comes: ({ what }) => (what === 'map' ? ['lost-tallow', 'lost-breath'] : what === 'almanac' ? ['new-almanac'] : ['letter-read']),
    act(s, { what }, ctx) {
      const it = what as Kept;
      ctx.spend(burning(s.box), `to part with ${IN_IT[it].say}`);
      s.box.burnt = [...s.box.burnt, it];
      s.box.at = s.said.company;
      if (it === 'almanac') s.box.still = STILL;
      ctx.first('rule', `burnt-${it}`);
      ctx.tell(`burnt-${it}`, 12);
      if (s.box.burnt.length === ALL.length) ctx.tell('box-empty', 9);
      else if (left(s.box, s.post).length === 0) ctx.tell('box-letter', 9, s.post.read ? { read: 1 } : {});
      return true;
    },
  },
};

export const boxTales: Readonly<Record<string, TaleSpec<Ember>>> = {
  box: { stays: (s) => keeps(s).length > 0, say: [(d) => `There is a box under your chair. You had taken it for a part of the chair. There are ${d.read ? 'two' : 'three'} things in it that you have kept for so long that nobody else can say what they are for, and next to it there is a flame.`] },
  'burnt-map': { say: [() => 'The map burns from the edges, as the world is said to have begun. The last thing to go is a small cross with “you” beside it, in your own hand.'] },
  'burnt-almanac': { say: [() => 'The almanac burns month by month. Nobody has told the draughts what comes next, and they have stopped where they were, like people in a corridor.'] },
  'burnt-letter': { say: [() => 'It burns quickly, for something that has waited so long. For a moment one could see that something was written on it, and then that something had been.'] },
  'box-empty': { say: [() => 'The box is empty. You have held it into the flame as well, for a moment, and then put it back under the chair. It turns out that it was a part of the chair.'] },
  // Where they have been read it may have been in another life, and then none lies in there.
  'box-letter': { say: [(d) => (d.read ? 'There is nothing left in the box that you would part with. It is back under your chair, and looks smaller.' : 'There is nothing left in the box but a letter, and that one stays. It has the box to itself now, and looks smaller.')] },
  'lost-tallow': { many: 'people with tallow who did not find the way', say: [() => 'Somebody has been going up and down the stairs with a spoonful of tallow, and has asked at every door. They have gone home, and it has not. It is on the stairs.'] },
  'lost-breath': { many: 'people who blew out some other candle', say: [() => 'Somebody has come all this way to blow out a candle, and has blown out a different one. There were words. It was not you who lives there, and that is all that anybody could agree on.'] },
  'new-almanac': { stays: () => true, say: [() => 'Those on the wall have written a new almanac, from memory. It has five seasons, and one of them is a Thursday. The draughts have read it, and go on.'] },
  ...Object.fromEntries(LETTER.map((word, i) => [`word-${i + 1}`, { say: [() => WINGS[i]!(word)] }])),
  'letter-read': { stays: (s) => s.box.words === LETTER.length, say: [(d) => `That was the last of them. You have put the words in a row, as they came: “${d.all}” There was no name under it. It has been some three hundred years, and you have always had matches here.`] },
};
