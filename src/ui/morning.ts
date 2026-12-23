import { latest, changed, type How, type Said } from '../core/evening.ts';
import { MOVED, type Night } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Habit, Life, Story } from '../core/types.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { lateDoor, lateFold, lateLine } from './late.ts';
import { sayPurposeLast, subjectsOf, timesOf, type Counted, type Purpose } from './purpose.ts';
import type { Session } from './session.ts';
import { allJudged, numberOf, sayVerdict, toDo, verdictOf } from './verdict.ts';
import { capital, nameIn } from './words.ts';
import { times, type Book } from './worth.ts';

/** From so many habits on it is worth counting which of them did good. */
const COUNTED = 4;

/** A habit by the name it goes by now, or by the one it had where it is gone or does something else since. */
export function sayName(game: Game, life: Life, x: Habit): string {
  const cards = ({ when, ifs, dos }: Habit) => JSON.stringify([when, ifs, dos]);
  return `“${life.habits.some((y) => y.id === x.id && cards(y) === cards(x)) ? nameIn(game, life, x) : titleOf(game.pastimes, x, life)}”`;
}

/** What was done, to one habit and to several. */
const DID: Record<How, [one: (name: string) => string, many: (n: string) => string]> = {
  new: [(x) => `wrote ${x}`, (n) => `wrote ${n}`], rewritten: [(x) => `rewrote ${x}`, (n) => `rewrote ${n}`], instead: [(x) => `put ${x} in the place of another`, (n) => `had ${n} take the place of others`],
  rest: [(x) => `laid ${x} to rest`, (n) => `laid ${n} to rest`], woken: [(x) => `woke ${x}`, (n) => `woke ${n}`], forgotten: [(x) => `forgot ${x}`, (n) => `forgot ${n}`], moved: [(x) => `gave ${x} another turn`, (n) => `gave ${n} another turn`],
};
/** What the player did before they left. That is known at once. */
export function sayDeeds(deeds: readonly { how: How; name: string }[]): string {
  const [first] = deeds;
  if (!first) return '';
  const alike = deeds.every((x) => x.how === first.how);
  return `Before you left you ${deeds.length === 1 ? DID[first.how][0](first.name) : alike ? DID[first.how][1](`${deeds.length} habits`) : `changed ${deeds.length} habits`}.`;
}

/** What had been promised of a change: what could be expected, or, where only one night had been asked, what that said, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | null | undefined): string {
  // Nothing is said where nobody could have known.
  if (!said) return said === null ? ' Nobody had said what would come of it.' : '';
  if (said.on === 'torn') return ' Nobody could have said what would come of it.';
  const words = said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  if (said.on) return Math.abs(said.by) < MOVED ? ' No difference was to be expected.' : ` It was to be ${said.by > 0 ? 'better' : 'worse'} by about ${points(said.by)}${words ? ` (${words})` : ''}.`;
  return ` Tried on the night before, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** Whether the one night kept to that. It is said without a number: there is one already, and one night is a story. */
export function sayCame(came: -1 | 0 | 1, said?: Pick<Said, 'by' | 'on'> | null): string {
  const was = !said || said.on === 'torn' || Math.abs(said.by) < MOVED ? 0 : Math.sign(said.by);
  const went = came === 0 ? 'made no difference to the night' : `went ${came > 0 ? 'better' : 'worse'}`;
  if (was === 0) return came === 0 ? 'It made no difference to the night.' : `The night ${went} for it.`;
  return came === was ? 'And so it was.' : came === 0 ? 'This once it made no difference.' : `This once the night ${went} for it.`;
}

