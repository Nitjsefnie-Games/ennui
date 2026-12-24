import { OWN } from '../core/habits.ts';
import { isDone } from '../core/lives.ts';
import { mix } from '../core/rand.ts';
import type { Ctx, DoCard, Habit, HabitDraft, Life, Pastime, Room, SenseSpec, SignalSpec, Tick } from '../core/types.ts';

/** Buttons of the player's own. What one is for is only what habits do when it is pressed. */
export interface Own {
  buttons: Partial<Record<Which, Button>>;
  /** How many presses at one moment were made by habits that a press had called. */
  chain: { at: Tick; n: number };
  /** What has nothing to do any more, as in `Button.was`, how far it has gone, and what it has been told is in `kept`. */
  bored: { what: string; mood: Mood } | null;
  kept: string[];
  /** Seconds of company until the next step, once there is something with nothing to do. */
  wait: number;
  /** Up to when that has been counted. */
  at: Tick;
  /** When a hand last did something in each pastime. */
  hands: Record<string, Tick>;
  /** Whether a button can stay down: only a page knows how. */
  stay: boolean;
}
/** It leans, it has turned up where it has no business, it has pressed itself, and it has something to ask. */
export type Mood = 1 | 2 | 3 | 4;
export interface Button {
  /** What is written on it, or '' while nothing is. */
  name: string;
  /** The page that it lies on, or '' for all of them. */
  on: string;
  /** For how many seconds it stays down: 0 for not at all, and FAST until somebody lets it up. */
  stays: number;
  /** When it comes up by itself, 0 while it is up, and FAST while nothing but a hand or a habit lets it up. */
  down: number;
  /** What it was before: a deed that is no longer a hand's as long as it is this, as `pastime.deed`, or a whole page as `pastime`. Nothing, when it is from another life. */
  was: string;
  /** A habit has pressed it, or something has been answered since: from now on no press of it brings the next ask nearer. */
  used?: true;
}

export const WHICH = ['one', 'two', 'three'] as const;
export type Which = (typeof WHICH)[number];
export const FAST = -1;
/** For how long one can stay down. */
export const STAYS = [0, 60, 600, 3600, 28_800, FAST] as const;
export const LONGEST_NAME = 16;
/** Presses that call for presses, at one moment, before somebody puts a finger between them. */
const KNOT = 16;
const MINUTE = 60;
/** Company it has to be in before something asks, before the next does, after a no, and in each mood. */
const FIRST = 12 * MINUTE;
const NEXT = 35 * MINUTE;
/** The next is not so long in coming once a habit has pressed the last button for the first time. */
const SOON = 10 * MINUTE;
const AGAIN = 70 * MINUTE;
const MOODS: Record<Mood, number> = { 1: 2 * MINUTE, 2: 2 * MINUTE, 3: MINUTE, 4: 0 };
/** Pastimes that have to be finished, and habits in force, before anything here has too little to do. */
const DONE = 3;
const HANDED = 5;
/** How often a habit has to have done it, and for how long no hand. */
const OFTEN = 30;
const LONG = 30 * MINUTE;
/** What it has gathered of ennui, and leaves behind. */
export const GATHERED = 30;

const PLAIN: Record<Which, string> = { one: 'your button', two: 'your second button', three: 'your third button' };
const upOf = (which: Which) => `${which}-up`;

export const ownOf = (life: Life): Own | undefined => life.pastimes.own?.s as Own | undefined;
export function buttonsOf(s: Own | undefined): [Which, Button][] {
  const all: [Which, Button][] = [];
  for (const w of WHICH) if (s?.buttons[w]) all.push([w, s.buttons[w]]);
  return all;
}
export const isDown = (b: Button | undefined): boolean => !!b && b.down !== 0;
/** What one is called in a sentence. */
export const sayButton = (which: Which, b?: Button): string => (b?.name ? `“${b.name}”` : PLAIN[which]);
const at = (s: Own, which = ''): Button | undefined => s.buttons[which as Which];

const names = (which: string) => (h: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): boolean =>
  (h.when.p === OWN && (h.when.key === which || h.when.key === upOf(which as Which)))
  || h.ifs.some((c) => c.p === OWN && c.key === which) || h.dos.some((c) => c.p === OWN && c.args.which === which);
