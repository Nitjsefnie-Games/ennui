import { LOOKS, setBack } from '../core/again.ts';
import { lastNight, LONG } from '../core/evening.ts';
import { BLANK_COST, type Game } from '../core/game.ts';
import { cardsIn, fresh, nameOf, placeOf, refusal } from '../core/habits.ts';
import { OTHERS } from '../core/odds.ts';
import { isMet, soThat, type Came } from '../core/tasks.ts';
import type { Call, DoCard, Habit, HabitDraft, Life, Need, Tick } from '../core/types.ts';
import { MOST, needsOf, soFar, specOf, TASKS, tasksOf, type Asked, type Gift, type Slate } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { blank } from './habits.ts';
import { eveOf, leaving, NIGHT, nightAhead } from './odds.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { Reasons } from './why.ts';
import { capital, nameIn, sayIf } from './words.ts';

/** Nights that somebody asks for: what is wanted, what the habits there are would make of it on nights like this one, and what came of it. */

/** What was behind a need that was not met on a night: what went wrong, or which habit had done something just then, by how often. A habit goes by its number. */
interface Behind {
  wrongs: Map<string, number>;
  by: Map<number, number>;
  /** Of what has to be so in the morning: whether it ever was, and after how many seconds it was so for the first time. */
  first?: Tick;
}
export interface Tried {
  came: readonly Came[];
  behind: readonly Behind[];
  /** How often each habit did something in the places it is about. */
  did: ReadonlyMap<number, number>;
  /** How often each habit was called. */
  asked: ReadonlyMap<number, number>;
  /** The life as it was in the morning after it. */
  last: Life;
}
const add = <K>(to: Map<K, number>, key: K, n = 1) => to.set(key, (to.get(key) ?? 0) + n);
/** The places that a need is about. */
const placesOf = (need: Need): string[] => ('name' in need ? [need.name.split('.')[0]!] : need.of === 'time' ? need.so.map((c) => c.p) : [need.so.p]);
export const placesIn = (needs: readonly Need[]): string[] => [...new Set(needs.flatMap(placesOf))];

/** Seconds between two looks, as the room itself takes them. */
const LOOK = 60;
/** Lives one night with these habits, and finds out what was in the way. */
export function* tryNight(game: Game, eve: Life, habits: readonly Habit[], seconds: Tick): Generator<void, Tried> {
  const asked = new Map<number, number>();
  const task = tasksOf(eve)!.now!;
  const needs = needsOf(game.pastimes, task);
  const places = placesIn(needs);
  const behind = needs.map((): Behind => ({ wrongs: new Map(), by: new Map() }));
  const did = new Map<number, number>();
  /** Who did something last, and what went wrong last, in each place since the last look. */
  let [hand, wrong]: [Record<string, number>, Record<string, string>] = [{}, {}];
  const witness = {
    call(x: Habit, { by }: Call, cards: readonly DoCard[]) {
      if (by === undefined) add(asked, x.id);
      for (const { p, key } of cards) {
        if (places.includes(p)) { hand[p] = x.id; add(did, x.id); }
        needs.forEach((need, i) => { if (need.of === 'deed' && need.name === `${p}.${key}`) add(behind[i]!.by, x.id); });
      }
    },
    tale(t: { p: string; kind: string }) {
      if (!places.includes(t.p) || !game.pastimes.get(t.p)?.tales[t.kind]?.bad || !game.pastimes.get(t.p)!.tales[t.kind]!.many) return;
      wrong[t.p] = `${t.p}.${t.kind}`;
      needs.forEach((need, i) => { if ((need.of === 'deed' || need.of === 'tale') && placesOf(need).includes(t.p)) add(behind[i]!.wrongs, `${t.p}.${t.kind}`); });
    },
  };
  const stops = Array.from({ length: Math.max(1, Math.floor(seconds / LOOK)) }, (_, i) => Math.min(eve.now + seconds, eve.now + LOOK * (i + 1)));
  if (stops.at(-1)! < eve.now + seconds) stops.push(eve.now + seconds);
  const was = needs.map(() => false);
  let last = eve;
  const nextHabit = habits.reduce((n, x) => Math.max(n, x.id + 1), eve.nextHabit);
  for (const life of game.along({ ...eve, habits: setBack(eve, habits), nextHabit }, stops, witness, [])) {
    needs.forEach((need, i) => {
      if (need.of !== 'time' && need.of !== 'morning') return;
      const so = soThat(need, life, game.pastimes, (p) => game.look(life, p));
      const { by, wrongs, first } = behind[i]!;
      if (so && first === undefined) behind[i]!.first = life.now - eve.now;
      if (was[i] && !so) {
        const [p] = placesOf(need);
        if (wrong[p!]) add(wrongs, wrong[p!]!);
        else if (hand[p!]) add(by, hand[p!]!);
      }
      was[i] = so;
    });
    [hand, wrong] = [{}, {}];
    last = life as Life;
    yield;
  }
  return { came: soFar(last, game.pastimes) ?? needs.map(() => ({ n: 0, ok: false })), behind, did, asked, last };
}

