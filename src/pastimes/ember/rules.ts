import type { Ctx, DeedSpec, Pastime, TaleData, Value } from '../../core/types.ts';
import { attend, hears } from '../tongue.ts';
import { type Box, boxDeeds, boxTales, burning, isUnpacked, justOpened, keeps, noBox, standsStill, strays, thinksOfIt } from './box.ts';
import { AHEAD, asks, COMPANY, company, type End, endDeeds, endTales, kept, lateEnd, noEnd, unusual, watching } from './end.ts';
import { CALLED, company as sits, evening, hallDeeds, hallSenses, hallSignals, hallTales, noHall, over, sitting, stirs, type Hall } from './hall.ts';
import { comes, guestDeeds, guestSignals, guestTales, noGuests, STEALS, type Guests } from './guests.ts';
import { disturbed, flame, freshly, goesOn, type Kind, leans, longest, oneOut, REACH, type Second, sets, smokes, startle, WAYS } from './kinds.ts';
import { idleDeeds, idleTales, type Idle, isIdle, sitsIdle } from './idle.ts';
import { answerable, delivers, letters, muffled, noPost, type Post, postDeeds, postSignals, postTales, pushes, sealed, sent, stamped, takeLetters, waitsHere } from './post.ts';
import { everyday, occasion } from './tales.ts';
import { tasks } from './tasks.ts';
import { byThis, nothingSaid, type Said, tell, told } from './tongue.ts';
import { believed, brings, eats, isAsked, minds, noWhys, whyDeeds, whyTales, wonders, wondersHere, type Whys } from './whys.ts';
import { speaks, workTales } from './works.ts';

/** Amounts run from 0 to 1000. A beat is two seconds, or ten once folded and with nobody looking. */
export interface Ember {
  lit: boolean;
  wax: number;
  wick: number;
  /** Beats the hand stays round the flame. */
  shield: number;
  /** How stale the air inside the hand is. */
  stale: number;
  /** Beats until the draught on its way arrives, or 0 for none. */
  coming: number;
  force: number;
  /** Beats until the next draught sets out. */
  lull: number;
  /** The draught on its way is a slow one. */
  far: boolean;
  /** The season. Goes up and down; draughts come oftener in the cold. */
  cold: number;
  warming: boolean;
  /** Beats the flame has burnt without a break, or been out. */
  steady: number;
  looking: boolean;
  seen: number;
  /** Matches struck by hand. */
  struck: number;
  /** Beats for which somebody has borrowed the matches. Only ever so in a house next door, and so never in a save. */
  lent: number;
  kind: Kind;
  two: Second | null;
  /** How much of a thick candle is molten, as high up its wick. */
  pool: number;
  /** Its wick has gone under, and is slow to catch until it has burnt for a while. */
  wet: boolean;
  /** Beats for which nobody has done anything to one of beeswax, and for which it lies flat still. */
  calm: number;
  flat: number;
  end: End;
  guests: Guests;
  hall: Hall;
  /** What has been kept for long, and burnt. */
  box: Box;
  /** Whoever writes. */
  post: Post;
  /** How much has been said of what they put up on the wall. */
  works: number;
  said: Said;
  /** What there is on the wall for whoever has nothing to do, before anything else has been seen there. */
  idle: Idle | null;
  /** What those on the wall have asked, and believe. */
  whys: Whys;
  met: { draught: boolean; smoke: boolean; low: boolean; dark: boolean; shadow: boolean; people: boolean };
}

const LOW = 300;
/** Beats of a good light after which whoever waits on the wall sits down, and then lies down. */
const UNLOOKED = 80;
const SHORT = 300;
const TALLOW = 500;
const FULL = 1050;
const BRIM = 850;
const SMOTHERED = 12;
const HAND = 5;
/** Beats that somebody keeps the matches who has only come to borrow them. */
const LENT = 36;
/** Beats of a steady flame before the wall is worth a look, and beats of looking before it looks back. */
const STEADY = 12;
/** The same for whoever has something else to look at there. It knocks no later for that. */
const BUSY = 34;
/** Beats of a steady flame, the shadow left alone, before it does something about that. */
const UNSEEN = 40;
/** The same for whoever has looked at it before. */
const AGAIN = 30;
export const WATCHED = 16;
/** What whoever knows the wall has seen of it before they look. */
const KNOWN = 11;
/** From this cold on a draught is long on its way, longer than a hand lasts. Once it warms, there is no warning to speak of. */
const SLOW = 120;
const SEASON = 900;

