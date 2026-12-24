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
import { sayHeadsFor, type Hand } from './heads.ts';
import { headsIn, sayPurposeLast, subjectsOf } from './purpose.ts';
import type { Session } from './session.ts';
import { allJudged, doesHarm, isGood, isSaidBefore, judgeOne, numberOf, sayAll, sayBeside, sayVerdict, toDo, verdictOf, weightOf, type Verdict } from './verdict.ts';
import { sayMuch, sayWanted, sayWished } from './wish.ts';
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

/** One that was changed in the evening and stands as it stood that night: what is said of it by now, and how often it was called and did something. */
export interface Mine {
  x: Habit;
  v: Verdict;
  called: number;
  did: number;
  /** There is good to be said of it, also where most nights come to the same. */
  good: boolean;
}
/**
 * Of several that were changed the one that did the most good, and the one that did the most harm or was there for nothing. `hand` is the one that makes the difference to how many there are of those whom somebody looks after, which counts more
 * than any number. Where none stands out on a side there is none.
 */
export function extremes(all: readonly Mine[], hand?: Pick<Hand, 'h' | 'by'> | null): { best?: Mine; worst?: Mine } {
  const of = (way: number) => (hand && hand.by * way > 0 ? all.find(({ x }) => x.id === hand.h.id) : undefined);
  const by = [...all].sort((a, b) => weightOf(b.v) - weightOf(a.v));
  const best = of(1) ?? by.find(({ v }) => weightOf(v) > 0) ?? by.find(({ good }) => good);
  const vain = all.filter((m) => m.did === 0).sort((a, b) => b.called - a.called)[0];
  const worst = [of(-1), by.findLast(({ v }) => doesHarm(v)), vain].find((m) => m && m !== best);
  return { ...(best && { best }), ...(worst && { worst }) };
}
/** One of several in two lines, or three: what it is for (`aim`), and where that has no room or is not clear by how much it is good or harm, or `much` it does for what is wanted, before its name, so that no long one cuts that off. */
export function sayMine(name: string, label: string, { v, called, did }: Pick<Mine, 'v' | 'called' | 'did'>, aim = '', much?: string): string {
  if (did === 0) return called > 0 ? `Called ${times(called)} for nothing: ${name}.` : `Never called: ${name}.`;
  // The first word of the label is enough where there is no room for all of it.
  const full = [label, label.split(' ')[0]!].map((x) => `${x}: ${name}. ${aim}`).find((x) => x.length <= ROOM);
  return aim && full ? full : `${label}, ${much ?? (v.odds.better === 0 || (v.odds.better < 0 && !doesHarm(v)) ? times(did) : `by about ${points(v.odds.by)}`)}: ${name}.`;
}
/**
 * What a morning says of the habits: first what the player has changed, the best and the worst of it by name, or the only one, and then whether the night kept to what had been said of all of them together (`deeds`). Which does the most good (`finest`) and what is to be done
 * now (`count`) are of all habits. `but` is the one that the worst is put down to, as far as that is known by then. What is known late has a line that is there from the beginning. `edit` leads to the cards of one, and `see` to what there is to do about it.
 */
