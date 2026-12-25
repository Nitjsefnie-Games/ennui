import { changes, gain, MOVED } from '../core/again.ts';
import type { Game } from '../core/game.ts';
import { cardsIn, placeOf, priceOf, refusal } from '../core/habits.ts';
import { OTHERS, SURE, type Brief, type Odds } from '../core/odds.ts';
import type { Beside } from '../core/save.ts';
import type { Habit, HabitDraft, Input, Life } from '../core/types.ts';
import { MOST, SLATE, withSlate } from '../twists/tasks.ts';
import { points, sayChanges, sayFor as saySide } from './again.ts';
import { brief } from './brief.ts';
import { h } from './dom.ts';
import { inFrames } from './frames.ts';
import { blank, sayShort } from './habits.ts';
import { askedOn, asTold, liveOthers, mindedOf, moreSoFar, nightAhead, nightsSoFar, oddsBetween, purposeSoFar, sayHeldUp, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { countedBy, nameSubject, timesOf, wentOnce, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { SPARE } from './spoilt.ts';
import type { Place } from './tasks.ts';
import { sayFor } from './together.ts';
import { slateWith } from './tries.ts';
import { saySplit, saySure } from './verdict.ts';
import { isSameAsWish, sayWanted, sayWished, subjectOf, wishBetween, type Wished } from './wish.ts';
import { capital, nameIn, sentencesOf } from './words.ts';

/** Habits that only make sense together, tried together before anybody pays for one of them: the same four nights with all of them, and with each by itself. Nobody has asked for anything here, so each night is held against itself as it is without them. */

export interface Around {
  game: Game;
  session: Session;
  open(title: string, body: HTMLElement, at?: Place): void;
  where(on?: Element): Place;
  /** Opens the editor on one of them, as the `at`th, and leads back to `back`. */
  edit(habit: HabitDraft, back: () => void, slate: { at: number; put(draft: HabitDraft): boolean; over: Over }): void;
  /** All of it is theirs now, or gone. */
  done(): void;
}
/** What stands over the cards of one while it is written. */
export interface Over { el: HTMLElement; live(habits: readonly Habit[]): void }

/** With more of them each by itself would be a page of numbers. */
const ALONE = 4;
/** So many habits are named before the rest. */
const FEW = 6;

/** Nights with some of them: what the line is called, and how a sentence about it begins. */
interface Row { say: string; who: string; slate: Beside }
/** All of them together first, and then each by itself where there are several. `now` is the place of the one that is being written, which needs no name. */
export function rowsOf(game: Game, life: Life, all: Beside, now?: number): Row[] {
  const { drafts, struck } = all;
  const [n, those] = [drafts.length + struck.length, { ...life, habits: withSlate(life.habits, all, life.now) }];
  const alone = [
    ...drafts.map((x, i): Row => {
      const name = `“${nameIn(game, those, { ...x, id: SLATE + i })}”`;
      return { say: i === now ? 'only this one' : `only ${name}`, who: i === now ? 'With this one alone' : `With ${name} alone`, slate: { drafts: [x], struck: [] } };
    }),
    ...struck.flatMap((id): Row[] => {
      const x = life.habits.find((y) => y.id === id);
      return x ? [{ say: `only without “${nameIn(game, life, x)}”`, who: `With only “${nameIn(game, life, x)}” left out`, slate: { drafts: [], struck: [id] } }] : [];
    }),
  ];
  if (n < 2) return alone.map((x) => ({ ...x, say: now === undefined ? x.say.replace(/^only /, '') : 'this one', who: struck.length > 0 ? 'Without it' : 'With it' }));
  // One that is left out is none that there would be more of.
  const both = struck.length > 0 ? 'all of it' : n === 2 ? 'both' : `all ${n}`;
  return [{ say: both, who: `With ${both}`, slate: all }, ...(n <= ALONE ? alone : [])];
}

/** What there is to say of the nights with some of them. */
export interface Comes { odds: Odds; /** Which way each of those nights goes, by the numbers that stand there. */ ways: readonly number[]; minded: readonly Minded[]; more?: Often | undefined; wish?: Wished | undefined; purpose: string; idle: readonly Idle[] }
/** One that never does anything on these nights, and what is in its way, where something calls it. */
export interface Idle { id: number; name: string; asked: number; why?: string }
/** That it comes to the same, said so that it is true beside numbers that are not. */
function sayEven(who: string, ways: readonly number[]): string {
  if (ways.every((x) => x === 0)) return `${who} most nights come to the same.`;
  const [on, same] = [who.replace(/^With/, 'with'), `over ${ways.length === SURE ? 'eight' : 'four'} nights it comes to about the same`];
  return [1, -1].every((way) => ways.includes(way)) ? `It goes up and down ${on}, and ${same}.` : `${capital(same)} ${on}.`;
}
/** It in a few sentences, what somebody wants or minds before what all places come to. */
export function sayComes(game: Game, life: Life, { who, slate }: Pick<Row, 'who' | 'slate'>, { odds, ways, minded, more, wish, purpose, idle }: Comes): string {
  const several = slate.drafts.length + slate.struck.length > 1;
  const [only] = idle;
  if (!several && only && slate.drafts[0]?.id === undefined) return `${who} nothing is otherwise: ${only.asked === 0 ? 'nothing calls it' : 'it never does anything'} on nights like this one.${only.why ? ` ${only.why}` : ''}`;
  const { better, by, torn, split } = odds;
  const [why] = saySide(game, odds.changes, better);
  const main = torn ? (split ? saySplit(game, odds, undefined, who.replace(/^With/, 'with')) : `${who} some nights are better, and some worse.`)
    : better === 0 ? sayEven(who, ways) : `${who} most nights are ${better > 0 ? 'better' : 'worse'}, by ${points(by)}${saySure({ odds, wish: undefined })}${why ? `: ${why}` : ''}.`;
  const count = (n: number) => (n === 0 ? 'none' : String(n));
  const often = (x: Often) => `${capital(x.say)}: ${count(x.now)}${x.there ? '' : ' a night'}, and ${count(x.was)} as it is.`;
  // What is lost comes before what is gained: whoever pays for it had better have read that.
  const [first] = [...minded].sort((a, b) => Number(a.good) - Number(b.good));
  return [wish && sayWished(game, life, wish, several), main, purpose, first ? (first.often ? often(first.often) : `${capital(first.say)}.`) : !purpose && more && often(more),
    ...(several ? idle.map((x) => `“${x.name}” ${x.asked === 0 ? 'is never called on them' : 'never does anything on them'}.${x.why ? ` ${x.why}` : ''}`) : [])].filter(Boolean).join(' ');
}

/** What all of it takes, one after the other as it would be paid for, and why it cannot be had, if it cannot. Nothing of it is done. */
export function billOf(game: Game, life: Life, slate: Beside): { n: number; no: string } {
  const rich = Number.MAX_SAFE_INTEGER / 2;
  const inputs: Input[] = [...slate.struck.map((id): Input => ({ do: 'rest', id, on: false })), ...slate.drafts.map((habit): Input => ({ do: 'write', habit }))];
  let [now, n]: [Life, number] = [{ ...life, ennui: rich }, 0];
  for (const x of inputs) {
    if (x.do === 'write') n += priceOf(now, game.pastimes, x.habit).n;
    const next = game.step(now, x);
    if (next === now) return { n, no: (x.do === 'write' && refusal(now, game.pastimes, x.habit)) || 'Not all of it can be had.' };
    now = next;
  }
  return { n, no: sayShort(life, n) };
}

/** Pays for all of it, or for nothing: what it takes may be another matter by now than when it was read. Says whether it has. */
export function keepsAll(game: Game, session: Session): boolean {
  const { drafts, struck } = session.beside;
  if (billOf(game, session.life, { drafts, struck }).no) return false;
  if (struck.length > 0) session.lay(struck);
  for (const habit of drafts) session.send({ do: 'write', habit });
  session.triesTogether();
  return true;
}

export class Pair {
  readonly #to: Around;
  constructor(to: Around) { this.#to = to; }

  get #slate(): Beside { return this.#to.session.beside; }
  /** One that is being written goes there, beside whatever is there, and in the place of what stood there for the same habit. */
  begins(draft: HabitDraft): void {
    const { life } = this.#to.session;
    this.#to.session.triesTogether(slateWith(this.#slate, life.habits, undefined, draft));
    const own = life.habits.find((x) => x.id === draft.id);
    this.show(undefined, own && !this.#slate.drafts.some((x) => x.id === own.id) ? `“${nameIn(this.#to.game, life, own)}” is yours as it stands, and is there on all of these nights.` : '');
  }
  get isFull(): boolean { return this.#slate.drafts.length >= MOST; }
  /** The way back to it from the page of habits. */
  way(): HTMLElement | false {
    const { drafts, struck } = this.#slate;
    const n = drafts.length + struck.length;
    return n > 0 && h('button', { onclick: () => this.show() }, `Tried together: ${n}`);
  }

  /** The numbers of four nights, a line for all of them together and one for each by itself, with what there is to say of that below. */
  #table(short = false, folds = short): { el: HTMLElement; live(slate: Beside, now?: number): void } {
    const { game, session } = this.#to;
    const body = h('tbody', {});
    const caption = h('caption', { class: short && 'unseen' });
    const [said, more] = [h('p', { class: 'came-of-it', role: 'status' }), h('p', { class: 'came-of-it more', role: 'status', hidden: true })];
    const el = h('div', { class: `nights-asked pair${short ? ' brief' : ''}` }, h('table', {}, caption, body), ...(folds ? [brief(said, more)] : [said, more]));
    let turn = 0;
    return { el, live: (slate, now) => {
      const mine = ++turn;
      const { life, wish } = session;
      const [eve, seconds, rows] = [tonight(game, session), nightAhead(session), rowsOf(game, life, slate, now)];
      const [was, wanted] = [{ life: eve, habits: life.habits }, wish && subjectOf(wish)];
      const evenings = rows.map((x): Eve => ({ life: eve, habits: withSlate(life.habits, x.slate, life.now) }));
      caption.textContent = wanted ? `Four nights like this one: ${sayWanted(game, wanted)}` : `Four nights, better or worse for ${rows.length > 1 ? 'them' : 'it'}`;
      const cells = rows.map(() => Array.from({ length: OTHERS }, () => { const key = h('button', { disabled: true }, '…'); return { el: h('td', { class: 'waits' }, key), key }; }));
      body.replaceChildren(...rows.map((x, i) => h('tr', {}, h('th', { scope: 'row' }, x.say), ...cells[i]!.map((c) => c.el))));
      el.classList.add('not-known');
      said.textContent = rows.length === 0 ? '' : 'No answer yet. The page tries four nights.';
      [more.textContent, more.hidden] = ['', true];
      const says: string[] = [];
      const tell = () => { [said.textContent, more.textContent] = [says[0] ?? '', says.slice(1).join(' ')]; more.hidden = says.length < 2; };
      const press = (i: number, k: number, pair: readonly [Brief, Brief]) => () => {
        for (const row of cells) for (const c of row) c.el.classList.toggle('told', c === cells[i]![k]);
        [said.textContent, more.hidden] = [sayNight(game, k, rows[i]!, pair, wanted), true];
      };
      inFrames((function* (this: Pair): Generator<void, void> {
        for (const [i, evening] of evenings.entries()) {
          yield* liveOthers(game, seconds, [was, evening]);
          nightsSoFar(seconds, was, evening).forEach((pair, k) => {
            const { el: cell, key } = cells[i]![k]!;
            const by = wanted ? wishedBy(game, wanted, pair) : gain(...pair);
            const way = wayOf(game, pair, wanted);
            key.textContent = way === 0 ? '0' : `${by > 0 ? '+' : '−'}${wanted ? Math.abs(by) : points(by)}`;
            cell.className = way > 0 ? 'met' : way < 0 ? 'missed' : 'same';
            key.disabled = false;
            key.setAttribute('aria-label', `Night ${k + 1}, ${rows[i]!.say}: ${key.textContent}`);
            key.onclick = press(i, k, pair);
          });
        }
        el.classList.remove('not-known');
        for (const [i, evening] of evenings.entries()) {
          // It is what somebody pays for all of them by, so it is asked of twice as many nights as each by itself, and all but one of them have to agree.
          const nights = i === 0 ? SURE : OTHERS;
          const odds = asTold(life, yield* oddsBetween(game, seconds, was, evening, nights));
          const wished = yield* wishBetween(game, session, was, evening);
          const comes = this.#comes(was, evening, rows[i]!.slate, odds, wished, nights);
          const idle: Idle[] = [];
          for (const x of comes.idle) idle.push(x.asked === 0 ? x : { ...x, why: yield* sayHeldUp(game, life, seconds, evening, x.id) });
          says.push(sayComes(game, life, rows[i]!, { ...comes, idle }));
          tell();
        }
      }).call(this), () => mine === turn && el.isConnected);
    } };
  }
  /** What else is known of those nights once they have been lived. */
  #comes(was: Eve, now: Eve, slate: Beside, odds: Odds, wish: Wished | undefined, nights: number): Comes {
    const { game, session } = this.#to;
    const [{ life }, seconds] = [session, nightAhead(session)];
    const [purposes, those] = [slate.drafts.map((x) => purposeSoFar(game, seconds, was, now, x, nights)).map((x) => (x?.differs && !isSameAsWish(wish, countedBy(x)) ? x : undefined)), { ...life, habits: [...now.habits] }];
    const told = purposes.flatMap((x) => (x ? countedBy(x) : []));
    const idle = slate.drafts.flatMap((x, i) => { const on = askedOn(seconds, now, SLATE + i); return on?.did === 0 ? [{ id: SLATE + i, name: nameIn(game, those, { ...x, id: SLATE + i }), asked: on.asked }] : []; });
    const wanted = session.wish && subjectOf(session.wish);
    return { odds, ways: nightsSoFar(seconds, was, now, odds.nights ?? nights).map((pair) => wayOf(game, pair, wanted)), wish, idle, purpose: sayFor(game, life, purposes), more: moreSoFar(game, life, seconds, was, now, nights), minded: mindedOf(game, life, seconds, was, now).filter((x) => !x.of || !(told.includes(x.of) || isSameAsWish(wish, [x.of]))) };
  }

  show(at?: Place, note = ''): void {
    const { game, session, open, where, edit, done } = this.#to;
    const { life } = session;
    const slate = this.#slate;
    const { drafts, struck } = slate;
    const here = (e?: Event) => { const place = where(e?.currentTarget as Element | undefined); return () => this.show(place); };
    const to = (now: Beside, e?: Event) => { const back = here(e); session.triesTogether(now); back(); };
    const write = (x: HabitDraft, i: number, back: () => void) => edit(x, back, { at: i, over: this.#over(i, x.id), put: (y) => { session.triesTogether({ drafts: drafts.toSpliced(i, 1, y), struck }); return true; } });
    const all = { ...life, habits: withSlate(life.habits, slate, life.now) };
    const line = (name: string, note: string, off: Beside, open?: (e: Event) => void) => h('div', { class: 'in-hand' }, open ? h('button', { class: 'wide', onclick: open }, h('span', {}, name), h('small', {}, note)) : h('div', { class: 'left-out' }, h('s', {}, name), h('small', {}, note)),
      h('button', { class: 'strike', 'aria-label': `Take ${name} off the slate`, onclick: (e: Event) => to(off, e) }, 'take off'));
    const table = this.#table(false, drafts.length + struck.length > 2);
    const warns = h('p', { class: 'spoils', role: 'status' });
    const [n, bill] = [drafts.length + struck.length, billOf(game, life, slate)];
    const keep = () => { if (keepsAll(game, session)) done(); else here()(); };
    const near = nearest(life, slate);
    const own = (x: Habit) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => write(plain(x), drafts.length, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`)),
      h('button', { class: 'strike', 'aria-label': `Try it without “${nameIn(game, life, x)}”`, onclick: (e: Event) => to({ drafts, struck: [...struck, x.id] }, e) }, 'without'));
    const last = drafts.at(-1);
    open('Tried together', h('div', { class: 'asked together-tried' },
      note && h('p', { class: 'note' }, note), table.el, warns,
      h('div', { class: 'on-slate-now' },
        ...drafts.map((x, i) => line(`“${nameIn(game, all, { ...x, id: SLATE + i })}”`, x.id === undefined ? `${cardsIn(x)} cards. Not yours yet` : 'Yours, in other words', { drafts: drafts.toSpliced(i, 1), struck }, (e) => write(x, i, here(e)))),
        ...struck.flatMap((id) => { const x = life.habits.find((y) => y.id === id); return x ? [line(`“${nameIn(game, life, x)}”`, 'Left out', { drafts, struck: struck.filter((y) => y !== id) })] : []; })),
      !this.isFull && h('button', { class: `wide${n < 2 ? ' main' : ''}`, onclick: (e: Event) => write(blank(last ? placeOf(last) : session.page || life.at), drafts.length, here(e)) }, n === 0 ? 'Write one' : 'Write another beside it'),
      !this.isFull && near.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, 'Put one of yours beside it, in other words'), ...near.slice(0, FEW).map(own), near.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${near.length - FEW} more`), ...near.slice(FEW).map(own)) : ''),
      h('p', { class: 'note' }, 'They are only tried, on these four nights, and that is free. Elsewhere your habits go on as they are.'),
      n > 0 && h('div', { class: 'row foot' }, !!bill.no && h('span', { class: 'unread' }, bill.no),
        h('button', { class: n > 1 && 'main', disabled: bill.no !== '', onclick: keep }, `${struck.length > 0 ? 'So be it' : n === 1 ? 'Keep it' : n === 2 ? 'Keep both' : `Keep all ${n}`}${bill.n > 0 ? ` (${bill.n} ennui)` : ''}`),
        h('button', { onclick: () => { session.triesTogether(); done(); } }, n === 1 ? 'Let it go' : n === 2 ? 'Neither' : 'None of it'))), at);
    table.live(slate);
    // The numbers of a night that is asked for are where that night is. What is on its own slate is numbered from the same number on.
    const apart = all.habits.map((x) => (x.id >= SLATE ? { ...x, id: x.id + MOST } : x));
    if (n > 0) inFrames((function* (): Generator<void, void> { warns.textContent = sentencesOf(yield* session.spoils(apart))[0] ?? ''; })(), () => warns.isConnected, SPARE);
  }

  /** The same four nights over the cards of the one that is being written there, as the `at`th. */
  #over(at: number, id: number | undefined): Over {
    const { session } = this.#to;
    const table = this.#table(true);
    const slate = this.#slate;
    return { el: h('section', { class: 'asked', 'aria-label': 'Tried together' }, table.el), live: (habits) => {
      const mine = habits.find((x) => x.id === (id ?? session.life.nextHabit) && x.when.key !== '');
      if (!mine) return table.live({ ...slate, drafts: slate.drafts.toSpliced(at, 1) });
      table.live(slateWith(slate, session.life.habits, at, mine), at);
    } };
  }
}

