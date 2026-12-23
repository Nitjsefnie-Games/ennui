import { MOVED } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { counts, OTHERS, type Odds } from '../core/odds.ts';
import type { Habit } from '../core/types.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { slowly } from './moment.ts';
import { allOthers, gainsSoFar, nightAhead, oddsBetween, sayAhead, sayMoreOf, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';

/** From so many habits on a change is tried on nights like the one to come. With fewer the village is too young for that to come true often enough. */
const ENOUGH = 5;
export const canLookAhead = ({ life }: Pick<Session, 'life'>): boolean => life.habits.filter((x) => x.on).length >= ENOUGH;

const FOUND = 'You are not in bed yet, and lie awake already over nights like this one.';
const PLAIN = 'Four nights that begin like this one. With one other word on a card they might be others.';
/** Said of a habit with which every one of them goes as it does without it. */
const IDLE = 'Like this it might as well be resting.';
/** What makes somebody go to bed. It is said so many times. */
const HOOK = 'Which of them tonight will be, nobody finds out by sitting here.';
const TWICE = 2;
/** What a mark is as high as it gets for, of 1000. */
const HIGH = 200;

export interface Ahead {
  /** Four nights as marks, up for the better and down for the worse, and a sentence. There is room for both from the beginning. */
  el: HTMLElement;
  /** What the numbers are of. */
  note: HTMLElement;
  /** Tries these habits on the nights to come, or shows them as they are. It is about the habit `id`, and `instead` is as in `Trial`. */
  live(habits: readonly Habit[] | undefined, id: number, p: string, instead: (odds: Odds) => string | undefined): void;
  say(text: string, more: string): void;
  busy(): boolean;
}

/** The night to come over the cards, for whoever has not gone through one that was. */
export function ahead(game: Game, session: Session): Ahead {
  const marks = Array.from({ length: OTHERS }, () => h('i', {}));
  const said = h('p', { role: 'status' });
  const much = h('b', {});
  const el = h('section', { class: 'last-night ahead', 'aria-label': 'The night to come' }, h('div', { 'aria-hidden': 'true' }, h('div', { class: 'nights' }, ...marks), much), said);
  const note = h('p', { class: 'note not-yet' }, 'A hundred is a place at its best, from the first moment to the last. All places add up.');
  const found = () => 'rule:mind.ahead' in session.life.firsts || 'rule:mind.ahead' in session.life.known;
  let [turn, over] = [0, 0];
  const draw = (gains: readonly number[]) => marks.forEach((x, i) => {
    const by = gains[i];
    x.className = by === undefined ? '' : Math.abs(by) < MOVED ? 'same' : by > 0 ? 'good' : 'harm';
    x.style.setProperty('--much', String(Math.min(1, Math.abs(by ?? 0) / HIGH)));
  });
  function live(habits: readonly Habit[] | undefined, id: number, p: string, instead: (odds: Odds) => string | undefined) {
    const mine = ++turn;
    draw([]);
    much.textContent = '';
    if (!habits) {
      said.textContent = found() ? PLAIN : '';
      over = mine;
      return;
    }
    const first = !found();
    if (!('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
    note.classList.remove('not-yet');
    said.textContent = first ? FOUND : 'And tonight?';
    const [life, seconds] = [tonight(game, session), nightAhead(session)];
    const [was, now, without] = [session.life.habits, habits, habits.filter((x) => x.id !== id)].map((all) => ({ life, habits: all })) as [Eve, Eve, Eve];
    const work = function* (): Generator<void, void> {
      const odds = yield* oddsBetween(game, seconds, was, now);
      draw(gainsSoFar(seconds, was, now));
      over = mine;
      const other = instead(odds);
      if (other) return void (said.textContent = quoted(other));
      if (counts(odds)) much.textContent = `${odds.better > 0 ? '+' : '−'}${points(odds.by)}`;
      much.classList.toggle('harm', odds.better < 0);
      const say = (...all: (string | false | undefined)[]) => { said.textContent = quoted([first && FOUND, ...all].filter(Boolean).join(' ')); };
      const value = () => sayAhead(game, odds, gainsSoFar(seconds, was, now), p);
      if (counts(odds)) say(value());
      yield* allOthers(game, seconds, [was, now, without]);
      draw(gainsSoFar(seconds, was, now));
      // There is room for five lines on a phone, so the first time that is left out. The number has its reasons with it already. Where there is none, what a change does is worth more than that it comes to little.
      const what = !counts(odds) && sayMoreOf(game, life, seconds, was, now);
      const hooks = !first && (counts(odds) || !!what) && (session.said.ahead ?? 0) < TWICE;
      if (hooks) session.saying('ahead');
      say(what, value(), hooks ? HOOK : !first && gainsSoFar(seconds, now, without).every((by) => by === 0) && IDLE);
    };
    slowly(work(), () => mine === turn && el.isConnected, () => false, () => { if (over < mine) draw(gainsSoFar(seconds, was, now)); });
  }
  return { el, note, live, say: (text, more) => { said.textContent = quoted(`${text} ${more}`); }, busy: () => turn > over };
}