export function morning(game: Game, session: Session, edit: (x: Habit) => void, see: (x: Habit) => void, but: () => readonly number[] = () => []): { deeds: HTMLElement[] | false; finest: HTMLElement | false; count: HTMLElement | false; worst(): number | undefined; hear(book: Book): void; tell(book?: Book): void; judge(hand?: Hand | null, many?: string): Generator<void, void> } {
  const [left, night] = [session.left!, session.night()!];
  const { life } = session;
  // One that is not in force goes by what it was when it was: it may have been rewritten before it was laid to rest.
  const names = namesOf(game, life, left.habits, session.tried ?? {});
  const now = (id: number) => life.habits.find((y) => y.id === id && y.on);
  const asked = askedIn(life, night);
  const awake = names.filter(({ id }) => left.habits.some((x) => x.id === id && x.on));
  /** Those that stand as they did, unless somebody has written them anew over the morning: what it did is not what that one is worth. */
  const mine = awake.flatMap(({ id }) => life.habits.find((y) => y.id === id && y.on && y.made < night.to) ?? []);
  const last = latest(left.habits, session.tried ?? {}, awake.map((x) => x.id).filter((id) => !but().includes(id)));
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
  /** Those that have a line of their own, and what was done to the others stands behind the line for all of them. */
  let own: readonly (number | undefined)[] = [];
  const [full, each] = [h('p', {}), h('div', {})];
  const listOthers = () => {
    const others = names.filter(({ id }) => !own.includes(id));
    if (names.length < 2) return;
    if (others.length === 0) return each.replaceChildren();
    // First those that are new: they were paid for.
    each.replaceChildren(h('p', { class: 'note' }, own.some((id) => id !== undefined) ? 'And what else you changed since the night before:' : 'All that you changed since the night before:'),
      h('ul', {}, ...others.sort((a, b) => Number(b.how === 'new') - Number(a.how === 'new')).map(({ id, how, name }) => { const x = now(id); return x ? verdict(x, edit, ` ${capital(KIND[how])}.${deed(x)}`) : h('li', {}, `${name}. ${capital(KIND[how])}.`); })));
  };
  const came = names.length > 0 ? lateFold(said(true) || 'The page goes through the night once more.', 'came-to two', h('div', {}, full, each)) : undefined;
  listOthers();
  const rule = top && sayRule(top.name, top.how, asked && (asked.called[top.id] ?? 0), asked?.did[top.id]);
  /** One line for the only one, and two for the best and the worst of several. */
  const lines = (rule === undefined ? [] : mine.length > 1 ? [`The page looks for the best of the ${mine.length} that you changed.`, 'And for the one that did harm, or nothing.'] : [rule.endsWith('.') ? rule : `${rule}.`])
    .map((say) => { const behind = h('ul', {}); return { behind, line: lateFold(say, `rule two${mine.length > 1 ? ' grows' : rule!.length > SHORT ? ' three' : ''}`, behind) }; });
  const habits = left.habits.filter((x) => x.on).length >= COUNTED && night.to - night.from >= 600;
  const rest = h('ul', {});
  const line = lateFold('The page goes through nights like this one, each time without one of your habits.', 'harms two', rest);
  const most = lateFold('The page looks for the one that does the most good.', 'finest two');
  let harmful: number | undefined;
  /** Each is said once: nobody loses the place that they have come to. */
  let [told, result, chosen] = [false, '', false];
  /** What it is for is said by its name, also where there was none of it, beside what most nights have of it, and else by how much it is good or harm. */
  const tellRule = (at: number, { x, v }: Mine, label = '', aimed = '') => {
    const { name, how } = names.find((y) => y.id === x.id)!;
    const [of] = subjectsOf(game, x);
    const aim = aimed || (v.wish ? sayWished(game, life, v.wish) : v.odds.better >= 0 && of && through?.was ? sayPurposeLast(game, life, of, through.was, 'it', v.purpose) : '');
    // Where there is no room for what is clear nobody is told that it goes either way: behind the line it says what is.
    const worth = asked?.did[x.id] && !v.wish && !(v.odds.better === 0 && v.purpose?.differs) ? sayWorth(v) : '';
    // No number is cut off by a long name.
    if (label) {
      lines[at]!.line.tell(sayMine(`“${nameIn(game, life, x)}”`, label, { v, called: asked?.called[x.id] ?? 0, did: asked?.did[x.id] ?? 0 }, aim, v.wish && sayMuch(game, v.wish)));
      return;
    }
    const [short, did] = [`You ${didTo(name, how)}.`, sayRule(name, how, asked && (asked.called[x.id] ?? 0), asked?.did[x.id]).replace(/\.$/, '')];
    const ways = [...(aim ? [`${short} ${aim}`] : []), !asked ? `${did}.` : `${did}${worth}.`, worth ? `${short} ${worth.replace(/^, and (it )?/, 'It ')}.` : short];
    lines[at]!.line.tell(ways.find((y) => y.length <= ROOM) ?? ways.at(-1)!);
  };
  /** What is said behind each of these lines: what is to be done about one is known later than what it is worth. */
  const sayBehind = () => own.forEach((id, i) => { const x = now(id ?? 0); if (x) lines[i]!.behind.replaceChildren(verdict(x, edit, deed(x))); });
  /** The best and the worst of several, once each of them is known. */
  const choose = (hand?: Hand | null, many = '') => {
    const all = mine.flatMap((x): Mine[] => { const v = verdictOf(game, session, x); return v ? [{ x, v, called: asked?.called[x.id] ?? 0, did: asked?.did[x.id] ?? 0, good: isGood(game, v) }] : []; });
    if (chosen || lines.length === 0 || all.length < mine.length) return;
    chosen = true;
    if (lines.length === 1) {
      const one = all.find(({ x }) => x.id === top!.id);
      if (one) tellRule(0, one);
      own = one ? [one.x.id] : [];
      sayBehind();
      return listOthers();
    }
    const { best, worst } = extremes(asked ? all : all.map((m) => ({ ...m, did: 1 })), hand);
    // What went most wrong has been told by its name already.
    const bad = worst && !but().includes(worst.x.id) ? worst : undefined;
    const aimed = (m: Mine) => (hand && !m.v.wish && m.x.id === hand.h.id ? sayHeadsFor(hand, many) : '');
    const others = [...all].sort((a, b) => weightOf(b.v) - weightOf(a.v) || b.did - a.did).filter((m) => m !== best && m !== worst && !but().includes(m.x.id));
    if (best) tellRule(0, best, 'Best of what you changed', aimed(best));
    else lines[0]!.line.tell('Nothing that you changed does much good by itself.', false);
    // Of one that neither did good nor harm it says nothing to whoever has only just come back, and that stands with the others.
    const second = bad ?? others.find((m) => weightOf(m.v) > 0 || m.good);
    if (second) tellRule(1, second, second === bad ? 'Worst' : 'Good as well', aimed(second));
    else lines[1]!.line.el.hidden = true;
    harmful = bad && doesHarm(bad.v) ? bad.x.id : undefined;
    own = [best?.x.id, second?.x.id];
    sayBehind();
    listOthers();
  };
  return {
    deeds: !!came && [...(lines.length > 0 ? lines.map((x) => x.line.el) : [h('p', {}, sayDeeds(names))]), came.el],
    finest: habits && h('section', { class: 'morning' }, most.el),
    count: habits && h('section', { class: 'morning' }, line.el),
    /** Those that somebody went to bed over do not wait for all the others. */
    *judge(hand, many) {
      for (const x of mine) yield* judgeOne(game, session, life.habits, x);
      choose(hand, many);
    },
    /** The one that has been named as the worst of what was changed. */
    worst: () => harmful,
    /** What is known of the night alone. */
    hear(book) {
      through = book ?? through;
      if (came && through?.came !== undefined && !result) {
        result = sayCame(through.came, promised, keptIn(promised, through), gain(through.undone!, through.was!));
        full.textContent = quoted(said(false, result));
        // What stands in the line whole is not said behind it once more.
        const same = said(false, result).replace(' about ', ' ') === said(true, result);
        full.classList.toggle('same', same);
        came.tell(said(true, result), !same || each.childElementCount > 0);
      }
    },
    /** What is known of the habits comes later than that, and by itself. */
    tell(book) {
      if (book) this.hear(book);
      if (told || !allJudged(game, session)) return;
      told = true;
      choose();
      sayBehind();
      listOthers();
      const best = life.habits.flatMap((y) => { const w = y.on ? verdictOf(game, session, y) : undefined; return w && weightOf(w) > 0 ? [{ x: y, v: w }] : []; }).sort((a, b) => weightOf(b.v) - weightOf(a.v))[0];
      most.tell(best?.v.wish ? `“${nameIn(game, life, best.x)}” does most for ${sayWanted(game, best.v.wish)}. ${sayWished(game, life, best.v.wish)}` : best ? `“${nameIn(game, life, best.x)}” does the most good of all your habits, by about ${points(best.v.odds.by)} most nights. ${sayBeside(game, best.x, best.v, 1)}`.trim() : 'None of your habits does much good by itself.', false);
      const all = toDo(life.habits, (y) => verdictOf(game, session, y)).filter((y) => !but().includes(y.id));
      const [first] = all;
      if (!first) {
        const said = sayAll(game, session);
        // Whoever was named above is not to stay as it is.
        const others = but().length === 0 ? said : said.replace(/All of them can stay as they are\.$/, 'All the others can stay as they are.');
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
