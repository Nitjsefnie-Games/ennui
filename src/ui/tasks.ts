import { lastNight, LONG } from '../core/evening.ts';
import { quoted } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import { cardsIn, livedWith, placeOf, priceOf, refusal, titleOf } from '../core/habits.ts';
import { oddsOf, OTHERS, SURE, type Brief, type Odds } from '../core/odds.ts';
import { isMet, placesIn, shortBy, soThat, toldIn } from '../core/tasks.ts';
import type { DoCard, Habit, HabitDraft, Life, Need, TaleData, Tick, WhenCard } from '../core/types.ts';
import { asNow, byWorth, isBare, isSlate, lastSlate, loanOf, untouched, MOST, needsOf, nextGift, PAYS, specOf, TASKS, tasksOf, triedOf, tryOf, withSlate, SLATE, type Asked, type Gift, type Slate, type Try } from '../twists/tasks.ts';
import { h } from './dom.ts';
import { blank, cards, sayCard, sayShort } from './habits.ts';
import { didHarm, keyOf, type Hint } from './hints.ts';
import { atHome, lackingIn, lackOwedTo, owedTo, sayHome, sayOwed } from './home.ts';
import { asTold, leaving, mindedOf, NIGHT, nightAhead, moreOn, nightsSoFar, oddsBetween, sayOften, tonight, type Eve, type Minded, type Often } from './odds.ts';
import { brief } from './brief.ts';
import { nails } from './nails.ts';
import { lateFold } from './late.ts';
import { points, sayFor } from './again.ts';
import type { Offer } from './offers.ts';
import type { Session } from './session.ts';
import { eveFrom, type Asked as Asks, type Begins } from './sleeper.ts';
import { inFrames, liveAll, type Wanted } from './frames.ts';
import { opposite, saySplit } from './verdict.ts';
import type { Trial, Wanted as Tryable } from './bench.ts';
import { aboutOf, goodOf, inTheWay, isAskedStill, limitOf, nightKey, sayCame, sayChanged, sayStill, sayStood, sayTakenBack, sayDo, sayHeads, sayMissed, sayTonight, sayWas, sayWhyNot, whatDecided, sumOf, tryNight, tryNights, whoUndid, withAsked, type Amiss, type Did, type Tried, type Way } from './trial.ts';
import { times } from './decided.ts';
import { fromElsewhere, othersOn, sayAsWell, sayOthers, sayThing, sayUnmoved } from './shared.ts';
import { farOf, nameOfTry, sayNearer, callTry, slateWith, stepsFrom, tookUp, triesList } from './tries.ts';
import { capital, listed, nameIn, sentencesOf } from './words.ts';

/** Nights that somebody asks for: what is wanted, what the habits there are would make of it on nights like this one, and what came of it. */

/** What has become of an answer, behind it. */
const sinceThen = (say: string): HTMLElement => h('span', { class: 'since' }, `${quoted(say)} `);
/** What there is on the slate is only tried, whatever is done there. */
const TRIED = 'Only tried. Once all four nights would do it is lent to you for the night, for nothing.';
const LENT = 'Lent to you for tonight, for nothing. You can keep any of it in the morning.';
/** What is said of several nights, said of one. */
const ofOne = (say: string): string => say.replace(/ a night\b(?!”)/g, ' that night');
const FOUR = 'Four nights like this one';
const GIFT: Readonly<Record<Gift, string>> = {
  chalk: 'They have left a piece of chalk. From now on a habit can make a mark on the door frame, and wipe the marks off, and any habit can ask how many there are.',
  egg: 'They have left an egg timer. From now on a habit can turn it, and another can wait for it to ring, or ask whether it is running.',
  list: 'They have left a list. From now on a habit can put whoever it is about on it, and have the first on it called, and another can wait for a name to be called, or ask whether somebody is on it.',
  boots: 'They have left a pair of boots, for whoever goes when nobody else does. From now on a habit can wait for something being the matter that nobody else sees to, whatever that is and on whichever page.',
};

/** The same once more, for whoever has never put it on a card: where it could be used, and not how. */
const AGAIN_WITH: Readonly<Record<Gift, { say: string; note: string; does?: DoCard; when?: WhenCard }>> = {
  chalk: { say: 'Write one with the piece of chalk', note: 'It still lies by the door. One habit can make a mark each time, and another ask how many there are', does: { p: TASKS, key: 'mark', args: {} } },
  egg: { say: 'Write one with the egg timer', note: 'It still stands by the door. One habit can turn it, and another wait for it to ring', does: { p: TASKS, key: 'turn', args: { long: '1200' } } },
  list: { say: 'Write one with the list', note: 'It still hangs by the door. One habit can put whoever it is about on it, and another wait for a name to be called', does: { p: TASKS, key: 'enter', args: {} } },
  boots: { say: 'Write one with the boots', note: 'They still stand by the door. It is asked about whatever is the matter and no other habit sees to', when: { p: TASKS, key: 'nobody' } },
};
/** Whether something is to be so for a while and then not, by one and the same sense, or only every so many-th time. */
const isByTurns = (needs: readonly Need[]): boolean => {
  const alone = needs.flatMap((x) => (x.of === 'time' && x.so.length === 1 ? [`${x.so[0]!.p}.${x.so[0]!.key}`] : []));
  return needs.some((x) => x.of === 'time' && !!x.every) || new Set(alone).size < alone.length;
};
/** What has been left is of use on a night on which something is counted or goes by turns, and on one that was made for it, which says so (`by`). The timer is none for whoever only counts. */
export const isOfUse = (gift: Gift, needs: readonly Need[], { by }: TaleData = {}): boolean =>
  gift === by || ((gift === 'chalk' || gift === 'egg') && isByTurns(needs)) || (gift === 'chalk' && needs.some((x) => (x.of === 'tale' || x.of === 'deed') && !!x.most));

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
  edit(habit: HabitDraft, back: () => void, slate?: { at: number; put(draft: HabitDraft): boolean; real?(draft: HabitDraft): boolean; own?: boolean }): void;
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
/** Whoever has been told that tonight is as good as sure, and stays on, has one night more asked for them each time that so many seconds have gone by: a hand can spoil it, and so can the evening. */
const STAYS = 60;
/** At most one of the eight is none. */
const isSure = (n: number): boolean => n >= SURE - 1;
/** Nobody is told of an attempt of long ago in the first minutes of an evening, which has a morning to be read. */
const SOON = 300;
/** So many attempts of long ago are tried once more at the most. */
const AT_MOST = 4;
const sayReady = ({ no }: Pick<Try, 'no'>, n: number): string => `try ${no} would do tonight, on ${n} of ${SURE} nights.`;
/** The nights that somebody works at: they stay the same for as long as the evening lasts, or until they are given up for others. */
interface Bench {
  key: string;
  of: Life;
  life: Life;
  /** How each of the four begins: the first of them as the evening was, and the others a little later, or as some of tonight's do. */
  eves: readonly Begins[];
  /** Something did it on all four, so that they stay for the evening. */
  solved?: true;
}
/** Whether tonight will do: this is the one answer to that, and the four nights that somebody works at are there to better it. They begin over the next `AHEAD` seconds, since nobody knows at which of them somebody goes, and are none of the four that somebody begins with. */
interface Tonight extends Pick<Bench, 'of' | 'life' | 'eves'> {
  print: string;
  /** What was on the slate, and how the evening was, whatever habits there were. */
  slate: string;
  own: readonly Habit[];
  at: Tick;
  habits: readonly Habit[];
  /** What they came to, once all of them are over. */
  tried: readonly Tried[];
  /** What has become of it since it was asked before, and why. */
  since?: string;
}
/** The nights of tonight, and when they were chosen. */
interface EightNights extends Pick<Bench, 'key' | 'of' | 'life' | 'eves'> { at: Tick }
/** For so many seconds an answer holds: somebody who has read it goes within them, or is still there when it is asked again. */
const AHEAD = 600;
/** The same evening with other chances, eight times, as somebody leaves now or at any time until then. What ends on a clock of its own ends on the same side of the morning on all that begin at one second. The first few of them are as far apart as all are. */
export const eight = (life: Life): Begins[] => Array.from({ length: SURE }, (_, i) => ({ life, i: OTHERS + i + 1, later: Math.round((AHEAD * ((i * 3) % SURE)) / (SURE - 1)) }));
/** The same of the evening on which somebody left. What has to be so as they go was so or not as they went, whatever has come by the time that another of these nights begins. */
export const othersThan = (game: Game, left: Life, task: Asked): Begins[] => eight(withAsked(game, left, task, tasksOf(left)!.gifts));
/** The four that somebody works at. */
const four = (life: Life): Begins[] => Array.from({ length: OTHERS }, (_, i) => ({ life, i: i + 1 }));
/** This life with these habits in it, so that each has a name that tells it from the others. */
const among = (life: Life, habits: readonly Habit[]): Life => ({ ...life, habits: [...habits] });

