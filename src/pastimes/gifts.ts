import type { Ctx, TaleData } from '../core/types.ts';

/**
 * What pastimes give each other through `ctx.world`, by name. A pastime that gives something adds it here, so the next
 * one can be written against it before the two ever meet.
 */
export interface Gifts {
  /** How often each night that somebody asks for has been had, by `pastime.key` of it. */
  had: Readonly<Record<string, number>>;
  /** What has been left by the door for such nights, each a word or two for habits: “chalk”, “egg”. */
  left: readonly string[];
  /** The night that somebody asks for, by the pastime it belongs to and its name there, with what it is about. */
  asked: { p: string; key: string; d: TaleData } | null;
  /** 0 … 1000: how much light there is to live by. */
  light: number;
  /** 0 … 900: how deep the winter is. */
  cold: number;
  /** 0 … 1050: how much tallow lies in the dish of pastime 1. */
  wax: number;
  /** Whether there is something there that takes a great deal of ennui and has had no answer yet, for a while: nobody else asks for such a thing meanwhile. */
  ending: boolean;
  /** Whether there is something there to part with, and has been for some minutes only. */
  opened: boolean;
  /** How much ennui is put by there. No habit spends it on anything else. */
  kept: number;
  /** How much no habit may use whatever it is for, since the player has said so or is learning this life by heart. No place gives it: it is asked of the life itself. */
  reserved: number;
  /** Everyone alive in pastime 2: a name, a trait and a place, all from its `rules.ts`. */
  people: readonly { id: number; name: string; trait: string; at: string }[];
  /** How many have died there, ever. */
  deaths: number;
  /** Whether it is winter there. */
  winter: boolean;
  /** Whether somebody there waits for an answer of the player’s that takes ennui, or something that takes a great deal has had no answer yet: nobody else asks for such a thing meanwhile. */
  asking: boolean;
  /** Whether something else there that takes some was shown only just now. What takes any comes one after the other. */
  offered: boolean;
  /** How much ennui is put by there. No habit spends it on anything else. */
  owed: number;
  /** What each large thing takes that can be had there just now, and that nobody can put by for. */
  priced: readonly number[];
  /** The same of pastime 1. */
  boxed: readonly number[];
  /** Whether somebody in pastime 2 has a long story for whoever is short of something, or has just told it. */
  telling: boolean;
  /** What pastime 3 is asked for most just now: a quality from its `goods.ts`. */
  wanted: string;
  /** Whether somebody there cannot sleep. */
  wakeful: boolean;
  /** How much ennui is put by there for something that the player has said they will do. No habit spends it on anything else. */
  saving: number;
  /** 0 … 1000: how well the road there speaks of whoever keeps the table. */
  word: number;
  /** Whether the goat is there, and so nowhere else. */
  goat: boolean;
  /** 0 … 1000: how much of the shore of pastime 4 is dry ground that the sea leaves alone. */
  ground: number;
  /** The id of whoever has moved there from pastime 2, and so is nowhere else, or 0. */
  settler: number;
  /** 0 … 1000: how badly those who come for the candle in pastime 5 are kept out, and how much they have taken. */
  pressure: number;
  /** 0 … 1000: how many of those who live by the laws of pastime 6 get what they want without anybody being the worse for it. */
  order: number;
  /** Whether somebody there has asked for something that takes a great deal and has had no answer yet: nobody else asks for such a thing meanwhile. */
  wondering: boolean;
  /** How much ennui is put by there. No habit spends it on anything else. */
  pledged: number;
  /** The same two of pastime 7. */
  carving: boolean;
  chalked: number;
  /** The same two of pastime 4, and of pastime 5. */
  drying: boolean;
  ebbed: number;
  laying: boolean;
  served: number;
  /** Whether the cat has been let out, in this life or in one before. */
  loose: boolean;
  /** Until when nothing new is in the way of what somebody wants, since there has been too much of it. No place gives it: it is asked of the life itself. */
  stale: number;
  /** The dead language of pastime 7 in this life: which sign is which word, and the slips the player has hung under them. */
  tongue: { signs: Readonly<Record<string, string>>; gloss: Readonly<Record<string, string>> };
}

/** What takes a great deal of ennui in each pastime and has had no answer yet, for a while or until it is over, and in the same order what is put by there. */
const OPEN = ['asking', 'ending', 'wakeful', 'wondering', 'carving', 'drying', 'laying'] as const;
const PUT_BY = ['owed', 'kept', 'saving', 'pledged', 'chalked', 'ebbed', 'served'] as const;
/** So many such things somebody can save for before nobody asks for another, a word that they have given among them: with one there would be nothing to choose. */
const TWO = 2;
/** Whether they save for as many as that, and are asked for no other however long they take. `mine` is what this pastime gives itself, and `own` whether something is put by there as well. */
export const savesForTwo = (ctx: Pick<Ctx, 'world'>, mine: (typeof PUT_BY)[number], own = false): boolean => PUT_BY.filter((x) => x !== mine && ctx.world(x, 0) > 0).length + Number(own) >= TWO;
/** Whether another pastime asks for something that takes a great deal, and has had no answer. */
export const busyElsewhere = (ctx: Pick<Ctx, 'world'>, mine: (typeof OPEN)[number]): boolean => OPEN.some((x) => x !== mine && ctx.world(x, false));
/** How much ennui is put by in other pastimes. No habit spends it: see `keptElsewhere`. */
export const putByElsewhere = (ctx: Pick<Ctx, 'world'>, mine?: (typeof PUT_BY)[number]): number => PUT_BY.reduce((n, x) => (x === mine ? n : n + ctx.world(x, 0)), 0);
/** All that a habit may not spend here, beside what is put by for something in this pastime itself. */
export const keptElsewhere = (ctx: Pick<Ctx, 'world'>, mine?: (typeof PUT_BY)[number]): number => putByElsewhere(ctx, mine) + ctx.world('reserved', 0);
/**
 * How much is missing for what somebody wants: for what they have put by for, or else for the nearest thing that can be had just now, once they have half of what that takes. The second is only so while somebody is `telling` them
 * something: it is what is new in a story, and with everything new it came to twice as much ennui in all from what is new.
 */
export function lacking(ctx: Pick<Ctx, 'world'>, ennui: number, telling = ctx.world('telling', false)): number {
  const put = putByElsewhere(ctx);
  if (put > ennui) return put - ennui;
  if (!telling) return 0;
  const near = [...ctx.world<readonly number[]>('priced', []), ...ctx.world<readonly number[]>('boxed', [])].filter((n) => n > ennui && n <= 2 * ennui);
  return near.length > 0 ? Math.min(...near) - ennui : 0;
}
