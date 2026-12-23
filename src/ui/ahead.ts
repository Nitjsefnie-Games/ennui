import { MOVED } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import { OTHERS, type Odds } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { asTold, nightAhead, oddsBetween, sayOften, sayUntried, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';
import { inFrames, isBetterWithout, judgeOne, numberOf, reasons, sayVerdict, verdictOf, type Worth } from './verdict.ts';

const FOUND = 'You are not in bed yet, and lie awake already over nights like this one.';
const PLAIN = 'Four nights that begin like this one. With one other word on a card they might be others.';
/** What makes somebody go to bed. It is said so many times. */
const HOOK = 'Which of them tonight will be, nobody finds out by sitting here.';
const TWICE = 2;
/** What a mark is as high as it gets for, of 1000. */
const HIGH = 200;

/** Four nights as marks, up for the better and down for the worse, and a number. */
export function marks(): { el: HTMLElement; draw(gains: readonly number[], number: string): void } {
  const each = Array.from({ length: OTHERS }, () => h('i', {}));
  const much = h('b', {});
  return { el: h('div', { class: 'nights-tried', 'aria-hidden': 'true' }, h('div', { class: 'tried-marks' }, ...each), much), draw(gains, number) {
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

/** What a habit was worth as somebody had it, against which they hold what they have just written. */
export function sayBefore(now: Odds, before: Odds, change: Odds): string {
  const was = before.better === 0 ? '' : ` (${before.better > 0 ? '+' : '−'}${points(before.by)})`;
  if (change.torn) return `Some nights are better than as you had it${was}, and some worse.`;
  if (change.better !== 0) return `That is ${change.better > 0 ? 'better' : 'worse'} than you had it${was}.`;
  return now.better === 0 && before.better === 0 ? '' : `That comes to the same as you had it${was}.`;
}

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
    const tell = (worth: Worth | undefined, number: string, ...all: (string | false)[]) => {
      four.draw(worth?.gains ?? [], number);
      said.replaceChildren(spoken(number), quoted(all.filter(Boolean).join(' ')));
    };
    // Whoever has not come upon it yet finds it with the first word that they change.
    const first = !found();
    if (first && !changed) return tell(undefined, '', session.life.past.length > 0 && PLAIN);
    if (!('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
    note.classList.remove('not-yet');
    tell(undefined, '', first ? FOUND : 'And on nights like this one?');
    inFrames((function* (): Generator<void, void> {
      const { life } = session;
      // What is known for the list may be of fewer nights than there are marks for.
      const known = changed ? undefined : verdictOf(game, session, it);
      const worth = known && known.gains.length === OTHERS ? known : yield* judgeOne(game, session, habits, it);
      if (!changed) {
        const v = verdictOf(game, session, it) ?? worth;
        return tell(worth, numberOf(v), sayVerdict(game, life, it, v, 2));
      }
      const [eve, seconds] = [tonight(game, session), nightAhead(session)];
      const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits }];
      const change = asTold(life, yield* oddsBetween(game, seconds, was, now));
      const before = had ? yield* judgeOne(game, session, life.habits, had) : undefined;
      const { odds, often } = worth;
      const number = odds.better === 0 ? '' : `${odds.better > 0 ? '+' : '−'}${points(odds.by)}`;
      const why = reasons(game, worth, odds.better < 0 ? -1 : 1, placeOf(it), 2);
      // Where there is no number, what it does is worth more than that it comes to little.
      const what = why.length > 0 ? `${why.join(', ').replace(/^./, (x) => x.toUpperCase())}.` : odds.better === 0 && often ? sayOften(often, ' without it') : '';
      const untried = !worth.idle ? '' : yield* sayUntried(game, session, seconds, now, it);
      const than = before ? sayBefore(odds, before.odds, change) : odds.better < 0 ? 'Most nights are worse for it.' : '';
      const hooks = !first && (session.said.ahead ?? 0) < TWICE && odds.better !== 0;
      if (hooks) session.saying('ahead');
      const plain = [first && FOUND, untried || what, than];
      const rest = (last: string) => [...plain, last || (!untried && !what && !than && 'It changes little.'), hooks && HOOK];
      tell(worth, number, ...rest(''));
      // The word is the one that the list will have for it.
      if (yield* isBetterWithout(game, session, habits, it.id, worth)) tell(worth, number, ...rest('It is better left to rest.'));
    })(), alive);
  }
  return { el, note, live };
}
/** What the numbers are of. */
export const SCALE = 'A number is how much better most nights go with a habit than without it. A hundred is a place at its best, from the first moment to the last. All places add up.';
