import { lastNight, LONG } from '../core/evening.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { cardsIn, livedWith, placeOf, priceOf, refusal, titleOf } from '../core/habits.ts';
import { oddsOf, OTHERS, SURE, withChances, type Brief, type Odds } from '../core/odds.ts';
import { isMet, placesIn, shortBy, soThat, toldIn } from '../core/tasks.ts';
import type { DoCard, Habit, HabitDraft, Life, Need, Tick } from '../core/types.ts';
import { byWorth, GIFTS, isBare, isSlate, lastSlate, loanOf, untouched, MOST, needsOf, PAYS, specOf, TASKS, tasksOf, triedOf, withSlate, SLATE, type Asked, type Gift, type Slate, type Try } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { blank, cards, sayCard, sayShort } from './habits.ts';
import { didHarm, keyOf, type Hint } from './hints.ts';
import { atHome, owedTo, sayHome, sayOwed } from './home.ts';
import { asTold, eveOf, leaving, mindedOf, NIGHT, nightAhead, nightsSoFar, oddsBetween, oftenOf, sameEve, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { brief } from './brief.ts';
import { nails } from './nails.ts';
import { lateFold } from './late.ts';
import { points, sayFor } from './again.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import type { Asked as Asks } from './sleeper.ts';
import { inFrames, liveAll, type Wanted } from './frames.ts';
import { saySplit } from './verdict.ts';
import { aboutOf, inTheWay, isAskedStill, mostMissed, sayCame, sayChanged, sayStill, sayStood, sayTakenBack, sayTonight, sayWhyNot, whatDecided, sumOf, tryNight, tryNights, whoUndid, type Amiss, type Did, type Tried, type Way } from './trial.ts';
import { NIGHTS, times } from './decided.ts';
import { fromElsewhere, othersOn, sayAsWell, sayOthers, sayUnmoved } from './shared.ts';
import { sayNearer, sayTry, slateWith, stepsFrom, tookUp, triesList } from './tries.ts';
import { capital, listed, nameIn, sayWord, sentencesOf } from './words.ts';

/** Nights that somebody asks for: what is wanted, what the habits there are would make of it on nights like this one, and what came of it. */

/** What there is on the slate is only tried, whatever is done there. */
const TRIED = 'It is only tried, on these four nights. Once all four are what they want it is lent to you for the night, for nothing.';
const LENT = 'It is lent to you for the night, for nothing. In the morning it is gone, but for what you want to keep.';
const COUNT = ['none', 'one', 'two', 'three', 'all'] as const;
/** What is said of several nights, said of one. */
const ofOne = (say: string): string => say.replace(/ a night\b(?!”)/g, ' that night');
const FOUR = 'Four nights like this one';
const GIFT: Readonly<Record<Gift, string>> = {
  chalk: 'They have left a piece of chalk. From now on a habit can make a mark on the door frame, and wipe the marks off, and any habit can ask how many there are.',
  egg: 'They have left an egg timer. From now on a habit can turn it, and another can wait for it to ring, or ask whether it is running.',
};

/** The same once more, for whoever has never put it on a card: where it could be used, and not how. */
const AGAIN_WITH: Readonly<Record<Gift, { say: string; note: string; does: DoCard }>> = {
  chalk: { say: 'Write one with the piece of chalk', note: 'It still lies by the door. One habit can make a mark each time, and another ask how many there are', does: { p: TASKS, key: 'mark', args: {} } },
  egg: { say: 'Write one with the egg timer', note: 'It still stands by the door. One habit can turn it, and another wait for it to ring', does: { p: TASKS, key: 'turn', args: { long: '1200' } } },
};
/** Whether something is to be so for a while and then not, by one and the same sense, or only every so many-th time. */
const isByTurns = (needs: readonly Need[]): boolean => {
  const alone = needs.flatMap((x) => (x.of === 'time' && x.so.length === 1 ? [`${x.so[0]!.p}.${x.so[0]!.key}`] : []));
  return needs.some((x) => x.of === 'time' && !!x.every) || new Set(alone).size < alone.length;
};
/** What has been left is of use on a night on which something is counted or goes by turns. The timer is none for whoever only counts. */
export const isOfUse = (gift: Gift, needs: readonly Need[]): boolean => isByTurns(needs) || (gift === 'chalk' && needs.some((x) => (x.of === 'tale' || x.of === 'deed') && !!x.most));

/** How far down a sheet somebody is, and what they have pressed there (`data-row`), with how high on the screen that was. */
export interface Place { at: number; row?: string | undefined; y?: number }

export interface Around {
  game: Game;
  session: Session;
  /** The page on the screen. */
  shown(): string;
  open(title: string, body: HTMLElement, at?: Place): void;
  /** Where on the open sheet somebody is who has pressed `on`. */
  where(on?: Element): Place;
  /** Brings that under their finger again, unless they have gone on meanwhile. */
  putBack(place: Place): void;
  close(): void;
  /** What a place looks like, in a sentence. */
  describe(p: string, life: Life): string;
  deed(key: string, args?: Record<string, string>): boolean;
  /** Somebody says that it is to be so: the sheet is closed, and what comes of that is an answer to a press. */
  agrees(): void;
  /** Opens the editor, and leads back to `back`. With a `slate` what is written goes there, as the `at`th, and is nobody's yet. It can be had for good as well (`real`), or a habit of one's own be changed from now on. */
  edit(habit: HabitDraft, back: () => void, slate?: { at: number; put(draft: HabitDraft): boolean; real?(draft: HabitDraft): boolean }): void;
  /** Something has been changed. */
  done(): void;
}

const sayMany = (n: number, what: string) => `${n === 0 ? 'No' : n === 1 ? 'One' : n} ${what}${n === 1 ? '' : 's'}`;
/** Milliseconds of each frame for what nobody waits for. */
const QUIET = 3;
/** For so many seconds what has been found out about tonight is taken for how things stand. */
const AGAIN = 300;
/** By so much of what is asked for, or of what is missing already, more has to be missing for something to spoil a night: less than that is the luck of four nights. */
const SPOILT = 0.25;
/** So many seconds after a night has been solved somebody is told once whether tonight will do: by then the evening has become another one, and it is nearer to its end. */
const LATE = 1200;
/** Nobody is told of an attempt of long ago in the first minutes of an evening, which has a morning to be read. */
const SOON = 300;
/** So many attempts of long ago are tried once more at the most. */
const AT_MOST = 4;
const sayReady = ({ no, say }: Try, n: number): string => `number ${no} of those that you have tried${say ? `, ${say.replace(/^./, (x) => x.toLowerCase())},` : ''} would do it tonight, on ${n === SURE ? 'each' : 'seven'} of eight nights.`;
/** The nights that somebody works at: they stay the same for as long as the evening lasts, or until they are given up for others. */
interface Bench {
  key: string;
  of: Life;
  life: Life;
  /** How each of the four begins, as far as that is known: the first of them as the evening was, and the others a little later. */
  eves: Life[];
  /** Something did it on all four, so that they stay for the evening. */
  solved?: true;
  /** How often somebody has gone over to others since the evening began. */
  turn: number;
}
/** Whether tonight will do. All of these nights begin at the moment at which it was asked, since that second weighs in the whole night: a slate that did it on 15 nights of 24 did so ten minutes later on all of them. None is one that somebody may have worked at. */
interface Tonight extends Pick<Bench, 'of' | 'life' | 'eves'> {
  print: string;
  /** What was on the slate, and how the evening was, whatever habits there were. */
  slate: string;
  own: readonly Habit[];
  at: Tick;
  tried: readonly Tried[];
}
/** The same evening with other chances, eight times: whoever has been told in the evening of how many of them would do is told of the same ones in the morning. After each `turn` in which somebody has worked at some of them it is others. */
const eight = (eve: Life, turn = 0): Life[] => Array.from({ length: SURE }, (_, i) => withChances(eve, OTHERS + turn * SURE + i + 1));
/** This life with these habits in it, so that each has a name that tells it from the others. */
const among = (life: Life, habits: readonly Habit[]): Life => ({ ...life, habits: [...habits] });

export class Nights {
  readonly #to: Around;
  #bench: Bench | undefined;
  readonly #known = new Map<string, Tried>();
  /** On which nights the slate was found to do, and with which habits beside it when it last did. */
  #solved: (Did & { slate: string }) | undefined;
  /** Which of the player's own habits has undone it, for as long as those are as they are now. */
  #undone: { say: string; own: string } | undefined;
  /** Whether tonight will do, as far as that has been asked, and what somebody has been told of it last. */
  #tonight: Tonight | undefined;
  #promised: Tonight | undefined;
  /** What was taken back of that. */
  #taken = '';
  /** Since when something is lent, and for which evening somebody has been told whether tonight will do. */
  #since: Tick | undefined;
  #told: string | undefined;
  /** What there is to be told on the page, and whether that is being looked for just now. */
  #news: 'undone' | 'tonight' | 'taken' | 'ready' | undefined;
  #looks = false;
  /** The slate of which that has been found out. */
  #looked: string | undefined;
  /** The habits with which it was last found out who has undone it. */
  #seen: string | undefined;
  /** Which of those that were tried before would do it tonight, once that has been asked, and when the page has last asked it by itself. */
  #ready: { print: string; at: Tick; say: string } | undefined;
  /** What is said of it beside whatever else there is to be told. */
  #better = '';
  #sought: { evening: string; at: Tick; told: boolean } | undefined;
  constructor(to: Around) { this.#to = to; }

  get #task(): Asked | null { return tasksOf(this.#to.session.life)?.now ?? null; }

  /** When it was asked that has last been listened to. */
  #heard = -1;
  get #slate(): Slate { return tasksOf(this.#to.session.life)?.slate ?? { drafts: [], struck: [] }; }
  /** Whoever writes something for it has said that they will see to it. */
  #take(): void { if (!this.#task?.taken) this.#to.deed('take'); }
  /** The one that stands at this place on the slate, or a new one: whoever changes anything has another slate, with others on it that only look the same. */
  #write(place: number | undefined, back: () => void, begins?: HabitDraft): void {
    const { game, session, edit, deed } = this.#to;
    this.#take();
    const { drafts } = this.#slate;
    const at = place ?? drafts.length;
    const { id: of, ...old } = drafts[at] ?? {};
    if (session.life.habits.some((x) => x.id === of)) return this.#change(drafts[at]!, back);
    // Whoever it stood for has been forgotten since: then it is one like any other.
    edit(drafts[at] ? old as HabitDraft : begins ?? blank(placesIn(needsOf(game.pastimes, this.#task!))[0]!), back, { at, put({ id: _, ...mine }) {
      return deed('note', { at: place === undefined ? '' : String(at), draft: JSON.stringify(mine) });
    }, real: ({ id: _, ...mine }) => session.send({ do: 'write', habit: mine }) && (place === undefined || deed('rub', { at: String(at) })) });
  }

  /** One's own habit in other words, which stand on the slate in its place: it is not touched by that, unless somebody says that it is to be so from now on. */
  #change(x: HabitDraft, back: () => void): void {
    const { session, edit, deed } = this.#to;
    this.#take();
    const { drafts } = this.#slate;
    const [known, own] = [drafts.findIndex((y) => y.id === x.id), session.life.habits.find((y) => y.id === x.id)!];
    if (own.nature || (known < 0 && drafts.length >= MOST)) return edit(own, back);
    const gone = () => known < 0 || deed('rub', { at: String(known) });
    edit(x, back, { at: known < 0 ? drafts.length : known, put: ({ id, name, when, ifs, dos }) => (isAlike(own, { when, ifs, dos }) ? gone() : deed('note', { at: known < 0 ? '' : String(known), draft: JSON.stringify({ id, name, when, ifs, dos }) })),
      real: (draft) => session.send({ do: 'write', habit: draft }) && gone() });
  }

  /** The evening `of` with what is asked for in it, and nothing of the slate: what is lent is among the habits that are tried, and not to be there twice. */
  #asked(of: Life): Life {
    const place = of.pastimes[TASKS]!;
    const { gifts } = tasksOf(this.#to.session.life)!;
    return sameEve(of, { ...of, pastimes: { ...of.pastimes, [TASKS]: { ...place, s: { ...tasksOf(of)!, now: this.#task, gifts, slate: { drafts: [], struck: [] }, out: null, tally: null, was: null } } } });
  }
  /** What has to be so as somebody leaves, as it is in this life: a hand can see to that, and then it is another evening. */
  #begins(life: Life): string {
    const { game } = this.#to;
    return JSON.stringify(needsOf(game.pastimes, this.#task!).flatMap((x) => (x.of === 'evening' ? [soThat(x, life, game.pastimes, (p) => game.look(life, p))] : [])));
  }
  /** When the evening began: a break in the middle of it makes no other one. */
  get #night(): Tick | undefined { return lastNight(this.#to.session.life)?.to; }
  /** The nights that all of it is tried on. Those on which it has been solved stay for the evening. */
  #benchNow(): Bench {
    const { game, session } = this.#to;
    const { life } = session;
    const begins = this.#begins(life);
    const key = JSON.stringify([life.seed, life.no, this.#task?.p, this.#task?.key, this.#task?.d, this.#night, begins]);
    const eve = tonight(game, session);
    if (this.#bench?.key !== key || !(this.#bench.solved || isAskedStill(this.#bench.of, eve, life))) {
      const of = begins === this.#begins(eve) ? eve : leaving(game, life, life.at || session.page);
      this.#moves({ key, of, life: this.#asked(of), eves: [], turn: 0 });
    }
    return this.#bench!;
  }
  #moves(to: Bench): void {
    this.#bench = to;
    this.#known.clear();
    this.#solved = undefined;
  }
  /** How long a night is. A break in the evening is none of those that somebody asks for. */
  get #seconds(): Tick { const ahead = nightAhead(this.#to.session); return ahead < LONG ? NIGHT : ahead; }
  #keyOf(i: number, habits: readonly Habit[]): string { return `${i} ${this.#seconds} ${livedWith(habits)}`; }
  /** One of the nights that somebody works at, as it is asked for. Those that were taken over from tonight begin with evenings of their own, and all others are told by their number from the one evening. */
  #wants(i: number, habits: readonly Habit[]): Asks<'tried'> {
    const { life, eves, turn } = this.#bench!;
    return { what: 'tried', habits, seconds: this.#seconds, ...(turn > 0 ? { life: eves[i]! } : { life, i: i + 1 }) };
  }
  /** Tries these habits on nights like this one, and tells after each of them what is known. */
  *#nights(habits: readonly Habit[], tell: (all: readonly Tried[]) => void): Generator<void, readonly Tried[]> {
    const { game } = this.#to;
    const [{ life, eves }, all]: [Bench, Tried[]] = [this.#benchNow(), []];
    for (let i = 0; i < OTHERS; i++) eves[i] ??= yield* eveOf(game, life, i + 1);
    const known = Array.from({ length: OTHERS }, (_, i) => this.#known.get(this.#keyOf(i, habits)));
    /** In their order, whichever of them is over first. */
    const tellOn = () => { while (known[all.length]) { all.push(known[all.length]!); tell(all); } };
    tellOn();
    yield* liveAll(game, known.flatMap((x, i): Wanted<'tried'>[] => (x ? [] : [{ key: this.#keyOf(i, habits), asked: this.#wants(i, habits), then: (one) => {
      this.#known.set(this.#keyOf(i, habits), (known[i] = one));
      tellOn();
    } }])));
    return all;
  }

  /**
   * The numbers of four nights, a line for each thing that has to be so, and below them what was in the way, or that all of it is so. Whoever is changing something (`old` is the slate without that) sees
   * under each number what it was before: so it is known which way a word goes also where it is not enough.
   */
  #table(short = false): { el: HTMLElement; looks: HTMLElement | undefined; live(slate: Slate, then?: (all: readonly Tried[]) => void, old?: Slate, id?: number): void } {
    const { game, session } = this.#to;
    const task = this.#task!;
    const needs = needsOf(game.pastimes, task);
    /** What there is to say of one night, once that is known. */
    let tellOf: (need: number, night: number) => void = () => {};
    const cells = needs.map((_, i) => Array.from({ length: OTHERS }, (_, k) => { const [say, was] = [h('span', {}, '…'), h('small', {})]; const key = h('button', { disabled: true, onclick: () => tellOf(i, k) }, say, was); return { el: h('td', {}, key), key, say, was }; }));
    const rows = needs.map((need, i) => h('tr', {}, h('th', { scope: 'row' }, need.say), ...cells[i]!.map((x) => x.el)));
    const said = h('p', { class: 'came-of-it', role: 'status' });
    // Whatever is asked for so long is counted like that, whether the night is one of eight hours or of three.
    const four = needs.some((x) => x.of === 'time') ? `${FOUR}, of a hundred hours each` : FOUR;
    const caption = h('caption', { class: short && 'unseen' }, four);
    /** How it stood in the morning after one of those nights, for whoever wants to know what lay there in the place of what was wanted. */
    const looks = short ? undefined : h('details', { class: 'by-place how-it-stood' }, h('summary', {}, 'How it stood in those mornings'));
    /** What has been found out about how trouble got past, or who else has a hand in what the cards go by: below what was in the way, and only where there is any. */
    const more = h('p', { class: 'came-of-it more', role: 'status', hidden: true });
    const el = h('div', { class: `nights-asked${short ? ' brief' : ''}` },
      h('table', {}, caption, h('tbody', {}, ...rows)), ...(short ? [brief(said, more)] : [said, more]));
    let turn = 0;
    return { el, looks, live: (slate, then, old, id) => {
      const mine = ++turn;
      tellOf = () => {};
      const { life } = session;
      const [habits, had] = [withSlate(life.habits, slate, life.now), old && withSlate(life.habits, old, life.now)];
      for (const row of cells) for (const cell of row) cell.el.className = 'waits';
      // What was said of other cards is no answer to these.
      const far = (n: number) => { said.textContent = `No answer yet. ${n} of the four nights ${n === 1 ? 'has' : 'have'} been tried.`; };
      far(0);
      more.hidden = true;
      el.classList.remove('all-met');
      el.classList.add('not-known');
      const tell = (all: readonly Tried[]) => (far(all.length), all).forEach(({ came }, k) => came.forEach((x, i) => {
        const cell = cells[i]![k]!;
        const { n } = cell.was.dataset;
        cell.was.textContent = n === undefined || n === sayCame(needs[i]!, x) ? '' : n;
        cell.say.textContent = sayCame(needs[i]!, x);
        cell.el.className = x.ok ? 'met' : 'missed';
        cell.key.disabled = x.ok || all.length < OTHERS;
        cell.key.setAttribute('aria-label', `${sayCame(needs[i]!, x)}, ${x.ok ? 'as they want it' : 'not what they want'}`);
      }));
      const [tries, before] = [this.#nights(habits, tell), had && this.#nights(had, () => {})];
      inFrames((function* (this: Nights): Generator<void, void> {
        const was = before && (yield* before);
        // What was so before stands there while the other nights are lived, and says where one comes from.
        was?.forEach(({ came }, k) => came.forEach((x, i) => { const { was: small } = cells[i]![k]!; small.dataset.n = sayCame(needs[i]!, x); }));
        const all = yield* tries;
        const good = all.filter((x) => isMet(x.came)).length;
        const amiss: Amiss = (i, n, told) => specOf(game.pastimes, task)!.amiss[i]!(task.d, n, told);
        const names = among(life, habits);
        const isVain = (hint: Hint) => this.#isVain(hint, habits);
        const way = inTheWay(game, names, needs, all, amiss, isVain);
        const worst = mostMissed(needs, all);
        const first = all.findIndex((x) => !x.came[worst]!.ok);
        const stood = (i: number, k: number, when: string) => (short ? '' : sayStood(needs[i]!, all[k]!, i, when, (p, life) => this.#to.describe(p, life)));
        this.#keeps(slate, all);
        const besides = (x: Way | undefined, nights: number = OTHERS) => {
          // Over the cards of a habit it is said what has to do with that one.
          const said_ = [(!short || x?.past?.h === id) && x?.past?.say, good < OTHERS && (short ? id !== undefined && sayAsWell(game, names, habits.find((y) => y.id === id), all, habits) : sayOthers(game, names, othersOn(all, habits, slate.drafts.map(placeOf)).some.filter((y) => !slate.drafts.some((z) => placeOf(z) === placeOf(y.x)))))].filter(Boolean).join(' ');
          more.textContent = nights === 1 ? ofOne(said_) : said_;
          more.hidden = said_ === '';
        };
        besides(way);
        tellOf = (i, k) => {
          for (const row of cells) for (const cell of row) cell.el.classList.toggle('told', cell === cells[i]![k]);
          const it = whatDecided(game, names, needs, [all[k]!], i, amiss, isVain);
          said.textContent = `Night ${k + 1}. ${ofOne(it?.say ?? 'Nobody can say what that was.')}${stood(i, k, 'by then')}`;
          besides(it, 1);
        };
        const same = !!old && isSlate(old, slate);
        const still = !same && id !== undefined && !!was && good < OTHERS && all.every((x, k) => x.came.every((y, i) => y.n === was[k]!.came[i]!.n));
        el.classList.remove('not-known');
        el.classList.toggle('all-met', good === OTHERS);
        caption.textContent = good === OTHERS ? four : `${four}. Press one that is none`;
        // Over the cards there is room for what somebody is working at, and not for what has been so all the while.
        if (short) rows.forEach((row, i) => { row.hidden = good < OTHERS && needs.length > 2 && all.every((x) => x.came[i]!.ok) && (was ?? []).every((x) => x.came[i]!.ok); });
        said.textContent = good === OTHERS ? 'All four are what they want. Tonight is a fifth.' : `${capital(COUNT[good]!)} of the four ${good < 2 ? 'is' : 'are'} what they want.${way ? ` ${way.say}${stood(worst, first, `after the ${NIGHTS[first]!} night`)}` : ''}`;
        if (same && good < OTHERS) said.textContent = `So it is already: ${said.textContent!.replace(/^./, (x) => x.toLowerCase())}`;
        const nearer = this.#nearer(all, needs);
        if (nearer) said.textContent = `${nearer} ${said.textContent}`;
        looks?.replaceChildren(looks.firstElementChild!, ...all.map(({ last }, k) => h('p', {}, h('b', {}, `${k + 1}. `), placesIn(needs).map((p) => this.#to.describe(p, last)).join(' '))));
        then?.(all);
        if (!still) return;
        const it = habits.find((x) => x.id === id)!;
        const twin = habits.find((x) => x.on && x !== it && isAlike(x, it));
        said.textContent = twin ? `Nothing moves by it: “${nameIn(game, among(life, habits), twin)}” says just that already.` : yield* sayStill(game, this.#benchNow().eves[0]!, habits, this.#seconds, id, all);
      }).call(this), () => mine === turn && el.isConnected);
    } };
  }

  /** Whether a hint has been followed by now and did harm, or once before for this night: then it is given no more. */
  #isVain(hint: Hint, habits: readonly Habit[]): boolean {
    const key = keyOf(hint, habits);
    const task = this.#task;
    if (key === undefined || !task) return false;
    if (task.vain?.includes(key)) return true;
    return didHarm(hint, habits, tasksOf(this.#to.session.life)!.tries, needsOf(this.#to.game.pastimes, task)) && this.#to.deed('vain', { hint: key });
  }

  /** What there is to say of how far it has come since it was tried first, once at each large step. */
  #nearer(all: readonly Tried[], needs: readonly Need[]): string {
    const { began, step = 0, taken } = this.#task!;
    if (!taken || !began) return '';
    const came = all.map((x) => x.came);
    const n = stepsFrom(began, came, needs);
    return n > step && this.#to.deed('nearer', { n: String(n) }) ? sayNearer(n, began, came, needs) : '';
  }
  /** What has been tried stays there to be read, and to be had back. */
  #keeps(slate: Pick<Slate, 'drafts' | 'struck'>, all: readonly Tried[]): void {
    const { game, session, deed } = this.#to;
    const { drafts, struck } = slate;
    const { tries } = tasksOf(session.life)!;
    const came = JSON.stringify(all.map((x) => x.came));
    const old = tries.find((x) => isSlate(x, slate));
    const say = sayTry(game, session.life, slate, old ? tries.slice(0, tries.indexOf(old)) : tries);
    if (!this.#task?.taken || (old && JSON.stringify(old.came) === came && old.say === say)) return;
    deed('tried', { slate: JSON.stringify({ drafts, struck }), came, say });
  }
  /** Whether what was tried has been tried on the nights that somebody works at now, with the habits that there are now. */
  #isNow(slate: Slate): boolean {
    const { life } = this.#to.session;
    const habits = withSlate(life.habits, slate, life.now);
    return Array.from({ length: OTHERS }).every((_, i) => this.#known.has(this.#keyOf(i, habits)));
  }
  /** The list of all that has been tried, drawn anew whenever there is more to be read in it. Whoever has something back is led to the sheet. */
  #tries(stays = false): { el: HTMLElement; draw(): void } {
    const { game, session, deed } = this.#to;
    const el = h('div', {});
    return { el, draw: () => {
      const { tries, slate } = tasksOf(session.life)!;
      const open = el.querySelector('details')?.open;
      el.hidden = tries.length < 2;
      if (el.hidden) return;
      const list = triesList(tries, needsOf(game.pastimes, this.#task!), slate, (x) => !this.#isNow(x), (at) => { deed('back', { at: String(at), say: sayTry(game, session.life, slate, tries) }); this.show(stays ? this.#to.where() : undefined); }, this.#task!.began);
      if (open) list.querySelector('details')?.setAttribute('open', '');
      el.replaceChildren(list);
    } };
  }

  /** What stands on the slate, for whom and since which night, to tell it from another one. */
  get #print(): string { const { life } = this.#to.session; return JSON.stringify([life.seed, life.no, this.#night, this.#task?.at, this.#slate.drafts, this.#slate.struck]); }
  /** All four nights were what they want. */
  #solves(): void {
    const { life } = this.#to.session;
    if (this.#solved?.slate !== this.#print) this.#since = life.now;
    this.#bench!.solved = true;
    [this.#solved, this.#undone] = [{ eves: this.#bench!.eves, own: life.habits, slate: this.#print }, undefined];
  }
  /** What tonight is likely to come to with what is on the slate, as things stand now. */
  *#asks(): Generator<void, Tonight> {
    const { game, session } = this.#to;
    const { life } = session;
    const habits = withSlate(life.habits, this.#slate, life.now);
    const print = `${this.#print} ${livedWith(habits)} ${this.#begins(life)}`;
    if (this.#tonight?.print === print && life.now - this.#tonight.at < AGAIN) return this.#tonight;
    const slate = `${this.#print} ${this.#begins(life)}`;
    // Where only the habits are others since somebody was told it is asked of the same nights, so that whatever comes of it is theirs.
    const was = this.#promised?.slate === slate && this.#promised.own !== life.habits && livedWith(this.#promised.own) !== livedWith(life.habits) ? this.#promised : undefined;
    const of = was?.of ?? leaving(game, life, life.at || session.page);
    const eve = was?.life ?? this.#asked(of);
    const eves: readonly Life[] = was?.eves ?? eight(eve, this.#bench?.turn);
    const tried = yield* tryNights(game, eves, habits, this.#seconds);
    return (this.#tonight = { print, slate, own: life.habits, at: life.now, of, life: eve, eves: [...eves], tried });
  }
  /** Somebody has read what tonight is going to be. What it is by now is a promise, until a habit is another one: then it is taken back where it was given. */
  #promises(now: Tonight): void { this.#promised = now; }
  /** Whether what somebody has been told of tonight was said of other habits than there are now, and why. */
  get #isOff(): string {
    const { game, session: { life } } = this.#to;
    const was = this.#promised;
    return was && was.slate === `${this.#print} ${this.#begins(life)}` && livedWith(was.own) !== livedWith(life.habits) ? sayChanged(game, life, was.own) : '';
  }
  /** Asks again what somebody has been told, of the same nights, and says what has become of it. Nothing where it is as it was. */
  *#takesBack(): Generator<void, string> {
    const [was, why] = [this.#promised!, this.#isOff];
    const now = yield* this.#asks();
    this.#promises(now);
    const spec = specOf(this.#to.game.pastimes, this.#task!)!;
    const good = ({ tried }: Tonight) => tried.filter((x) => isMet(x.came)).length;
    return good(was) === good(now) ? '' : sayTakenBack(spec.called(this.#task!.d), spec.needs(this.#task!.d), was.tried, now.tried, why);
  }
  get #evening(): string { return `${this.#night} ${this.#task?.at}`; }
  /** Whether it is time that somebody is told of it, once in an evening. */
  get #isDue(): boolean { return this.#told !== this.#evening && this.#since !== undefined && this.#to.session.life.now - this.#since >= LATE; }
  /** Works from now on at those nights that were none, and at others beside them where there are fewer than four. */
  #takeOn({ of, life, eves, tried }: Tonight): void {
    const [no, yes] = [false, true].map((ok) => eves.filter((_, i) => isMet(tried[i]!.came) === ok)) as [Life[], Life[]];
    this.#moves({ key: this.#benchNow().key, of, life, eves: [...no, ...yes].slice(0, OTHERS), turn: this.#bench!.turn + 1 });
  }
  /** Why it does not do any more, for as long as that is so of the habits that there are: whoever has changed them since has answered it. */
  get #says(): string { return this.#undone && this.#undone.own === livedWith(this.#to.session.life.habits) ? this.#undone.say : ''; }
  /** What nobody has been told yet. */
  get news(): string {
    const task = this.#task;
    if (!task || !this.#news) return '';
    if (this.#news === 'undone') return this.#says;
    if (this.#news === 'ready') return this.#ready ? `${capital(specOf(this.#to.game.pastimes, task)!.called(task.d))}: ${this.#ready.say}` : '';
    if (this.#news === 'taken') return this.#taken;
    const spec = specOf(this.#to.game.pastimes, task)!;
    return this.#tonight ? sayTonight(spec.needs(task.d), this.#tonight.tried, `${capital(spec.called(task.d))}, and tonight?`) + this.#better : '';
  }
  /** Whether what stands there did it this evening: it is lent, or everything that it took is theirs by now. */
  get #isDone(): boolean { return !!this.#slate.lent || this.#solved?.slate === this.#print; }
  /** Who has undone what was solved, if anybody has. The habits with which it still did it are kept until it does so again, or whoever was changed last would be named for whoever had undone it before. */
  *#undoer(): Generator<void, boolean> {
    const { game, session: { life } } = this.#to;
    const [was, slate] = [this.#solved!, this.#slate];
    this.#seen = livedWith(life.habits);
    const why = yield* whoUndid(game, life, was, slate, this.#seconds);
    if (why === undefined) {
      [this.#solved, this.#undone] = [{ ...was, own: life.habits }, undefined];
      return false;
    }
    const say = `All four nights were what they want, ${specOf(game.pastimes, this.#task!)!.called(this.#task!.d)}. They are not any more: ${why}.`;
    const isNews = this.#undone?.say !== say;
    this.#undone = { own: this.#seen, say };
    return isNews;
  }
  told(): void { this.#news = undefined; }
  /** Those that are worth another night, the best first: whatever did it on any of its nights. */
  get #old(): Try[] {
    const { game, session: { life } } = this.#to;
    return byWorth(tasksOf(life)!.tries, needsOf(game.pastimes, this.#task!)).filter((x) => x.came.some(isMet) && !isSlate(x, this.#slate)).slice(0, AT_MOST);
  }
  /** Which of them would do it tonight, in a sentence, or nothing: on eight nights that begin now, of which one at the most may be none, so that most of them are given up after two or three. Whoever is told of one and comes to the sheet finds it there with four of those nights. */
  *#seeks(now?: Tonight): Generator<void, string> {
    const { game, session } = this.#to;
    const { life } = session;
    const print = `${this.#evening} ${this.#print} ${livedWith(life.habits)}`;
    if (this.#ready?.print === print && life.now - this.#ready.at < AGAIN) return this.#ready.say;
    const of = now?.of ?? leaving(game, life, life.at || session.page);
    const eve = now?.life ?? this.#asked(of);
    const [eves, seconds] = [now?.eves ?? eight(eve, this.#bench?.turn), this.#seconds];
    // Whoever goes on to another page before it is known has not been told that there is none.
    const known = (say: string) => (this.#ready = { print, at: life.now, say }).say;
    for (const x of this.#old) {
      const habits = withSlate(life.habits, x, life.now);
      const [yes, no]: [{ eve: Life; one: Tried }[], Life[]] = [[], []];
      for (const eve of eves) {
        const one = yield* tryNight(game, eve, habits, seconds);
        if (isMet(one.came)) yes.push({ eve, one });
        else if (no.push(eve) > 1) break;
      }
      if (no.length > 1) continue;
      const [{ key }, turn] = [this.#benchNow(), this.#bench!.turn + 1];
      this.#moves({ key, of, life: eve, eves: yes.slice(0, OTHERS).map((y) => y.eve), turn });
      yes.slice(0, OTHERS).forEach(({ one }, i) => this.#known.set(this.#keyOf(i, habits), one));
      // So it is the first of those that were tried from now on.
      this.#keeps(x, yes.slice(0, OTHERS).map(({ one }) => one));
      return known(sayReady(x, yes.length));
    }
    return known('');
  }
  /** The same beside what stands on the slate, where that would not do on all of these nights: what did it an hour ago is not always what does it tonight. */
  *#seeksBetter(now: Tonight): Generator<void, string> {
    const say = now.tried.every((x) => isMet(x.came)) ? '' : yield* this.#seeks(now);
    return say && ` ${capital(say)}`;
  }
  /** Looks, a little at a time, whether a habit that has just been changed has undone what was solved, and once in an evening whether tonight will do. What becomes of the evening by itself is told then, and not each time that it does. */
  watch(alive: () => boolean): void {
    const { life } = this.#to.session;
    const [task, slate, was] = [this.#task, this.#print, this.#solved];
    if (was && was.slate !== slate) this.#solved = undefined;
    if (this.#looks || !task?.taken) return;
    if (!this.#isDone) {
      const last = this.#sought?.evening === this.#evening ? this.#sought : undefined;
      if (last?.told || life.now - (last?.at ?? this.#night ?? 0) < (last ? LATE : SOON) || this.#old.length === 0 || tasksOf(life)!.tries.some((x) => x.ok)) return;
      this.#looks = true;
      const evening = this.#evening;
      return inFrames((function* (this: Nights): Generator<void, void> {
        const told = !!(yield* this.#seeks());
        if (told) this.#news = 'ready';
        this.#sought = { evening, at: life.now, told };
        this.#looks = false;
      }).call(this), () => (alive() && this.#task?.at === task.at && this.#print === slate) || (this.#looks = false), QUIET);
    }
    this.#since ??= life.now;
    const own = livedWith(life.habits);
    const isChanged = !!this.#solved && own !== this.#seen && own !== livedWith(this.#solved.own);
    // On a page that has been opened anew nobody knows on which nights it was solved.
    const isUnknown = !this.#solved && this.#looked !== slate;
    // Whoever has read what tonight will be, and has changed a habit since, hears what has become of that.
    const isOff = this.#isOff !== '';
    if (!isUnknown && !isChanged && !isOff && !this.#isDue) return;
    this.#looks = true;
    const goes = () => alive() && this.#task?.at === task.at && this.#print === slate;
    inFrames((function* (this: Nights): Generator<void, void> {
      if (isUnknown) {
        if ((yield* this.#nights(withSlate(life.habits, this.#slate, life.now), () => {})).every((x) => isMet(x.came))) this.#solves();
        this.#looked = slate;
      } else if (isChanged) {
        if (yield* this.#undoer()) [this.#news, this.#promised] = ['undone', undefined];
      } else if (isOff) {
        this.#taken = yield* this.#takesBack();
        if (this.#taken) this.#news = 'taken';
      } else {
        const now = yield* this.#asks();
        this.#better = yield* this.#seeksBetter(now);
        this.#promises(now);
        [this.#told, this.#news] = [this.#evening, 'tonight'];
      }
      this.#looks = false;
    }).call(this), () => goes() || (this.#looks = false), QUIET);
  }

  /** What becomes of the night that somebody works at with these habits in the place of those there are, where that is worse: whoever suggests something says so. `ways` is what the two are called. Nothing where nobody works at any, or where it does no harm. */
  *spoils(habits: readonly Habit[], ways: readonly [now: string, was: string] = ['with it', 'without it']): Generator<void, string> {
    const { game, session: { life } } = this.#to;
    const task = this.#task;
    if (!task?.taken || livedWith(habits) === livedWith(life.habits)) return '';
    const spec = specOf(game.pastimes, task)!;
    const needs = spec.needs(task.d);
    const [was, now] = [yield* this.#nights(withSlate(life.habits, this.#slate, life.now), () => {}), yield* this.#nights(withSlate(habits, this.#slate, life.now), () => {})];
    const good = (all: readonly Tried[]) => all.filter((x) => isMet(x.came)).length;
    /** By how much the needs, or one of them, were missed on all of these nights. */
    const far = (all: readonly Tried[], one?: number) => all.reduce((sum, { came }) => sum + (one === undefined ? shortBy(needs, came) : shortBy([needs[one]!], [came[one]!])), 0) / all.length;
    if (good(now) >= good(was) && far(now) - far(was) <= Math.max(SPOILT, far(was) * SPOILT)) return '';
    const by = needs.map((_, i) => far(now, i) - far(was, i));
    const i = by.indexOf(Math.max(...by));
    const row = (all: readonly Tried[]) => listed(all.map((x) => sayCame(needs[i]!, x.came[i]!)));
    return `It is bad for ${spec.called(task.d)}, which you are working at. ${capital(needs[i]!.say)}: ${row(now)} ${ways[0]}, and ${row(was)} ${ways[1]}.`;
  }
  /** Somebody asks, and nobody has said yet whether they will see to it. */
  offer(): Offer[] {
    const { game, shown } = this.#to;
    const task = this.#task;
    const spec = task && !task.taken && specOf(game.pastimes, task);
    // Somebody who has not been heard yet comes before all else.
    return spec ? [{ key: ` asked ${task.p} ${task.key}`, ...(this.#heard !== task.at && { first: true as const }), p: '', say: 'Hear what they ask for', note: `${task.p === shown() ? '' : `${game.pastimes.get(task.p)!.name}: `}${spec.called(task.d)}`, go: () => this.show() }] : [];
  }
  /** What there is in bringing it about, for whoever looks for ennui. */
  worth(): { say: string; n: number; go(): void } | undefined {
    const task = this.#task;
    const spec = task && specOf(this.#to.game.pastimes, task);
    return spec ? { say: spec.called(task.d), n: PAYS, go: () => this.show() } : undefined;
  }
  /** The line on the page of habits from which the night that is asked for is opened. */
  entry(): HTMLElement | false {
    const now = this.#task;
    const spec = now && specOf(this.#to.game.pastimes, now);
    return !!spec && h('button', { class: 'wide asked-for', onclick: () => this.show() }, h('span', {}, `They ask for ${spec.called(now.d)}`), this.#isDone ? this.#inBrief() : now.taken ? this.#fromBefore() : h('small', {}, 'You have not said yet whether you will see to it'));
  }
  /** What else leads somewhere from there, in a word or two each: what was lent and can still be kept, and the way back to nights where nobody asks for one now. */
  ways(): HTMLElement[] {
    const s = tasksOf(this.#to.session.life);
    const lent = this.#lentLast(() => {}).length - 1;
    const way = (say: string, go: () => void) => h('button', { onclick: go }, say);
    return [...(lent > 0 ? [way(`Lent for one night: ${lent}`, () => this.#showLoan())] : []),
      ...(s?.shut ? [way('What they would ask for', () => { this.#to.deed('open'); this.show(); })] : !this.#task && s?.dropped?.length ? [way('What they asked for before', () => this.show())] : [])];
  }
  /** On how many nights it would be so, for whoever is about to go to bed. */
  #inBrief(): HTMLElement {
    const lent = this.#slate.lent ? 'It is lent to you for tonight. ' : '';
    const good = (x: Tonight | undefined) => x?.tried.filter((y) => isMet(y.came)).length ?? 0;
    const [was, off] = [this.#promised, this.#isOff];
    const el = h('small', { role: 'status' }, off ? `It was to be ${good(was)} of ${was!.tried.length} nights. ${capital(off)}, and the page asks them again` : `${lent}The page asks a few nights`);
    inFrames((function* (this: Nights): Generator<void, void> {
      const now = yield* this.#asks();
      if (this.#isDue) this.#told = this.#evening;
      this.#promises(now);
      const n = good(now);
      el.textContent = `${lent}As things stand, ${n} of ${now.tried.length} nights would be that${off ? (n === good(was) ? ', as before' : `, and not ${good(was)}: ${off}`) : ''}`;
      if (n === now.tried.length || this.#old.length === 0) return;
      const said = `${el.textContent}.`;
      el.textContent = `${said} The page tries what you had tried before`;
      const better = yield* this.#seeksBetter(now);
      el.textContent = `${said}${better}`;
    }).call(this), () => el.isConnected, QUIET);
    return el;
  }
  /** Whether one that was tried before would do it tonight, for whoever is about to go to bed without it. */
  #fromBefore(): HTMLElement {
    const el = h('small', { role: 'status' }, 'See what your habits would make of it');
    if (this.#old.length > 0) inFrames((function* (this: Nights): Generator<void, void> {
      const say = yield* this.#seeks();
      if (say) el.textContent = capital(say);
    }).call(this), () => el.isConnected, QUIET);
    return el;
  }
  /** The way back to what was put aside for something else, by its name. */
  #backTo(then: () => void): HTMLElement[] {
    const { game, session, deed } = this.#to;
    return (tasksOf(session.life)?.dropped ?? []).flatMap(({ now }, at) => {
      const spec = specOf(game.pastimes, now);
      return spec ? [h('button', { class: 'wide', onclick: () => { deed('resume', { at: String(at) }); then(); } }, h('span', {}, `Back to “${spec.called(now.d)}”`), h('small', {}, 'Your slate for it is as you left it'))] : [];
    }).reverse();
  }
  #showLoan(): void {
    const all = this.#lentLast(() => this.#showLoan());
    if (all.length === 0) return this.#to.close();
    this.#to.open('What was lent to you', h('div', {}, ...all));
  }

  /** `at` is where on it they were: whoever comes back to it from something on it has not been led away. */
  show(at?: Place): void {
    const { game, session, open, close, deed, where, putBack } = this.#to;
    const task = this.#task;
    const spec = task && specOf(game.pastimes, task);
    this.#heard = task?.at ?? -1;
    /** Back to where they are now, once something has been done. */
    const here = (e?: Event) => { const place = where(e?.currentTarget as Element | undefined); return () => this.show(place); };
    const back = () => here()();
    if (!task || !spec) return open('Asked for', h('div', {}, h('p', {}, 'Nobody wants anything of you just now.'), ...this.#backTo(() => this.show()), nails(game, session.life)));
    const { life } = session;
    const { drafts, struck: out, lent } = this.#slate;
    const places = placesIn(spec.needs(task.d));
    const table = this.#table();
    this.told();
    const undone = h('p', { class: 'note', role: 'status', hidden: !this.#says }, this.#says);
    const without = (x: Habit) => !x.nature && h('button', { class: 'strike', 'aria-label': `Try it without “${nameIn(game, life, x)}”`, onclick: () => { this.#take(); deed('strike', { id: String(x.id) }); back(); } }, 'without');
    const those = h('div', { class: 'on-offer' });
    /** Whoever stands on the slate, or is left out there, has a line there. */
    const mayHave = () => life.habits.filter((x) => x.on && !out.includes(x.id) && !drafts.some((y) => y.id === x.id));
    const list = (all: readonly Tried[]) => {
      const did = sumOf(all.map((x) => x.did));
      const by = all.length > 0 ? inTheWay(game, life, spec.needs(task.d), all)?.by : undefined;
      const mine = mayHave().filter((x) => (did.has(x.id) || places.includes(placeOf(x)))).sort((a, b) => Number(b.id === by) - Number(a.id === by) || (did.get(b.id) ?? 0) - (did.get(a.id) ?? 0));
      const row = (x: Habit) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`),
        h('small', {}, all.length === 0 ? '…' : did.has(x.id) ? `does something ${times(Math.max(1, Math.round(did.get(x.id)! / all.length)))} a night` : 'does nothing on such a night')),
        without(x));
      const far = ({ p, say, all }: ReturnType<typeof fromElsewhere>[number]) => [h('p', { class: 'note' }, `Some of the trouble comes from the ${game.pastimes.get(p)!.name}. ${say} These bring that about:`),
        ...all.slice(0, FEW).map(({ x, n }) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`), h('small', {}, `${game.pastimes.get(p)!.name}. ${capital(times(n))} a night`)), without(x)))];
      those.replaceChildren(...fromElsewhere(game, all, mayHave()).flatMap(far), ...mine.slice(0, FEW).map(row), mine.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${mine.length - FEW} more`), ...mine.slice(FEW).map(row)) : '');
    };
    list([]);
    const struck = life.habits.filter((x) => x.on && out.includes(x.id)).map((x) => {
      const again = () => { deed('strike', { id: String(x.id) }); this.#to.done(); back(); };
      return h('div', { class: 'in-hand' }, h('div', { class: 'left-out' }, h('s', {}, `“${nameIn(game, life, x)}”`), h('small', {}, 'Left out')),
        h('button', { class: 'strike', 'aria-label': `Take “${nameIn(game, life, x)}” off the slate`, onclick: again }, 'take off'));
    });
    const all = among(life, withSlate(life.habits, this.#slate, life.now));
    const slate = drafts.map((x, i) => { const name = `“${nameIn(game, all, { ...x, id: SLATE + i })}”`; return h('div', { class: 'in-hand', 'data-row': `s${i}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#write(i, here(e)) }, h('span', {}, name), h('small', {}, sayPlace(life.habits.find((y) => y.id === x.id), x))),
      h('button', { class: 'strike', 'aria-label': `Take ${name} off the slate`, onclick: () => { deed('rub', { at: String(i) }); back(); } }, 'take off')); });
    /** All of it together was what is wanted each time: then nobody has to pay for it before the night. */
    const loan = h('p', { class: 'note', role: 'status' }, lent ? LENT : TRIED);
    const [will, tries, said] = [this.#will(), this.#tries(true), h('p', { class: 'they-say' }, spec.say(task.d))];
    will.el.hidden = !lent;
    tries.draw();
    const anew = lastSlate(tasksOf(life)!, life.habits);
    /** Whoever else changes what the cards on the slate go by, on whichever page. */
    const shared = h('div', {});
    const share = (tried: readonly Tried[]) => {
      const { some, none } = othersOn(tried, life.habits, drafts.map(placeOf));
      const row = ({ x, what, n }: (typeof some)[number]) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`), h('small', {}, `${game.pastimes.get(placeOf(x))!.name}. Changes ${sayWord(game, 'senses', what, life)}, ${times(n)} a night`)), without(x));
      shared.replaceChildren(...(some.length > 0 ? [h('h3', {}, 'Who else changes what these go by'), ...some.slice(0, FEW).map(row), some.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${some.length - FEW} more`), ...some.slice(FEW).map(row)) : ''] : []), h('p', { class: 'note' }, sayUnmoved(game, life, none)));
    };
    const answer = (say: string, key: string, then: () => void) => h('button', { class: key === 'take' && 'main', onclick: () => { deed(key); then(); } }, say);
    open(capital(spec.called(task.d)), h('div', { class: 'asked' },
      !task.taken && said, undone, table.el, will.el, tries.el, table.looks,
      !task.taken && h('div', { class: 'row' }, answer('You will see to it', 'take', back), h('button', { onclick: close }, 'Not now'), answer('Nobody need ask you', 'shut', close)),
      slate.length + struck.length > 0 && h('h3', {}, 'On the slate'), slate.length + struck.length > 0 && loan, h('div', { class: slate.length + struck.length > 0 && 'on-slate-now' }, ...slate, ...struck), shared,
      !!anew && h('button', { class: 'wide', onclick: () => { this.#take(); deed('again'); back(); } }, 'Begin with the last slate that did it', h('small', {}, `${sayMany(anew.drafts.length, 'habit')} on the slate${anew.struck.length > 0 ? `, and ${anew.struck.length} left out` : ''}`)),
      drafts.length < MOST && h('button', { class: 'wide', onclick: (e: Event) => this.#write(undefined, here(e)) }, 'Write one for it', h('small', {}, 'It goes on a slate first, and as many as you like can be tried there together')),
      ...(drafts.length < MOST ? [...this.#withGifts(here), this.#takesUp(here)] : []),
      h('h3', {}, 'Who would have a hand in it'), h('p', { class: 'note' }, drafts.length < MOST ? 'Press one to try it in other words, or to change it for good.' : 'The slate is full. Whoever changes one of these now changes it for good.'), those,
      !!task.taken && h('details', { class: 'by-place' }, h('summary', {}, 'What they said'), said),
      h('p', { class: 'note' }, `It costs nothing if a night is none, and there is always another.${tasksOf(life)!.gifts.length < GIFTS.length ? ' Whoever has their night leaves something by the door.' : ''}`),
      !!task.taken && h('div', { class: 'row' }, answer('Something else', 'give', () => this.show())), ...this.#backTo(() => this.show()), nails(game, life)), at);
    table.live(this.#slate, (all) => {
      list(all);
      if (all.length < OTHERS) return;
      share(all);
      if (at) putBack(at);
      if (all.every((x) => isMet(x.came))) {
        this.#solves();
        undone.hidden = true;
      } else if (this.#solved?.slate === this.#print) inFrames((function* (this: Nights): Generator<void, void> {
        // Of a slate that somebody has just changed they know why it is another one.
        yield* this.#undoer();
        [undone.textContent, undone.hidden] = [this.#says, !this.#says];
      }).call(this), () => undone.isConnected);
      // What has done it once this evening is lent, also after it has been put on the slate again by hand.
      if (!this.#slate.lent && (all.every((x) => isMet(x.came)) || tasksOf(session.life)!.tries.some((x) => x.ok && isSlate(x, this.#slate)))) deed('lend');
      if (this.#slate.lent) loan.textContent = LENT;
      tries.draw();
      const alive = () => will.el.isConnected;
      if (this.#isDone) will.el.hidden = false;
      if (this.#isDone && !isBare(this.#slate)) inFrames(this.#findsHome(will), alive);
      inFrames(this.#finds(will.tonight, tries.draw, back), alive);
    });
  }
  /** What there is to read before somebody says that it is to be so: what the night will be, what it costs at home, and the key for it. */
  #will(): { el: HTMLElement; tonight: HTMLElement; home: HTMLElement; key: HTMLElement } {
    const [tonight, home] = [h('p', { class: 'not-known' }, 'And tonight? The page asks eight more nights.'), h('p', { class: 'not-known', hidden: isBare(this.#slate) }, 'And at home? The page asks a few nights.')];
    const agrees = () => { this.#take(); this.#to.agrees(); };
    // It is there once the price is, and nothing moves under a finger that is on its way to it.
    const key = this.#slate.agreed ? h('p', { class: 'note' }, 'It is agreed. They have their good shoes on.') : h('div', { class: 'row', hidden: !isBare(this.#slate) }, h('button', { class: 'main', onclick: agrees }, 'So be it'));
    return { tonight, home, key, el: h('div', { class: 'and-tonight', role: 'status' }, tonight, home, key) };
  }
  /** What tonight costs at home, by what is minded there, and which of the things on the slate that is owed to. */
  *#findsHome({ home: line, key }: { home: HTMLElement; key: HTMLElement }): Generator<void, void> {
    const { game, session } = this.#to;
    const { life } = session;
    const slate = this.#slate;
    const [habits, seconds] = [withSlate(life.habits, slate, life.now), this.#seconds];
    const home = yield* atHome(game, session, seconds, life.habits, habits);
    const it = yield* owedTo(game, session, seconds, slate, home);
    const x = it && ('id' in it ? life.habits.find((y) => y.id === it.id) : habits.find((y) => y.id === SLATE + it.at));
    line.className = home.lost.length > 0 ? 'costs' : '';
    line.textContent = quoted([sayHome(game, home), ...(x ? [sayOwed(`“${nameIn(game, 'id' in it! ? life : among(life, habits), x)}”`, 'id' in it!)] : [])].join(' '));
    key.hidden = false;
  }
  /** What was left for an earlier night, and lies there since, at the first one on which it could be of use. */
  #withGifts(here: (e: Event) => () => void): HTMLElement[] {
    const { game, session: { life } } = this.#to;
    const needs = needsOf(game.pastimes, this.#task!);
    return untouched(life).filter((x) => isOfUse(x, needs)).map((x) => { const { say, note, does } = AGAIN_WITH[x]; return h('button', { class: 'wide', onclick: (e: Event) => this.#write(undefined, here(e), { ...blank(placesIn(needs)[0]!), dos: [does] }) }, say, h('small', {}, note)); });
  }
  /** Those that have been tried and are not on the slate now: whoever has another thought about one goes on from its cards. */
  #takesUp(here: (e: Event) => () => void): HTMLElement | false {
    const { game, session: { life } } = this.#to;
    const all = tookUp(tasksOf(life)!.tries, this.#slate, life.habits);
    const goesOn = ({ id, ...x }: HabitDraft, back: () => void) => (life.habits.some((y) => y.id === id) ? this.#change({ id: id!, ...x }, back) : this.#write(undefined, back, x));
    const row = (x: HabitDraft) => h('button', { class: 'wide', onclick: (e: Event) => goesOn(x, here(e)) },
      `“${titleOf(game.pastimes, x, life)}”`, h('small', {}, capital([x.when, ...x.ifs].map((_, i) => sayCard(game, life, x, i)).join(', '))));
    return all.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `Take one up again (${all.length})`), ...all.map(row));
  }
  /** What is known after the four nights: whether tonight will do, with the way to work at the nights on which it would not, and then what those that have been tried come to on the nights that are tried by now. */
  *#finds(will: HTMLElement, draw: () => void, back: () => void): Generator<void, void> {
    const { game, session } = this.#to;
    if (this.#isDone) {
      const now = yield* this.#asks();
      if (this.#isDue) this.#told = this.#evening;
      this.#promises(now);
      const no = now.tried.filter((x) => !isMet(x.came)).length;
      will.className = '';
      will.replaceChildren(quoted(`${sayTonight(needsOf(game.pastimes, this.#task!), now.tried)} `), ...(no > 0 && now.life !== this.#bench?.life ? [h('button', { class: 'who-did', onclick: () => { this.#takeOn(now); back(); } }, `Work at ${no === 1 ? 'that one' : 'those'}`)] : []));
    }
    const { life } = session;
    for (const x of tasksOf(life)!.tries) if (!this.#isNow(x)) {
      this.#keeps(x, yield* this.#nights(withSlate(life.habits, x, life.now), () => {}));
      draw();
    }
  }

  /**
   * The same four nights over the cards of a habit on the slate, as the `at`th there, for as long as somebody is seeing to it. Over any other habit they are a line that opens, whatever it is about, and the page says of that habit what it always does:
   * all that there is to the night stands where the night is.
   */
  over(id: number | undefined, at?: number): { el: HTMLElement; live(habits: readonly Habit[]): void } | undefined {
    const task = this.#task;
    const { game } = this.#to;
    const { pastimes } = game;
    const spec = task && specOf(pastimes, task);
    if (!spec || !task.taken) return undefined;
    const [table, called] = [this.#table(true), spec.called(task.d)];
    const [name, tries] = [h('p', { class: 'note' }, `${capital(called)}:`), this.#tries()];
    const before = h('details', { class: 'tried-before' }, h('summary', {}), tries.el);
    const draw = () => {
      const n = triedOf(tasksOf(this.#to.session.life)!.tries);
      tries.draw();
      before.hidden = n < 2;
      before.firstElementChild!.textContent = `${capital(called)}: ${n} tried`;
      name.hidden = !before.hidden;
    };
    // What the page has to say of a habit knows nothing of the slate, and is not what somebody has come for.
    const bare = isBare(this.#slate);
    const more = bare && h('button', { class: 'who-did', onclick: () => { el.classList.add('told'); more && more.remove(); } }, 'more');
    /** What the same change costs at home, or brings there: the night that is asked for says nothing of that. */
    const [said, homely] = [h('span', {}), h('p', { class: 'at-home', role: 'status', hidden: true })];
    homely.append(said, ' ', ...(more ? [more] : []));
    const tellHome = (was: readonly Habit[], now: readonly Habit[], isNew: boolean, alive: () => boolean) => {
      const isSame = livedWith(was) === livedWith(now);
      homely.hidden = isSame && !bare;
      said.textContent = isSame ? '' : 'And at home? The page asks a few nights.';
      if (more) more.textContent = isSame ? 'And what else comes of it?' : 'more';
      if (!isSame) inFrames((function* (this: Nights): Generator<void, void> { said.textContent = quoted(sayHome(game, yield* atHome(game, this.#to.session, this.#seconds, was, now), isNew ? 'without it' : 'as you had it')); }).call(this), alive, QUIET);
    };
    let [open, last]: [boolean, readonly Habit[]] = [false, []];
    const says = h('span', { role: 'status' }, `They ask for ${called}`);
    const line = h('button', { class: 'look-at', 'aria-expanded': 'false', onclick: () => { open = !open; live(last); } }, says);
    const el = h('section', { class: 'asked', 'aria-label': `What they ask for: ${called}` });
    /** What else is on the slate makes these nights what they are, whatever is done to these cards or left as it was. */
    const counted = h('p', {});
    const beside = h('details', { class: 'tried-before' }, h('summary', {}), counted);
    const tellBeside = ({ drafts, struck }: Slate, but: number | undefined) => {
      const { life } = this.#to.session;
      const all = among(life, withSlate(life.habits, { drafts, struck }, life.now));
      const [on, off] = [drafts.flatMap((x, i) => (i === but ? [] : [`“${nameIn(game, all, { ...x, id: SLATE + i })}”`])), struck.flatMap((id) => { const x = life.habits.find((y) => y.id === id); return x ? [`“${nameIn(game, life, x)}”`] : []; })];
      const n = on.length + off.length;
      beside.hidden = n === 0;
      beside.firstElementChild!.textContent = `${n === 1 ? 'One other thing' : `${n} other things`} on the slate ${n === 1 ? 'counts' : 'count'} here as well`;
      counted.textContent = [on.length > 0 && `With ${listed(on)}.`, off.length > 0 && `Without ${listed(off)}.`].filter(Boolean).join(' ');
    };
    const aside = at === undefined;
    el.classList.toggle('aside', aside);
    el.append(...(aside ? [line] : [name, before, beside, table.el, homely]));
    draw();
    let turn = 0;
    const live = (habits: readonly Habit[]) => {
      last = habits;
      const { life } = this.#to.session;
      const it = id ?? life.nextHabit;
      // Whoever changes the habit itself sees what comes of that, and not of what stands for it on the slate.
      const was: Slate = aside ? { ...this.#slate, drafts: this.#slate.drafts.filter((x) => x.id === undefined || x.id !== it) } : this.#slate;
      // Nobody has said yet what it does, or when: then it is said how nights stand without it.
      const mine = habits.find((x) => x.id === it && x.when.key !== '');
      const mine_ = ++turn;
      if (aside) {
        line.setAttribute('aria-expanded', String(open));
        if (open) {
          // The numbers below say whether it is bad for it.
          line.classList.remove('is-bad');
          says.textContent = `They ask for ${called}`;
          el.append(table.el);
        } else {
          table.el.remove();
          // Whoever changes something else before bed hears of it here, and not in the morning.
          return inFrames((function* (this: Nights): Generator<void, void> {
            const isBad = (yield* this.spoils(habits)) !== '';
            line.classList.toggle('is-bad', isBad);
            says.textContent = isBad ? `It is bad for ${called}` : `They ask for ${called}`;
          }).call(this), () => mine_ === turn && el.isConnected, QUIET);
        }
      }
      tellBeside(was, at ?? was.drafts.findIndex((x) => x.id === it));
      if (!mine) return table.live(was, draw);
      const now = slateWith(was, life.habits, at, mine);
      const place = at ?? (now.drafts.length > was.drafts.length ? was.drafts.length : -1);
      table.live(now, draw, was, place < 0 ? it : SLATE + place);
      const [before_, after] = [was, now].map((x) => withSlate(life.habits, x, life.now)) as [Habit[], Habit[]];
      if (!aside) tellHome(before_, after, now.drafts.length > was.drafts.length && !life.habits.some((x) => x.id === mine.id), () => mine_ === turn && el.isConnected);
    };
    return { el, live };
  }

  /** What one takes that is nobody's yet, and what is in the way of it. */
  #pay({ id, ...x }: HabitDraft, gone: () => void, or: string): HTMLElement {
    const { game, session, done } = this.#to;
    const { life } = session;
    // To say one's own in other words takes nothing, or little.
    if (life.habits.some((y) => y.id === id && !y.nature)) {
      const { n } = priceOf(life, game.pastimes, { ...x, id: id! });
      const no = sayShort(life, n) || refusal(life, game.pastimes, { ...x, id: id! });
      return h('div', { class: 'row' }, h('button', { disabled: !!no, onclick: () => { if (session.send({ do: 'write', habit: { ...x, id: id! } })) { gone(); done(); } } }, `Keep it for good${n > 0 ? ` (${n} ennui)` : ''}`),
        h('button', { onclick: gone }, or), !!no && h('span', { class: 'note' }, no));
    }
    const cost = priceOf(life, game.pastimes, x).n;
    const no = sayShort(life, cost) || refusal(life, game.pastimes, x);
    return h('div', { class: 'row' }, h('button', { disabled: !!no, onclick: () => { if (session.send({ do: 'write', habit: x })) { gone(); done(); } } }, `Keep it for good (${cost} ennui)`),
      h('button', { onclick: gone }, or), !!no && h('span', { class: 'note' }, no));
  }
  /** What had been lent for the last night, for as long as nobody has kept it or let it go. */
  #lentLast(back: () => void): HTMLElement[] {
    const { game, session, deed } = this.#to;
    const { life } = session;
    const loan = tasksOf(life)?.loan ?? [];
    if (loan.length === 0) return [];
    const all = among(life, withSlate(life.habits, { drafts: loan, struck: [] }, life.now));
    const last = tasksOf(life)!.last?.task;
    const spec = last && specOf(game.pastimes, last);
    const what = spec ? `, for “${spec.called(last.d)}”` : '';
    return [h('p', { class: 'note' }, `You had ${loan.length === 1 ? 'this' : 'these'} for one night${what}. ${loan.length === 1 ? 'It is' : 'They are'} gone, but for what you keep.`), ...loan.map((x, i) => onSlate(`“${nameIn(game, all, { ...x, id: SLATE + i })}”`, `${cardsIn(x)} cards`, loan.length === 1, cards(game, life, x),
      this.#pay(x, () => { deed('keep', { at: String(i) }); back(); }, 'Let it go')))];
  }

  /** What the last night came to for whoever had asked for one. What comes of what was `lent` is for the place where it is said what went wrong, unless the night was what they had asked for: then it is said beside that. Once the story has been `read` it is its first sentence and the numbers, with all of it behind them. */
  morning(to: Tick, back: () => void, read = false): { el: HTMLElement; lent?: HTMLElement; work?: Generator<void, void> } | false {
    const { game, session } = this.#to;
    const last = tasksOf(session.life)?.last;
    const spec = last && last.to === to && specOf(game.pastimes, last.task);
    if (!spec) return false;
    const { task: { d }, came, ok, gift, took, ennui } = last;
    // It was asked for in other words than there are for it by now, and nobody can say any more what it came to in those.
    if (came.length !== spec.needs(d).length) return false;
    const lent = this.#lentLast(back);
    const needs = spec.needs(d);
    const missed = came.findIndex((x) => !x.ok);
    const stay = ok && spec.stays?.(tasksOf(session.life)!.done[`${last.task.p}.${last.task.key}`] ?? 1);
    const line = (need: Need, i: number) => h('li', { class: came[i]!.ok ? 'met' : 'missed' }, `${need.say}: `, h('b', {}, sayCame(need, came[i]!)));
    const [gone, why] = [this.#withoutLoan(ok ? last.task.p : undefined), ok ? undefined : this.#whyNot(last.task)];
    const works = [why?.work, gone?.work].filter((x) => !!x);
    const said = ok ? spec.well(d) : spec.amiss[missed]!(d, came[missed]!.n, toldIn(session.life.past.find((x) => x.to === to)));
    const cost = ok ? sayCost(took, ennui) : '';
    // It is said again at the name of its place, so one line of it is enough beside all else that a morning has to say.
    const stays = stay && lateFold('', 'stays');
    if (stays) stays.tell(`${game.pastimes.get(stay.p)!.name}, from now on: ${stay.say}`);
    const story = [
      h('ul', { class: 'came-to' }, ...needs.map(line)), !!gift && h('p', {}, GIFT[gift]),
      cost && h('details', { class: 'brief' }, h('summary', {}, h('span', { class: 'note' }, cost)),
        !!ennui && h('p', {}, 'It went as you had thought it would, and there is nothing left of it to think about.'), !!took?.anew && h('p', {}, 'None of the habits was there, as it is, before they had asked.')),
      stays && stays.el];
    const [first, ...others] = sentencesOf(said);
    return { ...(gone && !ok && { lent: gone.el }), ...(works.length > 0 && { work: (function* () { for (const x of works) yield* x; })() }), el: h('section', { class: 'foremost asked' }, h('h3', {}, `They had asked for ${spec.called(d)}`),
      ...(read ? [h('details', { class: 'brief' }, h('summary', {}, h('span', {}, first!, h('small', { class: 'came-to' }, ...needs.flatMap((x, i) => [i > 0 ? ', ' : '', `${i > 0 ? aboutOf(x) : capital(aboutOf(x))}: `, h('b', { class: came[i]!.ok ? 'met' : 'missed' }, sayCame(x, came[i]!))])))), others.length > 0 && h('p', {}, others.join(' ')), ...story)]
        : [h('p', {}, said), ...story]),
      lent.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `${lent.length === 2 ? 'One habit was' : `${lent.length - 1} habits were`} lent for it. Keep ${lent.length === 2 ? 'it' : 'any'}?`), ...lent.slice(1)), ok && gone?.el, why?.el,
      !ok && !!this.#task && h('p', {}, 'There is another night tonight. ', h('button', { onclick: () => this.show() }, 'See what was in the way'))) };
  }
  /** Why the last night was none: it is held against others that begin with the same evening, and the same habits. */
  #whyNot(task: Asked): { el: HTMLElement; work: Generator<void, void> } | undefined {
    const { game, session } = this.#to;
    const [{ left }, night] = [session, session.night()];
    // What had not been asked for yet when they left was not counted then either.
    if (!left || !night || tasksOf(left)?.now?.at !== task.at) return undefined;
    const line = lateFold('The page asks a few other nights from that evening.', 'cure two three all');
    return { el: line.el, work: (function* (): Generator<void, void> {
      const [seconds, others]: [Tick, Tried[]] = [night.to - night.from, []];
      const was = yield* tryNight(game, left, left.habits, seconds);
      for (const x of eight(left)) others.push(yield* tryNight(game, x, left.habits, seconds));
      const way = inTheWay(game, left, needsOf(game.pastimes, task), [was]);
      line.tell(sayWhyNot(game, was, others, ofOne([way?.say, way?.past?.say].filter(Boolean).join(' '))));
    })() };
  }
  /** What nights like the last one are without all that was lent for it, and with those awake that rested: it is asked of the evening on which it was lent, since whatever it has done by now is done. Of the place `had` it was asked for that it be so, and it is: that is held against nobody, and only what became of the others is told. */
  #withoutLoan(had?: string): { el: HTMLElement; work: Generator<void, void> } | undefined {
    const { game, session } = this.#to;
    const [loan, { life, left }, night] = [loanOf(session.left), session, session.night()];
    if (!loan || !left || !night) return undefined;
    const is = (all: readonly Habit[], id: number, on: boolean) => all.some((x) => x.id === id && x.on === on);
    const [n, awake] = [loan.drafts.filter((x) => !life.habits.some((y) => y.on && isAlike(y, x))).length, loan.own.filter((x) => is(left.habits, x.id, false) && x.on && is(life.habits, x.id, true)).length];
    if (n + awake === 0) return undefined;
    const what = [n > 0 && `${n === 1 ? 'What was lent to you is' : `The ${n} that were lent to you are`} gone again`, awake > 0 && `${awake === 1 ? 'the one' : `the ${awake}`} that rested for it ${awake === 1 ? 'is' : 'are'} awake`].filter(Boolean).join(', and ').replace(/^./, (x) => x.toUpperCase());
    const all = h('p', {}, `${what}.`);
    const line = lateFold('The page tries what that night would have been without what was lent to you.', had ? 'cure two all' : 'cure two three all', all);
    return { el: line.el, work: (function* (): Generator<void, void> {
      const seconds = night.to - night.from;
      const [has, without]: [Eve, Eve] = [{ life: left, habits: left.habits }, { life: left, habits: loan.own }];
      const both = yield* oddsBetween(game, seconds, has, without);
      const nights = nightsSoFar(seconds, has, without, both.nights).map((pair) => pair.map((x) => (had ? elsewhere(x, had) : x)) as [Brief, Brief]);
      const odds = asTold(life, had ? oddsOf(nights)! : both);
      const minded = mindedOf(game, life, seconds, has, without).filter((x) => !had || !x.of?.startsWith(`${had}.`));
      const more = oftenOf(game, life, nights.slice(0, OTHERS));
      if (had && odds.better === 0 && !odds.torn && !more && minded.every((x) => x.good)) return line.tell(`${what}.`, false);
      const said = sayGone(game, odds, minded, more, had && ' in the other places');
      all.textContent = quoted(`${said} ${what}.`);
      line.tell(said);
    })() };
  }
}
/** What a night that was had took, and what there was in it, in one line. */
export const sayCost = (took: { habits: number; cards: number } | undefined, ennui = 0): string =>
  capital([...(took?.habits ? [`${took.habits === 1 ? 'one habit' : `${took.habits} habits`}, ${took.cards} cards`] : []), ...(ennui > 0 ? [`${ennui} ennui for it`] : [])].join(', and ')) + (took?.habits || ennui > 0 ? '.' : '');
/** What there is of such a night in all places but one. */
export function elsewhere(x: Brief, p: string): Brief {
  const others = <V>(all: Readonly<Record<string, V>>) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== p && !key.startsWith(`${p}.`)));
  return { ...x, fared: others(x.fared), parts: others(x.parts), counts: others(x.counts) };
}
/** What comes of doing without what was lent: the verdict first, then what somebody would mind, or else what happens more often without it, or less. */
export function sayGone(game: Game, odds: Odds, minded: readonly Minded[], more?: Often, where = ''): string {
  const { better, by, torn, split, changes } = odds;
  // The nights without it are the second of the two here, and everywhere else the first.
  const both = (x: Often) => sayOften({ ...x, was: x.now, now: x.was }, ' without it');
  const [lost] = minded.filter((x) => !x.good);
  const [why] = sayFor(game, changes, better);
  const it = 'without what was lent to you';
  return [torn ? (split ? saySplit(game, odds, undefined, it) : `${capital(it)} nights like that one go either way${where}.`) : better === 0 ? `${capital(it)} most nights like that one come to the same${where}.` : `${capital(it)} most nights like that one are ${better > 0 ? 'better' : 'worse'}${where}, by ${points(by)}${why ? `: ${why}` : ''}.`,
    lost ? (lost.often ? both(lost.often) : `${capital(lost.say)}.`) : more && both(more)].filter(Boolean).join(' ');
}
/** One on the slate in a line, with what can be done about it once it is pressed: of many somebody wants to see which there are. The only one is open. */
const onSlate = (name: string | HTMLElement, how: string, open: boolean, ...keys: HTMLElement[]): HTMLElement => h('details', { class: 'on-slate', open }, h('summary', {}, h('span', {}, name, h('small', {}, how))), ...keys);
/** What there is to say of one on the slate: whether it is nobody's yet, or how the one stands by now whose place it takes (`own`). */
const sayPlace = (own: Habit | undefined, x: HabitDraft): string => (!own ? `${cardsIn(x)} cards. Not yours yet` : !own.on ? 'In other words. Yours rests by now, and this does not'
  : isAlike(own, x) ? 'Yours says the same by now' : 'In other words. Yours goes on as you have written it');
/** Whether both say the same, whatever they are called. */
const isAlike = (a: Pick<Habit, 'when' | 'ifs' | 'dos'>, b: Pick<Habit, 'when' | 'ifs' | 'dos'>): boolean => JSON.stringify([a.when, a.ifs, a.dos]) === JSON.stringify([b.when, b.ifs, b.dos]);
/** So many habits are named before the rest. */
const FEW = 6;
