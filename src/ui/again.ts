import { again, changes, firstWrong, gain, judge, LOOKS, morning, onAverage, onlyAt, parting, type Change, type Night } from '../core/again.ts';
import { quoted, sayTale } from '../core/chronicle.ts';
import type { Said } from '../core/evening.ts';
import type { Game } from '../core/game.ts';
import type { Odds } from '../core/odds.ts';
import { isLeave, livedWith, waitsLike } from '../core/habits.ts';
import type { Habit, Life, Pastime, Tick } from '../core/types.ts';
import { h, reduced } from './dom.ts';
import { BUDGET, inFrames, liveAll, type Wanted } from './frames.ts';
import { heldAgainst, keptApart, sayWithKept } from './kept.ts';
import type { Stretch } from './minutes.ts';
import { asTold, liveOthers, nightAhead, nightsSoFar, notThen, oddsBetween, tonight } from './odds.ts';
import { countedBy, isCounted, nameSubject, outweighs, sayPurposeOnce, subjectsOf, timesOf, wentOnce, type Counted, type Subject } from './purpose.ts';
import type { Session } from './session.ts';
import { whatMoved } from './since.ts';
import type { Answers } from './sleeper.ts';
import { IN_VAIN, Reasons } from './why.ts';
import { capital, nameIn, sayDo, sayIf, sayTime, sayWord } from './words.ts';

/** Nights lived so far of one absence, by what they were lived with, so that each is worked out once. */
const lived = new WeakMap<Life, Map<string, Night>>();
const KEPT = 8;
/** What kept the habits of a night from doing any good, where somebody was listening. */
const reasons = new WeakMap<Night, Reasons>();

/** An absence with each of these habits, as far as it has not been lived with them already. `was` is the night that was, where that is known. */
export function* nightsOf(game: Game, left: Life, to: number, all: readonly (readonly Habit[])[], was?: Night): Generator<void, Night[]> {
  const known = lived.get(left) ?? new Map<string, Night>();
  lived.set(left, known);
  if (was) known.set(livedWith(left.habits), was);
  const nights = new Map(all.map((habits) => [livedWith(habits), known.get(livedWith(habits))]));
  yield* liveAll(game, all.filter((habits, i) => !known.has(livedWith(habits)) && all.findIndex((x) => livedWith(x) === livedWith(habits)) === i)
    .map((habits): Wanted<'night'> => ({ key: livedWith(habits), asked: { what: 'night', life: left, habits, seconds: to - left.now }, then: (night) => { known.set(livedWith(habits), night); nights.set(livedWith(habits), night); } })));
  forget(known, all.map(livedWith));
  return all.map((habits) => nights.get(livedWith(habits))!);
}
/** Nobody asks for the oldest of them again, but for the first, which is the night that was. */
function forget(known: Map<string, Night>, wanted: readonly string[]) {
  for (const key of [...known.keys()].slice(1)) if (known.size > KEPT && !wanted.includes(key)) known.delete(key);
}

/** What had been said of a change, as it is kept for the morning. */
export function saidOf(to: number, by: number, all: readonly Change[]): Said {
  const most = all.find((x) => x.by * by > 0);
  return { by, to, ...(most && { p: most.p }), ...(most?.key !== undefined && { key: most.key }) };
}

export interface Trial {
  habits: readonly Habit[];
  /** What it is held against, if not the night that was. */
  before?: readonly Habit[] | undefined;
  /** The pastime it is mostly about. */
  p: string;
  /** What the two that are held against each other are called. */
  names?: [string, string];
  /** It is held against what the player had themselves on the night that was, for which something had been lent to them as well. */
  lent?: boolean;
  /** It is the night without what was changed in the evening before it. */
  undone?: boolean;
  /** What there is to say about them, if not only which is better. */
  says?: (was: Night, night: Night, why?: Reasons) => string;
  /** The last few minutes, where it is those and no absence: then it is about `p` alone. And where in them the thing happened that it is about, as a share. */
  stretch?: Stretch | undefined;
  mark?: number | undefined;
  /** The absence as it was, where that is known already. */
  was?: Night | undefined;
  /** `why` is what kept its habits from doing any good, or, where the panel is brief, those of them that have been changed. */
  then?: (night: Night, why: Reasons | undefined, was: Night) => void;
  /** Hears when everything has been said. */
  last?: () => void;
}

export interface Panel {
  el: HTMLElement;
  /** Whether the night was the better one for it, in a line or two that belong where they are always in sight. When `brief`, all that is said of it, with the strips above. */
  sum: HTMLElement;
  /** Lives the last absence again, and says how that went. */
  live(trial: Trial): void;
  /** Has something else to say, where there is nothing to say about a change. */
  say(text: string): void;
  /** Whether it is at it still. */
  busy(): boolean;
}

/**
 * How much better or worse one night is than another: the same number wherever two are held against each other. It is what they
 * come to by `fares`, in hundredths of what a place can come to, and all places taken together.
 */