/** The habits that have something to do with a button. While there are any, it cannot go back to what it was. */
export const users = (life: Life, which: Which): Habit[] => life.habits.filter(names(which));

/** Whether something is written on it or happens when it is pressed. Until then it is an offer, and takes no room on any page. */
export const isMeant = (life: Life, which: Which, { name }: Pick<Button, 'name'>): boolean => name !== '' || users(life, which).length > 0;

/** Whether this is what one of the buttons was. */
export const isGone = (s: Own | undefined, what: string): boolean => buttonsOf(s).some(([, b]) => b.was === what);

/**
 * What a hand has left to habits so entirely that it has nothing to do any more. Never what a pastime that is not finished may still
 * need a hand for, nor what comes once. A page is one on which no hand has done anything for as long.
 */
function idle(s: Own, ctx: Ctx): string[] {
  const { life, pastimes } = ctx.mind!;
  const mine = buttonsOf(s);
  const force = life.habits.filter((h) => h.on);
  /** A habit that did it once, and does no good any more, is no reason to let anything go. */
  const working = force.filter((h) => h.done >= OFTEN && h.calls.some((c) => c.card === 0 && c.by === undefined));
  if (mine.length === WHICH.length || force.length < HANDED || life.deal.filter((id) => isDone(life, id)).length < DONE) return [];
  // Whoever has no use for one gets no other.
  if (mine.some(([w]) => users(life, w).length === 0)) return [];
  const newest = life.deal.findLast((id) => life.pastimes[id]);
  const places = life.deal.filter((p) => p !== newest && life.pastimes[p]?.folded && !isGone(s, p));
  const long = (at = -1) => ctx.now - at > LONG;
  const most = (does: (d: DoCard) => boolean) => Math.max(0, ...working.filter((h) => h.dos.some(does)).map((h) => h.done));
  const pages = places.filter((p) => long(s.hands[p])).map((what) => ({ what, n: most((d) => d.p === what) }));
  const deeds = places.flatMap((p) => Object.entries(pastimes.get(p)!.deeds)
    .filter(([key, d]) => !d.slots && !d.handOnly && !d.light && long(life.watched[`${p}.${key}`]?.at(-1)?.at) && !isGone(s, `${p}.${key}`))
    .map(([key]) => ({ what: `${p}.${key}`, n: most((d) => d.p === p && d.key === key) }))).filter((x) => x.n > 0);
  // The second is a page, and the third whatever there is left.
  const all = mine.length === 1 || (mine.length > 1 && deeds.length === 0) ? pages : deeds;
  return all.filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.what);
}

/** What it is called: “Trim the wick”, or the name of a page. */
export function sayWas(pastimes: ReadonlyMap<string, Pastime>, what: string): string {
  const [p, key] = what.split('.') as [string, string?];
  const spec = pastimes.get(p)!;
  const say = key === undefined ? spec.name : spec.deeds[key]!.say;
  return `“${say.charAt(0).toUpperCase()}${say.slice(1)}”`;
}
const isPage = (what: string) => !what.includes('.');

/** One step further, once there has been company for long enough. */
function goOn(s: Own, ctx: Ctx) {
  if (ctx.now - ctx.here > MINUTE) return;
  const all = idle(s, ctx);
  if (s.bored && !all.includes(s.bored.what)) {
    // Something has asked for it again, or nobody does it any more.
    s.bored = null;
    s.wait = FIRST;
  }
  // One of the three that are done most, or it would be the same one in every life. Those that were told no have their turn last, by how long ago that was.
  const free = all.filter((x) => !s.kept.includes(x)).slice(0, 3);
  const what = s.bored?.what ?? free[mix(ctx.mind!.life.seed, buttonsOf(s).length) % free.length] ?? s.kept.find((x) => all.includes(x));
  if (what === undefined || s.bored?.mood === 4) return;
  s.wait -= Math.min(MINUTE, ctx.now - s.at);
  if (s.wait > 0) return;
  const page = isPage(what);
  const mood: Mood = !s.bored ? 1 : page ? 4 : (s.bored.mood + 1) as Mood;
  s.bored = { what, mood };
  s.wait = MOODS[mood];
  const kind = `${page ? 'page' : 'deed'}${mood}`;
  ctx.first('rule', kind);
  ctx.tell(kind, 12, { what: sayWas(ctx.mind!.pastimes, what) });
}

