import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import type { Odds } from '../core/odds.ts';
import type { Habit, HabitDraft } from '../core/types.ts';
import { points, sayFor } from './again.ts';
import { h } from './dom.ts';
import { sayCard } from './habits.ts';
import { leadFrom, type Lead } from './nobody.ts';
import { asTold, differenceOf, hasSlept, justNow, nightAhead, oddsBetween, othersLike, purposeSoFar, sayHeldUp, sayOccasion, sayUntried, tonight, twinOf, whichEvening, askAnew, type Eve } from './odds.ts';
import { helps, isOfDays, outweighs, sayPurpose } from './purpose.ts';
import type { Session } from './session.ts';
import { sayOtherwise } from './since.ts';
import { doesHarm, inFrames, isAtLoss, isBad, judgeOne, judgeWhole, numberOf, sayFacts, sayNeither, sayUndoes, sayUndone, sayVerdict, side, verdictOf, wordFor, type Verdict, type Way } from './verdict.ts';
import { sayInstead, wishBetween } from './wish.ts';
import { nameIn, sayWord } from './words.ts';

const FOUND = 'You are not in bed yet, and lie awake already over nights like this one.';
const PLAIN = 'You could lie awake over nights like this one. With one other word on a card they might be others.';
/** What makes somebody go to bed. It is said so many times. */
const HOOK = 'Which of them tonight will be, nobody finds out by sitting here.';
const TWICE = 2;

/** The number of something that is tried on nights to come, in a place of its own beside what is said of it. Where there is none it takes no room. */
export function figure(): { el: HTMLElement; draw(number: string, bad?: boolean): void } {
  const el = h('b', { class: 'figure', 'aria-hidden': 'true' });
  return { el, draw(number, bad = number.startsWith('−')) {
    el.hidden = number === '';
    el.textContent = number;
    el.classList.toggle('harm', bad);
  } };
}
/** The number for whoever cannot see it. */
export const spoken = (number: string): HTMLElement | '' => (number ? h('span', { class: 'unseen' }, `${number.replace('−', 'minus ').replace('+', 'plus ')}. `) : '');

/** How a word does beside the one that somebody had. `had` is the number that stands beside the habit in the list, if it has one, and `more` by how much its own number is larger than that one: the two are of other nights, and where they do not say the same nobody is told to believe one of them. */
export function sayBefore(change: Odds, had: string, more?: number): string {
  const was = had && ` (${had})`;
  if (change.torn) return `Held against what you had${was} it goes either way.`;
  // It is about the whole night, whatever has become of the one thing that the habit is for.
  return change.better === 0 || (more !== undefined && Math.sign(more) !== change.better) ? `It comes to the same as you had it${was}.` : `Most nights are ${change.better > 0 ? 'better' : 'worse'} like that than as you had it${was}.`;
}
/** The same where the one thing that it is for has clearly become better by these words (`good`), or worse, and nights as a whole have not: what makes up for it is named, or somebody believes one of the two and wonders about the other. */
export function sayEven(had: string, others: readonly string[], good: boolean): string {
  const was = had && ` (${had})`;
  const [other] = others;
  return `All in all it comes to much the same as you had it${was}: ${other ? `${other} ${good ? 'takes that back' : 'makes up for that'}` : 'that weighs little beside the rest of the night'}.`;
}
/** Its number, as it is read. */
const worthIn = ({ better, by }: Odds): number => (better === 0 ? 0 : better * points(by));

