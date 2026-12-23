import { OWN } from '../core/habits.ts';
import type { Ctx, Habit, HabitDraft, Life, Room, SenseSpec, SignalSpec, Tick } from '../core/types.ts';

/** Buttons of the player's own. What one is for is only what habits do when it is pressed. */
export interface Own {
  buttons: Partial<Record<Which, Button>>;
  /** How many presses at one moment were made by habits that a press had called. */
  chain: { at: Tick; n: number };
}
export interface Button {
  /** What is written on it, or '' while nothing is. */
  name: string;
  /** The page that it lies on, or '' for all of them. */
  on: string;
  /** For how many seconds it stays down: 0 for not at all, and FAST until somebody lets it up. */
  stays: number;
  /** When it comes up by itself, 0 while it is up, and FAST while nothing but a hand or a habit lets it up. */
  down: number;
  /** What it was before: a deed that is no longer a hand's as long as it is this, as `pastime.deed`, or a whole page as `pastime`. */
  was: string;
}

export const WHICH = ['one', 'two', 'three'] as const;
export type Which = (typeof WHICH)[number];
export const FAST = -1;
/** For how long one can stay down. */
export const STAYS = [0, 60, 600, 3600, 28_800, FAST] as const;
export const LONGEST_NAME = 16;
/** Presses that call for presses, at one moment, before somebody puts a finger between them. */
const KNOT = 16;
const IDLE = 3600;

const PLAIN: Record<Which, string> = { one: 'your button', two: 'your second button', three: 'your third button' };
const upOf = (which: Which) => `${which}-up`;

export const ownOf = (life: Life): Own | undefined => life.pastimes.own?.s as Own | undefined;
export const buttonsOf = (s: Own | undefined): [Which, Button][] => WHICH.flatMap((w) => (s?.buttons[w] ? [[w, s.buttons[w]] as [Which, Button]] : []));
export const isDown = (b: Button | undefined): boolean => !!b && b.down !== 0;
/** What one is called in a sentence. */
export const sayButton = (which: Which, b?: Button): string => (b?.name ? `“${b.name}”` : PLAIN[which]);
const at = (s: Own, which = ''): Button | undefined => s.buttons[which as Which];

const names = (which: string) => (h: Pick<HabitDraft, 'when' | 'ifs' | 'dos'>): boolean =>
  (h.when.p === OWN && (h.when.key === which || h.when.key === upOf(which as Which)))
  || h.ifs.some((c) => c.p === OWN && c.key === which) || h.dos.some((c) => c.p === OWN && c.args.which === which);
/** The habits that have something to do with a button. While there are any, it cannot go back to what it was. */
export const users = (life: Life, which: Which): Habit[] => life.habits.filter(names(which));

function letUp(s: Own, which: Which, ctx: Ctx) {
  s.buttons[which]!.down = 0;
  ctx.signal(upOf(which), ctx.subject);
}

/** Whether a press is one too many of those that call for each other. */
function knotted(s: Own, ctx: Ctx): boolean {
  if (ctx.habit <= 0 || ctx.mind!.life.habits.find((h) => h.id === ctx.habit)?.when.p !== OWN) return false;
  if (s.chain.at !== ctx.now) s.chain = { at: ctx.now, n: 0 };
  return ++s.chain.n > KNOT;
}

const each = <T>(of: (which: Which) => [string, T][]): Record<string, T> => Object.fromEntries(WHICH.flatMap(of));

export const own: Room<Own> = {
  id: OWN, no: -99, name: 'Your own', v: 1, always: true, found: () => true,
  rule: 'Some of the buttons are yours.',

  begin: () => ({ buttons: {}, chain: { at: 0, n: 0 } }),
  /** What is the player's stays theirs. Nothing in the new life has been taken from a hand for it, and so there is nothing to have back. */
  goesOn: ({ buttons }) => ({
    buttons: Object.fromEntries(Object.entries(buttons).map(([w, b]) => [w, { ...b, on: '', down: 0, was: '' }])), chain: { at: 0, n: 0 },
  }),

  bars: (s, { p, key }) => buttonsOf(s).some(([, { was }]) => was === p || was === `${p}.${key}`),

  beat(s, ctx) {
    let next = IDLE;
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
      act: (s, { which }, ctx) => (letUp(s, which as Which, ctx), true),
    },
    /** What is written on it, where it lies, and for how long it stays down. */
    set: {
      say: 'write on your button', handOnly: true, light: true,
      can: (s, { which, name, on, stays }, ctx) => !!at(s, which) && name !== undefined && name === name.trim() && name.length <= LONGEST_NAME && !/[“”]/.test(name)
        && (on === '' || !!ctx.mind!.life.pastimes[on!]) && STAYS.some((x) => String(x) === stays),
      act(s, { which, name, on, stays }) {
        const b = at(s, which)!;
        // One that is to stay down for another time begins anew.
        if (String(b.stays) !== stays) b.down = 0;
        Object.assign(b, { name, on, stays: Number(stays) });
        return true;
      },
    },
    /** It is what it was before. One from another life was nothing here, and is thrown away. */
    back: {
      say: 'have it back as it was', handOnly: true, light: true,
      can: (s, { which }, ctx) => !!at(s, which) && users(ctx.mind!.life, which as Which).length === 0,
      act: (s, { which }) => delete s.buttons[which as Which],
    },
  },

  tales: {
    pressed: { many: 'presses of your own buttons that were not yours', say: [() => 'One of your buttons has been pressed, and it was not you.'] },
    knot: { bad: true, many: 'times they pressed each other until somebody stepped in', say: [
      (d) => `${d.what} was pressed because of a press, which was pressed because of a press. Somebody has put a finger between them.`,
      (d) => `They have been pressing each other again. ${d.what} would like it to be known that the other one started it.`,
    ] },
  },
};
