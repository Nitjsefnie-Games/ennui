import { setBack } from '../core/again.ts';
import { LONG } from '../core/evening.ts';
import { BLANK_COST, type Game } from '../core/game.ts';
import { cardsIn, fresh, nameOf, placeOf, refusal } from '../core/habits.ts';
import { OTHERS } from '../core/odds.ts';
import { isMet, soThat, type Came } from '../core/tasks.ts';
import type { Habit, HabitDraft, Life, Need, Tick } from '../core/types.ts';
import { needsOf, soFar, specOf, tasksOf, type Asked, type Gift } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { blank } from './habits.ts';
import { eveOf, leaving, NIGHT, nightAhead } from './odds.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import { inFrames } from './verdict.ts';
import { capital, nameIn } from './words.ts';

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
  const task = tasksOf(eve)!.now!;
  const needs = needsOf(game.pastimes, task);
  const places = placesIn(needs);
  const behind = needs.map((): Behind => ({ wrongs: new Map(), by: new Map() }));
  const did = new Map<number, number>();
  /** Who did something last, and what went wrong last, in each place since the last look. */
  let [hand, wrong]: [Record<string, number>, Record<string, string>] = [{}, {}];
  const witness = {
    call(x: Habit, _: unknown, cards: readonly { p: string; key: string }[]) {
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
  return { came: soFar(last, game.pastimes) ?? needs.map(() => ({ n: 0, ok: false })), behind, did, last };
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
  deed(key: string): boolean;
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
  /**
   * Habits that somebody has thought of for it and has not paid for: they are tried together, since one alone may be of no use, and each is paid for when it is kept.
   * shortcut: they are gone when the page is closed, put them into the save once anybody misses them.
   */
  #slate: HabitDraft[] = [];
  /** Habits that are left out of what is tried, by their numbers, before anybody lays them to rest. */
  #struck = new Set<number>();
  /** The one of them that is being changed, or none of them while a new one is written. */
  #open: HabitDraft | undefined;
  constructor(to: Around) { this.#to = to; }

  get #task(): Asked | null { return tasksOf(this.#to.session.life)?.now ?? null; }

  /** The habits there are but for those that are struck out, and those on the slate but for the one that is open. */
  #all(habits: readonly Habit[] = this.#to.session.life.habits): Habit[] {
    const { life } = this.#to.session;
    return [...habits.map((x) => (this.#struck.has(x.id) ? { ...x, on: false } : x)), ...this.#slate.filter((x) => x !== this.#open).map((x, i) => fresh(x, SLATE + i, life.now))];
  }
  #write(draft: HabitDraft | undefined, back: () => void): void {
    const { game, session, edit } = this.#to;
    this.#open = draft;
    const leave = () => { this.#open = undefined; back(); };
    edit(draft ?? blank(game, session.life, placesIn(needsOf(game.pastimes, this.#task!))[0]!), leave, (as) => {
      this.#slate = draft ? this.#slate.map((x) => (x === draft ? as : x)) : [...this.#slate, as];
      return true;
    });
  }

  #forget(): void {
    this.#slate = [];
    this.#struck.clear();
  }

  /** This evening with what is asked for in it, as somebody would leave it now. */
  #evening(): Life {
    const { game, session } = this.#to;
    const { life } = session;
    const key = JSON.stringify([life.seed, life.no, life.now, this.#task]);
    if (this.#eve?.key !== key) {
      this.#eve = { key, life: leaving(game, life, life.at || session.page) };
      this.#known.clear();
    }
    return this.#eve.life;
  }
  /** Tries these habits on nights like this one, and tells after each of them what is known. */
  *#tries(habits: readonly Habit[], tell: (all: readonly Tried[]) => void): Generator<void, readonly Tried[]> {
    const { game, session } = this.#to;
    // A break in the evening is none of the nights that somebody asks for.
    const ahead = nightAhead(session);
    const [eve, seconds, all]: [Life, Tick, Tried[]] = [this.#evening(), ahead < LONG ? NIGHT : ahead, []];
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
  #table(brief = false): { el: HTMLElement; live(habits: readonly Habit[], then?: (all: readonly Tried[]) => void, had?: readonly Habit[]): void } {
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
    return { el, live: (habits, then, had) => {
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
        el.classList.toggle('all-met', good === OTHERS);
        // Over the cards there is room for what somebody is working at, and not for what has been so all the while.
        if (brief) rows.forEach((row, i) => { row.hidden = good < OTHERS && needs.length > 2 && all.every((x) => x.came[i]!.ok) && (was ?? []).every((x) => x.came[i]!.ok); });
        said.textContent = good === OTHERS ? `All four are what they want. ${sayMet(needs, all)} They have heard, and are getting out their good shoes. Tonight is a fifth.` : `${capital(COUNT[good]!)} of the four ${good < 2 ? 'is' : 'are'} what they want.${way ? ` ${way.say}` : ''}`;
        looks?.replaceChildren(looks.firstElementChild!, ...all.map(({ last }, k) => h('p', {}, h('b', {}, `${k + 1}. `), placesIn(needs).map((p) => this.#to.describe(p, last)).join(' '))));
        then?.(all);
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
    if (s?.shut) return h('p', { class: 'asked-for' }, 'Somebody would have liked to ask you for something. ', h('button', { onclick: () => { this.#to.deed('open'); this.show(); } }, 'Ask what it was'));
    const spec = s?.now && specOf(this.#to.game.pastimes, s.now);
    return !!spec && h('button', { class: 'wide asked-for', onclick: () => this.show() }, h('span', {}, `They ask for ${spec.called(s!.now!.d)}`), h('small', {}, s!.now!.taken ? 'See what your habits would make of it' : 'You have not said yet whether you will see to it'));
  }

  show(): void {
    const { game, session, open, close, deed, edit } = this.#to;
    const task = this.#task;
    const spec = task && specOf(game.pastimes, task);
    if (!task || !spec) return open('Asked for', h('p', {}, 'Nobody wants anything of you just now.'));
    const back = () => this.show();
    // Whoever has closed the editor by the way out has nothing open any more.
    this.#open = undefined;
    const { life } = session;
    const places = placesIn(spec.needs(task.d));
    const table = this.#table();
    const those = h('div', { class: 'on-offer' });
    const list = (all: readonly Tried[]) => {
      const did = sumOf(all.map((x) => x.did));
      const by = all.length > 0 ? inTheWay(game, life, spec.needs(task.d), all, life.habits)?.by : undefined;
      const mine = life.habits.filter((x) => x.on && !this.#struck.has(x.id) && (did.has(x.id) || places.includes(placeOf(x)))).sort((a, b) => Number(b.id === by) - Number(a.id === by) || (did.get(b.id) ?? 0) - (did.get(a.id) ?? 0));
      const row = (x: Habit) => h('div', { class: 'in-hand' }, h('button', { class: 'wide', onclick: () => edit(x, back) }, h('span', {}, `“${nameIn(game, life, x)}”`),
        h('small', {}, all.length === 0 ? '…' : did.has(x.id) ? `does something ${times(Math.max(1, Math.round(did.get(x.id)! / all.length)))} a night` : 'does nothing on such a night')),
        !x.nature && h('button', { class: 'strike', 'aria-label': `Try it without “${nameIn(game, life, x)}”`, onclick: () => { this.#struck.add(x.id); back(); } }, 'without'));
      those.replaceChildren(...mine.slice(0, FEW).map(row), mine.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${mine.length - FEW} more`), ...mine.slice(FEW).map(row)) : '');
    };
    list([]);
    const struck = life.habits.filter((x) => x.on && this.#struck.has(x.id)).map((x) => {
      const again = () => { this.#struck.delete(x.id); this.#to.done(); back(); };
      return h('article', { class: 'on-slate' }, h('p', {}, h('s', {}, `“${nameIn(game, life, x)}”`)), h('div', { class: 'row' },
        h('button', { onclick: () => { session.lay([x.id]); again(); } }, 'Let it rest'), h('button', { onclick: again }, 'Have it back')));
    });
    const slate = this.#slate.map((x) => {
      const no = life.ennui < BLANK_COST ? `It takes ${BLANK_COST} ennui, and you have ${life.ennui}.` : refusal(life, game.pastimes, x);
      const gone = () => { this.#slate = this.#slate.filter((y) => y !== x); };
      return h('article', { class: 'on-slate' }, h('button', { class: 'wide', onclick: () => this.#write(x, back) }, h('span', {}, `“${nameOf(game.pastimes, x, life)}”`), h('small', {}, `${cardsIn(x)} cards. It is tried with the others, and is not yours yet`)),
        h('div', { class: 'row' }, h('button', { disabled: !!no, onclick: () => { if (session.send({ do: 'write', habit: x })) gone(); this.#to.done(); back(); } }, `Keep it (${BLANK_COST} ennui)`), h('button', { onclick: () => { gone(); back(); } }, 'Rub it out'), !!no && h('span', { class: 'note' }, no)));
    });
    const answer = (say: string, key: string, then: () => void) => h('button', { class: key === 'take' && 'main', onclick: () => { deed(key); then(); } }, say);
    open(capital(spec.called(task.d)), h('div', { class: 'asked' },
      h('p', { class: 'they-say' }, spec.say(task.d)), table.el,
      !task.taken && h('div', { class: 'row' }, answer('You will see to it', 'take', back), h('button', { onclick: close }, 'Not now'), answer('Nobody need ask you', 'shut', close)),
      slate.length + struck.length > 0 && h('h3', {}, 'On the slate'), ...slate, ...struck,
      h('button', { class: 'wide', onclick: () => this.#write(undefined, back) }, 'Write one for it', h('small', {}, 'It goes on a slate first, and as many as you like can be tried there together')),
      h('h3', {}, 'Who would have a hand in it'), those,
      h('p', { class: 'note' }, 'It costs nothing if a night is none, and there is always another. Whoever has their night leaves something by the door.'),
      !!task.taken && h('div', { class: 'row' }, h('button', { class: 'main', onclick: close }, 'So be it'), answer('Something else', 'give', () => { this.#forget(); close(); }))));
    table.live(this.#all(), list);
  }

  /** The same four nights over the cards of a habit, for as long as somebody is seeing to it. */
  over(): { el: HTMLElement; live(habits: readonly Habit[]): void } | undefined {
    const task = this.#task;
    const spec = task && specOf(this.#to.game.pastimes, task);
    if (!spec || !task.taken) return undefined;
    const { el, live } = this.#table(true);
    return { el: h('section', { class: 'asked', 'aria-label': `What they ask for: ${spec.called(task.d)}` }, h('p', { class: 'note' }, `${capital(spec.called(task.d))}:`), el), live: (habits) => live(this.#all(habits), undefined, this.#all(this.#open ? [...this.#to.session.life.habits, fresh(this.#open, SLATE - 1, this.#to.session.life.now)] : undefined)) };
  }

  /** What the last night came to for whoever had asked for one. */
  morning(to: Tick): HTMLElement | false {
    const { game, session } = this.#to;
    const last = tasksOf(session.life)?.last;
    const spec = last && last.to === to && specOf(game.pastimes, last.task);
    if (!spec) return false;
    const { task: { d }, came, ok, gift } = last;
    const needs = spec.needs(d);
    const missed = came.findIndex((x) => !x.ok);
    const line = (need: Need, i: number) => h('li', { class: came[i]!.ok ? 'met' : 'missed' }, `${need.say}: `, h('b', {}, sayCame(need, came[i]!)));
    const mine = session.left?.habits.filter((x) => x.on && placesIn(needs).includes(placeOf(x)) && x.done < (session.life.habits.find((y) => y.id === x.id)?.done ?? 0)) ?? [];
    return h('section', { class: 'foremost asked' }, h('h3', {}, `They had asked for ${spec.called(d)}`),
      h('p', {}, ok ? spec.well(d) : spec.amiss[missed]!(d, came[missed]!.n)), h('ul', { class: 'came-to' }, ...needs.map(line)),
      ok && mine.length > 0 && h('p', { class: 'note' }, `It took ${mine.length === 1 ? 'one habit' : `${mine.length} habits`} and ${mine.reduce((n, x) => n + cardsIn(x), 0)} cards.${mine.every((x) => x.made >= last.task.at) ? ' None of them was there, as it is, before they had asked.' : ''}`),
      !!gift && h('p', {}, GIFT[gift]),
      !ok && !!this.#task && h('button', { class: 'card do answer', onclick: () => this.show() }, h('span', {}, 'There is another night tonight. ', h('small', {}, 'see what was in the way'))));
  }
}
/** Habits on the slate have numbers of their own, which nobody else is going to have. */
const SLATE = 1_000_000;
/** So many habits are named before the rest. */
const FEW = 6;
