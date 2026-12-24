import type { Game } from '../core/game.ts';
import { reserved } from '../core/lives.ts';
import { addTook, OTHERS, type Took } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { putByElsewhere } from '../pastimes/gifts.ts';
import { h } from './dom.ts';
import { BELOW, inFrames } from './frames.ts';
import { priceOf } from './inname.ts';
import { askedOn, justNow, liveOthers, nightAhead, range, sameEve, takes, tonight, type Eve } from './odds.ts';
import type { Session } from './session.ts';

/** What a habit that is paid for once goes on taking, and what all of them take in a night: it is said before one is kept, and in the evening. */

/** So much ennui there is on a night on which nothing is to be left undone for want of it. */
const ENOUGH = 1e6;

const purses = new WeakMap<Life, Map<number, Life>>();
/** The same evening with so much ennui in it. */
function withPurse(eve: Life, ennui: number): Life {
  if (eve.ennui === ennui && !eve.shut) return eve;
  const all = purses.get(eve) ?? purses.set(eve, new Map()).get(eve)!;
  return all.get(ennui) ?? all.set(ennui, sameEve(eve, { ...eve, ennui, shut: false })).get(ennui)!;
}

/** What no habit uses, as things stand. */
const keptIn = (game: Pick<Game, 'look'>, life: Life): number => putByElsewhere({ world: game.look(life, life.deal[0]!).world }) + reserved(life);

/** What these habits use up on nights like this one, all nights together: with as much as anybody could want, and with so much as there is (`have`). */
export interface Toll { would: Took | undefined; does: Took | undefined; /** Something is put by that they leave alone. */ kept?: boolean }
/** Of one habit, or of all of them where no `id` is given. */
export function* tollOf(game: Game, session: Session, habits: readonly Habit[], have: number, id?: number): Generator<void, Toll> {
  const [old, now, seconds] = [tonight(game, session), session.life, nightAhead(session)];
  // What somebody has put by, or taken back, since that evening began is what they want to know of here.
  const eve = keptIn(game, old) === keptIn(game, now) ? old : justNow(game, session);
  const [rich, poor] = [ENOUGH, have].map((n): Eve => ({ life: withPurse(eve, n), habits })) as [Eve, Eve];
  yield* liveOthers(game, seconds, [rich, poor]);
  const took = (x: Eve) => (id === undefined ? habits.map((y) => y.id) : [id]).flatMap((y) => askedOn(seconds, x, y)?.took ?? []).reduce<Took | undefined>(addTook, undefined);
  return { would: took(rich), does: took(poor), ...(keptIn(game, eve) > 0 && { kept: true }) };
}

const aNight = (n: number): number => Math.max(1, Math.round(n / OTHERS));
const sayTimes = (n: number): string => { const each = aNight(n); return n / OTHERS < 0.75 ? 'once at most' : `about ${each === 1 ? 'once' : each === 2 ? 'twice' : `${each} times`}`; };

/** What it takes each time, as far as that is known without asking any night. Nothing for one that takes no ennui. */
export function sayCosts(game: Game, life: Life, { dos }: Pick<Habit, 'dos'>, seen?: Took): string {
  const { any, n, most } = takes(game, life, dos);
  if (!any) return '';
  if (n > 0 || seen) return `${range(Math.min(n || Infinity, seen?.low ?? Infinity), Math.max(most, seen?.high ?? 0))} ennui`;
  // Whom it is about is not known yet, or there is nobody: then it is said what that goes by.
  return dos.flatMap((c) => priceOf(game, life, c) ?? []).find((x) => x.includes('ennui')) ?? '';
}
/** What will come of it tonight: how often it would do that, for how much, and what is left then of what there is: `have`, once `cost` has been paid for the habit itself. */
export function sayPays(each: string, { would, does, kept = false }: Toll, have: number, cost = 0): string {
  const those = `${cost > 0 ? 'the other' : 'your'} ${have}`;
  if (!would) return `Each time it takes ${each}. Tonight it would not come to that${cost > 0 ? `, and ${have === 0 ? 'nothing' : have} would be left` : ''}.`;
  if (!does) return `Each time it takes ${each}, and ${have === 0 ? 'there would be none left' : `${those} are ${have >= would.low && kept ? 'put by for something else' : 'not enough for that'}`}.`;
  return `It would do that ${sayTimes(does.times)} tonight, for ${each} each time, and ${does.times < would.times ? `then too little is left of ${those}` : `take about ${aNight(does.n)} of ${those}`}.`;
}
/** What all of them together take in a night. */
export function sayToll({ would, does, kept = false }: Toll, have: number): string {
  const night = 'On a night like this one your habits';
  if (!would) return `${night} take no ennui.`;
  if (!does) return `${night} would take some ennui, and ${have === 0 ? 'you have none' : `the ${have} that you have are ${have >= would.low && kept ? 'put by for something else' : 'not enough for it'}`}.`;
  return `${night} take about ${aNight(does.n)} of your ${have} ennui${does.times < would.times ? ', and would take more if there were any' : ''}.`;
}

/** Whether that line says what would be left once such a habit is paid for: not of what is only promised, nor while no habit may use any. */
export const saysLeft = (game: Game, life: Life, h: Pick<Habit, 'dos'>): boolean => !life.shut && takes(game, life, h.dos).any && !sayCosts(game, life, h).endsWith(', later');
/** A line that says so of one habit, and changes with its words. It takes no room where there is nothing to say. */
export function payLine(game: Game, session: Session): { el: HTMLElement; ask(it: Pick<Habit, 'id' | 'dos'>, habits: readonly Habit[], cost?: number): void } {
  const el = h('p', { class: 'unread pays', role: 'status' });
  let asked = '';
  return { el, ask(it, habits, cost = 0) {
    const { life } = session;
    const each = sayCosts(game, life, it);
    const have = Math.max(0, life.ennui - cost);
    const words = each && JSON.stringify([habits.map((x) => [x.id, x.on, x.when, x.ifs, x.dos]), have]);
    if (words === asked) return;
    asked = words;
    // A promise is paid for later, by whoever keeps it.
    el.textContent = each && (each.endsWith(', later') ? `Each time it promises ${each.replace(/, later$/, '')}, to be paid later.` : `Each time it takes ${each}.`);
    if (!each || each.endsWith(', later') || life.shut) return;
    inFrames((function* (): Generator<void, void> {
      const toll = yield* tollOf(game, session, habits, have, it.id);
      el.textContent = sayPays(sayCosts(game, life, it, toll.would), toll, have, cost);
    })(), () => el.isConnected && asked === words, BELOW);
  } };
}
/** What this night would take, for the evening. Nothing where no habit takes any, or none may. `brief`: nor where it comes to nothing on nights like this one. */
export function tollLine(game: Game, session: Session, brief = false): HTMLElement | false {
  const { life } = session;
  if (life.shut || !life.habits.some((x) => x.on && takes(game, life, x.dos).any)) return false;
  const el = h('p', { class: 'note pays', hidden: brief }, 'Some of your habits take ennui each time.');
  inFrames((function* (): Generator<void, void> {
    const toll = yield* tollOf(game, session, life.habits, life.ennui);
    el.textContent = sayToll(toll, life.ennui);
    el.hidden = brief && !toll.would;
  })(), () => el.isConnected, BELOW);
  return el;
}