export const points = (by: number): number => Math.max(1, Math.round(Math.abs(by) / 10));
/** What the absence is called that a sentence is about: there may have been a short break after the last night. */
export const nightOf = ({ from, to }: Pick<Night, 'from' | 'to'>): string => (to - from >= 7200 && to - from <= 86_400 ? 'last night' : 'your last absence');
/** The number as it stands beside the second of two nights. Where it is what went wrong that decided there is none, and it is a hair. */
const mark = ({ better, by, p }: { better: number; by: number; p?: string | undefined }): (string | HTMLElement)[] => (better === 0 ? [] : [`${better > 0 ? '+' : '−'}${p ? points(by) : ''}`, ...(p ? [] : [h('small', {}, 'a hair')])]);
export const wrongs = (more: number): string => `${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} ${Math.abs(more) === 1 ? 'thing goes' : 'things go'} wrong`;

/** What each of these is called. A place is named with the first thing that is said of it, unless whoever reads has it in mind: `own`. */
const sayParts = (game: Game, some: readonly Change[], own: string | undefined): string[] => some.map((x, i) => {
  const { name, fares } = game.pastimes.get(x.p)!;
  const what = x.key && fares!.words[x.key]![x.by > 0 ? 0 : 1];
  const where = x.p === own || some.findIndex((y) => y.p === x.p) < i ? '' : ` in the ${name}`;
  return `${what ? `${what}${where}` : `the ${name}`}${x.gone ? ' for a while' : ''}`;
});
/** So many are named of what is better, and of what is worse. */
const NAMED = 2;
/** The first few on each side, and on which `better` stands first. */
const bySide = (all: readonly Change[], better: number, most: number, least: number) =>
  (better < 0 ? [-1, 1] : [1, -1]).map((way, i) => all.filter((x) => x.by * way > 0).slice(0, i === 0 ? most : least));
/** What of a night was better and what was worse than on another, first what it was the `better` or the worse one for. Nothing where nothing stands out. */
export function sayChanges(game: Game, all: readonly Change[], better: number, own?: string): string {
  const [most, but] = bySide(all, better, NAMED, NAMED) as [Change[], Change[]];
  const said = sayParts(game, [...most, ...but], own);
  const side = (mine: Change[], says: string[]) => (mine.length > 0 ? `${mine[0]!.by > 0 ? 'Better' : 'Worse'}: ${says.join(', ')}.` : '');
  return `${side(most, said.slice(0, most.length))} ${side(but, said.slice(most.length))}`.trim();
}
/** What of these speaks for the one side, or with `way` below 0 for the other, in the words of the place: “more light”. */
export const sayFor = (game: Game, all: readonly Change[], way: number, own?: string, most = 1): string[] => sayParts(game, all.filter((x) => x.by * way > 0).slice(0, most), own);
/** The same behind the number, in brackets, with `named` for it and one against it. Where nothing stands out for it, what the place `p` goes by. */
export function sayChangesShort(game: Game, all: readonly Change[], better: number, p: string | undefined, own?: string, named = 1): string {
  if (!p) return '';
  const [most, but] = bySide(all, better, named, 1) as [Change[], Change[]];
  const said = sayParts(game, [...most, ...but], own).map((say, i) => (i === most.length ? `but ${say}` : say));
  return `${goingBy(game, all, better, p)}${said.length > 0 ? ` (${said.join(', ')})` : ''}`;
}
/** Where the morning is spoken of already, nothing more is said of it. */
export const whole = (all: readonly Change[], spoken: boolean): readonly Change[] => (spoken ? all.map((x) => ({ ...x, gone: false })) : all);
/** What it goes by, where nothing of that stands out by itself. */
export const goingBy = (game: Game, all: readonly Change[], better: number, p: string): string =>
  (all.some((x) => x.by * better > 0) ? '' : `, going by ${game.pastimes.get(p)!.fares!.by}`);

/** How a stretch of time went, and how it stood at the end of it where that is something else: that is what there is to see. */
export function sayFared({ say }: Pick<NonNullable<Pastime['fares']>, 'say'>, fared: readonly number[]): string {
  const [all, last] = [say(onAverage(fared)), say(fared.at(-1) ?? 0)];
  return last === all ? all : `${all} By the morning, ${last[0]!.toLowerCase()}${last.slice(1)}`;
}

/** What the minutes are called in which a hand does one thing more. */
export const BY_HAND = 'with a hand';

/** What of a night is drawn. */
export type Lived = Pick<Night, 'fared' | 'wrong'>;

/**
 * Two nights under each other, a word beside each of them, and one where they part. `between` is what makes the difference, and `both`
 * is said of the two together, in the place of a word for each.
 */
