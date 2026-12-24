import { LONG } from '../core/evening.ts';
import { BLANK_COST, type Game } from '../core/game.ts';
import { cardsIn, placeOf, refusal } from '../core/habits.ts';
import { OTHERS } from '../core/odds.ts';
import { isMet, placesIn } from '../core/tasks.ts';
import type { Habit, HabitDraft, Life, Need, Tick } from '../core/types.ts';
import { GIFTS, isFor, lastSlate, MOST, needsOf, specOf, TASKS, tasksOf, withSlate, SLATE, type Asked, type Gift, type Slate } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { blank } from './habits.ts';
import { eveOf, leaving, NIGHT, nightAhead } from './odds.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { inTheWay, sayCame, sayStill, sumOf, times, tryNight, type Tried } from './trial.ts';
import { capital, nameIn } from './words.ts';

/** Nights that somebody asks for: what is wanted, what the habits there are would make of it on nights like this one, and what came of it. */

/** By how much all of it is so, where that is a matter of more and less. */
function sayMet(needs: readonly Need[], tried: readonly Tried[]): string {
  return needs.flatMap((need, i) => {
    if (need.of === 'evening' || need.of === 'morning') return [];
    const all = tried.map((x) => Number(sayCame(need, x.came[i]!)));
    const [least, most] = [Math.min(...all), Math.max(...all)];
    return [`${capital(need.say)}: ${least === most ? `${least} each time` : `between ${least} and ${most}`}.`];
  }).join(' ');
}

const LENT = 'All of this is lent to you for the night, for nothing. In the morning it is gone, but for what you want to keep.';
const COUNT = ['none', 'one', 'two', 'three', 'all'] as const;
const GIFT: Readonly<Record<Gift, string>> = {
  chalk: 'They have left a piece of chalk. From now on a habit can make a mark on the door frame, and wipe the marks off, and any habit can ask how many there are.',
  egg: 'They have left an egg timer. From now on a habit can turn it, and another can wait for it to ring, or ask whether it is running.',
};

export interface Around {
  game: Game;
  session: Session;
  /** The page on the screen. */
  shown(): string;
  open(title: string, body: HTMLElement): void;
  close(): void;
  /** What a place looks like, in a sentence. */
  describe(p: string, life: Life): string;
  deed(key: string, args?: Record<string, string>): boolean;
  /** Opens the editor, and leads back to `back`. With a `slate` what is written goes there, as the `at`th, and is nobody's yet. */
  edit(habit: HabitDraft, back: () => void, slate?: { at: number; put(draft: HabitDraft): boolean }): void;
  /** Something has been changed. */
  done(): void;
}

const sayMany = (n: number, what: string) => `${n === 0 ? 'No' : n === 1 ? 'One' : n} ${what}${n === 1 ? '' : 's'}`;
/** This life with these habits in it, so that each has a name that tells it from the others. */
const among = (life: Life, habits: readonly Habit[]): Life => ({ ...life, habits: [...habits] });