/** So much more or less often than the night before, and by such a share, something has to have happened to be news. */
const [MORE, HALF] = [4, 0.5];
/** Two nights of which one is so much longer than the other say nothing about each other. */
const ALIKE = 1.5;
/** What has become well since the evening, and what somebody minds more than any number that happened much more often than the `last` night, or less, the good of it first: no more than `most`. */
export function tidings(game: Pick<Game, 'pastimes'>, { left, life }: Pick<Session, 'left' | 'life'>, night: Story, last: Story | undefined, most: number): { p: string; say: string }[] {
  const seconds = (x: Story) => x.to - x.from;
  const held = last && Math.max(seconds(night), seconds(last)) <= ALIKE * Math.min(seconds(night), seconds(last)) ? last : undefined;
  const all = Object.entries(life.pastimes).flatMap(([p, { s }]) => {
    const { tales, fares } = game.pastimes.get(p)!;
    const was = left?.pastimes[p]?.s;
    const mended = was === undefined ? [] : (fares?.mended?.(was, s) ?? []).map((say) => ({ p, say, good: true }));
    const often = !held ? [] : (fares?.dear ?? []).flatMap((x) => {
      if (!('tale' in x) || !(`tale:${p}.${x.tale}` in life.firsts)) return [];
      const [n, m] = [night, held].map(({ counts }) => counts[`${p}.${x.tale}`] ?? 0) as [number, number];
      if (Math.abs(n - m) < MORE || Math.abs(n - m) < HALF * Math.max(n, m)) return [];
      return [{ p, say: `${capital(tales[x.tale]!.many!)}: ${n || 'none'}, and ${m || 'none'} the night before.`, good: n > m !== (x.bad ?? false) }];
    });
    return [...mended, ...often];
  });
  return all.sort((a, b) => Number(b.good) - Number(a.good)).slice(0, most).map(({ p, say }) => ({ p, say }));
}

/** Such a share of the ennui that somebody had left has to have been used up, and so much of it, to be worth a line. */
const [NOTICED, LEAST] = [0.1, 10];
/** What habits have used up of the ennui that there was, and whoever took most of it: the others stand behind the line. */
export function sayPaid(game: Game, life: Life, had: number, paid: ReadonlyMap<number, readonly { n: number }[]>): string {
  const all = [...paid].map(([id, x]) => ({ id, n: x.reduce((sum, y) => sum + y.n, 0) })).sort((a, b) => b.n - a.n);
  const x = life.habits.find((y) => y.id === all[0]!.id);
  return `Your habits used up ${all.reduce((sum, y) => sum + y.n, 0)} of your ${had} ennui, ${all.length === 1 ? 'all' : all[0]!.n} of it by ${x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'}.`;
}
/** The same line on the sheet of the morning, with what each of them took it for behind it. Nothing where little was used up: that is known at once. */
export function spending(game: Game, session: Session, edit: (x: Habit) => void): { el: HTMLElement; tell(book: Book): void } | undefined {
  const { left, life, used } = session;
  if (!left || used < Math.max(LEAST, left.ennui * NOTICED)) return undefined;
  const each = h('div', {});
  const line = lateFold(`${left.ennui} ennui when you left, and ${left.ennui - used} when you came back.`, 'paid two', each);
  return { el: line.el, tell({ why }) {
    if (why.paid.size === 0 || each.childElementCount > 0) return;
    each.append(...[...why.paid].sort(([, a], [, b]) => b.reduce((n, y) => n + y.n, 0) - a.reduce((n, y) => n + y.n, 0)).map(([id, all]) => ({ x: life.habits.find((y) => y.id === id), all })).flatMap(({ x, all }) => {
      const whats = [...new Set(all.map((y) => y.what))].map((what) => ({ what, all: all.filter((y) => y.what === what) }));
      return [x ? h('button', { class: 'who-did', onclick: () => edit(x) }, `“${nameIn(game, life, x)}”`) : h('p', {}, 'A habit since forgotten'),
        h('ul', {}, ...whats.map(({ what, all: some }) => h('li', {}, `${some.reduce((n, y) => n + y.n, 0)} ${what}${some.length > 1 ? `, ${times(some.length)}` : ''}`)))];
    }));
    line.tell(sayPaid(game, life, left.ennui, why.paid), true);
  } };
}

/** What the numbers of a sheet are numbers of. It is said once on each, and on the first few only. */
export const scale = (): HTMLElement => h('p', { class: 'note scale' }, 'A place at its best is a hundred. All places add up.');