export function strips(between?: HTMLElement, both?: string) {
  const row = () => ({ word: h('small'), canvas: h('canvas', { class: 'strip', 'aria-hidden': 'true' }) });
  const rows = [row(), row()] as const;
  const line = h('i', {});
  const it = h('i', { class: 'it', hidden: true });
  const said = h('small', { class: 'parted' });
  const much = h('b', { class: 'much' });
  const self = {
    el: h('div', { class: `strips${between ? ' apart' : ''}${both ? ' second-pair' : ''}` }, both && h('small', { class: 'for-both' }, both), ...rows.flatMap((r, i) => [i === 1 && between, !both && r.word, r.canvas]), much, said, h('div', { class: 'at', 'aria-hidden': 'true' }, line, it)),
    name(...words: [string, string]) { rows.forEach((r, i) => { r.word.textContent = words[i]!; }); },
    draw(nights: readonly Lived[], p: string) { rows.forEach((r, i) => draw(r.canvas, nights[i]!, p, crest(nights, p))); },
    /** The second of them comes in from the side on which it began, so that an eye that is elsewhere follows it. */
    sweep() { if (!reduced()) for (const el of [rows[1].canvas, much]) el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 700, delay: el === much ? 500 : 0, fill: 'backwards', easing: 'ease-out' }); },
    /** How much the second is better or worse. */
    weigh(w: Parameters<typeof mark>[0]) {
      much.replaceChildren(...mark(w));
      much.classList.toggle('harm', w.better < 0);
    },
    /** Everything there is to see of two nights at once. `p` is the pastime they are drawn as if neither is the better one. */
    show(a: Night, b: Night, p: string) {
      const so = judge(a, b);
      const parted = parting(a, b);
      self.part(parted && (parted.at - a.from) / (a.to - a.from));
      self.weigh({ ...so, by: gain(a, b) });
      self.draw([a, b], so.p ?? drawnAs([a, b], p));
    },
    /** Where the thing happened that it is about. */
    point(share: number | undefined) {
      it.hidden = share === undefined;
      it.style.left = `${(share ?? 0) * 100}%`;
    },
    /** `share` is how far into the night they part, if they do. */
    part(share: number | undefined, say = '') {
      line.hidden = share === undefined;
      line.style.left = `${(share ?? 0) * 100}%`;
      said.textContent = say;
      // The word stands beside the line, on the side where there is room for it.
      const right = (share ?? 0) > 0.5;
      said.style.cssText = share === undefined ? '' : right ? `text-align:right;padding-right:${(1 - share) * 100}%` : `padding-left:${share * 100}%`;
    },
  };
  return self;
}

/**
 * The last absence as it was, as it was the last time it was lived again, and as it would be now. When `brief`, only the
 * two that are held against each other, small enough to stay in sight while cards are changed.
 */
