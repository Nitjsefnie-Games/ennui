import { withDraft } from '../core/again.ts';
import { isForetold } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import { placeOf } from '../core/habits.ts';
import type { Habit, HabitDraft } from '../core/types.ts';
import { athome } from '../twists/past.ts';
import { sayFor } from './again.ts';
import { lateFold } from './late.ts';
import { sayOccasion, sayWaking } from './odds.ts';
import type { Session } from './session.ts';
import { BUDGET, inFrames } from './frames.ts';
import { sayHadIt, sayOtherwise } from './since.ts';
import { doesHarm, ifSure, isGood, judgeWhole, numberOf, sayInFull, sayNeither, type Verdict } from './verdict.ts';

/** What there is to do with something that is offered, where the list says of one that is there to keep it, and where it says to let it rest. */
export type Answers = readonly [yes: string, no: string];
export const AT_THE_DOOR: Answers = ['Let it in.', 'Send it away.'];
export const ASLEEP: Answers = ['Wake it.', 'Let it rest on.'];
export const NOT_YET: Answers = ['It helps.', 'It does harm.'];

/** The habits as they would be with this one: awake where it rests, and written where nobody has it. */
export function withIt(session: Pick<Session, 'life'>, draft: HabitDraft): { x: Habit; habits: readonly Habit[] } {
  const { life } = session;
  const habits = life.habits.some((y) => y.id === draft.id) ? life.habits.map((y) => (y.id === draft.id ? { ...y, on: true } : y)) : withDraft(life, { name: draft.name, when: draft.when, ifs: draft.ifs, dos: draft.dos });
  return { x: habits.find((y) => y.id === (life.habits.some((z) => z.id === draft.id) ? draft.id : life.nextHabit))!, habits };
}
/** Of one that rests already, and does so for a good reason, there is no number and nothing to be done: what it would be good for is no matter then. */
const isBest = ({ word, wish }: Verdict, no: string): boolean => no === ASLEEP[1] && word === 'rest' && !wish;
/** What the list says of one, for whoever has still to say whether they want it: first what to do, so that it stands there also where the rest is cut off. Of one that does nothing only that is said, since what it has done before now is not known here. */
export const sayOffered = (game: Game, session: Pick<Session, 'life'>, x: Habit, v: Verdict, [yes, no]: Answers): string => v.idle && v.word === 'leave' ? (!v.asked && sayOccasion(game, session.life, x, v)) || `${v.asked ? (v.acts ? sayNeither(game, session.life, x, v) : 'It does nothing on nights like this one.') : 'Nothing calls it on nights like this one.'}`
  : isBest(v, no) ? sayWaking(v.odds).replace(/\.$/, sayFor(game, v.odds.changes, -1, placeOf(x)).slice(0, 1).map((y) => `: ${y}.`).join('') || '.')
  : `${numberOf(game, v)} ${sayInFull(game, session.life, x, v).filter(Boolean).join(' ').replace(/^Keep it(?=[.,])/, yes.replace(/\.$/, '')).replace(/^Let it rest(?=[.,])/, no.replace(/\.$/, '')).replace(/^It can stay\./, 'It makes little difference.')}`.trim();

/** What stands on the key that wakes one says the same as the line beside it. */
export const sayWake = (v: Pick<Verdict, 'word'>, say = 'Wake it'): string => (v.word === 'rest' ? `${say.replace(/( all)? again$/, '')} all the same` : say);

/** A line beside something that is offered, with the same number and the same words that it has in the list once it is there. Nothing where nobody can know. `work` finds out, and `then` hears of it. */
export function foretold(game: Game, session: Session, draft: HabitDraft, answers: Answers, then: (v: Verdict) => void = () => {}): { el: HTMLElement; work: Generator<void, void> } | undefined {
  if (!isForetold(session.life) || !athome(session.life, draft)) return undefined;
  const { x, habits } = withIt(session, draft);
  const line = lateFold('The page tries it on a few nights like this one.', 'cure two');
  const tell = (v: Verdict) => { line.tell(sayOffered(game, session, x, v, answers)); then(v); };
  return { el: line.el, work: (function* (): Generator<void, void> { 
    const v = yield* judgeWhole(game, session, habits, x, (y) => { if (doesHarm(y)) tell(y); });
    // One that rests was laid to rest for a reason, and four nights are no reason to wake it.
    const wakes = answers === ASLEEP && v.word === 'leave' && !v.wish && v.odds.better > 0;
    const told = wakes ? { ...v, odds: yield* ifSure(game, session, habits.filter((y) => y.id !== x.id), habits, v.odds) } : v;
    tell(told);
    // Whoever has laid it to rest because they were told to, and is to wake it now, hears what has changed.
    const since = answers === ASLEEP && isGood(game, told) && ((yield* sayHadIt(game, session, x)) || (yield* sayOtherwise(game, session, x, { ...told.odds, wish: told.wish })));
    if (since) line.tell(`${sayOffered(game, session, x, told, answers)} ${since}`);
  })() };
}
/** The same for a sheet on which nothing else is found out. */
export function foretoldAlone(game: Game, session: Session, draft: HabitDraft, answers: Answers, then?: (v: Verdict) => void, weight = BUDGET): HTMLElement | false {
  const it = foretold(game, session, draft, answers, then);
  if (!it) return false;
  inFrames(it.work, () => it.el.isConnected, weight);
  return it.el;
}