function out(s: Ember, ctx: Ctx, how: string, about?: string, so: TaleData | undefined = occasion(s, ctx)) {
  s.lit = false;
  s.steady = 0;
  s.shield = 0;
  s.stale = 0;
  if (s.two) s.two.lit = false;
  s.guests.flare = 0;
  s.pool = s.calm = s.flat = 0;
  if (how === 'sunk') s.wet = true;
  s.met.dark = true;
  ctx.first('failure', how);
  if (s.looking) {
    s.looking = false;
    ctx.tell('unseen', 6, {}, about);
  }
  tell(s, ctx, how, 10, about, so);
  if (s.hall.play) over(s, ctx, 'dark');
  ctx.first('sense', 'lit');
  ctx.signal('dark');
}

const handsFree = (s: Ember, ctx: Ctx) => !s.looking || ctx.habit !== 0;

function wind(s: Ember, ctx: Ctx) {
  if (s.coming > 0) {
    s.coming -= 1;
    if (s.coming === 1 && s.far) ctx.signal('door');
    if (s.coming > 0 || !s.lit) return;
    if (s.shield > 0 || s.guests.dim > 0) {
      if (s.force === 3 && ctx.first('rule', 'held')) ctx.tell('held', 4);
      return;
    }
    if (leans(s, ctx)) return stirs(s, ctx, 'bow');
    const survives = s.force === 1 ? flame(s) >= 400 : s.force === 2 && flame(s) >= 700;
    if (survives) {
      tell(s, ctx, 'weathered', 3, 'draught');
      stirs(s, ctx, 'bow');
    }
    else out(s, ctx, 'blown', 'draught');
    return;
  }
  s.lull -= 1;
  if (s.lull > 0) return;
  const cast = ctx.roll(1, 10);
  setsOut(s, ctx, cast < 4 ? 1 : cast < 8 ? 2 : 3);
}

/** A draught is on its way, and there is time to do something about it. */
function setsOut(s: Ember, ctx: Ctx, force: number) {
  s.force = force;
  // The seasons are felt only once nobody sits beside it any more.
  const far = ctx.folded && s.cold >= SLOW;
  if (far !== s.far) ctx.tell(far ? 'slow' : 'sudden', 7);
  s.far = far;
  if (far) s.force = Math.min(3, s.force + 1);
  s.lull = 6 + ctx.roll(2, 6) - Math.floor((s.cold * 4) / 1000);
  if (sent(s, 'mirror')) s.lull -= Math.floor(s.lull / 3);
  const { guests } = s;
  if (guests.ajar) {
    guests.ajar = false;
    s.force = Math.min(3, s.force + 1);
    if (s.lit && hears(ctx)) tell(s, ctx, 'ajar', 3);
  }
  // What is under the door lets no more than that in.
  if (sent(s, 'felt')) s.force = Math.min(2, s.force);
  if (guests.held > 0 && --s.force === 0) {
    s.force = 1;
    if (hears(ctx)) tell(s, ctx, 'barred', 2);
    return;
  }
  s.coming = far ? 7 : ctx.folded && s.warming ? 1 : 3;
  s.met.draught = true;
  ctx.first('sense', 'force');
  ctx.first('sense', 'flame');
  if (s.lit) ctx.signal('draught');
}

/** They mean well. */
function pour(s: Ember, n: number, ctx: Ctx) {
  const before = s.wax;
  s.wax += n;
  sets(s, n);
  // While somebody holds up their hands before it nobody lets it run over.
  if (s.hall.play?.hand) s.wax = Math.min(FULL, s.wax);
  if (before < BRIM && s.wax >= BRIM) {
    tell(s, ctx, 'brim', 5);
    ctx.signal('brim');
  }
  if (s.wax <= FULL || eats(s, ctx)) return;
  s.wax = 700;
  if (s.lit) out(s, ctx, 'drowned', 'brim');
}

