import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import { ACT } from '../core/odds.ts';
import type { Habit, Life } from '../core/types.ts';
import { nightsOf, points } from './again.ts';
import { rivalOf, type Rival } from './family.ts';
import { sayCard } from './habits.ts';
import type { OtherWay } from './odds.ts';
import type { Session } from './session.ts';
import { judgeOne, looksInto, wordFor, type Word, type Worth } from './verdict.ts';
import { capital } from './words.ts';
import { goAnotherWay, keyOf, times, type Book } from './worth.ts';

/** The best there is to do about a habit that something went wrong with: what its child would do, or what is said of it anywhere else. */
export interface Answer {
  worth: Worth;
  /** `child`: whoever lay awake beside it does better. `leave`: nothing that came to mind does. */
  word: Word | 'child';
  child?: Rival;
  way?: OtherWay | undefined;
  /** How much better most nights are for it, of 1000. */
  by: number;
  /** How often the thing happened that night, and how often it would have like that. */
  was: number;
  then: number;
  /** What would have done it, of one that did nothing all night, where most nights are no better for that. */
  named?: string;
}
const often = (kinds: readonly string[], { counts }: Pick<NonNullable<Book['was']>, 'counts'>): number => kinds.reduce((n, x) => n + (counts[x] ?? 0), 0);

export function* bestFor(game: Game, session: Session, book: Book, h: Habit, kinds: readonly string[], card?: number): Generator<void, Answer> {
  const { habits } = session.life;
  const was = often(kinds, book.was!);
  // Whatever is found is what the page of habits says of it as well.
  looksInto(game, session, h);
  const worth = yield* judgeOne(game, session, habits, h);
  const all: Answer[] = [];
  const child = rivalOf(session, h);
  const other = function* (ifs: Habit['ifs'], dos: Habit['dos']) { const way = { h, ifs, dos }; yield* goAnotherWay(game, session, book, way); return book.ways.get(keyOf(way))!; };
  if (child) {
    const { night, worth: { odds } } = yield* other(child.ifs, child.dos);
    if (odds!.better > 0 && odds!.by >= ACT && night.calls.some((c) => c.h === h.id && c.did.length > 0)) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  }
  const { word, way } = yield* wordFor(game, session, habits, h, worth);
  // The way of its child is the child's to take, and may have been named by now.
  if (word === 'change' && way!.child) {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    if (all.length === 0 && child) all.push({ worth, word: 'child', child, by: odds!.by, was, then: often(kinds, night) });
  } else if (word === 'change') {
    const { night, worth: { odds } } = yield* other(way!.draft.ifs, way!.draft.dos);
    all.push({ worth, word, way, by: odds!.by, was, then: often(kinds, night) });
  } else if (word === 'rest') {
    const [night] = yield* nightsOf(game, session.left!, book.was!.to, [book.habits.filter((x) => x.id !== h.id)], book.was);
    all.push({ worth, word, by: -worth.odds.by, was, then: often(kinds, night!) });
  }
  // What was in its way may have named the very thing.
  const would = card === undefined ? undefined : book.why.would(h.id, card)?.would;
  if (would) {
    const draft = { id: h.id, name: h.name, when: h.when, ifs: h.ifs, dos: h.dos.map((d, i) => (i === card! - h.ifs.length - 1 ? { ...d, args: { ...d.args, [would.slot]: would.value } } : d)) };
    const { night, worth: { odds } } = yield* other(draft.ifs, draft.dos);
    if (odds!.better > 0 && odds!.by >= ACT) all.push({ worth, word: 'change', way: { at: card!, draft }, by: odds!.by, was, then: often(kinds, night) });
  }
  // What would have spared them the thing itself comes before what is only better.
  return all.sort((a, b) => Number(b.then < was) - Number(a.then < was) || b.by - a.by)[0] ?? { worth, word: 'leave', by: 0, was, then: was, ...(would && { named: would.say }) };
}

/** The same in a few words, the number first: no phone cuts that off. `vain` says that it never did anything that night. */
export function sayAnswer(game: Game, life: Life, h: Habit, { worth, word, child, way, by, was, then, named }: Answer, vain = false): string {
  if (word === 'leave') {
    if (named) return `“${capital(named)}” would have done something, and most nights are no better for it.`;
    return `Nothing that came to mind would have helped. ${vain && worth.idle ? 'It can rest, or be rewritten.' : worth.odds.better > 0 ? `Most nights it does good all the same, by about ${points(worth.odds.by)}.` : ''}`.trim();
  }
  const to = way && sayCard(game, life, way.draft.ifs.length < h.ifs.length ? h : way.draft, way.at < 0 ? way.draft.ifs.length : way.at);
  const what = word === 'child' ? `its child, “${titleOf(game.pastimes, { ...child!, when: h.when }, life)}”.` : !way ? '' : way.at < 0 ? `add “${to}”.` : way.draft.ifs.length < h.ifs.length ? `throw away “${to}”.` : `“${to}” instead.`;
  const spared = was === 0 || vain || then === was ? '' : then === 0 ? ', and none of this' : `, ${then < was ? 'and' : 'but'} this ${times(then)}, not ${was}`;
  return word === 'rest' ? `Better by about ${points(by)} most nights without it${spared}.` : `Better by about ${points(by)} most nights${spared}: ${what}`;
}