export class Nights {
  readonly #to: Around;
  #bench: Bench | undefined;
  readonly #known = new Map<string, Tried>();
  /** On which nights the slate was found to do, and with which habits beside it when it last did. */
  #solved: (Did & { slate: string }) | undefined;
  /** Which of the player's own habits has undone it, for as long as those are as they are now. */
  #undone: { say: string; why: string; own: string } | undefined;
  /** Whether tonight will do, as far as that has been asked, and what somebody has been told of it last. */
  #tonight: Tonight | undefined;
  /** All that has been asked about in these last minutes, and the eight nights that it is asked of. */
  readonly #asked8 = new Map<string, Tonight>();
  #eight: EightNights | undefined;
  #promised: Tonight | undefined;
  /** What the four nights came to when somebody read that last, with what was on the slate then. */
  #four: { print: string; slate: string; of: Life; own: readonly Habit[]; at: Tick; n: number; since: string } | undefined;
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
  #ready: { print: string; at: Tick; say: string; no?: number } | undefined;
  /** What is said of it beside whatever else there is to be told, and what it was when somebody read that it was as good as sure. */
  #better = '';
  #was = '';
  /** When that was last looked at again, and how often. */
  #again = { at: 0, n: 0 };
  #sought: { evening: string; at: Tick; told: boolean } | undefined;
  constructor(to: Around) { this.#to = to; }

  get #task(): Asked | null { return tasksOf(this.#to.session.life)?.now ?? null; }

  /** When it was asked that has last been listened to. */
  #heard = -1;
  get #slate(): Slate { return tasksOf(this.#to.session.life)?.slate ?? { drafts: [], struck: [] }; }
  /** Whoever writes something for it has said that they will see to it. */
  #take(): void { if (!this.#task?.taken) this.#to.deed('take'); }
  /** The one that stands at this place on the slate, or a new one, or one that begins with these cards, which can be the player's `own` from before: whoever changes anything has another slate, with others on it that only look the same. */
  #write(place: number | undefined, back: () => void, begins?: HabitDraft, own = place !== undefined): void {
    const { game, session, edit, deed } = this.#to;
    this.#take();
    const { drafts } = this.#slate;
    const at = place ?? drafts.length;
    const { id: of, ...old } = drafts[at] ?? {};
    if (session.life.habits.some((x) => x.id === of)) return this.#change(drafts[at]!, back);
    // Whoever it stood for has been forgotten since: then it is one like any other.
    edit(drafts[at] ? old as HabitDraft : begins ?? blank(placesIn(needsOf(game.pastimes, this.#task!))[0]!), back, { at, own, put({ id: _, ...mine }) {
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

  #asked(of: Life): Life { return withAsked(this.#to.game, of, this.#task!, tasksOf(this.#to.session.life)!.gifts); }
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
      const asked = this.#asked(of);
      this.#moves({ key, of, life: asked, eves: four(asked) });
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
  #keyOf(i: number, habits: readonly Habit[]): string { return nightKey(this.#bench?.eves[i] ?? {}, habits, this.#seconds); }
  /** One of the nights that somebody works at, as it is asked for. */
  #wants(i: number, habits: readonly Habit[]): Asks<'tried'> { return { what: 'tried', habits, seconds: this.#seconds, ...this.#bench!.eves[i]! }; }
  /** Tries these habits on nights like this one, and tells after each of them what is known. */
  *#nights(habits: readonly Habit[], tell: (all: readonly Tried[]) => void): Generator<void, readonly Tried[]> {
    const { game } = this.#to;
    const all: Tried[] = [];
    this.#benchNow();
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
  #table(short = false): { el: HTMLElement; answer: HTMLElement; looks: HTMLElement | undefined; live(slate: Slate, then?: (all: readonly Tried[]) => void, old?: Slate, id?: number): void } {
    const { game, session } = this.#to;
    const task = this.#task!;
    const needs = needsOf(game.pastimes, task);
    /** What there is to say of one night, once that is known. */
    let tellOf: (need: number, night: number) => void = () => {};
    const cells = needs.map((_, i) => Array.from({ length: OTHERS }, (_, k) => { const [say, was] = [h('span', {}, '…'), h('small', {})]; const key = h('button', { disabled: true, onclick: () => tellOf(i, k) }, say, was); return { el: h('td', {}, key), key, say, was }; }));
    const rows = needs.map((need, i) => h('tr', {}, h('th', { scope: 'row' }, aboutOf(need), ' ', limitOf(need) !== '' && h('small', {}, limitOf(need))), ...cells[i]!.map((x) => x.el)));
    const said = h('p', { class: 'came-of-it', role: 'status' });
    const caption = h('caption', { class: short && 'unseen' }, FOUR);
    /** Whether it will do: of these four nights, for as long as nothing is known of tonight. */
    const answer = h('p', { class: 'answer', role: 'status' });
    /** How it stood in the morning after one of those nights, for whoever wants to know what lay there in the place of what was wanted. */
    const looks = short ? undefined : h('details', { class: 'by-place how-it-stood' }, h('summary', {}, 'How it stood in those mornings'));
    /** What has been found out about how trouble got past, or who else has a hand in what the cards go by: below what was in the way, and only where there is any. */
    const more = h('p', { class: 'came-of-it more', role: 'status', hidden: true });
    const el = h('div', { class: `nights-asked${short ? ' brief' : ''}` },
      h('table', {}, caption, h('tbody', {}, ...rows)), !short && answer, brief(said, more));
    let [turn, shown] = [0, ''];
    return { el, answer, looks, live: (slate, then, old, id) => {
      const mine = ++turn;
      tellOf = () => {};
      const { life } = session;
      const [habits, had] = [withSlate(life.habits, slate, life.now), old && withSlate(life.habits, old, life.now)];
      // No number of other cards stands there as if it were of these.
      const others = JSON.stringify([slate.drafts.map(({ id: of, when, ifs, dos }) => [of, when, ifs, dos]), slate.struck]);
      for (const row of cells) for (const cell of row) { cell.el.className = 'waits'; if (others !== shown) { cell.say.textContent = '…'; cell.key.disabled = true; cell.key.setAttribute('aria-label', 'Not known yet'); } }
      shown = others;
      // What was said of other cards is no answer to these.
      const says = (say: string) => { if (short) said.textContent = say; else { said.textContent = ''; if (!this.#isDone) answer.textContent = say; } };
      const far = (n: number) => says(`No answer yet. ${n} of the four nights ${n === 1 ? 'has' : 'have'} been tried.`);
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
        const good = goodOf(all);
        const amiss: Amiss = (i, n, told) => specOf(game.pastimes, task)!.amiss[i]!(task.d, n, told);
        const names = among(life, habits);
        const isVain = (hint: Hint) => this.#isVain(hint, habits);
        const way = inTheWay(game, names, needs, all, amiss, isVain);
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
          said.parentElement?.classList.add('all');
          said.textContent = `Night ${k + 1}. ${ofOne(it?.say ?? 'Nobody can say what that was.')}${stood(i, k, 'by then')}`;
          besides(it, 1);
        };
        const same = !!old && isSlate(old, slate);
        const still = !same && id !== undefined && !!was && good < OTHERS && all.every((x, k) => x.came.every((y, i) => y.n === was[k]!.came[i]!.n));
        el.classList.remove('not-known');
        el.classList.toggle('all-met', good === OTHERS);
        caption.textContent = `${this.#isOfTonight ? 'Four of tonight’s eight' : FOUR}${good === OTHERS ? '' : '. Press one that is none'}`;
        // Over the cards there is room for what somebody is working at, and not for what has been so all the while.
        if (short) rows.forEach((row, i) => { row.hidden = good < OTHERS && needs.length > 2 && all.every((x) => x.came[i]!.ok) && (was ?? []).every((x) => x.came[i]!.ok); });
        const so = `${same && good < OTHERS ? 'So it is already: ' : ''}${sayDo(all)}.`;
        const why = [this.#nearer(all, needs), way?.say].filter(Boolean).join(' ');
        says(so);
        said.textContent = short ? [so, why].filter(Boolean).join(' ') : why;
        looks?.replaceChildren(looks.firstElementChild!, ...all.map(({ last }, k) => h('p', {}, h('b', {}, `${k + 1}. `), placesIn(needs).map((p) => this.#to.describe(p, last)).join(' '))));
        then?.(all);
        if (!still) return;
        const it = habits.find((x) => x.id === id)!;
        const twin = habits.find((x) => x.on && x !== it && isAlike(x, it));
        said.textContent = twin ? `Nothing moves by it: “${nameIn(game, among(life, habits), twin)}” says just that already.` : yield* sayStill(game, yield* eveFrom(game, this.#benchNow().eves[0]!), habits, this.#seconds, id, all);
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
  #keeps(slate: Pick<Slate, 'drafts' | 'struck' | 'no'>, all: readonly Tried[]): void {
    const { game, session, deed } = this.#to;
    const { drafts, struck, no } = slate;
    const { tries } = tasksOf(session.life)!;
    const came = JSON.stringify(all.map((x) => x.came));
    const old = tryOf(tries, slate);
    // It keeps the name that it was given first, as it keeps its number. One from long ago can have half a name.
    const say = old?.say && !/^With(out)? *$/.test(old.say) ? old.say : callTry(game, session.life, slate, old ? tries.slice(0, tries.indexOf(old)) : tries);
    const isNumbered = slate !== this.#slate || (!!old && slate.no === old.no);
    if (!this.#task?.taken || (old?.say === say && isNumbered && JSON.stringify(old.came) === came)) return;
    deed('tried', { slate: JSON.stringify({ drafts, struck, no }), came, say });
  }
  /** These habits with one that was tried before: whatever of it is somebody's own by now is there once, as it is when it stands on the slate again. */
  #with(x: Pick<Slate, 'drafts' | 'struck' | 'no'>): Habit[] {
    const { habits, now } = this.#to.session.life;
    return withSlate(habits, this.#isOn(x) ? this.#slate : asNow(x, habits), now);
  }
  #isOn(x: Pick<Slate, 'drafts' | 'struck' | 'no'>): boolean { const { tries } = tasksOf(this.#to.session.life)!; const now = tryOf(tries, this.#slate); return x === this.#slate || (!!now && x === now); }
  /** Whether what was tried has been tried on the nights that somebody works at now, with the habits that there are now. */
  #isNow(slate: Slate): boolean {
    const habits = this.#with(slate);
    return Array.from({ length: OTHERS }).every((_, i) => this.#known.has(this.#keyOf(i, habits)));
  }
  /** Has the one that was tried as the `at`th of the list on the slate again. */
  #back(at: number, place?: Place): void {
    const { game, session, deed } = this.#to;
    deed('back', { at: String(at), say: callTry(game, session.life, this.#slate, tasksOf(session.life)!.tries) });
    this.show(place);
  }
  /** The list of all that has been tried, drawn anew whenever there is more to be read in it. Whoever has something back is led to the sheet. */
  #tries(stays = false): { el: HTMLElement; draw(): void } {
    const { game, session } = this.#to;
    const el = h('div', {});
    return { el, draw: () => {
      const { tries, slate } = tasksOf(session.life)!;
      const open = el.querySelector('details')?.open;
      el.hidden = tries.length < 2;
      if (el.hidden) return;
      const list = triesList(tries, needsOf(game.pastimes, this.#task!), tryOf(tries, slate), (x) => !this.#isNow(x), (at) => this.#back(at, stays ? this.#to.where() : undefined), this.#task!.began, stays, (x) => { const { tried } = this.#asked8.get(this.#printWith(x)) ?? { tried: [] }; return tried.length === SURE ? `${goodOf(tried)} of ${SURE} tonight` : ''; });
      if (open) list.querySelector('details')?.setAttribute('open', '');
      el.replaceChildren(list);
    } };
  }

  /** What stands on the slate, for whom and since which night, to tell it from another one. */
  get #print(): string { return this.#printOf(this.#slate); }
  #printOf({ drafts, struck }: Pick<Slate, 'drafts' | 'struck'>): string { const { life } = this.#to.session; return JSON.stringify([life.seed, life.no, this.#night, this.#task?.at, drafts.map(({ id, when, ifs, dos }) => [id, when, ifs, dos]), struck]); }
  /** All four nights were what they want. */
  #solves(): void {
    const { life } = this.#to.session;
    if (this.#solved?.slate !== this.#print) this.#since = life.now;
    this.#bench!.solved = true;
    [this.#solved, this.#undone] = [{ eves: this.#bench!.eves, own: life.habits, slate: this.#print }, undefined];
  }
  /** Eight nights that begin at this moment: for some minutes whatever is asked about tonight is asked of the same ones, so that of two that are tried in turns it is known which is the better one, and each has one answer. */
  #eightNow(): EightNights {
    const { game, session } = this.#to;
    const { life } = session;
    const key = `${this.#evening} ${this.#begins(life)}`;
    if (this.#eight?.key === key && life.now - this.#eight.at < AGAIN) return this.#eight;
    const of = leaving(game, life, life.at || session.page);
    const eve = this.#asked(of);
    return (this.#eight = { key, at: life.now, of, life: eve, eves: eight(eve) });
  }
  /** What tells the answers from each other: what is on the slate, how the evening is, and then the habits beside it. */
  #slateOf(x: Pick<Slate, 'drafts' | 'struck' | 'no'>): string { const { life } = this.#to.session; return `${this.#printOf(this.#isOn(x) ? this.#slate : asNow(x, life.habits))} ${this.#begins(life)}`; }
  #printWith(x: Pick<Slate, 'drafts' | 'struck' | 'no'>): string { return `${this.#slateOf(x)} ${livedWith(this.#with(x))}`; }
  /** Those nights with what is on the slate, or with one that was tried before (`x`), and what is known of them. */
  #opens(x: Pick<Slate, 'drafts' | 'struck' | 'no'> = this.#slate): Tonight {
    const { life } = this.#to.session;
    const [habits, slate, print] = [this.#with(x), this.#slateOf(x), this.#printWith(x)];
    for (const [key, { at }] of this.#asked8) if (life.now - at >= AGAIN) this.#asked8.delete(key);
    const known = this.#asked8.get(print);
    if (known) return known;
    // Where only the habits are others since somebody was told it is asked of the same nights, so that whatever comes of it is theirs.
    const was = this.#promised?.slate === slate && livedWith(this.#promised.own) !== livedWith(life.habits) ? this.#promised : undefined;
    const { of, life: eve, eves } = was ?? this.#eightNow();
    const now: Tonight = { print, slate, own: life.habits, habits, at: life.now, of, life: eve, eves, tried: [] };
    this.#asked8.set(print, now);
    return now;
  }
  /** What tonight is likely to come to with what is on the slate, as things stand now: the one answer to that. `tell` hears of it night by night. */
  *#asks(tell?: (over: readonly Tried[]) => void): Generator<void, Tonight> {
    const now = this.#opens();
    if (now.tried.length === 0) now.tried = yield* tryNights(this.#to.game, now.eves, now.habits, this.#seconds, tell);
    return (this.#tonight = now);
  }
  /** What has become of that since somebody was told of it last, and whose doing it is. */
  *#sinceThen(now: Tonight): Generator<void, string> {
    const { game, session: { life } } = this.#to;
    const was = this.#promised;
    if (now.since !== undefined) return now.since;
    if (!was || was.slate !== now.slate) return (now.since = this.#says ? `${capital(this.#undone!.why)}.` : this.#sinceTold(now.tried));
    const [a, b] = [goodOf(was.tried), goodOf(now.tried)];
    if (a === b) return (now.since = '');
    const isOther = livedWith(was.own) !== livedWith(now.own);
    // Of several that are others it is found out by trial which of them it was.
    const why = !isOther ? '' : (b < a && (yield* whoUndid(game, life, { eves: was.eves.filter((_, i) => isMet(was.tried[i]!.came)), own: was.own }, this.#slate, this.#seconds))) || sayChanged(game, life, was.own);
    return (now.since = sayWas(a, was.tried.length, now.at - was.at, why, sayHeads(game, was.of, now.of)));
  }
  /** The same where only the number is known that somebody had read, as on a page that has been opened anew. */
  #sinceTold(tried: readonly Tried[]): string {
    const { life } = this.#to.session;
    const { told } = tryOf(tasksOf(life)!.tries, this.#slate) ?? {};
    return told?.of === tried.length && told.n !== goodOf(tried) ? sayWas(told.n, told.of, life.now - told.at) : '';
  }
  /** The same of the four nights, for as long as that is all there is to go by. Said once it stays for as long as these habits are tried on these nights. */
  #sinceFour(tried: readonly Tried[]): string {
    const { game, session: { life } } = this.#to;
    const [was, of, slate, print] = [this.#four, this.#bench!.of, this.#slateOf(this.#slate), `${this.#printWith(this.#slate)} ${this.#bench!.of.now}`];
    if (was?.print === print) return was.since;
    const n = goodOf(tried);
    const why = was && (livedWith(was.own) === livedWith(life.habits) ? '' : sayChanged(game, life, was.own));
    const since = was?.slate !== slate ? this.#sinceTold(tried) : was.n === n ? '' : sayWas(was.n, tried.length, life.now - was.at, why, sayHeads(game, was.of, of));
    this.#four = { print, slate, of, own: life.habits, at: life.now, n, since };
    return since;
  }
  #reads(tried: readonly Tried[]): void { this.#to.deed('told', { n: String(goodOf(tried)), of: String(tried.length) }); }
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
    yield* this.#sinceThen(now);
    this.#promises(now);
    const spec = specOf(this.#to.game.pastimes, this.#task!)!;
    return goodOf(was.tried) === goodOf(now.tried) ? '' : sayTakenBack(spec.called(this.#task!.d), spec.needs(this.#task!.d), was.tried, now.tried, why);
  }
  get #evening(): string { return `${this.#night} ${this.#task?.at}`; }
  /** Whether it is time that somebody is told of it, once in an evening. */
  get #isDue(): boolean { return this.#told !== this.#evening && this.#since !== undefined && this.#to.session.life.now - this.#since >= LATE; }
  /** What somebody has read of tonight, where that was as good as sure, and since when nobody has looked whether it still is. It is kept with the game, so whoever has opened the page anew hears of it as well. */
  get #sure(): { n: number; of: number; at: Tick } | undefined {
    const { told } = tryOf(tasksOf(this.#to.session.life)!.tries, this.#slate) ?? {};
    return told?.of === SURE && isSure(told.n) && !this.#says ? told : undefined;
  }
  get #isLong(): boolean { const sure = this.#sure; return !!sure && !this.#news && this.#to.session.life.now - Math.max(sure.at, this.#again.at) >= STAYS; }
  /** Whether one night more is what they want, at another time each time of those that an answer is for. Where it is none all eight are asked anew, and it is not among them: one of many is none by luck. */
  *#holds(): Generator<void, boolean> {
    const { game, session } = this.#to;
    const { life } = session;
    this.#again = { at: life.now, n: this.#again.n + 1 };
    const eve = eight(this.#asked(leaving(game, life, life.at || session.page)))[this.#again.n % SURE]!;
    if (isMet((yield* tryNight(game, { ...eve, i: OTHERS + SURE + 1 }, this.#with(this.#slate), this.#seconds)).came)) return true;
    // Whatever was found out before says nothing of this evening any more.
    [this.#eight, this.#ready] = [undefined, undefined];
    this.#asked8.clear();
    return false;
  }
  /** Works from now on at those nights that were none, and at others beside them where there are fewer than four. */
  #takeOn({ of, life, eves, tried, habits }: Tonight): void {
    const solved = this.#solved;
    const isKnown = tried.length > 0;
    const those = eves.map((eve, i) => ({ eve, one: tried[i] })).sort((a, b) => (isKnown ? Number(isMet(a.one!.came)) - Number(isMet(b.one!.came)) : 0)).slice(0, OTHERS);
    this.#moves({ key: this.#benchNow().key, of, life, eves: those.map((x) => x.eve) });
    those.forEach(({ one }, i) => { if (one) this.#known.set(this.#keyOf(i, habits), one); });
    // What did it this evening did, whichever nights are looked at.
    this.#solved = solved;
  }
  /** Whether the four are among the nights that say whether tonight will do. */
  get #isOfTonight(): boolean { return this.#isDone && this.#bench?.life === this.#opens().life; }
  /** Whether the four say something else than all eight do: they are other nights, or none of those that would not do is among them. One of eight is said beside them. */
  #isAstray({ life, tried }: Tonight, four: readonly Tried[]): boolean {
    const [missed, isAll] = [tried.length - goodOf(tried), goodOf(four) === four.length];
    return this.#bench?.life === life ? isAll && missed > 1 : !(isAll && missed <= 1);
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
    const head = `${capital(spec.called(task.d))}, tonight`;
    return this.#tonight ? (this.#was ? `${head}: ${sayDo(this.#tonight.tried)}. ${this.#was}` : sayTonight(spec.needs(task.d), this.#tonight.tried, head)) + this.#better : '';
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
    this.#undone = { own: this.#seen, say, why };
    return isNews;
  }
  /** Somebody has it before them. Until then they have only read what was said before it. */
  told(): void {
    if (this.#tonight && (this.#news === 'tonight' || this.#news === 'taken')) this.#reads(this.#tonight.tried);
    this.#news = undefined;
  }
  /** Those that are worth another night, the best first: whatever did it on any of its nights. */
  get #old(): Try[] {
    const { game, session: { life } } = this.#to;
    return byWorth(tasksOf(life)!.tries, needsOf(game.pastimes, this.#task!)).filter((x) => x.came.some(isMet) && !this.#isOn(x)).slice(0, AT_MOST);
  }
  /** Which of them would do it tonight, in a sentence, or nothing: on eight nights that begin now, of which one at the most may be none, so that most of them are given up after two or three. What was found out of it is the answer on the sheet as well. */
  *#seeks(now?: Tonight): Generator<void, string> {
    const { game, session: { life } } = this.#to;
    const print = `${this.#evening} ${this.#print} ${livedWith(life.habits)}`;
    if (this.#ready?.print === print && life.now - this.#ready.at < AGAIN) return this.#ready.say;
    // Whoever goes on to another page before it is known has not been told that there is none.
    const known = (say: string, no?: number) => (this.#ready = { print, at: life.now, say, ...(no !== undefined && { no }) }).say;
    for (const x of this.#old) {
      const it = this.#opens(x);
      const all: Tried[] = [...it.tried];
      for (const eve of all.length > 0 ? [] : it.eves) {
        all.push(yield* tryNight(game, eve, it.habits, this.#seconds));
        if (all.length - goodOf(all) > 1) break;
      }
      if (all.length - goodOf(all) > 1) continue;
      it.tried = all;
      const four = all.filter((y) => isMet(y.came)).slice(0, OTHERS);
      // Whoever has nothing that does it works at those nights from now on, and finds it there as the one that did.
      if (!now) {
        this.#moves({ key: this.#benchNow().key, of: it.of, life: it.life, eves: four.map((y) => it.eves[all.indexOf(y)]!) });
        four.forEach((one, i) => this.#known.set(this.#keyOf(i, it.habits), one));
      }
      this.#keeps(x, four);
      return known(sayReady(x, goodOf(all)), x.no);
    }
    return known('');
  }
  /** The same beside what stands on the slate, where that would not do on all of these nights: what did it an hour ago is not always what does it tonight. */
  *#seeksBetter(now: Tonight): Generator<void, string> {
    const say = now.tried.every((x) => isMet(x.came)) ? '' : yield* this.#seeks(now);
    return say && ` ${capital(say)}`;
  }
  /** Looks, a little at a time, whether a habit that has just been changed has undone what was solved, and once in an evening whether tonight will do. What becomes of the evening by itself is told then, and to whoever has read that tonight was as good as sure as soon as it is not. */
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
    const [isDue, sure] = [this.#isDue, this.#isLong ? this.#sure : undefined];
    if (!isUnknown && !isChanged && !isOff && !isDue && !sure) return;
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
      } else if (isDue || !(yield* this.#holds())) {
        const now = yield* this.#asks();
        const isLess = !!sure && !isSure(goodOf(now.tried));
        if (isDue || isLess) {
          yield* this.#sinceThen(now);
          this.#was = isLess ? sayWas(sure.n, sure.of, now.at - sure.at) : '';
          this.#better = yield* this.#seeksBetter(now);
          this.#promises(now);
          [this.#told, this.#news] = [this.#evening, 'tonight'];
        }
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
    /** By how much the needs, or one of them, were missed on all of these nights. */
    const far = (all: readonly Tried[], one?: number) => all.reduce((sum, { came }) => sum + (one === undefined ? shortBy(needs, came) : shortBy([needs[one]!], [came[one]!])), 0) / all.length;
    if (goodOf(now) >= goodOf(was) && far(now) - far(was) <= Math.max(SPOILT, far(was) * SPOILT)) return '';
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
    const [was, off] = [this.#promised, this.#isOff];
    const el = h('small', { role: 'status' }, off ? `Tonight it was to be ${goodOf(was!.tried)} of ${was!.tried.length} nights. ${capital(off)}, and the page asks them again` : `${lent}The page asks a few nights`);
    inFrames((function* (this: Nights): Generator<void, void> {
      const now = yield* this.#asks();
      yield* this.#sinceThen(now);
      if (this.#isDue) this.#told = this.#evening;
      this.#promises(now);
      this.#reads(now.tried);
      const [n, before] = [goodOf(now.tried), off ? goodOf(was!.tried) : 0];
      el.textContent = `${lent}Tonight: ${sayDo(now.tried)}${off ? (n === before ? ', as before' : `, and not ${before}: ${off}`) : now.since ? `. ${now.since.replace(/\.$/, '')}` : ''}`;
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
    // Where it is known already what is to be lent, the four are of tonight: whoever comes back to it reads of one evening.
    if (task.taken && this.#isDone && !(this.#solved?.slate === this.#print && this.#asked8.get(this.#printWith(this.#slate))) && this.#benchNow().life !== this.#opens().life) this.#takeOn(this.#opens());
    const table = this.#table();
    this.told();
    const without = (x: Habit) => !x.nature && h('button', { class: 'strike', 'aria-label': `Try it without “${nameIn(game, life, x)}”`, onclick: () => { this.#take(); deed('strike', { id: String(x.id) }); back(); } }, 'without');
    const those = h('div', { class: 'on-offer' });
    /** Whoever stands on the slate, or is left out there, has a line there. */
    const mayHave = () => life.habits.filter((x) => x.on && !out.includes(x.id) && !drafts.some((y) => y.id === x.id));
    const list = (all: readonly Tried[]) => {
      const did = sumOf(all.map((x) => x.did));
      const by = all.length > 0 ? inTheWay(game, life, spec.needs(task.d), all)?.by : undefined;
      // Whoever changes what the slate goes by stands above, and once is enough.
      const above = new Set(all.length < OTHERS ? [] : othersOn(all, life.habits, drafts.map(placeOf)).some.map((x) => x.x.id));
      const mine = mayHave().filter((x) => !above.has(x.id) && (did.has(x.id) || places.includes(placeOf(x)))).sort((a, b) => Number(b.id === by) - Number(a.id === by) || (did.get(b.id) ?? 0) - (did.get(a.id) ?? 0));
      const row = (x: Habit) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`),
        h('small', {}, all.length === 0 ? '…' : did.has(x.id) ? `${capital(times(Math.max(1, Math.round(did.get(x.id)! / all.length))))} a night` : 'Never on such a night')),
        without(x));
      const far = ({ p, say, all }: ReturnType<typeof fromElsewhere>[number]) => [h('p', { class: 'note' }, `Some of the trouble comes from the ${game.pastimes.get(p)!.name}. ${say}`),
        ...all.slice(0, FEW).map(({ x, n }) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`), h('small', {}, `${game.pastimes.get(p)!.name}. ${capital(times(n))} a night`)), without(x)))];
      those.replaceChildren(...fromElsewhere(game, all, mayHave()).flatMap(far), ...mine.slice(0, FEW).map(row), mine.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${mine.length - FEW} more`), ...mine.slice(FEW).map(row)) : '');
    };
    list([]);
    const struck = life.habits.filter((x) => x.on && out.includes(x.id)).map((x) => {
      const again = () => { deed('strike', { id: String(x.id) }); this.#to.done(); back(); };
      return h('div', { class: 'in-hand' }, h('div', { class: 'left-out' }, h('s', {}, `“${nameIn(game, life, x)}”`), h('small', {}, 'Left out')),
        h('button', { class: 'strike', 'aria-label': `Take “${nameIn(game, life, x)}” off the slate`, onclick: again }, 'take off'));
    });
    /** Where only so many may do anything, whoever begins with none of them has one press for that, and one to have them all back. */
    const crowd = spec.needs(task.d).flatMap((x) => (x.of === 'hands' ? [{ x, some: mayHave().filter((y) => !y.nature && y.dos.some((d) => d.p === x.p)) }] : [])).filter(({ x, some }) => some.length > x.most);
    const strikes = (some: readonly Habit[]) => () => { this.#take(); for (const x of some) deed('strike', { id: String(x.id) }); back(); };
    const leftOut = struck.length > FEW ? [h('details', { class: 'by-place' }, h('summary', {}, `${struck.length} are left out`), h('button', { class: 'wide', onclick: strikes(life.habits.filter((x) => x.on && out.includes(x.id))) }, 'Take all of them off the slate'), ...struck)] : struck;
    const all = among(life, withSlate(life.habits, this.#slate, life.now));
    const slate = drafts.map((x, i) => { const name = `“${nameIn(game, all, { ...x, id: SLATE + i })}”`; return h('div', { class: 'in-hand', 'data-row': `s${i}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#write(i, here(e)) }, h('span', {}, name), h('small', {}, sayPlace(life.habits.find((y) => y.id === x.id), x))),
      h('button', { class: 'strike', 'aria-label': `Take ${name} off the slate`, onclick: () => { deed('rub', { at: String(i) }); back(); } }, 'take off')); });
    /** All of it together was what is wanted each time: then nobody has to pay for it before the night. */
    const loan = h('p', { class: 'note', role: 'status' }, lent ? LENT : TRIED);
    const [will, tries, said] = [this.#will(), this.#tries(true), h('p', { class: 'they-say' }, spec.say(task.d))];
    will.el.hidden = !lent;
    /** Which of them is on the slate now, by the number and the name that it has in the list and wherever else it is spoken of. */
    const which = h('p', { class: 'which' });
    const draw = () => {
      tries.draw();
      const { tries: all, slate } = tasksOf(session.life)!;
      const it = tryOf(all, slate);
      const [no, name] = nameOfTry({ no: it?.no ?? triedOf(all) + 1, say: it?.say || callTry(game, session.life, slate, all) });
      which.replaceChildren(h('b', {}, no), ` ${name}`);
    };
    draw();
    const anew = lastSlate(tasksOf(life)!, life.habits);
    /** Whoever else changes what the cards on the slate go by, on whichever page. */
    const shared = h('div', {});
    const share = (tried: readonly Tried[]) => {
      const { some, none } = othersOn(tried, life.habits, drafts.map(placeOf));
      const row = ({ x, what, n }: (typeof some)[number]) => h('div', { class: 'in-hand', 'data-row': `h${x.id}` }, h('button', { class: 'wide', onclick: (e: Event) => this.#change(x, here(e)) }, h('span', {}, `“${nameIn(game, life, x)}”`), h('small', {}, `${game.pastimes.get(placeOf(x))!.name}. Changes ${sayThing(game, what, life)}, ${times(n)} a night`)), without(x));
      shared.replaceChildren(...(some.length > 0 ? [h('h3', {}, 'Who else changes what these go by'), ...some.slice(0, FEW).map(row), some.length > FEW ? h('details', { class: 'by-place' }, h('summary', {}, `${some.length - FEW} more`), ...some.slice(FEW).map(row)) : ''] : []), h('p', { class: 'note' }, sayUnmoved(game, life, none)));
    };
    const answer = (say: string, key: string, then: () => void) => h('button', { class: key === 'take' && 'main', onclick: () => { deed(key); then(); } }, say);
    open(capital(spec.called(task.d)), h('div', { class: 'asked' },
      task.taken ? which : said, table.el, will.better, will.el, tries.el, table.looks,
      !task.taken && h('div', { class: 'row' }, answer('You will see to it', 'take', back), h('button', { onclick: close }, 'Not now'), answer('Nobody need ask you', 'shut', close)),
      slate.length + struck.length > 0 && h('h3', {}, 'On the slate'), slate.length + struck.length > 0 && loan, h('div', { class: slate.length + struck.length > 0 && 'on-slate-now' }, ...slate, ...leftOut), shared,
      !!anew && h('button', { class: 'wide', onclick: () => { this.#take(); deed('again'); back(); } }, 'Begin with the last slate that did it', h('small', {}, `${sayMany(anew.drafts.length, 'habit')} on the slate${anew.struck.length > 0 ? `, and ${anew.struck.length} left out` : ''}`)),
      ...crowd.map(({ x, some }) => h('button', { class: 'wide', onclick: strikes(some) }, `Leave out all ${some.length} that do anything in the ${game.pastimes.get(x.p)!.name}`, h('small', {}, 'Only for this night, and any of them can be had back'))),
      drafts.length < MOST && h('button', { class: 'wide', onclick: (e: Event) => this.#write(undefined, here(e)) }, 'Write one for it', slate.length + struck.length === 0 && h('small', {}, 'It goes on a slate first, and as many as you like can be tried there together')),
      ...(drafts.length < MOST ? [...this.#withGifts(here), this.#takesUp(here)] : []),
      h('h3', {}, 'Who would have a hand in it'), h('p', { class: 'note' }, drafts.length < MOST ? 'Press one to try it in other words.' : 'The slate is full. Whoever changes one of these now changes it for good.'), those,
      !!task.taken && h('details', { class: 'by-place' }, h('summary', {}, 'What they said'), said),
      (!task.taken || !!nextGift(tasksOf(life)!)) && h('p', { class: 'note' }, [!task.taken && 'It costs nothing if a night is none, and there is always another.', nextGift(tasksOf(life)!) && 'Whoever has their night leaves something by the door, and this time it is something to write habits with.'].filter(Boolean).join(' ')),
      !!task.taken && h('div', { class: 'row' }, answer('Something else', 'give', () => this.show())), ...this.#backTo(() => this.show()), nails(game, life)), at);
    const alive = () => table.el.isConnected;
    let isAsked = false;
    /** Asks about tonight as soon as there is something to be lent, once. */
    const asks = () => {
      if (isAsked) return;
      isAsked = true;
      will.el.hidden = false;
      if (!isBare(this.#slate)) inFrames(this.#findsHome(will), alive);
      inFrames(this.#finds(table.answer, will.better, tell, draw, back), alive);
    };
    const tell = () => table.live(this.#slate, (all) => {
      list(all);
      if (all.length < OTHERS) return;
      share(all);
      if (at) putBack(at);
      if (all.every((x) => isMet(x.came))) this.#solves();
      // What has done it once this evening is lent, also after it has been put on the slate again by hand.
      if (!this.#slate.lent && (all.every((x) => isMet(x.came)) || tryOf(tasksOf(session.life)!.tries, this.#slate)?.ok)) deed('lend');
      if (this.#slate.lent) loan.textContent = LENT;
      draw();
      if (this.#isDone) return asks();
      const since = task.taken ? this.#sinceFour(all) : '';
      if (since) table.answer.append(' ', sinceThen(since));
      if (task.taken) this.#reads(all);
      inFrames(this.#finds(table.answer, will.better, tell, draw, back), alive);
    });
    if (task.taken && this.#isDone) asks();
    tell();
  }
  /** What there is to read before somebody says that it is to be so: one that was tried before and would do on more nights, what this one costs at home, and the key for it. */
  #will(): { el: HTMLElement; better: HTMLElement; home: HTMLElement; key: HTMLElement } {
    const [better, home] = [h('p', { class: 'better', role: 'status', hidden: true }), h('p', { class: 'not-known', hidden: isBare(this.#slate) }, 'And at home? The page asks a few nights.')];
    const agrees = () => { this.#take(); this.#to.agrees(); };
    // It is there once the price is, and nothing moves under a finger that is on its way to it.
    const key = this.#slate.agreed ? h('p', { class: 'note' }, 'It is agreed. They have their good shoes on.') : h('div', { class: 'row', hidden: !isBare(this.#slate) }, h('button', { class: 'main', onclick: agrees }, 'So be it'));
    return { better, home, key, el: h('div', { class: 'and-tonight', role: 'status' }, home, key) };
  }
  /** What tonight costs at home, by what is minded there, and which of the things on the slate that is owed to. */
  *#findsHome({ home: line, key }: { home: HTMLElement; key: HTMLElement }): Generator<void, void> {
    const { game, session } = this.#to;
    const { life } = session;
    const slate = this.#slate;
    const [habits, seconds] = [withSlate(life.habits, slate, life.now), this.#seconds];
    const { eves } = this.#opens();
    const some = eves.slice(0, OTHERS);
    const [was, now] = [yield* tryNights(game, some, life.habits, seconds), yield* tryNights(game, some, habits, seconds)];
    const home = yield* atHome(game, session, seconds, life.habits, habits);
    const lacking = lackingIn(was, now);
    const it = lacking.length > 0 ? yield* lackOwedTo(slate, lacking, was, (rest) => tryNights(game, some, withSlate(life.habits, rest, life.now), seconds)) : yield* owedTo(game, session, seconds, slate, home);
    const x = it && ('id' in it ? life.habits.find((y) => y.id === it.id) : habits.find((y) => y.id === SLATE + it.at));
    line.className = home.lost.length > 0 || lacking.length > 0 ? 'costs' : '';
    line.textContent = quoted([sayHome(game, home, undefined, lacking), ...(x ? [sayOwed(`“${nameIn(game, 'id' in it! ? life : among(life, habits), x)}”`, 'id' in it!)] : [])].join(' '));
    key.hidden = false;
  }
  /** What was left for an earlier night, and lies there since, at the first one on which it could be of use. */
  #withGifts(here: (e: Event) => () => void): HTMLElement[] {
    const { game, session: { life } } = this.#to;
    const needs = needsOf(game.pastimes, this.#task!);
    return untouched(life).filter((x) => isOfUse(x, needs, this.#task!.d)).map((x) => { const { say, note, does, when } = AGAIN_WITH[x]; return h('button', { class: 'wide', onclick: (e: Event) => this.#write(undefined, here(e), { ...blank(placesIn(needs)[0]!, when), dos: does ? [does] : [] }) }, say, h('small', {}, note)); });
  }
  /** Those that have been tried and are not on the slate now: whoever has another thought about one goes on from its cards. */
  #takesUp(here: (e: Event) => () => void): HTMLElement | false {
    const { game, session: { life } } = this.#to;
    const all = tookUp(tasksOf(life)!.tries, this.#slate, life.habits);
    const goesOn = ({ id, ...x }: HabitDraft, back: () => void) => (life.habits.some((y) => y.id === id) ? this.#change({ id: id!, ...x }, back) : this.#write(undefined, back, x, true));
    const row = (x: HabitDraft) => h('button', { class: 'wide', onclick: (e: Event) => goesOn(x, here(e)) },
      `“${titleOf(game.pastimes, x, life)}”`, h('small', {}, capital([x.when, ...x.ifs].map((_, i) => sayCard(game, life, x, i)).join(', '))));
    return all.length > 0 && h('details', { class: 'by-place' }, h('summary', {}, `Take one up again (${all.length})`), ...all.map(row));
  }
  /**
   * What is known after the four nights: whether tonight will do, in one sentence that gets surer with each night that is asked, and then what those that have been tried come to on the nights that are tried by now.
   * Where the four above it say something else than that they give way to others of tonight, with those among them that would not do: `tell` has them tried.
   */
  *#finds(answer: HTMLElement, better: HTMLElement, tell: () => void, draw: () => void, back: () => void): Generator<void, void> {
    if (this.#isDone) {
      const says = (over: readonly Tried[], say: string, ...more: HTMLElement[]) => answer.replaceChildren(
        h('span', { class: 'of-eight', 'aria-hidden': 'true' }, ...Array.from({ length: SURE }, (_, i) => h('i', { class: over[i] ? (isMet(over[i].came) ? 'met' : 'missed') : 'waits' }))), quoted(`${say} `), ...more);
      if (this.#opens().tried.length === 0) says([], `${this.#solved?.slate === this.#print ? `All ${OTHERS} would do. ` : ''}Tonight? The page asks ${SURE} nights.`);
      const now = yield* this.#asks((over) => { if (over.length < SURE) says(over, `Tonight: ${sayDo(over)} so far. The page asks ${SURE}.`); });
      const since = yield* this.#sinceThen(now);
      if (this.#isDue) this.#told = this.#evening;
      this.#promises(now);
      this.#reads(now.tried);
      // Tonight can be known before the four are.
      const [good, four] = [goodOf(now.tried), yield* this.#nights(now.habits, () => {})];
      if (this.#isAstray(now, four)) { this.#takeOn(now); tell(); }
      const isAll = four.every((x) => isMet(x.came));
      answer.classList.toggle('all-met', good === SURE);
      // Those that the four above are among stand first.
      const inOrder = this.#bench?.life === now.life ? [...now.tried].sort((a, b) => this.#place(now, a) - this.#place(now, b)) : now.tried;
      says(inOrder, [`Tonight: ${sayDo(now.tried)}.`, good === SURE && 'Yours is the ninth.', good * 2 === SURE && 'It is the toss of a coin.'].filter(Boolean).join(' '),
        ...(good < SURE ? [sinceThen(sayMissed(needsOf(this.#to.game.pastimes, this.#task!), now.tried))] : []), ...(since ? [sinceThen(since)] : []), ...(good === SURE - 1 && isAll ? [h('button', { class: 'who-did', onclick: () => { this.#takeOn(now); back(); } }, 'Work at the other')] : []));
      if (good < SURE - 1) yield* this.#seeks(now);
    }
    const { tries } = tasksOf(this.#to.session.life)!;
    // What was found of it before a habit was changed is no answer any more.
    const it = tries.findIndex((x) => x.no === this.#ready?.no && !this.#isOn(x));
    const known = it < 0 ? [] : this.#asked8.get(this.#printWith(tries[it]!))?.tried ?? [];
    if (known.length === SURE) {
      better.replaceChildren(h('button', { class: 'who-did', onclick: () => this.#back(it) }, `${capital(sayReady(tries[it]!, goodOf(known)))} Have it back`));
      better.hidden = false;
    }
    for (const x of tasksOf(this.#to.session.life)!.tries) if (!this.#isNow(x)) {
      this.#keeps(x, yield* this.#nights(this.#with(x), () => {}));
      draw();
    }
  }
  /** Where among those that somebody works at one of tonight's stands, or behind them. */
  #place({ eves, tried }: Tonight, one: Tried): number { const at = this.#bench!.eves.indexOf(eves[tried.indexOf(one)]!); return at < 0 ? OTHERS : at; }

  /**
   * The same four nights over the cards of a habit on the slate, as the `at`th there, for as long as somebody is seeing to it. Over any other habit they are a line that opens, whatever it is about, and the page says of that habit what it always does:
   * all that there is to the night stands where the night is.
   */
  over(id: number | undefined, at?: number): { el: HTMLElement; live(habits: readonly Habit[]): void; tries(habits: readonly Habit[]): ReturnType<Tryable> } | undefined {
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
      if (!isSame) inFrames((function* (this: Nights): Generator<void, void> { 
        const lacking = lackingIn(yield* this.#nights(was, () => {}), yield* this.#nights(now, () => {}));
        said.textContent = quoted(sayHome(game, yield* atHome(game, this.#to.session, this.#seconds, was, now), isNew ? 'without it' : 'as you had it', lacking));
      }).call(this), alive, QUIET);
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
    /** The slate as it is, and with this habit on it, if anybody has said yet when it does anything. */
    const onSlate = (habits: readonly Habit[]) => {
      const { life } = this.#to.session;
      const it = id ?? life.nextHabit;
      // Whoever changes the habit itself sees what comes of that, and not of what stands for it on the slate.
      const { no: _, ...others } = this.#slate;
      const was: Slate = aside && this.#slate.drafts.some((x) => x.id !== undefined && x.id === it) ? { ...others, drafts: this.#slate.drafts.filter((x) => x.id !== it) } : this.#slate;
      // Nobody has said yet what it does, or when: then it is said how nights stand without it.
      const mine = habits.find((x) => x.id === it && x.when.key !== '');
      return { life, it, was, mine, now: mine && slateWith(was, life.habits, at, mine) };
    };
    /** What a wording that is only looked at in a list comes to on the same nights. Whoever has that night folded up is at work on something else. */
    const trials = new Map<string, Trial>();
    const tries_ = (habits: readonly Habit[]) => {
      const { life, now } = onSlate(habits);
      if (!now || (aside && !open)) return undefined;
      const with_ = withSlate(life.habits, now, life.now);
      const key = `${this.#benchNow().key} ${livedWith(with_)}`;
      return { known: trials.get(key), ask: function* (this: Nights): Generator<void, Trial> {
        const all = yield* this.#nights(with_, () => {});
        const needs = needsOf(pastimes, task);
        const missed = needs.flatMap((x, i) => (all.every(({ came }) => came[i]!.ok) ? [] : [`${capital(aboutOf(x))}: ${all.map(({ came }) => sayCame(x, came[i]!)).join(', ')}.`]));
        const good = goodOf(all);
        const trial: Trial = { number: `${good}/${all.length}`, way: good === all.length ? 1 : good === 0 ? -1 : 0, by: good * 1000 - farOf(all.map((x) => x.came), needs), say: [`${sayDo(all)}.`, ...missed].join(' ') };
        trials.set(key, trial);
        return trial;
      }.bind(this) };
    };
    let turn = 0;
    const live = (habits: readonly Habit[]) => {
      last = habits;
      const { life, it, was, mine, now } = onSlate(habits);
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
      // Of one that stands on the slate already in other words nothing is said until these are whole.
      if (!mine || !now) return table.live(at === undefined ? was : { ...was, drafts: was.drafts.toSpliced(at, 1) }, draw);
      const place = at ?? (now.drafts.length > was.drafts.length ? was.drafts.length : -1);
      table.live(now, draw, was, place < 0 ? it : SLATE + place);
      const [before_, after] = [was, now].map((x) => withSlate(life.habits, x, life.now)) as [Habit[], Habit[]];
      if (!aside) tellHome(before_, after, now.drafts.length > was.drafts.length && !life.habits.some((x) => x.id === mine.id), () => mine_ === turn && el.isConnected);
    };
    return { el, live, tries: tries_ };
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
    const why = h('p', {});
    const line = lateFold('The page asks a few other nights from that evening.', 'cure two three', why);
    return { el: line.el, work: (function* (): Generator<void, void> {
      const [seconds, others]: [Tick, Tried[]] = [night.to - night.from, []];
      const was = yield* tryNight(game, { life: left }, left.habits, seconds);
      for (const x of othersThan(game, left, task)) others.push(yield* tryNight(game, x, left.habits, seconds));
      const way = inTheWay(game, left, needsOf(game.pastimes, task), [was]);
      const { say, more } = sayWhyNot(game, was, others, ofOne([way?.say, way?.past?.say].filter(Boolean).join(' ')));
      why.textContent = quoted(more);
      line.tell(say, more !== '');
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
      const more = yield* moreOn(game, life, seconds, has, without, OTHERS, (x) => (had ? elsewhere(x, had) : x));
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
/** What came of what was lent, by nights without it: the verdict first, then what somebody would miss without it, or else what happens more often without it, or less. It is said of nights with it, since it is gone, and nobody can weigh what is worse without something that they do not have. */
export function sayGone(game: Game, odds: Odds, minded: readonly Minded[], more?: Often, where = ''): string {
  const lent = opposite(odds);
  const { better, by, torn, split, changes } = lent;
  // The nights without it are the second of the two here, and everywhere else the first.
  const both = (x: Often) => sayOften({ ...x, was: x.now, now: x.was }, ' without it');
  const [lost] = minded.filter((x) => !x.good);
  const [why] = sayFor(game, changes, better);
  const it = 'with what was lent to you';
  return [torn ? (split ? saySplit(game, lent, undefined, it) : `${capital(it)} nights like that one go either way${where}.`) : better === 0 ? `${capital(it)} or without it most nights like that one come to the same${where}.` : `${capital(it)} most nights like that one are ${better > 0 ? 'better' : 'worse'}${where}, by ${points(by)}${why ? `: ${why}` : ''}.`,
    lost ? (lost.often ? both(lost.often) : `Without it: ${lost.say}.`) : more && both(more)].filter(Boolean).join(' ');
}
/** One on the slate in a line, with what can be done about it once it is pressed: of many somebody wants to see which there are. The only one is open. */
const onSlate = (name: string | HTMLElement, how: string, open: boolean, ...keys: HTMLElement[]): HTMLElement => h('details', { class: 'on-slate', open }, h('summary', {}, h('span', {}, name, h('small', {}, how))), ...keys);
/** What there is to say of one on the slate: whether it is nobody's yet, or how the one stands by now whose place it takes (`own`). */
const sayPlace = (own: Habit | undefined, x: HabitDraft): string => (!own ? `${cardsIn(x)} cards` : !own.on ? 'Yours in other words. Yours rests by now, and this does not'
  : isAlike(own, x) ? 'Yours says the same by now' : 'Yours in other words');
/** Whether both say the same, whatever they are called. */
const isAlike = (a: Pick<Habit, 'when' | 'ifs' | 'dos'>, b: Pick<Habit, 'when' | 'ifs' | 'dos'>): boolean => JSON.stringify([a.when, a.ifs, a.dos]) === JSON.stringify([b.when, b.ifs, b.dos]);
/** So many habits are named before the rest. */
const FEW = 3;