export class Nights {
  readonly #to: Around;
  /** The evening as it is, for as long as time stands still: whatever is tried is tried on the same one. */
  #eve: { key: string; life: Life } | undefined;
  readonly #known = new Map<string, Tried>();
  constructor(to: Around) { this.#to = to; }

  get #task(): Asked | null { return tasksOf(this.#to.session.life)?.now ?? null; }

  /** When it was asked that has last been listened to. */
  #heard = -1;
  get #slate(): Slate { return tasksOf(this.#to.session.life)?.slate ?? { drafts: [], struck: [] }; }
  /** Whoever writes something for it has said that they will see to it. */
  #take(): void { if (!this.#task?.taken) this.#to.deed('take'); }
  /** The one that stands at this place on the slate, or a new one: whoever changes anything has another slate, with others on it that only look the same. */
  #write(place: number | undefined, back: () => void): void {
    const { game, session, edit, deed } = this.#to;
    this.#take();
    const { drafts } = this.#slate;
    const at = place ?? drafts.length;
    edit(drafts[at] ?? blank(game, session.life, placesIn(needsOf(game.pastimes, this.#task!))[0]!), back, { at, put({ id: _, ...mine }) {
      return deed('note', { at: place === undefined ? '' : String(at), draft: JSON.stringify(mine) });
    } });
  }

  /** This evening with what is asked for in it, as somebody would leave it now. */
  #evening(): Life {
    const { game, session } = this.#to;
    const { life } = session;
    const key = JSON.stringify([life.seed, life.no, life.now, this.#task]);
    if (this.#eve?.key !== key) {
      // What is lent is among the habits that are tried, and not to be there twice.
      const place = life.pastimes[TASKS]!;
      const bare: Life = { ...life, pastimes: { ...life.pastimes, [TASKS]: { ...place, s: { ...(place.s as object), slate: { drafts: [], struck: [] } } } } };
      this.#eve = { key, life: leaving(game, bare, life.at || session.page) };
      this.#known.clear();
    }
    return this.#eve.life;
  }
  /** How long a night is. A break in the evening is none of those that somebody asks for. */
  get #seconds(): Tick { const ahead = nightAhead(this.#to.session); return ahead < LONG ? NIGHT : ahead; }
  /** Tries these habits on nights like this one, and tells after each of them what is known. */
  *#tries(habits: readonly Habit[], tell: (all: readonly Tried[]) => void): Generator<void, readonly Tried[]> {
    const { game } = this.#to;
    const [eve, seconds, all]: [Life, Tick, Tried[]] = [this.#evening(), this.#seconds, []];
    const print = JSON.stringify(habits.filter((x) => x.on).map(({ id, when, ifs, dos }) => [id, when, ifs, dos]));
    for (let i = 1; i <= OTHERS; i++) {
      const key = `${i} ${seconds} ${print}`;
      const one = this.#known.get(key) ?? (yield* tryNight(game, yield* eveOf(game, eve, i), habits, seconds));
      this.#known.set(key, one);
      all.push(one);
      tell(all);
    }
    return all;
  }

  /**
   * The numbers of four nights, a line for each thing that has to be so, and below them what was in the way, or that all of it is so. Whoever is changing something (`had` are the habits without that) sees
   * under each number what it was before: so it is known which way a word goes also where it is not enough.
   */
  #table(brief = false): { el: HTMLElement; live(habits: readonly Habit[], then?: (all: readonly Tried[]) => void, had?: readonly Habit[], id?: number): void } {
    const { game, session } = this.#to;
    const task = this.#task!;
    const needs = needsOf(game.pastimes, task);
    const cells = needs.map(() => Array.from({ length: OTHERS }, () => ({ el: h('td', {}, h('span', {}, '…')), was: h('small', {}) })));
    for (const row of cells) for (const { el, was } of row) el.append(was);
    const rows = needs.map((need, i) => h('tr', {}, h('th', { scope: 'row' }, need.say), ...cells[i]!.map((x) => x.el)));
    const said = h('p', { class: 'came-of-it', role: 'status' });
    /** How it stood in the morning after one of those nights, for whoever wants to know what lay there in the place of what was wanted. */
    const looks = brief ? undefined : h('details', { class: 'by-place how-it-stood' }, h('summary', {}, 'How it stood in those mornings'));
    const el = h('div', { class: `nights-asked${brief ? ' brief' : ''}` },
      h('table', {}, h('caption', { class: brief && 'unseen' }, 'Four nights like this one'), h('tbody', {}, ...rows)), said, looks);
    let turn = 0;
    return { el, live: (habits, then, had, id) => {
      const mine = ++turn;
      for (const row of cells) for (const cell of row) cell.el.className = 'waits';
      const tell = (all: readonly Tried[]) => all.forEach(({ came }, k) => came.forEach((x, i) => {
        const cell = cells[i]![k]!;
        const { n } = cell.was.dataset;
        cell.was.textContent = n === undefined || n === sayCame(needs[i]!, x) ? '' : n;
        cell.el.firstElementChild!.textContent = sayCame(needs[i]!, x);
        cell.el.className = x.ok ? 'met' : 'missed';
        cell.el.setAttribute('aria-label', `${sayCame(needs[i]!, x)}, ${x.ok ? 'as they want it' : 'not what they want'}`);
      }));
      const [tries, before] = [this.#tries(habits, tell), had && this.#tries(had, () => {})];
      inFrames((function* (this: Nights): Generator<void, void> {
        const was = before && (yield* before);
        // What was so before stands there while the other nights are lived, and says where one comes from.
        was?.forEach(({ came }, k) => came.forEach((x, i) => { const { was: small } = cells[i]![k]!; small.dataset.n = sayCame(needs[i]!, x); }));
        const all = yield* tries;
        const good = all.filter((x) => isMet(x.came)).length;
        const way = inTheWay(game, among(session.life, habits), needs, all, habits, (i, n) => specOf(game.pastimes, task)!.amiss[i]!(task.d, n));
        const still = id !== undefined && !!was && good < OTHERS && all.every((x, k) => x.came.every((y, i) => y.n === was[k]!.came[i]!.n));
        el.classList.toggle('all-met', good === OTHERS);
        // Over the cards there is room for what somebody is working at, and not for what has been so all the while.
        if (brief) rows.forEach((row, i) => { row.hidden = good < OTHERS && needs.length > 2 && all.every((x) => x.came[i]!.ok) && (was ?? []).every((x) => x.came[i]!.ok); });
        said.textContent = good === OTHERS ? `${['All four are what they want.', sayMet(needs, all)].filter(Boolean).join(' ')} They have heard, and are getting out their good shoes. Tonight is a fifth.` : `${capital(COUNT[good]!)} of the four ${good < 2 ? 'is' : 'are'} what they want.${way ? ` ${way.say}` : ''}`;
        looks?.replaceChildren(looks.firstElementChild!, ...all.map(({ last }, k) => h('p', {}, h('b', {}, `${k + 1}. `), placesIn(needs).map((p) => this.#to.describe(p, last)).join(' '))));
        then?.(all);
        if (still) said.textContent = yield* sayStill(game, yield* eveOf(game, this.#evening(), 1), habits, this.#seconds, id, all);
      }).call(this), () => mine === turn && el.isConnected);
    } };
  }

  /** Somebody asks, and nobody has said yet whether they will see to it. */
  offer(): Offer[] {
    const { game, shown } = this.#to;
    const task = this.#task;
    const spec = task && !task.taken && specOf(game.pastimes, task);
    // Somebody who has not been heard yet comes before all else.
    return spec ? [{ key: ` asked ${task.p} ${task.key}`, ...(this.#heard !== task.at && { first: true as const }), p: '', say: 'Hear what they ask for', note: `${task.p === shown() ? '' : `${game.pastimes.get(task.p)!.name}: `}${spec.called(task.d)}`, go: () => this.show() }] : [];
  }
  /** A line on the page of habits, from which it is opened. */
  entry(): HTMLElement | false {
    const s = tasksOf(this.#to.session.life);
    const spec = s?.now && specOf(this.#to.game.pastimes, s.now);
    const asked = s?.shut ? h('p', { class: 'asked-for' }, 'Somebody would have liked to ask you for something. ', h('button', { onclick: () => { this.#to.deed('open'); this.show(); } }, 'Ask what it was'))
      : !!spec && h('button', { class: 'wide asked-for', onclick: () => this.show() }, h('span', {}, `They ask for ${spec.called(s!.now!.d)}`), h('small', {}, s!.now!.taken ? 'See what your habits would make of it' : 'You have not said yet whether you will see to it'));
    const lent = this.#lentLast(() => {}).length > 0 && h('button', { class: 'wide asked-for', onclick: () => this.#showLoan() }, h('span', {}, 'What was lent to you last night'), h('small', {}, 'It can still be kept'));
    return !!(asked || lent) && h('div', {}, asked, lent);
  }
  #showLoan(): void {
    const all = this.#lentLast(() => this.#showLoan());
    if (all.length === 0) return this.#to.close();
    this.#to.open('What was lent to you', h('div', {}, ...all));
  }

  show(): void {
    const { game, session, open, close, deed, edit } = this.#to;
    const task = this.#task;
    const spec = task && specOf(game.pastimes, task);
    this.#heard = task?.at ?? -1;
    if (!task || !spec) return open('Asked for', h('p', {}, 'Nobody wants anything of you just now.'));
    const back = () => this.show();
    const { life } = session;
    const { drafts, struck: out, lent } = this.#slate;
    const places = placesIn(spec.needs(task.d));
    const table = this.#table();
    const those = h('div', { class: 'on-offer' });
    const list = (all: readonly Tried[]) => {
      const did = sumOf(all.map((x) => x.did));
      const by = all.length > 0 ? inTheWay(game, life, spec.needs(task.d), all, life.habits)?.by : undefined;
      const mine = life.habits.filter((x) => x.on && !out.includes(x.id) && (did.has(x.id) || places.includes(placeOf(x)))).sort((a, b) => Number(b.id === by) - Number(a.id === by) || (did.get(b.id) ?? 0) - (did.get(a.id) ?? 0));
      const row = (x: Habit) => h('div', { class: 'in-hand' }, h('button', { class: 'wide', onclick: () => { this.#take(); edit(x, back); } }, h('span', {}, `“${nameIn(game, life, x)}”`),
        h('small', {}, all.length === 0 ? '…' : did.has(x.id) ? `does something ${times(Math.max(1, Math.round(did.get(x.id)! / all.length)))} a night` : 'does nothing on such a night')),
        !x.nature && h('button', { class: 'strike', 'aria-label': `Try it without “${nameIn(game, life, x)}”`, onclick: () => { deed('strike', { id: String(x.id) }); back(); } }, 'without'));
      those.replaceChildren(...mine.slice(0, FEW).map(row), mine.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${mine.length - FEW} more`), ...mine.slice(FEW).map(row)) : '');
    };
    list([]);
    const struck = life.habits.filter((x) => x.on && out.includes(x.id)).map((x) => {
      const again = () => { deed('strike', { id: String(x.id) }); this.#to.done(); back(); };
      return h('article', { class: 'on-slate' }, h('p', {}, h('s', {}, `“${nameIn(game, life, x)}”`)), h('div', { class: 'row' },
        h('button', { onclick: () => { session.lay([x.id]); again(); } }, 'Let it rest'), h('button', { onclick: again }, 'Have it back')));
    });
    const all = among(life, withSlate(life.habits, this.#slate, life.now));
    const slate = drafts.map((x, i) => h('article', { class: 'on-slate' }, h('button', { class: 'wide', onclick: () => this.#write(i, back) }, h('span', {}, `“${nameIn(game, all, { ...x, id: SLATE + i })}”`), h('small', {}, `${cardsIn(x)} cards. Not yours yet`)),
      this.#pay(x, () => { deed('rub', { at: String(i) }); back(); }, 'Rub it out')));
    /** All of it together was what is wanted each time: then nobody has to pay for it before the night. */
    const loan = h('p', { class: 'note', role: 'status' }, lent ? LENT : 'Once all four nights are what they want, everything here is lent to you for the night, for nothing.');
    const anew = lastSlate(tasksOf(life)!, life.habits);
    const answer = (say: string, key: string, then: () => void) => h('button', { class: key === 'take' && 'main', onclick: () => { deed(key); then(); } }, say);
    open(capital(spec.called(task.d)), h('div', { class: 'asked' },
      h('p', { class: 'they-say' }, spec.say(task.d)), table.el,
      !task.taken && h('div', { class: 'row' }, answer('You will see to it', 'take', back), h('button', { onclick: close }, 'Not now'), answer('Nobody need ask you', 'shut', close)),
      slate.length + struck.length > 0 && h('h3', {}, 'On the slate'), ...slate, ...struck, slate.length + struck.length > 0 && loan,
      !!anew && h('button', { class: 'wide', onclick: () => { this.#take(); deed('again'); back(); } }, 'Begin with the last slate that did it', h('small', {}, `${sayMany(anew.drafts.length, 'habit')} on the slate${anew.struck.length > 0 ? `, and ${anew.struck.length} struck out` : ''}`)),
      drafts.length < MOST && h('button', { class: 'wide', onclick: () => this.#write(undefined, back) }, 'Write one for it', h('small', {}, 'It goes on a slate first, and as many as you like can be tried there together')),
      h('h3', {}, 'Who would have a hand in it'), those,
      h('p', { class: 'note' }, `It costs nothing if a night is none, and there is always another.${tasksOf(life)!.gifts.length < GIFTS.length ? ' Whoever has their night leaves something by the door.' : ''}`),
      !!task.taken && h('div', { class: 'row' }, h('button', { class: 'main', onclick: close }, 'So be it'), answer('Something else', 'give', close))));
    table.live(withSlate(life.habits, this.#slate, life.now), (all) => {
      list(all);
      if (all.length === OTHERS && all.every((x) => isMet(x.came)) && deed('lend')) loan.textContent = LENT;
    });
  }

  /**
   * The same four nights over the cards of a habit, for as long as somebody is seeing to it. `at` is where on the slate it stands, if it is to stand there. Over one that has nothing to do with what is asked for,
   * as its cards are just then, they are a line that opens, and the page says of that habit what it always does.
   */
  over(id: number | undefined, at?: number): { el: HTMLElement; live(habits: readonly Habit[]): void } | undefined {
    const task = this.#task;
    const { pastimes } = this.#to.game;
    const spec = task && specOf(pastimes, task);
    if (!spec || !task.taken) return undefined;
    const [table, called] = [this.#table(true), spec.called(task.d)];
    const name = h('p', { class: 'note' }, `${capital(called)}:`);
    // What the page has to say of a habit knows nothing of the slate, and is not what somebody has come for.
    const bare = this.#slate.drafts.length + this.#slate.struck.length === 0;
    const more = bare && h('button', { class: 'all-else', onclick: () => { el.classList.add('told'); more && more.remove(); } }, 'And what else comes of it?');
    let [open, last]: [boolean, readonly Habit[]] = [false, []];
    const line = h('button', { class: 'look-at', 'aria-expanded': 'false', onclick: () => { open = !open; live(last); } }, h('span', {}, `They ask for ${called}`));
    const el = h('section', { class: 'asked', 'aria-label': `What they ask for: ${called}` });
    const live = (habits: readonly Habit[]) => {
      last = habits;
      const { life } = this.#to.session;
      const [it, slate] = [id ?? life.nextHabit, this.#slate];
      const mine = habits.find((x) => x.id === it)!;
      const aside = at === undefined && !isFor(needsOf(pastimes, task), mine);
      line.setAttribute('aria-expanded', String(open));
      // Under a finger nothing is put anew that is there already.
      if (!el.firstChild || el.classList.contains('aside') !== aside) el.replaceChildren(aside ? line : name);
      el.classList.toggle('aside', aside);
      if (aside && !open) return table.el.remove();
      for (const x of [table.el, !aside && !el.classList.contains('told') && more]) if (x && x.parentElement !== el) el.append(x);
      const was = withSlate(life.habits, slate, life.now);
      if (at === undefined) return table.live(withSlate(habits, slate, life.now), undefined, was, it);
      const { name: title, when, ifs, dos } = mine;
      table.live(withSlate(life.habits, { ...slate, drafts: slate.drafts.toSpliced(at, 1, { name: title, when, ifs, dos }) }, life.now), undefined, was, SLATE + at);
    };
    return { el, live };
  }

  /** What one takes that is nobody's yet, and what is in the way of it. */
  #pay(x: HabitDraft, gone: () => void, or: string): HTMLElement {
    const { game, session, done } = this.#to;
    const { life } = session;
    const no = life.ennui < BLANK_COST ? `It takes ${BLANK_COST} ennui, and you have ${life.ennui}.` : refusal(life, game.pastimes, x);
    return h('div', { class: 'row' }, h('button', { disabled: !!no, onclick: () => { if (session.send({ do: 'write', habit: x })) { gone(); done(); } } }, `Keep it (${BLANK_COST} ennui)`),
      h('button', { onclick: gone }, or), !!no && h('span', { class: 'note' }, no));
  }
  /** What had been lent for the last night, for as long as nobody has kept it or let it go. */
  #lentLast(back: () => void): HTMLElement[] {
    const { game, session, deed } = this.#to;
    const { life } = session;
    const loan = tasksOf(life)?.loan ?? [];
    if (loan.length === 0) return [];
    const all = among(life, withSlate(life.habits, { drafts: loan, struck: [] }, life.now));
    return [h('p', { class: 'note' }, 'These were lent to you for the night, and are not yours:'), ...loan.map((x, i) => h('article', { class: 'on-slate' }, h('p', {}, `“${nameIn(game, all, { ...x, id: SLATE + i })}”`),
      this.#pay(x, () => { deed('keep', { at: String(i) }); back(); }, 'Let it go')))];
  }

  /** What the last night came to for whoever had asked for one. */
  morning(to: Tick, back: () => void): HTMLElement | false {
    const { game, session } = this.#to;
    const last = tasksOf(session.life)?.last;
    const spec = last && last.to === to && specOf(game.pastimes, last.task);
    if (!spec) return false;
    const { task: { d }, came, ok, gift, took } = last;
    const lent = this.#lentLast(back);
    const needs = spec.needs(d);
    const missed = came.findIndex((x) => !x.ok);
    const stay = spec.stays?.(tasksOf(session.life)!.done[`${last.task.p}.${last.task.key}`] ?? 1);
    const line = (need: Need, i: number) => h('li', { class: came[i]!.ok ? 'met' : 'missed' }, `${need.say}: `, h('b', {}, sayCame(need, came[i]!)));
    return h('section', { class: 'foremost asked' }, h('h3', {}, `They had asked for ${spec.called(d)}`),
      h('p', {}, ok ? spec.well(d) : spec.amiss[missed]!(d, came[missed]!.n)), h('ul', { class: 'came-to' }, ...needs.map(line)),
      ok && !!took?.habits && h('p', { class: 'note' }, `It took ${took.habits === 1 ? 'one habit' : `${took.habits} habits`} and ${took.cards} cards.${took.anew ? ' None of them was there, as it is, before they had asked.' : ''}`),
      !!gift && h('p', {}, GIFT[gift]),
      ok && !!stay && h('p', {}, `${game.pastimes.get(stay.p)!.name}, from now on: `, h('i', {}, stay.say)),
      lent.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${lent.length === 2 ? 'One habit was' : `${lent.length - 1} habits were`} lent to you for it, and can still be kept`), ...lent.slice(1)),
      !ok && !!this.#task && h('button', { class: 'card do answer', onclick: () => this.show() }, h('span', {}, 'There is another night tonight. ', h('small', {}, 'see what was in the way'))));
  }
}
/** So many habits are named before the rest. */
const FEW = 6;
