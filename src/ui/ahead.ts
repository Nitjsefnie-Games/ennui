import { MOVED } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { OTHERS, type Odds } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { asTold, hasSlept, justNow, nightAhead, oddsBetween, purposeSoFar, sayHeldUp, sayUntried, tonight, type Eve } from './odds.ts';
import { helps, isCounted, sayPurpose } from './purpose.ts';
import type { Session } from './session.ts';
import { doesHarm, inFrames, isGood, judgeOne, judgeWhole, numberOf, sayBeside, sayLittle, sayUndoes, sayUndone, sayVerdict, verdictOf, WEIGHS, type Verdict } from './verdict.ts';

const FOUND = 'You are not in bed yet, and lie awake already over nights like this one.';
const PLAIN = 'Four nights that begin like this one. With one other word on a card they might be others.';
/** What makes somebody go to bed. It is said so many times. */
const HOOK = 'Which of them tonight will be, nobody finds out by sitting here.';
const TWICE = 2;
/** What a mark is as high as it gets for, of 1000. */
const HIGH = 200;

/** Four nights as marks, up for the better and down for the worse, and a number. They are what the number is made of, and where there is none they are not there: nothing is said that they could be held against. */
export function marks(): { el: HTMLElement; draw(gains: readonly number[], number: string): void } {
  const each = Array.from({ length: OTHERS }, () => h('i', {}));
  const much = h('b', {});
  const el = h('div', { class: 'nights-tried', 'aria-hidden': 'true' }, h('div', { class: 'tried-marks' }, ...each), much);
  return { el, draw(gains, number) {
    // Until something is known they stand there blank.
    el.hidden = gains.length > 0 && number === '';
    each.forEach((x, i) => {
      const by = gains[i];
      x.className = by === undefined ? '' : Math.abs(by) < MOVED ? 'same' : by > 0 ? 'good' : 'harm';
      x.style.setProperty('--much', String(Math.min(1, Math.abs(by ?? 0) / HIGH)));
    });
    much.textContent = number;
    much.classList.toggle('harm', number.startsWith('−'));
  } };
}
/** The number for whoever cannot see it beside the marks. */
export const spoken = (number: string): HTMLElement | '' => (number ? h('span', { class: 'unseen' }, `${number.replace('−', 'minus ').replace('+', 'plus ')}. `) : '');

/** How a word does beside the one that somebody had. `had` is the number that stands beside the habit in the list, if it has one, `against` that what it is for has gone the other way, and `more` by how much its own number is larger than that one: the two are of other nights, and where they do not say the same nobody is told to believe one of them. */
export function sayBefore(change: Odds, had: string, against = false, more?: number): string {
  const was = had && ` (${had})`;
  if (!change.torn && change.better !== 0 && more !== undefined && Math.sign(more) !== change.better) return `All in all it comes to much the same as you had it${was}.`;
  // It is about the whole night, whatever has become of the one thing that the habit is for.
  if (change.torn) return `All in all some nights are better than as you had it${was}, and some worse.`;
  return change.better === 0 ? `All in all most nights come to the same as you had it${was}.` : `All in all most nights are ${change.better > 0 ? 'better' : 'worse'} than as you had it${was}${against ? WEIGHS : '.'}`;
}

/** Its number, as it is read. */
const worthIn = ({ better, by }: Odds): number => (better === 0 ? 0 : better * points(by));

export interface Ahead {
  el: HTMLElement;
  /** What the numbers are of. */
  note: HTMLElement;
  /** Tries a habit on the nights to come as it is written among `habits`, or shows what is known of it where nothing has been `changed`. `had` is what the player has of it. */
  live(it: Habit, habits: readonly Habit[], changed: boolean, had?: Habit): void;
}

/** The night to come over the cards. Whatever stands here is what stands beside the habit in the list. */
export function ahead(game: Game, session: Session): Ahead {
  const four = marks();
  const said = h('p', { role: 'status' });
  const el = h('section', { class: 'last-night ahead', 'aria-label': 'Nights to come' }, four.el, said);
  const note = h('p', { class: 'note not-yet' }, SCALE);
  const found = () => 'rule:mind.ahead' in session.life.firsts || 'rule:mind.ahead' in session.life.known;
  let turn = 0;
  function live(it: Habit, habits: readonly Habit[], changed: boolean, had?: Habit) {
    const mine = ++turn;
    const alive = () => mine === turn && el.isConnected;
    const tell = (v: Verdict | undefined, ...all: (string | false | undefined)[]) => {
      const number = v ? numberOf(v) : '';
      four.draw(v?.gains ?? [], number);
      said.replaceChildren(spoken(number), quoted(all.filter(Boolean).join(' ')));
    };
    // Whoever has had no night yet finds it with the first word that they change.
    const first = !found();
    if (first && !changed && !hasSlept(session.life)) return tell(undefined, session.life.past.length > 0 && PLAIN);
    if (changed && !('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
    note.classList.remove('not-yet');
    tell(undefined, first && changed ? FOUND : 'And on nights like this one?');
    inFrames((function* (): Generator<void, void> {
      const { life } = session;
      const [eve, seconds] = [tonight(game, session), nightAhead(session)];
      if (!changed) {
        const found = yield* judgeWhole(game, session, habits, it, (worth) => { if (verdictOf(game, session, it)?.word === undefined) tell(worth, sayVerdict(game, life, it, worth)); });
        // The word is the one that the list has for it, where it has one.
        const known = verdictOf(game, session, it);
        const v = known?.word ? { ...found, ...known } : found;
        const said = sayVerdict(game, life, it, v, 2);
        tell(v, said);
        return v.idle && v.asked && v.word === 'leave' ? tell(v, said, yield* sayHeldUp(game, life, seconds, { life: justNow(game, session), habits }, it.id)) : undefined;
      }
      const worth = yield* judgeOne(game, session, habits, it);
      const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits }];
      const change = asTold(life, yield* oddsBetween(game, seconds, was, now));
      const before = had && (verdictOf(game, session, had) ?? (yield* judgeOne(game, session, life.habits, had)));
      /** What becomes of what it is for with these words, and not with those that they had. */
      const other = before && purposeSoFar(game, seconds, was, now, it);
      const than = before ? sayBefore(change, numberOf(before), !!other?.differs && helps(game, other) === -change.better, worthIn(worth.odds) - worthIn(before.odds)) : '';
      const untried = worth.idle ? yield* sayUntried(game, session, seconds, { life: justNow(game, session), habits }, it) : '';
      const hooks = !first && worth.odds.better > 0 && (session.said.ahead ?? 0) < TWICE;
      if (hooks) session.saying('ahead');
      const say = (v: Verdict) => {
        const mainly = v.purpose && (!untried || isCounted(v.purpose)) && sayPurpose(game, life, v.purpose, other);
        // What was asked first is what became of what it is for.
        const what = v.word !== 'leave' ? [sayVerdict(game, life, it, v, 2, other)] : [mainly, untried || (isGood(game, v) ? sayBeside(game, it, v, 1, 2) : !than && sayLittle(v)), sayUndone(game, life, it.id, v, true), sayUndoes(game, life, v)];
        tell(v, first && FOUND, ...what, than, hooks && HOOK);
      };
      if (doesHarm(worth)) say({ ...worth, word: undefined });
      say(yield* judgeWhole(game, session, habits, it));
    })(), alive);
  }
  return { el, note, live };
}
/** What the numbers are of. */
export const SCALE = 'A number is how much better most nights that begin like this evening go with a habit than without it. A hundred is a place at its best, from the first moment to the last. All places add up.';