/** What a need came to, in as few letters as can be. */
export const sayCame = (need: Need, { n }: Came): string => (need.of === 'evening' || need.of === 'morning' ? (n ? 'yes' : 'no') : need.of === 'time' ? String(Math.floor(n / 10)) : String(n));

const most = <K>(all: ReadonlyMap<K, number>): [K, number] | undefined => [...all].reduce<[K, number] | undefined>((a, b) => (a && a[1] >= b[1] ? a : b), undefined);
const sumOf = <K>(all: readonly ReadonlyMap<K, number>[]): Map<K, number> => {
  const sum = new Map<K, number>();
  for (const one of all) for (const [key, n] of one) add(sum, key, n);
  return sum;
};
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** What was in the way on the nights that were none, and whose doing it was: of the first need that was missed on most of them. */
export function inTheWay(game: Game, life: Life, needs: readonly Need[], tried: readonly Tried[], habits: readonly Habit[]): { say: string; by?: number } | undefined {
  const missed = needs.map((_, i) => tried.filter((x) => !x.came[i]!.ok));
  const i = missed.reduce((a, x, k) => (x.length > missed[a]!.length ? k : a), 0);
  const nights = missed[i]!;
  if (nights.length === 0) return undefined;
  const need = needs[i]!;
  const behind = nights.map((x) => x.behind[i]!);
  const [wrongs, by] = [sumOf(behind.map((x) => x.wrongs)), sumOf(behind.map((x) => x.by))];
  const name = (id: number) => { const x = habits.find((y) => y.id === id); return x ? `“${nameIn(game, life, x)}”` : 'a habit since forgotten'; };
  const perNight = (n: number) => Math.max(1, Math.round(n / nights.length));
  const [worst, who] = [most(wrongs), most(by)];
  const many = worst && game.pastimes.get(worst[0].slice(0, worst[0].indexOf('.')))!.tales[worst[0].slice(worst[0].indexOf('.') + 1)]!.many!;
  switch (need.of) {
    case 'evening': return { say: 'It is so already, before you have gone.' };
    case 'morning': {
      const there = behind.filter((x) => x.first !== undefined);
      if (there.length === 0) return { say: `${capital(need.say)}: it never came to that, at any hour.` };
      return who ? { say: `${capital(need.say)}: it had come to that on ${times(there.length).replace('once', 'one').replace('twice', 'two').replace(' times', '')} of them, and was over again before the morning. Mostly it was ${name(who[0])}.`, by: who[0] } : { say: `${capital(need.say)}: it had come to that, and was over again before the morning.${many ? ` ${capital(many)}: ${perNight(worst[1])} a night.` : ''}` };
    }
    case 'time': {
      if (many && worst[1] >= (who?.[1] ?? 0)) return { say: `It came to an end ${times(perNight(worst[1]))} a night over this: ${many}.` };
      return who ? { say: `It came to an end ${times(perNight([...by.values()].reduce((a, b) => a + b, 0)))} a night, and mostly it was ${name(who[0])} that had just done something.`, by: who[0] } : { say: 'It hardly ever began.' };
    }
    default: {
      if (need.most === undefined || nights.some((x) => x.came[i]!.n < (need.least ?? 0))) return { say: 'It did not happen often enough.' };
      if (need.most === 0 && who) return { say: `${name(who[0])} does that, ${times(perNight(who[1]))} a night.`, by: who[0] };
      return many ? { say: `${capital(many)}: ${perNight(worst[1])} a night.` } : who ? { say: `Mostly it was ${name(who[0])}.`, by: who[0] } : undefined;
    }
  }
}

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