/** Finds out what comes of a habit as it is written among `habits`, and of these words in the place of those it has now (`had`), and says it: as soon as something is known, and again once it is known what is to be done. */
export function* judgeWords(game: Game, session: Session, habits: readonly Habit[], it: Habit, had: Habit | undefined, tell: (v: Verdict, say: string) => void): Generator<void, Verdict> {
  const { life } = session;
  const [eve, seconds] = [tonight(game, session), nightAhead(session)];
  const worth = yield* judgeOne(game, session, habits, it);
  const [was, now]: [Eve, Eve] = [{ life: eve, habits: life.habits }, { life: eve, habits }];
  const change = asTold(life, yield* oddsBetween(game, seconds, was, now));
  const before = had && (verdictOf(game, session, had) ?? (yield* judgeOne(game, session, life.habits, had)));
  /** What becomes of what it is for with these words, and not with those that they had. */
  const other = before && purposeSoFar(game, seconds, was, now, it);
  /** What becomes of what is wanted most: that is said before anything else. */
  const wished = before && (yield* wishBetween(game, session, was, now));
  const more = before ? worthIn(worth.odds) - worthIn(before.odds) : 0;
  /** What it is for goes one way with these words, and the nights or its number do not go with it: then it is said what makes up for that. */
  const goes = other ? helps(game, other) : 0;
  const evens = goes !== 0 && !change.torn && (change.better === 0 || (change.better === goes && Math.sign(more) === -goes));
  const number = before ? numberOf(game, { ...before, wish: undefined }) : '';
  const than = !before ? '' : evens ? sayEven(number, sayFor(game, differenceOf(seconds, was, now), -goes, placeOf(it)), goes > 0) : change.torn && (other?.differs || wished) ? '' : sayBefore(change, number, more);
  const untried = worth.idle ? yield* sayUntried(game, session, seconds, { life: justNow(game, session), habits }, it) : '';
  /** With these words what it is for goes the other way than the nights do: then that is the last to be said, after what weighs more. */
  const against = !!other && !wished && change.better !== 0 && helps(game, other) === -change.better;
  const say = (v: Verdict) => {
    const way = side(game, v);
    // One that is not kept yet is not said to be kept, and has nothing to be left as it is.
    const neither = way === 0 && !untried && !wished && !v.purpose?.differs;
    const facts = v.word !== 'leave' ? sayVerdict(game, life, it, v, 2, other, false, wished)
      : [way > 0 ? 'It helps.' : neither ? sayNeither(game, life, it, v) : '', (!untried || other?.differs) && (against ? sayPurpose(game, life, v.purpose!, other) : sayFacts(game, life, it, v, 2, other, wished)), untried || (!neither && sayOccasion(game, life, it, v)), sayUndone(game, life, it.id, v, true), sayUndoes(game, life, v)].filter(Boolean).join(' ');
    tell(v, against && than && v.word === 'leave' ? outweighs(than, facts) : [wished && !v.wish && sayInstead(game, wished), facts, than].filter(Boolean).join(' '));
  };
  if (doesHarm(worth)) say({ ...worth, word: undefined });
  const v = yield* judgeWhole(game, session, habits, it);
  say(v);
  return v;
}

/** What else there is to be had of a wording of which little comes: another one that has been tried, or that there is none. */
export interface Other {
  say: string;
  way?: Way;
}
/** Whether another word on it does good on most nights, where little comes of these: which card that is on, or that it is not a matter of words. Whoever has read ten times that little hangs on it has something to go by, and the word itself for a press. */
export function* otherWord(game: Game, session: Session, habits: readonly Habit[], it: Habit, v: Verdict): Generator<void, Other> {
  const { life } = session;
  const n = othersLike(game, life, it).length;
  if (n === 0) return { say: '' };
  const { way, by = 0 } = yield* wordFor(game, session, habits, it, v);
  if (!way) return { say: `${n === 1 ? 'Another way to write it for the same occasion does' : `${n} other ways to write it for the same occasion do`} no better. Another occasion might.` };
  const twin = twinOf(life, way.draft);
  // Nobody is shown how to write what they have already.
  if (twin) return { say: `With “${nameIn(game, life, twin)}” in its place, which rests, most nights would be better, by ${points(by)}.` };
  const more = way.at < 0 && way.draft.ifs.at(-1);
  return { way, say: `With ${more ? `one more card on it, about ${sayWord(game, 'senses', more, life) ?? 'something'},` : `something else in the place of “${sayCard(game, life, it, way.at)}”`} most nights would be better, by ${points(by)}.` };
}

export interface Ahead {
  el: HTMLElement;
  /** What is the matter, for whoever has had a few wordings turned down. It has its place before the cards, and nothing in it until then. */
  lead: HTMLElement;
  /** What the numbers are of. */
  note: HTMLElement;
  /** Tries a habit on the nights to come as it is written among `habits`, or shows what is known of it where nothing has been `changed`. `had` is what the player has of it. */
  live(it: Habit, habits: readonly Habit[], changed: boolean, had?: Habit): void;
}

/** Which evening the numbers beside it are of, where somebody could wonder, and the way to have them of this moment. */
export function ofWhen(game: Game, session: Session, redraw: () => void): HTMLElement | false {
  const which = whichEvening(game, session);
  return !!which && h('p', { class: 'of-when' }, which.say, ' ', which.old && h('button', { onclick: () => { askAnew(session); redraw(); } }, 'Ask it of now'));
}