function blowOut(s: Ember, ctx: Ctx) {
  if (s.lit) out(s, ctx, 'visited');
}

function season(s: Ember, ctx: Ctx) {
  if (s.box.still > 0 && standsStill(s, ctx)) return;
  s.cold += s.warming ? -1 : 1;
  if (s.cold >= SEASON) {
    s.warming = true;
    ctx.tell('winter', 7);
  } else if (s.cold <= 0) {
    s.warming = false;
    ctx.tell('thaw', 5);
  }
}

/** By so little tallow the flame begins to shrink. */
const DIM = 150;
/** Whoever holds up their hands cannot feed it, and what habits do about it stands on their cards. So once they have been called, those who look on see to it: nothing ends over a dish. */
function lentTallow(s: Ember, ctx: Ctx) {
  const { play } = s.hall;
  if (!play?.hand) return;
  s.wax += TALLOW;
  sets(s, TALLOW);
  tell(s, ctx, 'lent-tallow', 4, undefined, play.what === '' ? {} : { what: CALLED[play.what] });
}

function burn(s: Ember, ctx: Ctx) {
  const { wax, wick } = s;
  // Looked up once: what is found by a name takes as long as all the rest of a beat.
  const way = WAYS[s.kind];
  const long = longest(s) >= way.long;
  // Salted, it takes something only in every other beat.
  if (!sent(s, 'salt') || s.steady % 2 === 0) {
    s.wax -= wick >= way.long ? way.greedy : way.eats;
    if (s.two?.lit) s.wax -= s.two.wick >= way.long ? way.greedy : way.eats;
  }
  if (s.guests.who === 'thief' && s.wax > 100) s.wax -= STEALS;
  s.wick = Math.min(1000, s.wick + way.grows);
  s.steady += 1;
  if (s.wax < DIM) lentTallow(s, ctx);
  if (s.wax <= 0 && !brings(s, ctx)) {
    s.wax = 0;
    out(s, ctx, 'starved', 'low');
    return;
  }
  if (wax >= LOW && s.wax < LOW) {
    s.met.low = true;
    ctx.first('sense', 'wax');
    ctx.signal('low');
  } else if (wax >= 120 && s.wax < 120) ctx.signal('low');
  const sunk = goesOn(s, ctx, wick);
  if (sunk) return out(s, ctx, sunk, 'smoke');
  if (longest(s) >= way.long && (!long || s.steady % 12 === 0)) {
    s.met.smoke = true;
    ctx.first('sense', 'wick');
    ctx.signal('smoke');
  }
  if (s.shield > 0) {
    s.shield -= 1;
    // Air that is stale already has been met.
    if (s.stale === 0) ctx.first('sense', 'stale');
    s.stale += s.two?.lit ? 2 : 1;
    if (s.stale >= SMOTHERED) {
      if (s.two?.lit) oneOut(s, ctx, ctx.roll(4, 2) === 0, 'choked', 'draught');
      else out(s, ctx, 'smothered', 'draught');
    }
  } else if (s.stale > 0) s.stale -= 1;
}