/** Why no number has moved for a habit as it is written now: it is never called, or never does anything, and what is in its way then. The first night is lived once more for that. */
function* sayStill(game: Game, eve: Life, habits: readonly Habit[], seconds: Tick, id: number, tried: readonly Tried[]): Generator<void, string> {
  const of = (all: (x: Tried) => ReadonlyMap<number, number>) => tried.reduce((n, x) => n + (all(x).get(id) ?? 0), 0) / Math.max(1, tried.length);
  const [asked, did] = [of((x) => x.asked), of((x) => x.did)];
  if (asked === 0) return 'Nothing moves by it: it is not called once in such a night.';
  const often = times(Math.max(1, Math.round(asked)));
  if (did > 0) return `Nothing moves by it: it is called ${often} a night and does something ${times(Math.max(1, Math.round(did)))}, and that makes no difference to this.`;
  const reasons = new Reasons(game, new Set([id]));
  const stops = new Map<number, number>();
  const witness = { call: (x: Habit, call: Call) => { if (x.id === id && call.by === undefined && call.card > 0) add(stops, call.card); }, tale() {}, stuck: reasons.stuck.bind(reasons) };
  const until = Array.from({ length: LOOKS }, (_, i) => eve.now + Math.floor((seconds * (i + 1)) / LOOKS));
  for (const _ of game.along({ ...eve, habits: setBack(eve, habits), nextHabit: SLATE * 2 }, until, witness, [])) yield;
  const [card] = most(stops) ?? [];
  const check = card !== undefined && habits.find((x) => x.id === id)?.ifs[card - 1];
  const why = check ? `“${capital(sayIf(game, check, eve))}” holds it back.` : (card !== undefined && reasons.mostly(id, card)) || '';
  return `Nothing moves by it: it is called ${often} a night, and never does anything. ${why}`.trim();
}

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
  /** Opens the editor, and leads back to `back`. */
  /** With a `slate` what is written goes there, and is nobody's yet. */
  edit(habit: HabitDraft, back: () => void, slate?: (draft: HabitDraft) => boolean): void;
  /** Something has been changed. */
  done(): void;
}