/** The night to come over the cards. Whatever stands here is what stands beside the habit in the list. `go` begins another habit, for whoever is led to something else, and `put` puts another way to write this one on its cards. */
export function ahead(game: Game, session: Session, redraw: () => void, go?: (draft: HabitDraft) => void, put?: (draft: HabitDraft) => void): Ahead {
  const much = figure();
  const said = h('p', { role: 'status' });
  const when = h('div', {});
  const lead = h('div', { class: 'what-is-wrong', role: 'status' });
  const leadTo = (x: Lead | undefined) => {
    if (!x || lead.dataset.say === x.say) return;
    lead.dataset.say = x.say;
    lead.replaceChildren(h('p', {}, x.say), x.write && go ? h('button', { onclick: () => go(x.write!) }, 'Write about that') : '');
  };
  const el = h('section', { class: 'last-night ahead', 'aria-label': 'Nights to come' }, much.el, said, when);
  const note = h('p', { class: 'note not-yet' }, SCALE);
  const found = () => 'rule:mind.ahead' in session.life.firsts || 'rule:mind.ahead' in session.life.known;
  let turn = 0;
  function live(it: Habit, habits: readonly Habit[], changed: boolean, had?: Habit) {
    const mine = ++turn;
    const alive = () => mine === turn && el.isConnected;
    const tell = (v: Verdict | undefined, ...all: (string | false | undefined)[]) => {
      const number = v ? numberOf(game, v) : '';
      much.draw(number, !!v && isBad(v));
      said.replaceChildren(spoken(number), quoted(all.filter(Boolean).join(' ')));
    };
    // Whoever has had no night yet finds it with the first word that they change.
    const first = !found();
    if (first && !changed && !hasSlept(session.life)) return tell(undefined, session.life.past.length > 0 && PLAIN);
    if (changed && !('rule:mind.ahead' in session.life.firsts)) session.send({ do: 'lookBack', ahead: true });
    note.classList.remove('not-yet');
    when.replaceChildren(ofWhen(game, session, redraw) || '');
    tell(undefined, first && changed ? FOUND : 'And on nights like this one?');
    inFrames((function* (): Generator<void, void> {
      const { life } = session;
      if (!changed) {
        const found = yield* judgeWhole(game, session, habits, it, (worth) => { if (verdictOf(game, session, it)?.word === undefined) tell(worth, sayVerdict(game, life, it, worth)); });
        // The word is the one that the list has for it, where it has one.
        const known = verdictOf(game, session, it);
        const v = known?.word ? { ...found, ...known } : found;
        const said = sayVerdict(game, life, it, v, 2);
        tell(v, said);
        const since = yield* sayOtherwise(game, session, it, { ...v.odds, wish: v.wish });
        if (since) tell(v, said, since);
        return side(game, v) === 0 && isAtLoss(it, v) ? tell(v, said, since, yield* sayHeldUp(game, life, nightAhead(session), { life: justNow(game, session), habits }, it.id)) : undefined;
      }
      const hooks = !first && (session.said.ahead ?? 0) < TWICE;
      let last = '';
      const v = yield* judgeWords(game, session, habits, it, had, (v, say) => tell(v, first && FOUND, (last = say), hooks && v.odds.better > 0 && HOOK));
      if (!v.idle && side(game, v) === 0 && isAtLoss(it, v)) tell(v, first && FOUND, (last = `${last} ${yield* sayHeldUp(game, life, nightAhead(session), { life: tonight(game, session), habits }, it.id)}`));
      if (hooks && v.odds.better > 0) session.saying('ahead');
      if (side(game, v) <= 0) leadTo(yield* leadFrom(game, session, it));
      // What no night can say is no matter of words.
      if (v.odds.better === 0 && v.word === 'leave' && !v.idle && side(game, v) === 0 && !v.purpose?.differs && !(v.purpose && isOfDays(life, v.purpose))) {
        tell(v, first && FOUND, last, 'The page tries other words on it.');
        const { say, way } = yield* otherWord(game, session, habits, it, v);
        tell(v, first && FOUND, last, say);
        if (way && put) when.append(h('div', { class: 'row' }, h('button', { onclick: () => put(way.draft) }, 'Show me')));
      }
    })(), alive);
  }
  return { el, lead, note, live };
}
/** What the numbers are of. */
export const SCALE = 'A number is how much better most nights that begin like this evening go with a habit than without it. A hundred is a place at its best, from the first moment to the last. All places add up.';