/** The words there are for the buttons that are there. */
function meet(s: Own, ctx: Ctx) {
  for (const [w] of buttonsOf(s)) {
    ctx.first('signal', w);
    if (!s.stay) continue;
    ctx.first('signal', upOf(w));
    ctx.first('sense', w);
  }
}

function letUp(s: Own, which: Which, ctx: Ctx) {
  s.buttons[which]!.down = 0;
  ctx.signal(upOf(which), ctx.subject);
}

/** Only the button that came last can bring the next ask nearer, and only until that has been answered. */
function settle(s: Own) {
  for (const [, b] of buttonsOf(s)) b.used = true;
}

/** Whether a press is one too many of those that call for each other. */
function knotted(s: Own, ctx: Ctx): boolean {
  if (ctx.habit <= 0 || ctx.mind!.life.habits.find((h) => h.id === ctx.habit)?.when.p !== OWN) return false;
  if (s.chain.at !== ctx.now) s.chain = { at: ctx.now, n: 0 };
  return ++s.chain.n > KNOT;
}

const ASLEEP: Pick<Own, 'bored' | 'kept' | 'wait' | 'at' | 'hands' | 'stay'> = { bored: null, kept: [], wait: FIRST, at: 0, hands: {}, stay: false };

const GONE = 'there was no such button';
const each = <T>(of: (which: Which) => [string, T][]): Record<string, T> => Object.fromEntries(WHICH.flatMap(of));