function wall(s: Ember, ctx: Ctx) {
  // Whoever has seen it all, or sits in the dark without looking, has nothing to see. Of whoever does not look, once there is a shadow, all that follows goes by how long it has burnt, and most beats are none of those.
  if (!s.looking && (!s.lit || (s.met.shadow && (s.seen >= WATCHED || (s.steady !== STEADY && s.steady !== UNSEEN && s.steady !== AGAIN && s.steady % UNLOOKED !== 0))))) return;
  if (sitsIdle(s, ctx)) {
    s.met.shadow = true;
    ctx.first('rule', 'knocking');
    ctx.tell('knocking', 8);
  }
  if (!s.met.shadow && s.lit && s.steady >= (s.idle ? BUSY : STEADY) && s.met.draught && s.met.smoke) {
    s.met.shadow = true;
    ctx.tell('shadow', 9);
  }
  // Whoever lost sight of it is told that it is still there.
  if (s.seen > 0 && s.seen < WATCHED && !s.looking && s.lit && s.steady === STEADY && ctx.first('rule', 'moved')) ctx.tell('moved', 8);
  // Whoever does not look, although the light is good for it, hears of it.
  if (s.met.shadow && s.seen < WATCHED && !s.looking && s.lit && s.steady === (s.seen === 0 ? UNSEEN : AGAIN)) {
    // Nobody knocks again who has not knocked.
    if (ctx.again === 0 && ctx.first('rule', 'knocking')) ctx.tell('knocking', 8);
    else if (s.seen > 0 && ctx.first('rule', 'knockagain')) ctx.tell('knockagain', 8);
  }
  if (s.seen > 0 && s.seen < WATCHED && !s.looking && s.lit && s.steady % UNLOOKED === 0 && ctx.now - ctx.here <= UNLOOKED) {
    const kind = [ctx.again > 0 ? 'sat-again' : 'sat', 'lies'].find((x) => ctx.first('rule', x));
    if (kind) ctx.tell(kind, 8);
  }
  if (!s.looking) return;
  if (smokes(s)) {
    if (ctx.first('rule', 'smoked')) ctx.tell('smoked', 7);
    return;
  }
  s.seen += 1;
  if (s.seen === 2) ctx.tell('wall1', 5);
  if (s.seen === 5) ctx.tell('wall2', 6);
  if (s.seen === 10) {
    s.met.people = true;
    ctx.tell('wall3', 7);
  }
  if (s.seen === KNOWN + 2 && ctx.again > 0) ctx.tell('wall-again', 9);
  if (s.seen >= WATCHED) {
    s.looking = false;
    ctx.tell(ctx.again > 0 ? 'wall4-again' : 'wall4', ctx.again > 0 ? 9 : 20);
    ctx.crack();
  }
}

/** A habit that has just been written hears of what was so before it was there. Draughts and smoke come again by themselves within seconds. */
function waiting(s: Ember, ctx: Ctx) {
  if (!s.lit) ctx.signal('dark');
  else if (s.wax < LOW) ctx.signal('low');
  else if (s.wax >= BRIM) ctx.signal('brim');
  if (s.guests.who !== '') ctx.signal(s.guests.who);
  if (answerable(s)) ctx.signal('letter');
}

const tenths = (v: Value): string => { const n = Math.round(Number(v) / 100); return `${n} tenth${n === 1 ? '' : 's'}`; };
const TENTHS = [100, 200, 300, 400, 500, 600, 700, 800, 900];

/** A candle of which nothing has been seen yet, with every field that any has. All of them are to be of one shape, whether they are new or were saved: once there are more than four the engine looks up each field by its name, and the same night takes longer. Each field is written out: what is spread into it makes another shape. */
export const candle = (): Ember => ({
  lit: true, wax: 640, wick: 420, shield: 0, stale: 0, coming: 0, force: 1, lull: 4, far: false, cold: 0, warming: false,
  steady: 0, looking: false, seen: 0, struck: 0, lent: 0, kind: '', two: null, pool: 0, wet: false, calm: 0, flat: 0, end: noEnd(0), guests: noGuests(), hall: noHall(), box: noBox(), post: noPost(), works: 0, said: nothingSaid(), idle: null, whys: noWhys(),
  met: { draught: false, smoke: false, low: false, dark: false, shadow: false, people: false },
});

/**
 * These deeds need something of their own each, and hardly ever is any of it there. Most of them nobody can do yet, and a night asks for them many thousand times: like this it is one question for all, and `can` knows the rest.
 * Whoever answers a letter is asked by themselves: once it has been read it stays so for good, and all the others would be gone through each time.
 */
function askedOnce(deeds: Readonly<Record<string, DeedSpec<Ember>>>): Record<string, DeedSpec<Ember>> {
  const needs = (s: Ember): boolean => isUnpacked(s) || sealed(s) || isIdle(s) || isAsked(s);
  return Object.fromEntries(Object.entries(deeds).map(([key, deed]) => [key, key === 'write' ? deed : { ...deed, needs }]));
}