export function panel(game: Game, session: Session, brief = false): Panel {
  const row = (label: string) => {
    const canvas = h('canvas', { class: 'strip', 'aria-hidden': 'true' });
    const how = h('span', { class: 'how' });
    return { canvas, how, el: h('div', {}, h('p', { class: 'night' }, h('span', {}, label), how), canvas) };
  };
  const [was, last, now] = [row('As it was'), row('Before this change'), row('')];
  const verdict = h('p', { role: 'status' });
  const line = h('p', { role: 'status' });
  /** All that is said of it, where the line in sight has room only for how it went. */
  const full = h('p', {});
  /** What the kept night has to say to it, which is known a moment later. */
  const most = h('p', { class: 'most', role: 'status', hidden: true });
  const two = strips();
  /** The night that was kept, if one is, with the two sets of habits that are held against each other above it. */
  const old = strips(undefined, 'the night you kept');
  const sum = h('div', { class: 'sum' }, brief && two.el, brief && old.el, line, most);
  const tally = h('div', {});
  const hows = h('p', { class: 'note' });
  const parted = h('small', { class: 'parted' });
  const el = h('section', { class: 'again', 'aria-label': 'The night, once more' }, ...(brief ? [] : [full, was.el, last.el, now.el, parted,
    h('p', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, 'you left'), h('span', {}, 'you came back')), old.el]), verdict, brief && hows, tally);
  let turn = 0;
  let seen = '';
  let [begun, over] = [0, 0];

  function live({ habits, before, p, names, lent, undone, says: sentence, stretch, mark: at, was: lately, then, last: heard }: Trial) {
    const mine = (begun = ++turn);
    const [left, to] = stretch ? [stretch.left, stretch.to] : [session.left, session.night()?.to];
    if (!left || to === undefined) return;
    const known = lived.get(left) ?? new Map<string, Night>();
    lived.set(left, known);
    if (lately) known.set(livedWith(left.habits), lately);
    const between = !stretch && !!before && ![livedWith(left.habits), livedWith(habits)].includes(livedWith(before));
    last.el.hidden = !between;
    if (lent) last.el.querySelector('span')!.textContent = 'Without what was lent';
    now.el.querySelector('span')!.textContent = undone ? 'Without what you changed' : before && livedWith(before) !== livedWith(habits) ? 'With this change' : 'As you would do it now';
    /** Nothing has been changed just now, and other things have been since. */
    const all = !stretch && !!before && livedWith(before) === livedWith(habits) && livedWith(habits) !== livedWith(left.habits) && (lent ? 'lent' : true);
    const shown = [{ row: was, with: left.habits }, ...(between ? [{ row: last, with: before }] : []), { row: now, with: habits }]
      // What was written in those minutes is part of how they were, and so they are no minutes with one set of habits.
      .map((x) => ({ ...x, key: !stretch ? livedWith(x.with) : x.row === was ? 'was' : `${stretch.hands.length} ${livedWith(x.with)}`, night: undefined as Night | undefined }));
    const latest = shown.at(-1)!.key;
    // Over the cards only the reasons of what has been changed are of any use, and there they must not take long.
    const changed = brief ? new Set(othersIn(habits, before ?? left.habits)) : undefined;
    let why = changed?.size === 0 || (known.has(latest) && reasons.get(known.get(latest)!)?.covers(changed)) ? undefined : new Reasons(game, changed);
    const missing = [...new Map(shown.filter((x) => !known.has(x.key) || (why && x.key === latest)).map((x) => [x.key, x])).values()];
    /** Those nights, as far as they have been lived. */
    const so = new Map(known);
    const work = (function* (): Generator<void, void> {
      // Nobody sees them grow over the cards. A few minutes are lived sooner here than they are sent anywhere.
      if (brief && !stretch) return yield* liveAll(game, missing.map((x): Wanted<'night' | 'why'> => {
        const asked = { life: left, habits: x.with, seconds: to - left.now };
        return x.key !== latest || !why ? { key: x.key, asked: { what: 'night', ...asked }, then: (night) => { so.set(x.key, night as Night); } }
          : { key: `${x.key} ${[...changed ?? []].join()}`, asked: { what: 'why', ...asked, of: changed }, then: (it) => { const all = it as Answers['why']; so.set(x.key, all.night); why = new Reasons(game, changed, all.why); } };
      }));
      const living = new Map(missing.map((x) => [x.key, again(game, left, x.with, to, x.key === latest ? why : undefined, stretch && (x.row === was ? stretch.did : stretch.hands))]));
      for (let done = false; !done;) {
        done = true;
        for (const [key, nights] of living) {
          const next = nights.next();
          so.set(key, next.value);
          if (!next.done) done = false;
        }
        if (!done) yield;
      }
    })();
    el.classList.add('living');
    sum.classList.add('living');
    // Where the whole night is told the kept one has a line of its own.
    const kept = stretch || !brief ? undefined : keptApart(session);
    most.hidden = true;
    old.el.hidden = !kept;
    two.point(at);
    old.el.classList.add('not-yet');
    if (brief) two.name(...(names ?? [between ? 'as you had it' : 'as it was', 'like this'] as [string, string]));
    const alive = () => mine === turn && el.isConnected;
    const each = (_: void, done: boolean) => {
      if (!done && brief) return;
      for (const x of shown) x.night = stretch ? onlyAt(so.get(x.key)!, p) : so.get(x.key)!;
      const as = drawnAs(shown.map((x) => x.night!), p);
      if (!brief) for (const x of shown) draw(x.row.canvas, x.night!, as, crest(shown.map((y) => y.night!), as));
      if (!done) return;
      for (const { key } of missing) known.set(key, so.get(key)!);
      if (why) reasons.set(known.get(latest)!, why);
      forget(known, shown.map((x) => x.key));
      el.classList.remove('living');
      sum.classList.remove('living');
      const nights = shown.map((x) => x.night!);
      // Two of them are drawn as the pastime went that decided between them, which may be another than the habit is for.
      const of = (brief && judge(nights.at(-2)!, nights.at(-1)!).p) || as;
      const how = shown.map((x) => `${of === p || brief ? '' : `${game.pastimes.get(of)!.name}: `}${game.pastimes.get(of)?.fares?.say(onAverage(x.night!.fared[of] ?? [])) ?? ''}`);
      shown.forEach((x, i) => { x.row.how.textContent = how[i]!; });
      const [a, b] = nights.slice(-2) as [Night, Night];
      const called = (names ?? ['before', 'now']).map(capital) as [string, string];
      const e = parting(a, b);
      const share = e && (e.at - a.from) / (a.to - a.from);
      if (brief) {
        two.part(share);
        two.draw([a, b], of);
        // Under a finger that changes nothing nothing moves.
        const print = shown.map((x) => x.key).join();
        if (print !== seen && e) two.sweep();
        seen = print;
        const { fares } = game.pastimes.get(of)!;
        const [then, so] = (fares ? [a, b].map((x) => sayFared(fares, x.fared[of] ?? [])) : ['', '']) as [string, string];
        hows.textContent = `${then === so ? so : `${called[0]}: ${then} ${called[1]}: ${so}`}${stretch ? ` ${sayChanges(game, whole(changes(a, b), true), judge(a, b).better, p)} That was ${sayTime(to - left.now)}. A night may think otherwise.`.replace('  ', ' ') : ''}`;
      } else if (share !== undefined) for (const x of shown.slice(-2)) cross(x.row.canvas, share);
      parted.textContent = e ? `The bright line is where they part, after ${sayTime(e.at - a.from)}.` : '';
      const differs = quoted((!e && !stretch && othersIn(habits, a.habits).map((id) => notThen(game, session, habits.find((x) => x.id === id)!)).find(Boolean))
        || sayDifference(game, session.life, a, b, new Map(habits.map((x) => [x.id, nameIn(game, session.life, x)])), called, stretch ? 'The same' : undefined, reasons.get(known.get(latest)!)));
      // What is said over the cards already is not said again under them.
      verdict.textContent = brief && !e ? '' : differs;
      /** What it is about, where it is about one habit alone: what became of what that is for comes before how the whole night went. */
      const [one, ...more] = stretch ? [] : [...new Set([...othersIn(b.habits, a.habits), ...othersIn(a.habits, b.habits)])];
      const changedOne = more.length === 0 ? b.habits.find((x) => x.id === one) ?? a.habits.find((x) => x.id === one) : undefined;
      const [aim] = changedOne ? subjectsOf(game, changedOne) : [];
      const { better } = judge(a, b);
      /** What it is for went one way, and the night the other. */
      const against = !!aim && !!e && better !== 0 && wentOnce(game, aim, a, b) === -better;
      const said = sentence ? sentence(a, b, reasons.get(known.get(latest)!)) : e || !brief ? sayNight(game, a, b, { brief: !!kept, all, last: !brief && between, own: p, against }) : livedWith(a.habits) === livedWith(b.habits) ? AWAKE : differs;
      // Whoever asks a night what a change would have done to it hears that first, and then in what.
      const once = !sentence && aim && e ? sayPurposeOnce(game, session.life, aim, a, b, names ? [names[1], names[0]] : ['like this', between ? 'as you had it' : 'as it was']) : '';
      const told = against && once ? outweighs(said, once) : `${said} ${once}`.trim();
      /** Where it is told in full above the strips the line below them says no more than which night was the better one, and which way most of them go. */
      const tell = (more = '', short = '') => {
        if (!brief) full.textContent = quoted(`${told} ${more}`.trim());
        line.textContent = quoted(brief ? `${told} ${more}`.trim() : e ? `${sayWent(a, better, all, between)} ${short}`.trim() : said);
      };
      /** Where most nights go the other way that is what counts, and it is read first: whoever has just done as they were told would take the one night for the answer. */
      const tellFirst = (odds: Odds) => {
        full.textContent = quoted(`${sayMostFirst(odds)} ${told}`);
        line.textContent = quoted(`${sayMostly(odds)} ${sayWent(a, better, all, between)}`);
      };
      // Whatever else has been changed since that night is in both of these, and it is not asked about here.
      tally.replaceChildren(count(game, [a, b], names ?? [between ? 'as you had it' : 'as it was', 'like this'], session.life, aim));
      tell();
      over = mine;
      then?.(b, reasons.get(known.get(latest) ?? b), a);
      // The last absence has been answered, and now the one that was kept is asked the same.
      inFrames((function* (): Generator<void, void> {
        let short = '';
        // One night is a story, and there is one answer to what a change is worth. What was lent is gone: it is worth what it was on the evening on which it was lent, and whoever comes from there has read that.
        if (!stretch && !sentence && !lent && e) {
          const life = tonight(game, session);
          const odds = asTold(session.life, yield* oddsBetween(game, nightAhead(session), { life, habits: shown.at(-2)!.with }, { life, habits }));
          // Over the cards it stands already what most nights say.
          if (brief) short = odds.better === better ? '' : 'That was one night.';
          else if (odds.better === -better && better !== 0) tellFirst(odds);
          else tell(sayMost(odds, better), sayMostly(odds));
        }
        // The number over the cards is of other nights than this one, and nobody is to choose between the two.
        if (brief && !stretch && !sentence) tell([short, aim ? yield* sayOnOthers(game, session, habits, aim, b) : ''].filter(Boolean).join(' '));
        if (kept) {
          const three = (yield* nightsOf(game, kept.life, kept.to, [kept.life.habits, heldAgainst(kept, habits, before), habits])) as [Night, Night, Night];
          old.show(three[1], three[2], p);
          old.el.classList.remove('not-yet');
          const more = sayWithKept(game, three, p, kept.life.pastimes[p] ? undefined : p);
          most.hidden = !more;
          most.textContent = quoted(more);
        }
        heard?.();
      })(), alive);
    };
    inFrames(work, alive, BUDGET, { each });
  }
  return { el, sum, live, say: (text) => { line.textContent = quoted(text); }, busy: () => begun > over };
}

