import { withDraft } from '../core/again.ts';
import { isForetold } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Habit, HabitDraft } from '../core/types.ts';
import { athome } from '../twists/past.ts';
import { lateFold } from './late.ts';
import type { Session } from './session.ts';
import { doesHarm, inFrames, judgeWhole, numberOf, sayVerdict, type Verdict } from './verdict.ts';

/** What there is to do with something that is offered, where the list says of one that is there to keep it, and where it says to let it rest. */
export type Answers = readonly [yes: string, no: string];
export const AT_THE_DOOR: Answers = ['Let it in.', 'Send it away.'];
export const ASLEEP: Answers = ['Wake it.', 'Let it rest on.'];
export const NOT_YET: Answers = ['It does good.', 'It does harm.'];

/** The habits as they would be with this one: awake where it rests, and written where nobody has it. */
export function withIt(session: Pick<Session, 'life'>, draft: HabitDraft): { x: Habit; habits: readonly Habit[] } {
  const { life } = session;
  const habits = life.habits.some((y) => y.id === draft.id) ? life.habits.map((y) => (y.id === draft.id ? { ...y, on: true } : y)) : withDraft(life, { name: draft.name, when: draft.when, ifs: draft.ifs, dos: draft.dos });
  return { x: habits.find((y) => y.id === (life.habits.some((z) => z.id === draft.id) ? draft.id : life.nextHabit))!, habits };
}
/** What the list says of one, for whoever has still to say whether they want it: first what to do, so that it stands there also where the rest is cut off. Of one that does nothing only that is said, since what it has done before now is not known here. */
export const sayOffered = (game: Game, session: Pick<Session, 'life'>, x: Habit, v: Verdict, [yes, no]: Answers): string => v.idle && v.word === 'leave' ? `${v.asked ? 'It does nothing' : 'Nothing calls it'} on nights like this one.`
  : `${numberOf(game, v)} ${sayVerdict(game, session.life, x, v).replace(/^Keep it(?=[.,])/, yes.replace(/\.$/, '')).replace(/^Let it rest(?=[.,])/, no.replace(/\.$/, '')).replace(/^It can stay\./, 'It makes little difference.').replace(/^Nothing hangs on it\./, 'It makes no difference, with it or without it.')}`.trim();

/** A line beside something that is offered, with the same number and the same words that it has in the list once it is there. Nothing where nobody can know. `work` finds out. */
export function foretold(game: Game, session: Session, draft: HabitDraft, answers: Answers): { el: HTMLElement; work: Generator<void, void> } | undefined {
  if (!isForetold(session.life) || !athome(session.life, draft)) return undefined;
  const { x, habits } = withIt(session, draft);
  const line = lateFold('The page tries it on a few nights like this one.', 'cure two');
  const tell = (v: Verdict) => line.tell(sayOffered(game, session, x, v, answers));
  return { el: line.el, work: (function* (): Generator<void, void> { tell(yield* judgeWhole(game, session, habits, x, (v) => { if (doesHarm(v)) tell(v); })); })() };
}
/** The same for a sheet on which nothing else is found out. */
export function foretoldAlone(game: Game, session: Session, draft: HabitDraft, answers: Answers): HTMLElement | false {
  const it = foretold(game, session, draft, answers);
  if (!it) return false;
  inFrames(it.work, () => it.el.isConnected);
  return it.el;
}