export const ember: Pastime<Ember> = {
  id: 'ember',
  no: 1,
  v: 11,
  migrations: {
    1: (old) => ({ ...(old as Ember), far: false }),
    2: (old) => ({ ...(old as Ember), struck: 3 }),
    3: (old, life) => {
      const s = old as Ember;
      return { ...s, ...freshly(''), end: lateEnd(life.now), met: { ...s.met, people: s.seen >= 10 } };
    },
    4: (old, life) => {
      const s = old as Ember;
      // Whoever has been here before was sooner about it, and is so by having begun further on.
      const end = life.finished.ember && s.kind === '' ? { ...s.end, sat: s.end.sat + AHEAD } : s.end;
      return { ...s, end, guests: noGuests(), works: 0, said: nothingSaid() };
    },
    5: (old) => ({ ...(old as Ember), hall: noHall() }),
    6: (old) => ({ ...(old as Ember), hall: { ...noHall(), ...(old as Ember).hall } }),
    7: (old) => ({ ...(old as Ember), box: noBox() }),
    8: (old) => ({ ...(old as Ember), post: noPost() }),
    // Each save had its own order of them.
    9: (old) => ({ ...candle(), ...(old as Ember) }),
    10: (old) => ({ ...candle(), ...(old as Ember) }),
  },
  name: 'Ember',

  begin: (ctx) => (ctx.tell(ctx.again > 0 ? 'begin-again' : 'begin', ctx.again > 0 ? 9 : 2), {
    ...candle(), lit: ctx.again === 0, seen: ctx.again > 0 ? KNOWN : 0, struck: ctx.again > 0 ? 3 : 0, end: noEnd(ctx.again > 0 ? AHEAD : 0),
    // Whoever has done this before knows what everything is for.
    met: { draught: ctx.again > 0, smoke: ctx.again > 0, low: ctx.again > 0, dark: ctx.again > 0, shadow: ctx.again > 0, people: ctx.again > 0 },
  }),

  beats: { looked: 2, folded: 10 },
  beat(s, ctx) {
    const { now, folded } = ctx;
    const gone = now - ctx.here;
    const pace = folded && !ctx.looked ? 10 : 2;
    // Nobody writes one while nobody is there, and asking takes time.
    if (gone < 3600 && ctx.written >= Math.max(0, now - pace)) waiting(s, ctx);
    const there = gone <= COMPANY;
    if (there || s.said.company % 2 === 0) attend(s.said, ctx, pace);
    if (there) {
      company(s, ctx, pace);
      sits(s, ctx);
      thinksOfIt(s, ctx);
      delivers(s, ctx, pace);
      wonders(s, ctx);
    } else if (s.hall.open) evening(s, ctx);
    if (s.whys.moves > 0) s.whys.moves -= 1;
    if (watching(s, ctx) || (s.hall.theirs !== null && sitting(s, ctx))) return pace;
    // It gets winter no sooner for being looked at.
    if (pace === 10 || !folded || now % 10 < 2) season(s, ctx);
    wind(s, ctx);
    if (s.lent && --s.lent === 0 && !s.lit) ctx.signal('dark');
    const how = comes(s, ctx);
    if (how) out(s, ctx, how, 'moth');
    if (s.lit) burn(s, ctx);
    else {
      s.steady += 1;
      if (s.steady === 5) tell(s, ctx, 'night', 6, undefined, occasion(s, ctx));
      // The dark that a later life begins in is nobody's fault, and has to be heard of as well.
      if (s.steady % 20 === 0 || (ctx.again > 0 && ctx.now < 8 && s.steady === 2)) ctx.signal('dark');
    }
    wall(s, ctx);
    if (there) speaks(s, ctx);
    return pace;
  },

  visits: {
    gale: { say: 'a gale', can: (s) => s.lit && s.coming === 0, come: (s, ctx) => setsOut(s, ctx, 3) },
    blow: { say: 'somebody who blows the candle out', can: (s) => s.lit, come: (s, ctx) => blowOut(s, ctx) },
    tallow: { say: 'somebody who means well, with tallow', can: (s) => s.lit, come: (s, ctx) => pour(s, 400, ctx) },
    matches: { say: 'somebody who borrows the matches', can: (s) => !s.lent, come: (s) => { s.lent = LENT; } },
  },

  takes: {
    boots: (s, _, ctx) => ctx.tell(s.lit ? 'boots' : 'boots-dark', 15),
    tallow: (s, n, ctx) => { if (!strays(s, ctx, 'lost-tallow') && !muffled(s)) pour(s, n, ctx); },
    blow: (s, _, ctx) => { if (!strays(s, ctx, 'lost-breath')) blowOut(s, ctx); },
  },

  signals: {
    brim: { say: 'the dish is brimming', shows: ['drowned'] },
    draught: { say: 'a draught is coming', shows: ['blown'] },
    door: { say: 'a slow draught is at the door', shows: ['blown'] },
    smoke: { say: 'the wick smokes' },
    low: { say: 'the tallow runs low', shows: ['starved'] },
    dark: { say: 'it is dark' },
    half: { say: 'one of the two wicks is out' },
    ...guestSignals,
    ...hallSignals,
    ...postSignals,
  },

  senses: {
    force: {
      say: 'the draught', means: 'How strong the draught is that is on its way, or else the last one that was.', read: (s) => s.force, steps: [1, 2, 3],
      show: (v) => ['', 'a sigh', 'a gust', 'a gale'][Number(v)] ?? '',
    },
    air: {
      say: 'the air', means: 'It moves from the moment at which a draught sets out until it is here.', read: (s) => (s.coming > 0 ? 'moving' : 'still'),
      options: () => [{ value: 'still', say: 'still' }, { value: 'moving', say: 'moving' }],
    },
    flame: { say: 'the flame', read: flame, steps: TENTHS.slice(3), show: tenths },
    wax: { say: 'the tallow', read: (s) => s.wax, steps: TENTHS, show: tenths },
    wick: { say: 'the wick', read: longest, steps: TENTHS, show: tenths },
    stale: {
      say: 'the air in your hand', means: 'How many breaths there has been a hand round it, less those since it is gone. A breath is two seconds, and later on, when you do not look, ten.', read: (s) => s.stale, steps: [2, 4, 6, 8, 10],
      show: (v) => `${v} breaths old`,
    },
    // Nobody meets it: it is there to be drawn.
    hand: { say: 'the hand', read: (s) => (s.shield > 0 ? 'up' : 'down') },
    lent: { say: 'the box of matches', read: (s) => (s.lent ? 'lent' : 'here') },
    ...hallSenses,
    pool: { say: 'what has melted', means: 'How far up the wick of a thick candle it has melted. Of any other candle it is always none.', read: (s) => s.pool, steps: TENTHS, show: tenths },
    calm: { say: 'the time nobody has touched it', means: 'Breaths for which nobody has fed or cut it or put a hand round it, neither you nor a habit: each time half of them are gone. Only beeswax counts them. A breath is two seconds, and later on, when you do not look, ten.', read: (s) => s.calm, steps: [10, 20, 30, 40, 50], show: (v) => `${v} breaths` },
    lit: {
      say: 'the candle', read: (s) => (s.lit ? 'lit' : 'out'),
      options: () => [{ value: 'lit', say: 'lit' }, { value: 'out', say: 'out' }],
    },
  },

  deeds: {
    shield: {
      say: 'cup a hand round it', answers: 'draught', about: ['lit', 'force', 'stale'],
      can: (s, _, ctx) => s.lit && s.met.draught && s.shield === 0 && s.guests.busy === 0 && handsFree(s, ctx),
      because: (s) => (!s.lit ? 'there was no flame to put a hand round' : s.shield > 0 ? 'your hand was round it already' : s.guests.busy > 0 ? 'your hand was at the door, with a moth in it' : 'nothing had begun to blow yet'),
      act: (s, _, ctx) => {
        byThis(s, ctx);
        s.shield = HAND;
        minds(s, ctx, 'shield');
        startle(s, ctx);
        stirs(s, ctx, 'hand');
        return true;
      },
    },
    trim: {
      say: 'trim the wick', answers: 'smoke', about: ['wick', 'flame'],
      can: (s, _, ctx) => s.met.smoke && handsFree(s, ctx),
      because: () => 'the wick had never been too long yet',
      act: (s, _, ctx) => {
        byThis(s, ctx);
        disturbed(s);
        stirs(s, ctx, 'jump');
        minds(s, ctx, 'trim');
        // Whoever cuts one of two cuts the other as well.
        if (s.two?.lit && Math.min(s.wick, s.two.wick) < SHORT && longest(s) >= SHORT) {
          const first = s.wick < SHORT;
          s.wick = s.two.wick = 200;
          oneOut(s, ctx, first, 'clipped');
          return false;
        }
        const short = longest(s) < SHORT;
        s.wick = short ? 120 : 200;
        if (s.two) s.two.wick = s.wick;
        if (short && s.lit) out(s, ctx, 'snipped');
        else if (s.lit && s.pool > s.wick) return out(s, ctx, 'sunk'), false;
        return !short;
      },
    },
    feed: {
      say: 'feed it tallow', answers: 'low', about: ['wax'],
      can: (s, _, ctx) => s.met.low && handsFree(s, ctx),
      because: () => 'the tallow had never run low yet',
      act: (s, _, ctx) => {
        byThis(s, ctx);
        s.wax += TALLOW;
        sets(s, TALLOW);
        disturbed(s);
        minds(s, ctx, 'feed');
        if (s.wax <= FULL) return true;
        if (eats(s, ctx)) return false;
        s.wax = 700;
        if (s.lit) out(s, ctx, 'drowned');
        return false;
      },
    },
    light: {
      say: 'strike a match', answers: 'dark', about: ['lit', 'flame', 'stale'],
      can: (s, _, ctx) => !s.lit && !s.lent && handsFree(s, ctx),
      because: (s) => (s.lit ? 'it was burning already' : 'somebody had borrowed the matches'),
      act: (s, _, ctx) => {
        byThis(s, ctx);
        if (s.wax < 60) {
          s.met.low = true;
          ctx.first('sense', 'wax');
          tell(s, ctx, 'nothing', 5, 'dark');
          ctx.signal('low');
          return false;
        }
        s.lit = true;
        s.steady = 0;
        // The burnt end comes off with the first flame.
        s.wick = 160;
        minds(s, ctx, 'light');
        if (ctx.habit === 0 && ++s.struck === 3) ctx.tell('matches', 8);
        else tell(s, ctx, s.kind === 'thick' ? 'catches' : 'lit', 2, undefined, occasion(s, ctx));
        return true;
      },
    },
    kindle: {
      say: 'light one at the other', answers: 'half', about: ['wick', 'flame'], needs: unusual,
      can: (s, _, ctx) => s.lit && !!s.two && !s.two.lit && s.wick >= REACH && handsFree(s, ctx),
      because: (s) => (!s.two ? 'it had only one wick' : !s.lit ? 'neither of them was burning' : s.two.lit ? 'both of them were burning' : 'the one that burnt was too short to reach over'),
      act: (s, _, ctx) => {
        Object.assign(s.two!, { lit: true, wick: 160 });
        tell(s, ctx, 'kindled', 2);
        return true;
      },
    },
    look: {
      say: 'look at the wall', handOnly: true, light: true,
      can: (s, _, ctx) => s.lit && s.met.shadow && !s.looking && !ctx.folded,
      act: (s) => {
        s.looking = true;
        return true;
      },
    },
    back: {
      say: 'look back at the candle', handOnly: true, light: true, needs: unusual,
      can: (s) => s.looking,
      act: (s) => {
        s.looking = false;
        return true;
      },
    },
    ...guestDeeds(out),
    ...endDeeds,
    ...hallDeeds,
    ...askedOnce({ ...boxDeeds, ...postDeeds, ...idleDeeds, ...whyDeeds }),
  },

  /** What a night would have been with the candle there is now. */
  settled(then, now) {
    const whys = then.whys.n === now.whys.n ? then.whys : { ...now.whys };
    if (then.kind === now.kind && whys === then.whys && then.box.burnt.length === now.box.burnt.length) return undefined;
    if (then.kind === now.kind) return { ...then, whys, box: then.box.burnt.length === now.box.burnt.length ? then.box : { ...now.box } };
    const s = { ...then, ...freshly(now.kind), end: { ...now.end }, box: { ...now.box }, whys };
    if (s.two) s.two.lit = s.lit;
    return s;
  },

  gives: { light: flame, cold: (s) => s.cold, wax: (s) => s.wax, ending: (s) => asks(s) || pushes(s), opened: justOpened, boxed: (s) => (keeps(s).length > 0 ? [burning(s.box)] : []), kept: (s) => kept(s) + stamped(s) },

  waits: (s) => [...waitsHere(s), ...wondersHere(s)],
  chosen: believed,
  memories: { offer: () => [], along: letters, take: (s, { data }) => takeLetters(s, data) },

  tasks,

  fares: {
    parts: (s) => [{ key: 'light', n: flame(s) }],
    words: { light: ['more light', 'less light'] },
    by: 'the light',
    say: (mean) => (mean < 30 ? 'Dark, all of it.' : mean < 200 ? 'Dark, with exceptions.' : mean < 400 ? 'Light, more or less.' : 'Light, nearly all of it.'),
  },

  tales: told({
    boots: { say: [() => 'Five pairs of boots have stopped just where the light of the candle ends. There is somebody in them. The flame is standing very straight.'] },
    'boots-dark': { say: [() => 'Five pairs of boots have stopped in the dark, next to where the candle is. They seem to be waiting for somebody to light it.'] },
    begin: { say: [() => 'You have been alive for a very long time. Tonight you have a candle.'] },
    'begin-again': { say: [() => 'It is dark, and you have been alive for a very long time. There is a candle here somewhere. There always is.'] },
    'wall-again': { say: [() => 'The roofs again. They have been put up in another order, by somebody who had only heard about them.'] },
    'wall4-again': { say: [() => 'One of them is looking up already. They have the face of somebody who has been told to wait here.'] },
    ...everyday,
    ...guestTales,
    ...workTales,
    ...hallTales,
    ...boxTales,
    ...postTales,
    ...idleTales,
    ...whyTales,
    matches: { say: [() => 'That was the third match. You have begun to count them, which is how it starts.'] },
    held: { say: [() => 'That one would have had it. Your hand smells of burnt hair.'] },
    ...endTales,
    winter: { say: [() => 'The draughts come closer together now. Somewhere it has become winter.'] },
    slow: { say: [() => 'The draughts are slower now. You can hear them on the stairs, and your hand gets tired before they arrive.'] },
    sudden: { say: [() => 'The draughts have stopped using the stairs. They are simply here.'] },
    thaw: { say: [() => 'The draughts are getting lazy. Somewhere it must be spring.'] },
    shadow: { say: [() => 'There is a shadow on the wall that nothing in this room is casting.'] },
    moved: { say: [() => 'The light is back, and so is the shadow. It has moved a little while you were busy with the dark.'] },
    knocking: { say: [() => 'Something is knocking, very politely, from the other side of the wall. The wall is four feet of stone.'] },
    knockagain: { say: [() => 'The knocking again. It stops when you turn round, and starts when you see to the candle.'] },
    sat: { say: [() => 'Nobody is knocking any more. Somebody on the wall has sat down with their back to you, to wait.'] },
    'sat-again': { say: [() => 'Somebody on the wall has sat down to wait for you to look. They have been here before as well, and have brought something to sit on.'] },
    lies: { say: [() => 'Somebody on the wall has lain down. They have left room beside them, about the size of a hand.'] },
    unseen: { say: [() => 'You were looking at the wall. Nobody was looking after the candle.'] },
    smoked: { say: [() => 'The wall is gone behind the smoke. It was just getting interesting.'] },
    wall1: { say: [() => 'It has a roof. Shadows of nothing do not usually have a roof.'] },
    wall2: { say: [() => 'More roofs. When the flame leans, all of them lean, and a small shape runs to hold a door shut.'] },
    wall3: { say: [() => 'There are people. They are as tall as your thumbnail and they are getting ready for bed.'] },
    wall4: { say: [() => 'One of them has stopped. It shades its eyes, and looks up, straight into the light. Straight at you.'] },
  }),
};