/** Where what a habit is for happened far more often last night than it does on the nights to come, or far less often: how often it does there, and how those nights begin otherwise. */
export function* sayOnOthers(game: Game, session: Session, habits: readonly Habit[], aim: Subject, night: Counted): Generator<void, string> {
  if (!isCounted(aim)) return '';
  const [eve, seconds] = [{ life: tonight(game, session), habits }, nightAhead(session)];
  yield* liveOthers(game, seconds, [eve]);
  const all = nightsSoFar(seconds, eve, eve);
  const [once, most] = [Math.round(timesOf(game, aim, night)), Math.round(all.reduce((sum, [x]) => sum + timesOf(game, aim, x), 0) / all.length)];
  if (Math.abs(most - once) < FAR || Math.abs(most - once) * 2 < Math.max(most, once)) return '';
  const moved = yield* whatMoved(game, session.left!, eve.life, [aim.of.p]);
  return `On nights like this one there are ${most === 0 ? 'none' : most}${moved ? `: they begin with ${moved} than that one did` : ', and that was another night'}.`;
}
/** So many more or fewer are no matter of chance. */
const FAR = 4;

function brush(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [w, height] = [canvas.clientWidth, canvas.clientHeight];
  const [wide, high] = [Math.round(w * ratio), Math.round(height * ratio)];
  if (canvas.width !== wide) canvas.width = wide;
  if (canvas.height !== high) canvas.height = high;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { g, w, height };
}