export const own: Room<Own> = {
  id: OWN, no: -99, name: 'Your own', v: 2, always: true, found: () => true,
  rule: 'Some of the buttons are yours.',

  migrations: { 1: (s) => ({ ...(s as Own), ...ASLEEP, stay: buttonsOf(s as Own).some(([, b]) => b.stays !== 0) }) },

  begin: (ctx) => ({ buttons: {}, chain: { at: 0, n: 0 }, ...ASLEEP, at: ctx.now }),
  /** What is the player's stays theirs. Nothing in the new life has been taken from a hand for it, and so there is nothing to have back. */
  goesOn: ({ buttons, stay }) => ({
    buttons: Object.fromEntries(Object.entries(buttons).map(([w, b]) => [w, { ...b, on: '', down: 0, was: '' }])), chain: { at: 0, n: 0 }, ...ASLEEP, stay,
  }),

  did(s, { h, cards }, ctx) {
    if (h) return;
    for (const { p } of cards) s.hands[p] = ctx.now;
  },

  bars: (s, { p, key }) => buttonsOf(s).some(([, { was }]) => was === p || was === `${p}.${key}`),

  beat(s, ctx) {
    meet(s, ctx);
    goOn(s, ctx);
    s.at = ctx.now;
    let next = MINUTE;
    for (const [which, b] of buttonsOf(s)) {
      if (b.down > 0 && b.down <= ctx.now) letUp(s, which, ctx);
      if (b.down > 0) next = Math.min(next, b.down - ctx.now);
    }
    return next;
  },

  signals: each<SignalSpec<Own>>((w) => [
    [w, { say: `${PLAIN[w]} is pressed`, now: (s) => s.buttons[w] && `${sayButton(w, s.buttons[w])} is pressed` }],
    [upOf(w), { say: `${PLAIN[w]} comes up again`, now: (s) => (s.buttons[w]?.stays ? `${sayButton(w, s.buttons[w])} comes up again` : undefined) }],
  ]),
  senses: each<SenseSpec<Own>>((w) => [[w, {
    say: PLAIN[w], now: (s) => (s.buttons[w]?.stays ? sayButton(w, s.buttons[w]) : undefined),
    read: (s) => (isDown(s.buttons[w]) ? 'down' : 'up'),
    options: () => [{ value: 'down', say: 'down' }, { value: 'up', say: 'up' }],
  }]]),

  deeds: {
    press: {
      say: 'press {which}', light: true,
      called: ({ which = '' }, s) => `press ${sayButton(which as Which, s && at(s, which))}`,
      slots: [{ name: 'which', options: (s) => buttonsOf(s).map(([value, b]) => ({ value, say: sayButton(value, b) })) }],
      can: (s, { which }) => !!at(s, which),
      because: () => GONE,
      act(s, { which }, ctx) {
        const b = at(s, which)!;
        if (knotted(s, ctx)) {
          if (s.chain.n === KNOT + 1) {
            ctx.first('failure', 'knot');
            ctx.tell('knot', 9, { what: sayButton(which as Which, b) });
          }
          return false;
        }
        if (ctx.habit !== 0) ctx.tell('pressed', 1);
        if (ctx.habit > 0 && !b.used) {
          b.used = true;
          s.wait = Math.min(s.wait, SOON);
        }
        if (ctx.habit === 0 && users(ctx.mind!.life, which as Which).length === 0 && ctx.first('rule', 'nothing')) ctx.tell('nothing', 9);
        if (b.stays === FAST && isDown(b)) return letUp(s, which as Which, ctx), true;
        if (b.stays !== 0) {
          // Pressed again within its time, it stays down for as long as if it had only just been pressed.
          b.down = b.stays === FAST ? FAST : ctx.now + b.stays;
          if (b.down > 0) ctx.mind!.wake(b.down);
        }
        // Whatever called for it is what it is about.
        ctx.signal(which!, ctx.subject);
        return true;
      },
    },
    up: {
      say: 'let {which} up', light: true,
      called: ({ which = '' }, s) => `let ${sayButton(which as Which, s && at(s, which))} up`,
      slots: [{ name: 'which', options: (s) => buttonsOf(s).filter(([, b]) => b.stays !== 0).map(([value, b]) => ({ value, say: sayButton(value, b) })) }],
      can: (s, { which }) => isDown(at(s, which)),
      because: (s, { which }) => (at(s, which) ? 'it was up already' : GONE),
      act: (s, { which }, ctx) => (letUp(s, which as Which, ctx), true),
    },
    /** It is let go: the deed, or the page, is the habits' alone, and there is a button with nothing written on it. */
    release: {
      say: 'let it go', handOnly: true, light: true,
      can: (s) => s.bored?.mood === 4,
      act(s, _, ctx) {
        const { what } = s.bored!;
        const page = isPage(what);
        s.stay ||= page;
        // What lies on a page that closes is not closed with it.
        for (const [, b] of buttonsOf(s)) if (b.on === what) b.on = '';
        settle(s);
        s.buttons[WHICH.find((w) => !s.buttons[w])!] = { name: '', on: '', stays: page ? FAST : 0, down: 0, was: what };
        Object.assign(s, { bored: null, wait: NEXT });
        ctx.mind!.life.ennui += GATHERED;
        meet(s, ctx);
        ctx.tell(page ? 'gone-page' : 'gone', 12, { what: sayWas(ctx.mind!.pastimes, what) });
        return true;
      },
    },
    keep: {
      say: 'have it stay', handOnly: true, light: true,
      can: (s) => s.bored?.mood === 4,
      act(s, _, ctx) {
        const { what } = s.bored!;
        s.kept = [...s.kept.filter((x) => x !== what), what];
        settle(s);
        Object.assign(s, { bored: null, wait: AGAIN });
        ctx.tell('kept', 12, { what: sayWas(ctx.mind!.pastimes, what) });
        return true;
      },
    },
    /** It is pressed where it has no business. It has not been for so long that it forgets what it came for, and then remembers. */
    pat: {
      say: 'press it where it stands', handOnly: true, light: true,
      can: (s) => !!s.bored && (s.bored.mood === 2 || s.bored.mood === 3),
      act(s, _, ctx) {
        const { what } = s.bored!;
        const [p, key] = what.split('.') as [string, string];
        ctx.mind!.act({ p, key, args: {} });
        Object.assign(s, { bored: { what, mood: 4 }, wait: 0 });
        ctx.first('rule', 'deed4');
        ctx.tell('patted', 12, { what: sayWas(ctx.mind!.pastimes, what) });
        return true;
      },
    },
    /** What is written on it, where it lies, and for how long it stays down. */
    set: {
      say: 'write on your button', handOnly: true, light: true,
      can: (s, { which, name, on, stays }, ctx) => !!at(s, which) && name !== undefined && name === name.trim() && name.length <= LONGEST_NAME && !/[“”]/.test(name)
        && (on === '' || !!ctx.mind!.life.pastimes[on!]) && STAYS.some((x) => String(x) === stays) && (stays === '0' || s.stay),
      act(s, { which, name, on, stays }) {
        const b = at(s, which)!;
        // One that is to stay down for another time begins anew.
        if (String(b.stays) !== stays) b.down = 0;
        Object.assign(b, { name, on, stays: Number(stays) });
        return true;
      },
    },
    /** It is what it was before, and takes the ennui along that it had left behind, or there would be something to be had for letting go. One from another life was nothing here, and is thrown away. */
    back: {
      say: 'have it back as it was', handOnly: true, light: true,
      costs: (s, { which }) => (at(s, which)?.was ? `${GATHERED} ennui` : undefined),
      can: (s, { which }, ctx) => !!at(s, which) && users(ctx.mind!.life, which as Which).length === 0 && (at(s, which)!.was === '' || ctx.ennui >= GATHERED),
      act(s, { which }, ctx) {
        const { was } = at(s, which)!;
        delete s.buttons[which as Which];
        if (was === '') return true;
        ctx.spend(GATHERED, `to have ${sayWas(ctx.mind!.pastimes, was)} back`);
        s.kept = [...s.kept.filter((x) => x !== was), was];
        s.hands[was.split('.')[0]!] = ctx.now;
        s.wait = NEXT;
        ctx.tell('back', 9, { what: sayWas(ctx.mind!.pastimes, was) });
        return true;
      },
    },
  },

  tales: {
    deed1: { say: [(d) => `Nobody has pressed ${d.what} for a long time now. Your habit does that. The button is where it always was, and leans a little.`, (d) => `${d.what} is leaning. Your habit does what it is for, and nobody else has asked for it in ages. It has begun to read the other buttons.`] },
    deed2: { say: [(d) => `${d.what} has turned up here. It has no business here. It has nowhere else to be, either.`] },
    deed3: { say: [(d) => `${d.what} has just pressed itself. Nothing came of it. It says that it was only trying to help.`] },
    deed4: { say: [(d) => `${d.what} would like a word with you. It has been going over it under its breath for some time.`] },
    patted: { say: [(d) => `You have pressed ${d.what}. It had forgotten what that was like. Now it has remembered what it came to say.`] },
    page1: { say: [(d) => `Nobody has done anything on the page ${d.what} for longer than it cares to say. Its name up there has begun to lean.`] },
    page4: { say: [(d) => `${d.what} would like a word with you. The whole page would.`] },
    gone: { say: [(d) => `${d.what} is gone, and the habits have it to themselves. What it leaves behind is a button with nothing on it, and you are the one to say what for.`] },
    'gone-page': { say: [(d) => `The page ${d.what} is closed. What went on there goes on. What it leaves behind is a button with nothing on it, and that one knows how to stay where it has been put.`] },
    kept: { say: [(d) => `${d.what} stays. It is standing very straight, and has not said a word since. One notices.`] },
    back: { say: [(d) => `${d.what} is back, and behaves as if it had never been away.`] },
    nothing: { say: [() => 'You have pressed it, and nothing happened. What happens is up to you now.'] },
    pressed: { many: 'presses of your own buttons that were not yours', say: [() => 'One of your buttons has been pressed, and it was not you.'] },
    knot: { bad: true, many: 'times they pressed each other until somebody stepped in', say: [
      (d) => `${d.what} was pressed because of a press, which was pressed because of a press. Somebody has put a finger between them.`,
      (d) => `They have been pressing each other again. ${d.what} would like it to be known that the other one started it.`,
    ] },
  },
};
