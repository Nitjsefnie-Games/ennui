import { latest, changed, type Clearly, type Evening, type How, type Said } from '../core/evening.ts';
import { gain, MOVED } from '../core/again.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { titleOf } from '../core/habits.ts';
import type { Habit, Life } from '../core/types.ts';
import { askedIn } from '../twists/telling.ts';
import { points } from './again.ts';
import { h } from './dom.ts';
import { lateFold } from './late.ts';
import { headsIn, sayPurposeLast, subjectsOf } from './purpose.ts';
import type { Session } from './session.ts';
import { allJudged, isSaidBefore, judgeOne, numberOf, sayAll, sayBeside, sayVerdict, toDo, verdictOf, weightOf, type Verdict } from './verdict.ts';
import { sayWanted, sayWished } from './wish.ts';
import { capital, nameIn } from './words.ts';
import { times, type Book } from './worth.ts';

/** From so many habits on it is worth counting which of them did good. */
const COUNTED = 4;

/** A habit by the name it goes by now, or by the one it had where it is gone or does something else since. */
export function sayName(game: Game, life: Life, x: Habit): string {
  const cards = ({ when, ifs, dos }: Habit) => JSON.stringify([when, ifs, dos]);
  return `“${life.habits.some((y) => y.id === x.id && cards(y) === cards(x)) ? nameIn(game, life, x) : titleOf(game.pastimes, x, life)}”`;
}

const didTo = (name: string, how: How): string => (how === 'instead' ? `chose ${name}` : DID[how][0](name));
/** One habit that somebody changed before they left, by its `name`, and what it did in the night: that is known at once. Nothing is said of what it did where nobody has written that down. */
export const sayRule = (name: string, how: How, called?: number, did = 0): string =>
  `You ${didTo(name, how)}.${called === undefined ? '' : did > 0 ? ` It did something ${times(did)}` : called > 0 ? ` It was called ${times(called)} and did nothing` : ' Nothing called it'}`;
/** What is said of its worth after that. */
export const sayWorth = ({ odds, idle }: Pick<Verdict, 'odds' | 'idle'>): string => (idle ? '' : odds.better === 0 ? odds.torn ? ', and goes either way' : ', and it comes to much the same' : `, and did ${odds.better > 0 ? 'good' : 'harm'} by about ${points(odds.by)}`);
/** Everything that was changed, by the names of the habits. One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest. */
export const namesOf = (game: Game, life: Life, habits: readonly Habit[], evening: Evening): { id: number; how: How; name: string }[] =>
  changed(habits, evening).map(({ id, how }) => ({ id, how, name: sayName(game, life, habits.find((x) => x.id === id && x.on) ?? { ...habits[0]!, ...evening[id]!.was!, id }) }));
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

/** What a set of changes consists of, by what was done and with every name: whoever is told a number of twenty can count them. */
export const whatChanged = (deeds: readonly { how: How; name: string }[]): HTMLElement =>
  h('ul', { class: 'what-changed' }, ...[...new Set(deeds.map((x) => x.how))].map((how) => { const names = deeds.filter((x) => x.how === how).map((x) => x.name); return h('li', {}, `${names.length} ${KIND[how]}: ${names.join(', ')}.`); }));
const KIND: Record<How, string> = { new: 'new', rewritten: 'rewritten', instead: 'in the place of another', rest: 'laid to rest', woken: 'woken', forgotten: 'forgotten', moved: 'given another turn' };