/** How it fared as light, and what went wrong as marks along the foot of it. */
export function draw(canvas: HTMLCanvasElement, night: Lived, p: string, top = 1000) {
  const { g, w, height } = brush(canvas);
  g.clearRect(0, 0, w, height);
  const foot = 7;
  const step = w / LOOKS;
  for (let i = 0; i < LOOKS; i++) {
    const well = Math.min(1, (night.fared[p]?.[i] ?? 0) / top);
    const tall = well * (height - foot - 2);
    g.fillStyle = `rgb(255 180 94 / ${0.25 + well * 0.75})`;
    g.fillRect(i * step, height - foot - tall, step + 0.5, tall);
    const n = night.wrong[p]?.[i] ?? 0;
    if (n === 0) continue;
    g.fillStyle = `rgb(224 92 62 / ${Math.min(1, 0.35 + n * 0.25)})`;
    g.fillRect(i * step, height - foot + 2, Math.max(2, step - 0.7), foot - 2);
  }
}

/** The place as which nights are drawn: the one that is asked for, or the newest there is where nothing says how well that one goes. Drawn as such a one they would be black. */
export const drawnAs = (nights: readonly Pick<Night, 'fared'>[], p: string): string => (nights.some((n) => n.fared[p]) ? p : Object.keys(nights.at(-1)?.fared ?? {}).at(-1) ?? p);

/** The height of nights that stand beside each other: that of the best moment in them, or two that are both poor could not be told apart. */
const crest = (nights: readonly Lived[], p: string): number => Math.max(200, ...nights.flatMap((n) => n.fared[p] ?? []));

function cross(canvas: HTMLCanvasElement, at: number) {
  const { g, w, height } = brush(canvas);
  g.fillStyle = '#e8d9c3';
  g.fillRect(Math.min(w - 2, Math.round(at * w)), 0, 2, height);
}

/** Where the two nights parted, by which card, and what came of it. `ways` is what the two are called, and `same` what they are for as long as they are one. */
export function sayDifference(game: Game, life: Life, a: Night, b: Night, names: ReadonlyMap<number, string>, [before, now] = ['Before', 'Now'], same = 'The same night', why?: Reasons): string {
  const e = parting(a, b);
  if (!e) {
    if (livedWith(a.habits) === livedWith(b.habits)) return `${same}, to the second. You do nothing differently now.`;
    const [gone, changed] = [othersIn(a.habits, b.habits), othersIn(b.habits, a.habits)];
    const came = b.calls.filter((c) => changed.includes(c.h));
    return `${same}, to the second. What you have changed ${came.length > 0 || a.calls.some((c) => gone.includes(c.h) && !b.habits.some((x) => x.on && x.id === c.h)) ? `came up, and nothing came of it. ${sayIdleCalls(game, life, b, a.habits, came, names, why)}`.trim() : changed.length === 1 && !a.calls.some((c) => { const [x, y] = [a.habits.find((h) => h.id === c.h), b.habits.find((h) => h.id === changed[0])]; return x && y && waitsLike(x, y); }) ? `waits for something that did not come${same === 'The same' ? '' : ` ${nightOf(a)}`}: “${capital(sayWord(game, 'signals', b.habits.find((x) => x.id === changed[0])!.when, life) ?? '')}”.` : 'never came up.'}`;
  }
  const said: string[] = [`${same} for ${sayTime(e.at - a.from)}. Then ${sayWord(game, 'signals', e.when, life)}.`];
  // One that no longer answers goes by the name it had when it did.
  const was = a.habits.find((x) => x.id === e.h);
  const then = was && life.habits.some((x) => x.id === was.id && x.name === was.name) ? nameIn(game, life, was) : was?.name;
  const name = `“${(e.how === 'held' ? then : names.get(e.h)) ?? 'A habit since forgotten'}”`;
  const card = e.card && `“${sayIf(game, e.card, life)}”`;
  // Whoever left it be did so on the night on which the other was not asked.
  const by = e.by !== undefined && `“${(e.how === 'freed' ? a : b).habits.filter((x) => x.id === e.by).map((x) => nameIn(game, life, x))[0] ?? 'a habit since forgotten'}”`;
  const does = (c: typeof e.before) => c && `“${sayDo(game, c, life.pastimes[c.p]?.s)}”`;
  if (e.how === 'freed')
    said.push(by ? `${before}, ${e.by === e.h ? `${name} left it be` : `${by} left it be, and ${name} was not asked`}. ${now} it answers.` : card ? `${before}, ${card} kept ${name} from answering. ${now} it answers.` : e.none ? `${before}, there was nobody and nothing for ${name}. ${now} there is.` : e.others ? `${now} ${name} answers as well.` : `${before}, that was all. ${now} ${name} answers.`);
  else if (e.how === 'held')
    said.push(by ? `${before}, ${name} answered. ${now} ${e.by === e.h ? 'it leaves it be' : `${by} leaves it be, and nobody else is asked`}.` : card ? `${before}, ${name} answered. ${now} ${card} keeps it from answering.` : e.none ? `${before}, ${name} answered. ${now} there is nobody and nothing for it.` : `${before}, ${name} answered. ${now} it is not asked.`);
  else if (e.before && e.after) said.push(`${before}, it was ${does(e.before)}. ${now} it is ${does(e.after)}.`);
  else said.push(e.after ? `${now} it goes on to ${does(e.after)}.` : `${now} it leaves out ${does(e.before)}.`);
  const wrong = firstWrong(a, b);
  if (wrong) {
    const at = sayTime(wrong.tale.at - a.from);
    const after = at === sayTime(e.at - a.from) ? 'Soon after' : `After ${at}`;
    const tale = `“${sayTale(wrong.tale, game.pastimes)}”`;
    said.push(wrong.again ? `${after}, something goes wrong that did not: ${tale}` : `${after}, something does not happen: ${tale}`);
  }
  return said.join(' ');
}

