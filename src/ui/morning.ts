import { latest, changed, type How, type Said } from '../core/evening.ts';
import { gain, MOVED } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { askedIn } from '../twists/telling.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { sayPurposeLast, subjectsOf } from './purpose.ts';
import type { Session } from './session.ts';
import { allJudged, numberOf, sayBeside, sayVerdict, toDo, verdictOf } from './verdict.ts';
import { nameIn } from './words.ts';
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
/** So little is hardly to be seen. */
const LITTLE = 20;
/**
 * Whether the one night kept to that: first in what it had been promised for, where that was said, and then as a whole. It is said without a number: there is one already, and one night is a story.
 * `of` is by how much the night had more of what had been promised, or less, and `by` how much better it was, all in all.
 */
export function sayCame(came: -1 | 0 | 1, said?: Pick<Said, 'by' | 'on'> | null, of?: number, by = Infinity): string {
  const was = !said || said.on === 'torn' || Math.abs(said.by) < MOVED ? 0 : Math.sign(said.by);
  const how = `${Math.abs(by) < LITTLE ? 'a little ' : ''}${came > 0 ? 'better' : 'worse'} for it`;
  if (was === 0) return came === 0 ? 'It made no difference to the night.' : `All in all the night went ${how}.`;
  const kept = of === undefined ? came : Math.abs(of) < MOVED ? 0 : Math.sign(of);
  if (kept === was) return came === was ? 'And so it was.' : came === 0 ? 'So it was, and all in all the night came to the same.' : `So it was, and yet the night went ${how}.`;
  if (came === was) return `The night went ${how}, but not in that.`;
  if (kept === 0) return came === 0 ? 'This once nothing came of it.' : of === undefined ? `This once the night went ${how}.` : `Nothing came of that last night, and the night went ${how}.`;
  return of === undefined ? `This once the night went ${how}.` : `Last night it was the other way round${came === 0 ? '' : `, and the night went ${how}`}.`;
}
/** By how much a night had more of what had been promised of a change than without it, or less. Undefined where nobody had said what it would be better in. */
export function keptIn(said: Said | null | undefined, { undone, was }: Pick<Book, 'undone' | 'was'>): number | undefined {
  if (!said?.p || !said.key || !undone || !was) return undefined;
  const mean = (all: readonly number[] = []) => all.reduce((sum, x) => sum + x, 0) / Math.max(1, all.length);
  return mean(was.parts[said.p]?.[said.key]) - mean(undone.parts[said.p]?.[said.key]);
}

/** What has become well since the evening, in no more than so many sentences. */
export const tidings = (game: Pick<Game, 'pastimes'>, { left, life }: Pick<Session, 'left' | 'life'>, most: number): { p: string; say: string }[] =>
  Object.entries(life.pastimes).flatMap(([p, { s }]) => { const was = left?.pastimes[p]?.s; return was === undefined ? [] : (game.pastimes.get(p)!.fares?.mended?.(was, s) ?? []).map((say) => ({ p, say })); }).slice(0, most);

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