export class Nights {
  readonly #to: Around;
  /** The evening as it is, for as long as time stands still: whatever is tried is tried on the same one. */
  #eve: { key: string; life: Life } | undefined;
  readonly #known = new Map<string, Tried>();
  /** Where on the slate the one stands that is being written, or nowhere while none of them is. */
  #open: number | undefined;
  constructor(to: Around) { this.#to = to; }

  get #task(): Asked | null { return tasksOf(this.#to.session.life)?.now ?? null; }

  get #slate(): Slate { return tasksOf(this.#to.session.life)?.slate ?? { drafts: [], struck: [] }; }
  /**
   * The habits there are but for those that are struck out, and after them those on the slate, in the order in which they are lent. What is being written for the slate (`it`) stands where it is going to
   * be there: whose turn it is among those that wait for the same thing makes another night of it.
   */
  #all(habits: readonly Habit[] = this.#to.session.life.habits, it?: Habit): Habit[] {
    const { life } = this.#to.session;
    const { drafts, struck } = this.#slate;
    const slate = drafts.map((x, i) => fresh(x, SLATE + i, life.now));
    if (it && this.#open !== undefined) slate[this.#open] = it;
    return [...habits.map((x) => (struck.includes(x.id) ? { ...x, on: false } : x)), ...slate];
  }
  #write(draft: HabitDraft | undefined, back: () => void): void {
    const { game, session, edit, deed } = this.#to;
    const leave = () => { this.#open = undefined; back(); };
    const { drafts } = this.#slate;
    const at = draft ? String(drafts.indexOf(draft)) : '';
    this.#open = draft ? drafts.indexOf(draft) : drafts.length;
    edit(draft ?? blank(game, session.life, placesIn(needsOf(game.pastimes, this.#task!))[0]!), leave, (as) => {
      const { id: _, ...mine } = as;
      return deed('note', { at, draft: JSON.stringify(mine) });
    });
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
        const way = inTheWay(game, session.life, needs, all, habits);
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
    return spec ? [{ key: ` asked ${task.p} ${task.key}`, p: '', say: 'Hear what they ask for', note: `${task.p === shown() ? '' : `${game.pastimes.get(task.p)!.name}: `}${spec.called(task.d)}`, go: () => this.show() }] : [];
  }
  /** A line on the page of habits, from which it is opened. */
  entry(): HTMLElement | false {
    const s = tasksOf(this.#to.session.life);
    if (!s?.now && this.#lentLast(() => {}).length > 0) return h('button', { class: 'wide asked-for', onclick: () => this.show() }, h('span', {}, 'What was lent to you last night'), h('small', {}, 'It can still be kept'));
    if (s?.shut) return h('p', { class: 'asked-for' }, 'Somebody would have liked to ask you for something. ', h('button', { onclick: () => { this.#to.deed('open'); this.show(); } }, 'Ask what it was'));
    const spec = s?.now && specOf(this.#to.game.pastimes, s.now);
    return !!spec && h('button', { class: 'wide asked-for', onclick: () => this.show() }, h('span', {}, `They ask for ${spec.called(s!.now!.d)}`), h('small', {}, s!.now!.taken ? 'See what your habits would make of it' : 'You have not said yet whether you will see to it'));
  }

  show(): void {
    const { game, session, open, close, deed, edit } = this.#to;
    const task = this.#task;
    const spec = task && specOf(game.pastimes, task);
    if (!task || !spec) return open('Asked for', h('div', {}, h('p', {}, 'Nobody wants anything of you just now.'), ...this.#lentLast(() => this.show())));
    const back = () => this.show();
    // Whoever has closed the editor by the way out has nothing open any more.
    this.#open = undefined;
    const { life } = session;
    const { drafts, struck: out, lent } = this.#slate;
    const places = placesIn(spec.needs(task.d));
    const table = this.#table();
    const those = h('div', { class: 'on-offer' });
    const list = (all: readonly Tried[]) => {
      const did = sumOf(all.map((x) => x.did));
      const by = all.length > 0 ? inTheWay(game, life, spec.needs(task.d), all, life.habits)?.by : undefined;
      const mine = life.habits.filter((x) => x.on && !out.includes(x.id) && (did.has(x.id) || places.includes(placeOf(x)))).sort((a, b) => Number(b.id === by) - Number(a.id === by) || (did.get(b.id) ?? 0) - (did.get(a.id) ?? 0));
      const row = (x: Habit) => h('div', { class: 'in-hand' }, h('button', { class: 'wide', onclick: () => edit(x, back) }, h('span', {}, `“${nameIn(game, life, x)}”`),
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
    const slate = drafts.map((x, i) => h('article', { class: 'on-slate' }, h('button', { class: 'wide', onclick: () => this.#write(x, back) }, h('span', {}, `“${nameOf(game.pastimes, x, life)}”`), h('small', {}, `${cardsIn(x)} cards. Not yours yet`)),
      this.#pay(x, () => { deed('rub', { at: String(i) }); back(); }, 'Rub it out')));
    /** All of it together was what is wanted each time: then nobody has to pay for it before the night. */
    const loan = h('p', { class: 'note', role: 'status' }, lent ? LENT : 'Once all four nights are what they want, everything here is lent to you for the night, for nothing.');
    const answer = (say: string, key: string, then: () => void) => h('button', { class: key === 'take' && 'main', onclick: () => { deed(key); then(); } }, say);
    open(capital(spec.called(task.d)), h('div', { class: 'asked' },
      h('p', { class: 'they-say' }, spec.say(task.d)), table.el,
      !task.taken && h('div', { class: 'row' }, answer('You will see to it', 'take', back), h('button', { onclick: close }, 'Not now'), answer('Nobody need ask you', 'shut', close)),
      slate.length + struck.length > 0 && h('h3', {}, 'On the slate'), ...slate, ...struck, slate.length + struck.length > 0 && loan,
      drafts.length < MOST && h('button', { class: 'wide', onclick: () => this.#write(undefined, back) }, 'Write one for it', h('small', {}, 'It goes on a slate first, and as many as you like can be tried there together')),
      h('h3', {}, 'Who would have a hand in it'), those,
      h('p', { class: 'note' }, 'It costs nothing if a night is none, and there is always another. Whoever has their night leaves something by the door.'),
      !!task.taken && h('div', { class: 'row' }, h('button', { class: 'main', onclick: close }, 'So be it'), answer('Something else', 'give', close))));
    table.live(this.#all(), (all) => {
      list(all);
      if (all.length === OTHERS && all.every((x) => isMet(x.came)) && deed('lend')) loan.textContent = LENT;
    });
  }

  /** The same four nights over the cards of a habit, for as long as somebody is seeing to it. */
  over(id: number | undefined): { el: HTMLElement; live(habits: readonly Habit[]): void } | undefined {
    const task = this.#task;
    const spec = task && specOf(this.#to.game.pastimes, task);
    if (!spec || !task.taken) return undefined;
    const { el, live } = this.#table(true);
    // What the page has to say of a habit knows nothing of the slate, and is not what somebody has come for.
    const bare = this.#slate.drafts.length + this.#slate.struck.length === 0;
    const more = bare && h('button', { class: 'all-else', onclick: () => { more && more.parentElement!.classList.add('told'); more && more.remove(); } }, 'And what else comes of it?');
    return { el: h('section', { class: 'asked', 'aria-label': `What they ask for: ${spec.called(task.d)}` }, h('p', { class: 'note' }, `${capital(spec.called(task.d))}:`), el, more), live: (habits) => {
      const { life } = this.#to.session;
      const it = id ?? life.nextHabit;
      if (this.#open === undefined) return live(this.#all(habits), undefined, this.#all(), it);
      live(this.#all(life.habits, habits.find((x) => x.id === it)), undefined, this.#all(), it);
    } };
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
    const last = tasksOf(life)?.last;
    if (!last?.lent?.length || last.to !== lastNight(life)?.to) return [];
    return [h('p', { class: 'note' }, 'These were lent to you for the night, and are not yours:'), ...last.lent.map((x, i) => h('article', { class: 'on-slate' }, h('p', {}, `“${nameOf(game.pastimes, x, life)}”`),
      this.#pay(x, () => { deed('keep', { at: String(i) }); back(); }, 'Let it go')))];
  }

  /** What the last night came to for whoever had asked for one. */
  morning(to: Tick, back: () => void): HTMLElement | false {
    const { game, session } = this.#to;
    const last = tasksOf(session.life)?.last;
    const spec = last && last.to === to && specOf(game.pastimes, last.task);
    if (!spec) return false;
    const { task: { d }, came, ok, gift, lent = [] } = last;
    const needs = spec.needs(d);
    const missed = came.findIndex((x) => !x.ok);
    const line = (need: Need, i: number) => h('li', { class: came[i]!.ok ? 'met' : 'missed' }, `${need.say}: `, h('b', {}, sayCame(need, came[i]!)));
    const mine: (Pick<Habit, 'ifs' | 'dos'> & { made?: Tick })[] = [...lent, ...(session.left?.habits ?? []).filter((x) => x.on && placesIn(needs).includes(placeOf(x)) && x.done < (session.life.habits.find((y) => y.id === x.id)?.done ?? 0))];
    return h('section', { class: 'foremost asked' }, h('h3', {}, `They had asked for ${spec.called(d)}`),
      h('p', {}, ok ? spec.well(d) : spec.amiss[missed]!(d, came[missed]!.n)), h('ul', { class: 'came-to' }, ...needs.map(line)),
      ok && mine.length > 0 && h('p', { class: 'note' }, `It took ${mine.length === 1 ? 'one habit' : `${mine.length} habits`} and ${mine.reduce((n, x) => n + cardsIn(x), 0)} cards.${mine.every((x) => x.made === undefined || x.made >= last.task.at) ? ' None of them was there, as it is, before they had asked.' : ''}`),
      !!gift && h('p', {}, GIFT[gift]),
      lent.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${lent.length === 1 ? 'One habit was' : `${lent.length} habits were`} lent to you for it, and can still be kept`), ...this.#lentLast(back).slice(1)),
      !ok && !!this.#task && h('button', { class: 'card do answer', onclick: () => this.show() }, h('span', {}, 'There is another night tonight. ', h('small', {}, 'see what was in the way'))));
  }
}
/** Habits on the slate have numbers of their own, which nobody else is going to have. */
const SLATE = 1_000_000;
/** So many habits are named before the rest. */
const FEW = 6;