/** Those of the first that are not among the second as they stand. */
const othersIn = (some: readonly Habit[], others: readonly Habit[]): number[] => some.filter((h) => !others.some((z) => livedWith([h]) === livedWith([z]))).map((h) => h.id);

/** Why nothing came of a habit when it was called: what was in its way oftenest. */
function sayIdleCalls(game: Game, life: Life, night: Night, was: readonly Habit[], calls: Night['calls'], names: ReadonlyMap<number, string>, why?: Reasons): string {
  const often = new Map<string, { n: number; c: Night['calls'][number] }>();
  for (const c of calls) {
    const key = `${c.h} ${c.by ?? ''} ${c.card}`;
    often.set(key, { n: (often.get(key)?.n ?? 0) + 1, c });
  }
  const [most] = [...often.values()].sort((x, y) => y.n - x.n);
  // With several of them nobody would know which one it is about.
  if (new Set(calls.map((c) => c.h)).size > 1) return '';
  const habit = most && night.habits.find((x) => x.id === most.c.h);
  if (!habit) return '';
  const { by, card } = most.c;
  const before = was.some((x) => x.id === habit.id);
  if (by !== undefined) return by === habit.id ? 'It had left it be itself.' : `“${names.get(by) ?? 'A habit since forgotten'}” had left it be.`;
  if (most.c.did.some(isLeave)) return 'It left it be.';
  if (card === 0) return before ? 'It did what it had done before.' : 'It did what was done without it.';
  const held = habit.ifs[card - 1];
  if (held) return `“${capital(sayIf(game, held, life))}” held it back.`;
  const reason = (calls.length === 1 ? why?.at(habit.id, most.c.at) : why?.mostly(habit.id, card)) ?? '';
  const deed = habit.dos[card - habit.ifs.length - 1];
  // Of several deeds it is said which one it was, and what is no reason is left out.
  return reason === IN_VAIN ? '' : reason && deed && habit.dos.length > 1 ? `“${capital(sayDo(game, deed, life.pastimes[deed.p]?.s))}”: ${reason}` : reason;
}

/**
 * Why a habit did nothing about something that happened `at` this moment: what became of it the last time it was asked before that. Of something that
 * nobody answered there is no one moment, and then it is what was in its way oftenest.
 */
export function sayVain(game: Game, life: Life, was: Night, now: Night, id: number, at: Tick | undefined, names: ReadonlyMap<number, string>, why?: Reasons): string {
  const all = now.calls.filter((c) => c.h === id && (at === undefined || c.at <= at));
  if (all.length === 0) return at === undefined ? 'It was not asked in all that time.' : 'It was not asked before that.';
  const calls = at === undefined ? all : all.slice(-1);
  return calls.some((c) => c.did.some((d) => !isLeave(d))) ? 'It did as it was told, and that was no help.' : sayIdleCalls(game, life, now, was.habits, calls, names, why);
}

/** What most nights say of what one has just said, so that nobody has to choose between the two. `better` is which way that one went. */
export function sayMost({ better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>, one: number): string {
  const most = 'most nights that begin like this evening';
  if (torn) return 'That was one night. Of those that begin like this evening some go better for it, and some worse.';
  if (better === one) return `${capital(most)} ${better === 0 ? 'come to the same as well' : `go ${better > 0 ? 'better' : 'worse'} for it as well`}, and that is what counts.`;
  return `That was one night. ${capital(most)} ${better === 0 ? 'come to the same' : `go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}`}, and that is what counts.`;
}

/** The same before what is said of a night that went the other way. */
export const sayMostFirst = ({ better, by }: Pick<Odds, 'better' | 'by'>): string => `Most nights that begin like this evening go ${better > 0 ? 'better' : 'worse'} for it, by about ${points(by)}, and that is what counts. This was one that did not.`;
/** The same in a few words. */
const sayMostly = ({ better, by, torn }: Pick<Odds, 'better' | 'by' | 'torn'>): string =>
  (torn ? 'Of others some go better, and some worse.' : better === 0 ? 'Most nights come to the same.' : `Most nights go ${better > 0 ? 'better' : 'worse'}, by about ${points(by)}.`);

/** What there is to see before anything has been changed. */
const AWAKE = 'You lie awake. With one other word on a card it might have been another night.';

/** Goes on from how much better or worse the second of two nights was, where somebody who goes and looks at the place in the morning sees the opposite. */
export const sayMorning = (a: Lived, b: Lived, p: string, better: number): string =>
  ({ [-1]: ', but with a worse morning', 0: '', 1: ', but with a better morning' })[morning(a, b, p, better)];

/** Where one habit is all that is different, and it does nothing the way it is now: what makes the difference is what it did before. */
function sayIdly(a: Night, b: Night, better: number): string {
  const others = (x: Night, y: Night) => x.habits.filter((h) => h.on && !y.habits.some((z) => z.on && z.id === h.id && livedWith([z]) === livedWith([h])));
  const [was, now] = [others(a, b), others(b, a)];
  const id = now[0]?.id;
  if (was.length !== 1 || now.length !== 1 || was[0]!.id !== id || b.calls.some((c) => c.h === id && c.did.length > 0)) return '';
  return `Like this it never does anything. What it did before ${better > 0 ? 'was no good' : 'is missed'}.`;
}