/** So many letters are one line of a phone. */
const SHORT = 42;
/** What a morning says of the habits: whether the night kept to what had been said of what the player had changed (`deeds`), which of them does the most good (`finest`), and what is to be done now (`count`). What is known late has a line that is there from the beginning. `edit` leads to the cards of one, and `see` to what there is to do about it. */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, see: (x: Habit) => void): { deeds: HTMLElement | false; finest: HTMLElement | false; count: HTMLElement | false; tell(book?: Book): void } {
  const [left, night] = [session.left!, session.night()!];
  const tried = session.tried ? changed(left.habits, session.tried) : [];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const old = (id: number): Habit => left.habits.find((x) => x.id === id && x.on) ?? { ...left.habits[0]!, ...session.tried![id]!.was!, id };
  const names = tried.map(({ id, how }) => ({ id, how, name: sayName(game, life, old(id)) }));
  /** The name of a habit in a line is the way to its cards. */
  const linked = (text: string, x: Habit): (string | HTMLElement)[] => {
    const name = sayName(game, life, x);
    const [at, now] = [text.indexOf(name), life.habits.find((y) => y.id === x.id)];
    return at < 0 || !now ? [text] : [text.slice(0, at), wayIn(name, () => edit(now)), text.slice(at + name.length)];
  };
  const asked = askedIn(life, night);
  /** What came of a habit that was changed, for whoever paid for it. */
  const deed = ({ id }: Pick<Habit, 'id'>): string => { const [n, did] = [asked?.called[id] ?? 0, asked?.did[id] ?? 0]; return !asked ? '' : n === 0 ? ' Nothing called it last night.' : did === 0 ? ` It was called ${times(n)} last night and did nothing.` : ` It did something ${times(did)} last night.`; };
  /** A habit, and what is said of it wherever it is spoken of. */
  const verdict = (x: Habit, go: (x: Habit) => void, more = '') => {
    const v = verdictOf(game, session, x);
    return h('li', {}, wayIn(`“${nameIn(game, life, x)}”`, () => go(x)), v ? ` ${numberOf(v)}`.trimEnd() : '', `.${more} ${v ? sayVerdict(game, life, x, v) : ''}`.trimEnd());
  };
  const one = names.length === 1 ? names[0]! : undefined;
  /** What had been promised is known at once. */
  const promised = session.promised ?? (one ? session.tried![one.id]!.said ?? session.promised : session.promised);
  const [full, each] = [h('p', { hidden: true }), h('ul', {})];
  const came = names.length > 0 ? lateFold('You go through the night once more.', 'came-to two', h('div', {}, full, each)) : undefined;
  const last = latest(left.habits, session.tried ?? {}, names.map((x) => x.id));
  const habits = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const rest = h('ul', {});
  const line = lateFold('You go through nights like this one, each time without one of your habits.', 'harms two', rest);
  const top = lateFold('You look for the one that does the most good.', 'finest two');
  /** Each is said once: nobody loses the place that they have come to. */
  let told = false;
  let result = '';
  let through: Book | undefined;
  return {
    deeds: !!came && h('section', { class: 'morning' }, h('p', {}, ...(one ? linked(sayDeeds(names), old(one.id)) : [sayDeeds(names)]), sayPromised(game, promised)), came.el),
    finest: habits && h('section', { class: 'morning' }, top.el),
    count: habits && h('section', { class: 'morning' }, line.el),
    tell(now) {
      // What is known of the habits comes later than that, and by itself.
      const book = (through = now ?? through);
      if (came && book?.came !== undefined && !result) {
        result = sayCame(book.came, promised, keptIn(promised, book), gain(book.undone!, book.was!));
        // What is short leaves room for how many of them had anything to do with it.
        const awake = names.filter(({ id }) => left.habits.some((x) => x.id === id && x.on));
        const some = awake.filter(({ id }) => (asked?.did[id] ?? 0) > 0).length;
        if (asked && awake.length > 1 && result.length < SHORT) result += ` ${some === awake.length ? 'All' : some === 0 ? 'None' : some === 1 ? 'One' : some} of ${awake.length === names.length ? 'them' : `the ${awake.length} that were awake`} did something last night.`;
        came.tell(result, false);
      }
      if (told || !allJudged(game, session)) return;
      told = true;
      if (came) {
        // What the last of them is for is said by its name, also where there was none of it, beside what most nights have of it. Of the only one it is the first thing to be read.
        const x = life.habits.find((y) => y.id === last && y.on);
        const [of, worth] = [x && subjectsOf(game, x)[0], x && verdictOf(game, session, x)?.purpose];
        const aim = x && of && book?.was ? sayPurposeLast(game, life, of, book.was, one ? 'it' : `“${nameIn(game, life, x)}”`, worth) : '';
        const all = (one ? [aim, result] : [result, aim]).filter(Boolean).join(' ');
        full.hidden = !aim;
        full.textContent = quoted(all);
        // Whoever went to bed over the last change looks for that one first, and before the others for those that are new: they were paid for.
        const isNew = (id: number) => names.some((y) => y.id === id && y.how === 'new');
        const mine = names.flatMap(({ id }) => life.habits.filter((y) => y.id === id && y.on)).sort((a, b) => Number(b.id === last) - Number(a.id === last) || Number(isNew(b.id)) - Number(isNew(a.id)));
        each.replaceChildren(...mine.map((y) => verdict(y, edit, deed(y))));
        if (all) came.tell(one ? all : result, mine.length > 0 || !!aim);
      }
      const best = life.habits.flatMap((x) => { const v = x.on ? verdictOf(game, session, x) : undefined; return v && v.odds.better > 0 ? [{ x, v }] : []; }).sort((a, b) => b.v.odds.by - a.v.odds.by)[0];
      top.tell(best ? `“${nameIn(game, life, best.x)}” does the most good of all your habits, by about ${points(best.v.odds.by)} most nights. ${sayBeside(game, best.x, best.v, 1)}`.trim() : 'None of your habits does much good by itself.', false);
      const all = toDo(life.habits, (x) => verdictOf(game, session, x));
      const [first] = all;
      if (!first) return line.tell('All of your habits can stay as they are.', false);
      rest.replaceChildren(...all.map((x) => verdict(x, see)));
      line.tell(`“${nameIn(game, life, first)}”: ${sayVerdict(game, life, first, verdictOf(game, session, first)!)}${all.length > 1 ? ` And ${all.length - 1} more.` : ''}`, true);
    },
  };
}
/** Some words of a line that lead somewhere. */
export const wayIn = (say: string, go: () => void): HTMLElement =>
  h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); go(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); go(); } } }, say);
