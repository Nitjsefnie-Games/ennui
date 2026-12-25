import type { Act, Check } from './fight.ts';

export const ACT_SAY: Record<Act, string> = {
  wait: 'wait', shove: 'shove', step: 'step forward', hold: 'hold on', throw: 'throw a shoe', lie: 'lie down', swap: 'change places',
  help: 'help somebody up', left: 'step to the left', right: 'step to the right', back: 'step back',
};
/** Completes “if …”. */
export const CHECK_SAY: Record<Check, string> = {
  always: 'anything at all happens', before: 'one of them is before you', first: 'it has only just begun', near: 'one of them is close ahead',
  beside: 'one of them is beside you', pushed: 'somebody has pushed you', down: 'one of your own is down', friend: 'one of your own is before you',
  large: 'a large one is before you', rung: 'the bell has rung',
};

/** The same, as theirs is read by one of yours. */
export const THEY_ASK: Record<Check, string> = {
  always: 'anything at all happens', before: 'one of you is in the way', first: 'it has only just begun', near: 'one of you is close ahead',
  beside: 'one of you is beside it', pushed: 'it has been pushed', down: 'one of theirs is down', friend: 'one of theirs is in the way',
  large: 'somebody large is in the way', rung: 'the bell has rung',
};

/** The same again, short enough for a choice in the editor. */
export const CHECK_SHORT: Record<Check, string> = {
  always: 'anything happens', before: 'one of them is before', first: 'it has just begun', near: 'one of them is close', beside: 'one of them is beside',
  pushed: 'somebody pushed', down: 'one of yours is down', friend: 'one of yours is before', large: 'a large one is before', rung: 'the bell has rung',
};

export const BANNERS = ['onion', 'boot', 'ladle', 'goose', 'pillow', 'match', 'both', 'spectacles', 'light'] as const;
export type Banner = (typeof BANNERS)[number];
/** Whether these are put together out of the bands that are known, and only for whoever is there to see it. */
export const isMade = (b: Banner): boolean => b === 'both' || b === 'spectacles';
/** Whether it is one of the bands that have a way of their own, and no guest from another life, nor put together, nor the other light. */
export const isBand = (b: Banner): boolean => b !== 'light' && b !== 'match' && !isMade(b);
export const BANNER_SAY: Record<Banner, string> = {
  onion: 'an onion', boot: 'a boot', ladle: 'a ladle', goose: 'a goose', pillow: 'a pillow', match: 'a match', both: 'two banners', spectacles: 'a pair of spectacles', light: 'no banner at all',
};

export const THINGS = ['shoes', 'soup', 'door', 'goat'] as const;
export type Thing = (typeof THINGS)[number];
export const THING_SAY: Record<Thing, string> = { shoes: 'the left shoes', soup: 'the soup', door: 'the door', goat: 'the goat' };

/** What each temper does to an order. */
export const BENT_SAY: Record<string, string> = {
  looks: 'looks up', thrifty: 'throws nothing away', counts: 'counts everything', afraid: 'is afraid of the dark', hungry: 'is always hungry',
  gentle: 'is gentle with things', sings: 'sings', why: 'asks why', tells: 'cannot keep a secret', restless: 'cannot sit still',
  stubborn: 'will not be told twice', goat: 'is a goat', stranger: 'does not say where it is from',
  guest: 'has a card of its own', aunt: 'has never been told anything',
};
export const NAMES = ['Oda', 'Bram', 'Wen', 'Tilda', 'Osk', 'Mirre', 'Jory', 'Pell', 'Ibb', 'Dov', 'Hesper', 'Rook', 'Vesna', 'Yarrow'] as const;
/** Where somebody comes from, by the place they started in. */
export const SIDES = ['on the far left', 'on the left', 'in the middle', 'on the right', 'on the far right'] as const;
/** What somebody did, when it was not what the card says. */
export const DID: Record<Act, string> = {
  wait: 'waited', shove: 'shoved', step: 'walked on', hold: 'held on', throw: 'threw a shoe', lie: 'lay down', swap: 'said excuse me and changed places',
  help: 'helped somebody up', left: 'stepped to the left', right: 'stepped to the right', back: 'stepped back',
};