/** Whether the second of two nights was the better one. With `all` it is about everything that has changed since, and not about one habit, and with `last` the first of them is no night that was. */
export const sayWent = (a: Pick<Night, 'from' | 'to'>, better: number, all?: boolean | 'lent', last?: boolean): string => (better === 0 ? `All in all ${nightOf(a)} comes to the same.`
  : `${all === 'lent' ? `Without what was lent to you, ${nightOf(a)}` : all ? `With everything that you have changed since, ${nightOf(a)}` : last ? `Held against what you had before, ${nightOf(a)}` : capital(nightOf(a))} goes ${better > 0 ? 'better' : 'worse'}${all ? '' : ' for it'}.`);
/**
 * The same, and in what. It has no number: that is for what most nights say, and this is the story of one. When `brief`, not that as much goes wrong as speaks
 * against it. `own` is the place that whoever reads has in mind. With `against` something that speaks against it is told next, and then it is said here what outweighs that, and by how much.
 */
export function sayNight(game: Game, a: Night, b: Night, { brief, all, last, own, against }: { brief?: boolean; all?: boolean | 'lent'; last?: boolean; own?: string; against?: boolean } = {}): string {
  if (!parting(a, b)) return '';
  const { better, mixed, p } = judge(a, b);
  if (better === 0) return sayWent(a, better);
  const it = sayWent(a, better, all, last).slice(0, -1);
  if (!p) return `${it} by a hair: ${wrongs(b.wrongs.length - a.wrongs.length)}.`;
  const ends = sayMorning(a, b, p, better);
  const what = whole(changes(a, b), ends !== '');
  if (against) return `${it}${goingBy(game, what, better, p)}, by ${points(gain(a, b))}${sayFor(game, what, better, own, NAMED).map((x, i) => `${i === 0 ? ': ' : ', '}${x}`).join('')}.`;
  const said = [`${it}${goingBy(game, what, better, p)}${ends}.`, sayChanges(game, what, better, own), sayIdly(a, b, better)].filter(Boolean).join(' ');
  return mixed && !brief ? `${said} ${better > 0 ? 'More goes wrong in it. There is more of it to go wrong.' : 'Less goes wrong in it. There is less left to go wrong.'}` : said;
}

/** What is not among the rows of what goes wrong is counted in one of its own, so that they add up to what one night has more of than the other. Where that is the same on all of them there is nothing to be read from it. */
export const UNCOUNTED = 'Whatever else went wrong';
/** What happened more or less often on the last of these nights than on the others, what goes wrong first. */
export function tallied(game: Pick<Game, 'pastimes'>, nights: readonly (Pick<Night, 'told' | 'wrongs'> & Counted)[], life?: Life, about?: Subject): { say: string; times: number[]; bad: boolean }[] {
  const shows = about ? countedBy(about) : [];
  const kinds = [...new Set(nights.flatMap((n) => Object.keys(n.counts)))].filter((key) => !shows.includes(key)).flatMap((key) => {
    const tale = nights.findLast((n) => n.told[key])?.told[key];
    const times = nights.map((n) => n.counts[key] ?? 0);
    const by = Math.max(...times) - Math.min(...times);
    if (!tale || by === 0) return [];
    const spec = game.pastimes.get(tale.p)!.tales[tale.kind]!;
    return [{ times, by, bad: spec.bad === true, say: spec.many ? capital(spec.many) : sentence(spec.say[0]!(tale.d)) }];
  }).sort((p, q) => q.by - p.by);
  // What a habit is for stands first, also where it is the same on all of them.
  const first = about && isCounted(about) ? [{ say: nameSubject(game, life, about), times: nights.map((n) => Math.round(timesOf(game, about, n))), bad: !!about.shows?.every((key) => game.pastimes.get(about.of.p)!.tales[key]!.bad) }] : [];
  const bad = [...first.filter((x) => x.bad), ...kinds.filter((k) => k.bad).slice(0, 3)];
  const others = nights.map((n, i) => n.wrongs.length - bad.reduce((sum, k) => sum + k.times[i]!, 0));
  return [...bad, ...first.filter((x) => !x.bad), ...kinds.filter((k) => !k.bad).slice(0, 2), ...(bad.length > 0 && others.some((n) => n !== others[0]) ? [{ times: others, bad: true, say: UNCOUNTED }] : [])];
}
/** `heads` is what each of the nights is called. */
function count(game: Game, nights: readonly Night[], heads: readonly string[], life: Life, about?: Subject): HTMLElement | string {
  const rows = tallied(game, nights, life, about);
  if (rows.length === 0) return '';
  return h('table', { class: 'tally' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'How often it happened'), ...heads.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, ...rows.map((r) => h('tr', { class: r.bad ? 'bad' : undefined },
      h('th', { scope: 'row' }, r.say, r.bad && r.say !== UNCOUNTED && h('span', { class: 'unseen' }, ' This went wrong.')), ...r.times.map((n) => h('td', {}, String(n)))))));
}

const sentence = (text: string) => /^.{12,}?[.?!](?=\s|$)/.exec(text)?.[0] ?? text;