/** What had been promised of a change: what could be expected, or, where only one night had been asked, what that said, in the words in which it was said then. */
export function sayPromised(game: Game, said: Said | null | undefined, brief = false): string {
  // Nothing is said where nobody could have known, nor in few words that nobody has said anything.
  if (brief && (!said || said.on === 'torn')) return '';
  if (!said) return said === null ? ' Nobody had said what would come of it.' : '';
  if (said.on === 'torn') return ' Nobody could have said what would come of it.';
  const words = !brief && said.p && said.key ? game.pastimes.get(said.p)?.fares?.words[said.key]?.[said.by > 0 ? 0 : 1] : undefined;
  if (said.on) return Math.abs(said.by) < MOVED ? ' No difference was to be expected.' : ` It was to be ${said.by > 0 ? 'better' : 'worse'} by ${brief ? '' : 'about '}${points(said.by)}${words ? ` (${words})` : ''}.`;
  return ` Tried on the night before, it ${Math.abs(said.by) < MOVED ? 'made no difference' : `was ${said.by > 0 ? 'better' : 'worse'} by ${points(said.by)}${words ? ` (${words})` : ''}`}.`;
}
/** What had been promised with a number, and what the night came to: “Births: 21 last night. You had been told 26, and not 9.” Nothing while that is not known yet. */
export function sayCounted(game: Pick<Game, 'pastimes'>, { say, of, was, now, there }: Clearly, counts: Readonly<Record<string, number>>, night?: Book['was']): string {
  const [p, part] = of[0]!.split(/\.(.*)/s) as [string, string];
  // What there was of it is only known once the night has been lived again.
  if (there && !night) return '';
  const n = there ? Math.round(headsIn(game, p, part, night!.parts)) : of.reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  const often = (x: number) => (x === 0 ? 'none' : String(x));
  return `${capital(say)}: ${often(n)} last night. You had been told ${often(now)}, and not ${often(was)}.`;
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
  if (kept === was) return came === was ? 'And so it was.' : came === 0 ? 'So it was, and all in all the night came to the same.' : `So it was, and yet the night went ${how.replace(' for it', '')}.`;
  if (came === was) return `The night went ${how}, but not in that.`;
  // One night has one answer, and the whole of it is the one that counts.
  return came !== 0 ? `This once the night went ${how.replace(' for it', '')}.` : kept === 0 ? 'This once nothing came of it.' : 'Last night it was the other way round.';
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

/** What is shorter than this has room for its worth in two lines of a phone. */
const SHORT = 52;
/** So many letters go into three of them, by and large. */
const ROOM = 112;
/**
 * What a morning says of the habits: first the last one that somebody has changed, what it did and what is said of it, and then whether the night kept to what had been said of all of them together (`deeds`), which does the most good (`finest`), and what is to be done now (`count`). `but` is the one that the worst is put down to, as far as that is known by then, and `named` are those that the best is.
 * What is known late has a line that is there from the beginning. `edit` leads to the cards of one, and `see` to what there is to do about it.
 */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, see: (x: Habit) => void, but: () => number | undefined = () => undefined, named: readonly number[] = []): { deeds: HTMLElement | false; finest: HTMLElement | false; count: HTMLElement | false; tell(book?: Book): void; judge(): Generator<void, void> } {
  const [left, night] = [session.left!, session.night()!];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const names = namesOf(game, life, left.habits, session.tried ?? {});
  const now = (id: number) => life.habits.find((y) => y.id === id && y.on);
  const asked = askedIn(life, night);
  /** The one whose doing somebody went to bed over. */
  const awake = names.filter(({ id }) => left.habits.some((x) => x.id === id && x.on));
  const last = latest(left.habits, session.tried ?? {}, awake.map((x) => x.id).filter((id) => id !== but() && !named.includes(id)));
  const top = awake.find((x) => x.id === last);
  /** A habit, and what is said of it wherever it is spoken of. */
  const verdict = (x: Habit, go: (x: Habit) => void, more = '', among: readonly Habit[] = [x]) => {
    const v = verdictOf(game, session, x);
    return h('li', {}, wayIn(`“${nameIn(game, life, x)}”`, () => go(x)), v ? ` ${numberOf(game, v)}`.trimEnd() : '', `.${more} ${v ? sayVerdict(game, life, x, v, 0, undefined, isSaidBefore(game, session, x, among)) : ''}`.trimEnd());
  };
  /** What came of a habit that was changed, for whoever paid for it. */
  const deed = ({ id }: Pick<Habit, 'id'>): string => { const [n, did] = [asked?.called[id] ?? 0, asked?.did[id] ?? 0]; return !asked ? '' : n === 0 ? ' Nothing called it last night.' : did === 0 ? ` It was called ${times(n)} last night and did nothing.` : ` It did something ${times(did)} last night.`; };
  /** What had been promised is known at once. */
  const promised = session.promised ?? (names.length === 1 ? session.tried![names[0]!.id]!.said ?? session.promised : session.promised);
  let through: Book | undefined;
  /** What had been said of all of them, and then what `came` of it: “Both together were to be better by 4. And so it was.” */
  const said = (brief: boolean, came = '') => {
    const rest = (more: string) => {
      const [it, all] = [`${sayPromised(game, promised, brief)} ${came}${more}`.trim(), names.length === 2 ? 'Both together' : `All ${names.length} together`];
      return names.length === 1 ? it : it.startsWith('It was') ? it.replace('It was', `${all} were`) : it && `${all}: ${it.replace(/^./, (x) => x.toLowerCase())}`;
    };
    const clear = promised?.clear && sayCounted(game, promised.clear, night.counts, through?.was);
    // What was wanted is answered before all else, and where there is room for no more that is all.
    if (clear && promised!.clear!.wanted) return brief ? clear : `${clear} ${rest('')}`;
    // Where nights had no number it is the only one there is.
    if (clear && (promised!.on === 'torn' || Math.abs(promised!.by) < MOVED)) return `${clear} ${came}`.trim();
    return rest(clear && !brief ? ` ${clear}` : '');
  };
  const [full, each] = [h('p', {}), h('ul', {})];
  const came = names.length > 0 ? lateFold(said(true) || 'The page goes through the night once more.', 'came-to two', h('div', {}, full, names.length > 1 && h('p', { class: 'note' }, `These are the ${names.length}: all that you changed since the night before.`), names.length > 1 && whatChanged(names), each)) : undefined;
  const rule = top && sayRule(top.name, top.how, asked && (asked.called[top.id] ?? 0), asked?.did[top.id]);
  const behind = h('ul', {});
  const own = rule === undefined ? undefined : lateFold(rule.endsWith('.') ? rule : `${rule}.`, `rule two${rule.length > SHORT ? ' three' : ''}`, behind);
  const habits = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const rest = h('ul', {});
  const line = lateFold('The page goes through nights like this one, each time without one of your habits.', 'harms two', rest);
  const most = lateFold('The page looks for the one that does the most good.', 'finest two');
  /** Each is said once: nobody loses the place that they have come to. */
  let [told, result] = [false, ''];
  /** That one, unless somebody has written it anew over the morning: what it did is not what that one is worth. */
  const lasts = top && life.habits.find((y) => y.id === top.id && y.on && y.made < night.to);
  /** What it is for is said by its name, also where there was none of it, beside what most nights have of it, and else by how much it is good or harm. */
  const tellRule = () => {
    const [x, v] = [lasts, lasts && verdictOf(game, session, lasts)];
    if (!x || !v || !top) return;
    const [of] = subjectsOf(game, x);
    const aim = v.wish ? sayWished(game, life, v.wish) : v.odds.better >= 0 && of && through?.was ? sayPurposeLast(game, life, of, through.was, 'it', v.purpose) : '';
    // Where there is no room for what is clear nobody is told that it goes either way: behind the line it says what is.
    const worth = asked?.did[x.id] && !v.wish && !(v.odds.better === 0 && v.purpose?.differs) ? sayWorth(v) : '';
    const short = `You ${didTo(top.name, top.how)}.`;
    // No number is cut off by a long name.
    const ways = [...(aim ? [`${short} ${aim}`] : []), !asked ? rule! : `${rule}${worth}.`, worth ? `${short} ${worth.replace(/^, and (it )?/, 'It ')}.` : short];
    own!.tell(ways.find((y) => y.length <= ROOM) ?? ways.at(-1)!);
    behind.replaceChildren(verdict(x, edit, deed(x)));
  };
  return {
    deeds: !!came && h('section', { class: 'morning' }, own ? own.el : h('p', {}, sayDeeds(names)), came.el),
    finest: habits && h('section', { class: 'morning' }, most.el),
    count: habits && h('section', { class: 'morning' }, line.el),
    /** The one that somebody went to bed over does not wait for all the others. */
    *judge() {
      if (!lasts) return;
      yield* judgeOne(game, session, life.habits, lasts);
      tellRule();
    },
    tell(book) {
      // What is known of the habits comes later than that, and by itself.
      through = book ?? through;
      if (came && through?.came !== undefined && !result) {
        result = sayCame(through.came, promised, keptIn(promised, through), gain(through.undone!, through.was!));
        full.textContent = quoted(said(false, result));
        came.tell(said(true, result), true);
      }
      if (told || !allJudged(game, session)) return;
      told = true;
      tellRule();
      // The others stand behind the line, first those that are new: they were paid for.
      const isNew = (id: number) => names.some((y) => y.id === id && y.how === 'new');
      each.replaceChildren(...names.flatMap(({ id }) => (id === lasts?.id ? [] : now(id) ?? [])).sort((a, b) => Number(isNew(b.id)) - Number(isNew(a.id))).map((y) => verdict(y, edit, deed(y))));
      const best = life.habits.flatMap((y) => { const w = y.on ? verdictOf(game, session, y) : undefined; return w && weightOf(w) > 0 ? [{ x: y, v: w }] : []; }).sort((a, b) => weightOf(b.v) - weightOf(a.v))[0];
      most.tell(best?.v.wish ? `“${nameIn(game, life, best.x)}” does most for ${sayWanted(game, best.v.wish)}. ${sayWished(game, life, best.v.wish)}` : best ? `“${nameIn(game, life, best.x)}” does the most good of all your habits, by about ${points(best.v.odds.by)} most nights. ${sayBeside(game, best.x, best.v, 1)}`.trim() : 'None of your habits does much good by itself.', false);
      const all = toDo(life.habits, (y) => verdictOf(game, session, y)).filter((y) => y.id !== but());
      const [first] = all;
      if (!first) {
        const said = sayAll(game, session);
        // Whoever was named above is not to stay as it is.
        const others = but() === undefined ? said : said.replace(/All of them can stay as they are\.$/, 'All the others can stay as they are.');
        return line.tell(others.startsWith('All the others') ? others : `Your habits: ${others.replace(/^./, (y) => y.toLowerCase())}`, false);
      }
      rest.replaceChildren(...all.map((y) => verdict(y, see, '', all)));
      line.tell(`“${nameIn(game, life, first)}”: ${sayVerdict(game, life, first, verdictOf(game, session, first)!)}${all.length > 1 ? ` And ${all.length - 1} more.` : ''}`, true);
    },
  };
}
/** Some words of a line that lead somewhere. */
export const wayIn = (say: string, go: () => void): HTMLElement =>
  h('a', { class: 'cards-of', role: 'button', href: '#', onclick: (e: Event) => { e.preventDefault(); go(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); go(); } } }, say);