/** Whether the last night has more of what a habit is for than if nothing had been changed, or less, just as most nights have for that habit alone. */
export const isAlike = (x: Purpose, undone: Counted, was: Counted): boolean => x.differs && Math.sign(x.now - x.was) === Math.sign(timesOf(x, was) - timesOf(x, undone));
/** What a morning says of the habits: what had been said of what the player had changed, and whether the night kept to it, and what is to be done now. What is known late has a line that is there from the beginning. `edit` leads to the cards of one, and `see` to what there is to do about it. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, see: (x: Habit) => void): { deeds: HTMLElement | false; count: HTMLElement | false; tell(book?: Book): void } {
  const [left, night] = [session.left!, session.night()!];
  const tried = session.tried ? changed(left.habits, session.tried) : [];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const old = (id: number): Habit => left.habits.find((x) => x.id === id && x.on) ?? { ...left.habits[0]!, ...session.tried![id]!.was!, id };
  const names = tried.map(({ id, how }) => ({ id, how, name: sayName(game, life, old(id)) }));
  /** Some words of a line that lead somewhere. */
  const way = (say: string, go: () => void) => h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); go(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); go(); } } }, say);
  /** The name of a habit in a line is the way to its cards. */
  const linked = (text: string, x: Habit): (string | HTMLElement)[] => {
    const name = sayName(game, life, x);
    const [at, now] = [text.indexOf(name), life.habits.find((y) => y.id === x.id)];
    return at < 0 || !now ? [text] : [text.slice(0, at), way(name, () => edit(now)), text.slice(at + name.length)];
  };
  /** A habit, and what is said of it wherever it is spoken of. */
  const verdict = (x: Habit, go: (x: Habit) => void, book?: Book) => {
    const v = verdictOf(game, session, x);
    // Of one that was changed it is known what became of it last night as well. That is the doing of all that was changed together, and so it is only said where this one goes the same way.
    const last = v?.purpose && book?.undone && book.was && isAlike(v.purpose, book.undone, book.was) ? sayPurposeLast(game, life, v.purpose, book.undone, book.was, true) : '';
    return h('li', {}, way(`“${nameIn(game, life, x)}”`, () => go(x)), v ? ` ${numberOf(v)}`.trimEnd() : '', `. ${v ? sayVerdict(game, life, x, v) : ''} ${last}`.trimEnd());
  };
  const one = names.length === 1 ? names[0]! : undefined;
  /** What had been promised is known at once. */
  const promised = session.promised ?? (one ? session.tried![one.id]!.said ?? session.promised : session.promised);
  const came = names.length > 0 ? lateLine('You go through the night once more.') : undefined;
  const each = h('ul', {});
  const door = came && lateDoor('came-to', came.el, each);
  /** What became of what the last of them is for: whoever went to bed over it wants to know that first. */
  const main = came && lateFold('You look for what became of it.', 'came-for two');
  const last = latest(left.habits, session.tried ?? {}, names.map((x) => x.id));
  /** What the last of them is for, or of those that are for nothing that came up last night the last one that is for something else. */
  const aim = (undone: Night, was: Night) => {
    const all = names.map((x) => x.id).sort((a, b) => Number(b === last) - Number(a === last)).map((id) => subjectsOf(game, old(id))[0]!);
    return all.find((x) => timesOf(x, undone) + timesOf(x, was) > 0) ?? all[0]!;
  };
  const count = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const rest = h('ul', {});
  const line = lateFold('You go through nights like this one, each time without one of your habits.', 'harms two', rest);
  /** Each is said once: nobody loses the place that they have come to. */
  let [held, told] = [false, false];
  let through: Book | undefined;
  return {
    deeds: !!door && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names), old(one.id)) : [sayDeeds(names)]), sayPromised(game, promised)), door.el, main && last !== undefined && main.el),
    count: count && h('section', { class: 'morning' }, line.el),
    tell(now) {
      // What is known of the habits comes later than that, and by itself.
      const book = (through = now ?? through);
      if (came && book?.came !== undefined && !held) {
        held = true;
        came.tell(sayCame(book.came, promised));
        if (main && last !== undefined && book.undone && book.was) main.tell(sayPurposeLast(game, life, aim(book.undone, book.was), book.undone, book.was));
      }
      if (told || !allJudged(game, session)) return;
      told = true;
      // Whoever went to bed over the last change looks for that one first.
      const mine = names.flatMap(({ id }) => life.habits.filter((x) => x.id === id && x.on)).sort((a, b) => Number(b.id === last) - Number(a.id === last));
      each.replaceChildren(...mine.map((x) => verdict(x, edit, book)));
      door?.opens(mine.length > 0);
      const all = toDo(life.habits, (x) => verdictOf(game, session, x));
      const [first] = all;
      if (!first) return line.tell('All of your habits can stay as they are.', false);
      rest.replaceChildren(...all.map((x) => verdict(x, see)));
      line.tell(`“${nameIn(game, life, first)}”: ${sayVerdict(game, life, first, verdictOf(game, session, first)!)}${all.length > 1 ? ` And ${all.length - 1} more.` : ''}`, true);
    },
  };
}
