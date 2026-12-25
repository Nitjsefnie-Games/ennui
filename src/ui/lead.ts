import { sayTale } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { nameOf } from '../core/habits.ts';
import type { Became } from '../core/save.ts';
import type { Habit, Life, Tale } from '../core/types.ts';
import { wantsOf } from '../pastimes/wants.ts';
import { namesIn } from '../twists/right.ts';
import { happenedIn, toldBefore } from '../twists/telling.ts';
import type { Session } from './session.ts';
import type { Waits } from './waiting.ts';
import { isSame } from './worked.ts';

/** What a morning begins with: one sentence of the night, as a friend would tell it, and the one thing that wants the player now. Both are known at once, from what was written down as it happened. */

/** The one sentence. `t` is what it was told of, and `h` the habit that it is about. */
export interface Lead {
  p: string;
  say: string;
  t?: Tale;
  h?: Habit;
}

/** What makes a sentence telling, beside what it weighs: people talk of a habit of the player's, or it is about their own doing or somebody they know, which goes before anything else, or nothing like it has ever been before in this life. */
const [TALKED, OWN, NEW] = [13, 10, 4];
/** What is told of somebody whom the player had to do with weighs as much as a part of a story, and of a thing of theirs as much as what is only said in passing. */
const [SOMEBODY, SOMETHING] = [14, 6];
/** What weighs less than this nobody would tell a friend. */
const LEAST = 5;
/** What happens more often than this in a night goes on all the time, and is news only once in a life. */
const OFTEN = 9;

/** What takes ennui is something to do, and no news of the night. */
const isOwed = ({ say }: Pick<Became, 'say'>): boolean => /\d+ ennui/.test(say);
/** What begins a sentence and is nobody's name. */
const NO_NAME = /^(They|There|It|You|Your|The|Both|One|Neither|Some|Somebody|Nobody|Nothing|Now|This|That|What|A|An)$/;
/** Whether it is about somebody by their name, and not only about a place or a thing. */
const namesSomebody = (say: string): boolean => namesIn(say.replace(/\bthe \p{Lu}\p{L}+/gu, '')).some((x) => !NO_NAME.test(x));
/** What a habit calls the one it is about, and what people do who have only seen what comes of it. */
const [IT, NEXT] = ['the one it is about', 'whoever is next'];
/** The habit that a sentence is about: whoever did it, or the one that does what people say of it, by what its cards say and not by its name. Of several it is the one that has done most. */
function spokenOf({ pastimes }: Pick<Game, 'pastimes'>, life: Life, { d, h }: Tale): Habit | undefined {
  if (h > 0) return life.habits.find((x) => x.id === h);
  const words = Object.values(d).flatMap((x) => (typeof x === 'string' ? [x === NEXT ? IT : x] : []));
  const does = ({ when, dos }: Habit) => dos.some((card) => { const say = nameOf(pastimes, { when, dos: [card] }, life); return words.every((x) => say.includes(x)); });
  return words.length < 2 ? undefined : life.habits.filter((x) => x.on && does(x)).sort((a, b) => b.done - a.done)[0];
}

/**
 * The most telling sentence of a night. First comes what is about the player's own doing or somebody they know: that people talk of a habit of theirs, what became of whom they had to do with (`became`), what came of something that they had set going, what a habit did for the first time. Then what has never been before in
 * this life. What was told of one of the last nights is not telling, nor what goes on all night, nor is what went wrong, which has its own place, unless it is that somebody has seen through a habit. Nothing where there is nothing.
 */
export function leadOf(game: Pick<Game, 'pastimes'>, session: Pick<Session, 'life' | 'left' | 'night' | 'theirs'>, became: readonly Became[]): Lead | undefined {
  const [{ life, theirs }, night] = [session, session.night()!];
  const { stale, heard } = toldBefore(game.pastimes, life, night);
  const tales = happenedIn(game.pastimes, life, night).flatMap((rows) => {
    const t = rows.map((r) => r.t).find((x) => !stale(x) && !heard(x) && sayTale(x, game.pastimes) !== '');
    const spec = t && game.pastimes.get(t.p)!.tales[t.kind];
    if (!t || !spec || t.w < LEAST || (spec.bad && !spec.stale)) return [];
    const name = `tale:${t.p}.${t.kind}`;
    const isNew = !(name in life.known) && (life.firsts[name] ?? 0) > night.from;
    if (!isNew && (night.counts[`${t.p}.${t.kind}`] ?? 0) > OFTEN) return [];
    // What came of something that was sent somewhere is expected, also the first time.
    const isBack = theirs.sent.some((x) => x.told && isSame(x.told, t));
    const own = spec.stale ? TALKED : isBack || (isNew && t.h > 0) ? OWN : 0;
    const h = own > 0 || t.h > 0 ? spokenOf(game, life, t) : undefined;
    return [{ lead: { p: t.p, say: sayTale(t, game.pastimes), t, ...(h && { h }) } as Lead, by: t.w + own + (isNew && !isBack ? NEW : 0), at: t.at }];
  });
  const theirsNow = became.filter((x) => !isOwed(x)).map((x) => ({ lead: { p: x.p, say: x.say } as Lead, by: (namesSomebody(x.say) ? SOMEBODY : SOMETHING) + OWN, at: night.to }));
  // Of two that are worth the same what people say of a habit comes first, and then what was later.
  return [...tales, ...theirsNow].sort((a, b) => b.by - a.by || Number(!!b.lead.t) - Number(!!a.lead.t) || b.at - a.at)[0]?.lead;
}

/** What became of the same one, where that still takes something: it says more than that they wait. */
const namedIn = (say: string, all: readonly Became[], p: string): Became | undefined => all.find((x) => x.p === p && isOwed(x) && namesIn(say).some((name) => namesIn(x.say).includes(name)));
/** Whoever waits for an answer and will not wait long: the one whose time is over first. What comes again and again is left out. `waiting` is in that order. */
export function hastiest(life: Pick<Life, 'pastimes'>, waiting: readonly Waits[], became: readonly Became[]): { who: Waits; say: string; told?: Became } | undefined {
  const who = waiting.find((x) => x.left !== undefined && !wantsOf(x.p, life.pastimes[x.p]!.s).all.some((y) => y.key === x.want && y.small));
  if (!who) return undefined;
  const told = namedIn(who.say, became, who.p);
  return { who, say: told?.say ?? `${who.say}. That can wait for ${who.left}, and no longer.`, ...(told && { told }) };
}