const wishedBy = (game: Game, x: Subject, [was, now]: readonly [Brief, Brief]): number => Math.round(timesOf(game, x, now)) - Math.round(timesOf(game, x, was));
/** Whether one night is better for them (1) or worse (-1), or neither, as its number says. */
const wayOf = (game: Game, pair: readonly [Brief, Brief], wanted?: Subject): number => { const by = gain(...pair); return wanted ? wentOnce(game, wanted, ...pair) : Math.abs(by) < MOVED ? 0 : Math.sign(by); };
/** What one night comes to with some of them, and in what. */
function sayNight(game: Game, k: number, { who }: Row, [was, now]: readonly [Brief, Brief], wanted?: Subject): string {
  const by = gain(was, now);
  const count = (night: Brief) => Math.round(timesOf(game, wanted!, night));
  const most = wanted ? ` ${nameSubject(game, undefined, wanted)}: ${count(now)}, and ${count(was)} as it is.` : '';
  const how = Math.abs(by) < MOVED ? 'it comes to the same' : `it is ${by > 0 ? 'better' : 'worse'} by ${points(by)}`;
  return `Night ${k + 1}.${most} ${who} ${how}. ${sayChanges(game, changes(was, now), by)}`.trim();
}
const plain = ({ id, name, when, ifs, dos }: Habit): HabitDraft => ({ id, name, when, ifs, dos });
/** Those that can be put beside these, whoever does the same or waits for the same first, and then those of their places. */
function nearest(life: Life, { drafts, struck }: Beside): Habit[] {
  const deeds = new Set(drafts.flatMap((x) => x.dos.map((d) => `${d.p}.${d.key}`)));
  const [waits, places] = [new Set(drafts.map((x) => `${x.when.p}.${x.when.key}`)), new Set(drafts.map(placeOf))];
  const near = (x: Habit) => (x.dos.some((d) => deeds.has(`${d.p}.${d.key}`)) ? 4 : 0) + (waits.has(`${x.when.p}.${x.when.key}`) ? 2 : 0) + (places.has(placeOf(x)) ? 1 : 0);
  return life.habits.filter((x) => x.on && !x.nature && !struck.includes(x.id) && !drafts.some((y) => y.id === x.id)).sort((a, b) => near(b) - near(a));
}
