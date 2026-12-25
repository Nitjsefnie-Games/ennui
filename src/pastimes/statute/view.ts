import './view.css';
import { UNNAMED } from '../../core/habits.ts';
import { isDone } from '../../core/lives.ts';
import { mix } from '../../core/rand.ts';
import type { Args, Life } from '../../core/types.ts';
import { beyond, rowsOf } from '../../ui/beyond.ts';
import { h, reduced } from '../../ui/dom.ts';
import { ON_ITS_WAY } from '../../ui/offers.ts';
import type { View } from '../../ui/view.ts';
import { person, thing } from './art.ts';
import { boardOf, countsAs, edited, sayShort, wayOf, type Board } from './law.ts';
import { coins, meansOf, sayCoin, wordPrice } from './coined.ts';
import { again, guesses, NEED, needs, saysOf, type Ended, owing as owes, seesTo, sitting, stakeOf, useful } from './dare.ts';
import { sayComes, sayDoing, sheet, type Sheet } from './ideas.ts';
import { advice, comesOfStep, deedOf, hurt, sayStep, wouldStep, type Step } from './near.ts';
import {
  bad, barred, free, holders, known, lawOf, lawWords, looseOf, next, passFor, nearly, nothingLeft, offers, rested, retold, sayEdit, SILENCE, sufferer, sayLaw, sayWay, slipOf, standing, undecided, under, valid, waits, with_, wouldBe, wouldGo,
  type Edit, type Law, type Outcome, type Person, type Statute, type Way, type WouldBe,
} from './rules.ts';
import { done, heads, helped, loses, price, roomFor, tempts } from './head.ts';
import { NAMES, ready, timeOf, turned } from './keeping.ts';
import { FOUND, tales } from './tales.ts';
import { aboutDay, invited, overnight, owing, walk } from './walk.ts';
import { bent, deals, guarded, sayTurn, theirLine, turnings } from './rival.ts';
import { between, brink, doer as doerOf, due, extra, isTold, withAll, other, sayWish, settling, spoils, STEPS, storyOf, themeOf, waiting, walled, wishOf, type Between, type Over, type Which } from './sides.ts';
import { closes, STAYS } from './street.ts';
import { WANTS } from './wants.ts';
import { ACTS, cap, EXCEPT, isCoined, keyOf, kindOf, KINDS, midway, sayAct, sayAtom, sayCount, sayWord, THINGS, WHO, type Kind } from './words.ts';

const list = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const many = (n: number) => NUM[n] ?? String(n);
/** So many mornings of a dare went like that: 1 for whoever tries, 0 for the player. */
const marks = (s: Statute, x: '0' | '1'): number => [...((s.dares.open ?? s.dares.done)?.marks ?? '')].filter((m) => m === x).length;
const state = (life: Life) => life.pastimes.statute!.s as Statute;
/** Milliseconds for which what a hand has opened is not taken away by a new day: somebody, or a word. */
const READING = 15_000;
const WRITING = 45_000;
/** Pixels of board after which its rows stand closer on a phone. */
const TALL = 190;
/** So many answers are in sight, and below them so many pixels for what says that there are more. */
const ENOUGH = 2;
const BELOW = 34;
/** So many numbers fit into a cell of the sheet. */
const NUMBERS = 2;
/** What makes room for an answer, one after the other. */
const CLOSER = ['closer', 'closest', 'nameless'] as const;
/** So many chalk marks are seen at a glance. */
const MARKS = 4;
/** What is said where nobody would have done anything else. */
const SAME = 'Yesterday would have been no different.';
/** Milliseconds between one of them and the next while a day is told. */
const EACH = 600;

/** An order that says nothing about what stands in it, and is the same each time that it is drawn. */
const shuffled = (x: string): number => [...x].reduce((n, c) => mix(n, c.charCodeAt(0)), 0);

type Chosen = { at: 'who'; i: number } | { at: 'word'; law: number; kind: Kind; other?: boolean } | { at: 'more'; law: number } | { at: 'petition' } | { at: 'day' } | { at: 'answered' } | { at: 'head'; law?: number } | { at: 'stay' } | { at: 'customs' } | { at: 'over' } | { at: 'old' } | { at: 'side'; x: Which; wall?: true } | { at: 'dare' } | { at: 'coins'; told?: string };

const SHORT: Record<Outcome['end'], string> = { wrong: 'got round it', without: 'is stopped', stuck: 'is stuck', turnips: 'has turnips', fine: '', back: 'made up for it' };
/** What has stayed of a quarrel, and because of whom. */
const stayed = (s: Statute, key: string): { say: string; who: string } => { const [quarrel, x] = key.split('.') as [string, Which]; return { say: STAYS[key]!.say, who: s.sides.ends[quarrel]?.[x] ?? 'somebody' }; };
/** Why somebody does not do what no line forbids, in a sentence without its end. */
function why(s: Statute, p: Person, o: Outcome): { say: string; who: string } | undefined {
  const key = o.end === 'turnips' && o.law === undefined ? closes(s.street, o.way, WANTS[p.want]) : undefined;
  if (!key) return undefined;
  const { say, who } = stayed(s, key);
  return { say: cap(`${s.customs.some((c) => c.act === o.way.act) ? `nobody minds ${sayAtom(o.way.act)}, but ` : ''}${say}`), who };
}
/** All of a state that is drawn. */
const said = (s: Statute) => JSON.stringify([s.day, s.last, s.laws, s.amends, s.words.length, s.petition, s.room, s.can, s.counts, s.end, s.chalk, s.reader, s.told > 0, s.unread, s.asis, s.keep, s.how, s.off, s.head, s.customs, s.answered, s.sides, s.street, s.dares]);

/** What is said of it where nothing waits here any more. */
const OVER = 'Nobody here is waiting for a law, and they get round the old ones as well as they can.';

export const statuteView: View = {
  describe(life) {
    const s = state(life);
    if (turned(s)) return `The board hangs with its back to you. Everybody is there. It is ${timeOf(s.keep.hour!).at.toLowerCase()}.`;
    return [
      `On the board: ${s.laws.map((l) => `${sayLaw(l)}${s.how === 'names' ? ` (about ${(l.names ?? []).join(', ') || 'nobody'})` : ''}${l.id === s.last.off ? ' (has the day off)' : ''}.`).join(' ') || 'nothing.'}`,
      ready(s) && `${s.keep.by} has asked whether you keep them as well.`,
      ...(s.last.still ? ['There is no law today, and everybody stands before the board.'] : []), ...(s.last.still ? [] : retold(s)).map((o, i) => `${sayWay(s.last.cast[i]!, o.way)}: ${{ wrong: 'and gets away with it', without: 'but the law stops them, and there was no harm in it', stuck: 'has to, and may not', turnips: 'or would have, and has turnips', fine: 'and nobody minds', back: 'and makes up for it' }[o.end]}.`),
      s.last.fest && 'A line stands on its head today, and everybody has to do what it forbids.', s.customs.length > 0 && `Nobody minds ${list(s.customs.map((c) => sayAtom(c.act)))}.`,
      s.sides.open && (['a', 'b'] as const).map((x) => { const { open } = s.sides; return `${open![x].who} ${storyOf(open!, x).wants}, and has got ${open![x].step === 0 ? 'none' : NUM[open![x].step]} of three things.`; }).join(' '),
      s.dares.open && (s.dares.open.on ? `${s.dares.open.who} is trying to get past you, and has managed on ${many(marks(s, '1'))} of ${many(s.dares.open.marks.length)} mornings.` : `${s.dares.open.who} says that one line can be got past, and waits for an answer.`),
      s.end >= 7 && 'Under everything there is a line in letters nobody can read.', s.petition && `${s.petition.by} has a petition: ${sayEdit(s, s.petition.edit)}.`,
    ].filter(Boolean).join(' ');
  },
  now(life) {
    const s = state(life);
    if (owing(s)) return owing(s);
    const wait = waits(s);
    const num = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] ?? String(n);
    const wrong = retold(s).filter(bad).length;
    const q = s.sides.open;
    const d = s.dares.open;
    const things = (n: number) => (n === 1 ? 'one thing' : `${num(n)} things`);
    return [
      wait && { petition: `${s.petition?.by} has asked you for something, and is waiting.`, reader: 'Somebody at the door is waiting for an answer.', line: 'There is a line on the board that is not yours.', custom: 'One thing of the day on its head can still stay, if you say so.', still: 'The board is empty, and they are waiting for you.' }[wait],
      !wait && q && `${q.a.who} still waits for ${things(STEPS - q.a.step)}, and ${q.b.who} for ${num(STEPS - q.b.step)}.`,
      !wait && !q && d && (d.on ? `${d.who} has got past you on ${num(marks(s, '1'))} of ${d.marks.length === 1 ? 'one morning' : `${num(d.marks.length)} mornings`}, and goes on trying.` : `${d.who} says that one line can be got past, and waits for an answer.`),
      !wait && !q && !d && (s.laws.length === 0 ? 'Nothing stands on the board' : s.laws.length === 1 ? 'One line stands on the board' : `${cap(num(s.laws.length))} lines stand on the board`),
      wait !== 'still' && `${wait || q || d ? 'Yesterday' : ', and yesterday'} ${wrong === 0 ? 'nothing went wrong' : `it went wrong for ${num(wrong)} of them`}.`,
    ].filter(Boolean).join(' ').replace(' ,', ',');
  },
  became: (_, life, since) => overnight(state(life), since),
  nothing: [
    'It has been taken note of. Nothing follows from it.',
    'Nobody can say what that would change, and it changes nothing.',
    'That is not forbidden. It does not do anything, either.',
  ],
  over: OVER,
  left(life) {
    const s = state(life);
    const done = isDone(life, 'statute');
    if (ready(s)) return `${done ? 'Nobody here is waiting for a law, but' : 'They have not got everything out of your words yet, and'} ${turned(s) ? 'they are all waiting to see how you get through the day' : `${s.keep.by} would like to know whether you keep them`}.`;
    const q = s.sides.open;
    if (q && (s.end === 0 || s.end >= 7)) return `${done ? 'Nobody here is waiting for a law, but ' : ''}${q.a.who} ${storyOf(q, 'a').wants}, and ${q.b.who} ${storyOf(q, 'b').wants}.`;
    if (s.dares.open) return `${s.dares.open.who} ${s.dares.open.on ? 'has not had enough of trying to get past you' : 'would like to try to get past you, and has not had an answer'}.`;
    if (done) return OVER;
    return s.end >= 7 ? 'There is still something on the board that nobody can read.' : s.end > 0 ? (lawOf(s, s.theirs) ? 'There is a line on the board that is not yours, and it has not had its last word.' : 'Somebody else has written on the board, and that was not the end of it.') : 'They have not got everything out of your words yet.';
  },

  mount(stage, host) {
    const lines = h('ol', { class: 'lines' });
    const old = h('button', { class: 'old', 'data-key': 'old', 'aria-label': 'What is under everything, and nobody can read', onclick: () => pick({ at: 'old' }) });
    const board = h('section', { class: 'board', 'aria-label': 'The board' }, lines, old);
    const when = h('p', { class: 'when', role: 'status' });
    const folk = h('div', { class: 'folk', role: 'group', 'aria-label': 'What everybody did yesterday' });
    const panel = h('section', { class: 'panel', 'aria-label': 'What there is to say about it' });
    // Of rows as low as these even a few pixels are words that cannot be read.
    const whole = (x: Element) => ({ getBoundingClientRect: () => { const { x: left, y, width, height } = x.getBoundingClientRect(); return new DOMRect(left, y, width, height && height + 4); } });
    const overBoard = beyond(board, () => lines.children, () => [...lines.querySelectorAll('.word, .blank')].map(whole));
    // Of what is long the beginning can be read, where there is no room for all of it.
    // Whoever reads that there are more takes them for things to choose from, so the text above and below them counts as one, and only where none of them is out of sight there.
    const answers = (): Element[] => {
      const [all, { top, bottom }] = [[...panel.querySelectorAll('button')], panel.getBoundingClientRect()];
      const [first, last] = [panel.firstElementChild, panel.lastElementChild];
      return [...all, ...(first && !all.some((x) => x.getBoundingClientRect().top < top) ? [first] : []), ...(last && !all.some((x) => x.getBoundingClientRect().bottom > bottom) ? [last] : [])];
    };
    const overPanel = beyond(panel, answers, () => [...panel.querySelectorAll('button'), ...[...panel.querySelectorAll('p')].flatMap(rowsOf)]);
    /** On a low screen one line of the board would be left beside what somebody waits for, and mostly not the one that it is about. So all of it is rolled up there, and one press has it back until something else is looked at. */
    const unroll = h('button', { class: 'unroll', 'aria-expanded': 'false', onclick: () => { const on = slate.classList.toggle('unrolled'); unroll.setAttribute('aria-expanded', String(on)); spoken?.scrollIntoView({ block: 'nearest' }); overBoard.look(); overPanel.look(); } });
    const sides = { a: h('span', { class: 'side' }), b: h('span', { class: 'side' }) };
    const slate = h('div', { class: 'slate' }, h('div', { class: 'left' }, unroll, overBoard.el, h('div', { class: 'between' }, sides.a, when, sides.b), folk), overPanel.el);
    const outing = walk(host);
    stage.append(slate, outing.el);

    let last: Life | undefined;
    let chosen: Chosen = { at: 'who', i: 0 };
    let day = -1;
    /** When the telling of a day began, and how many of them have been told of. */
    let began = 0;
    let told = Infinity;
    /** Whoever is being told of is looked at, until somebody picks another. */
    let follows = false;
    /** Until when what a hand has opened stays, whatever happens. */
    let held = 0;
    /** Since when what is open is open: a finger that is still on its way to something else pays for nothing. */
    let opened = 0;
    /** What the board was last rolled up for. */
    let rolled = '';
    /** What was waiting to be seen when this was last drawn. */
    let waited: string | undefined;
    /** Who has just been told differently. */
    let moved = new Set<number>();
    let before = '';
    let purse = -1;
    /** The line that is spoken of: it stays in sight when the board has to make room. */
    let spoken: Element | null | undefined;
    /** What had ended when this was last drawn. */
    const endOf = ({ sides: { done, ends } }: Statute): string => (done ? `${done.key} ${ends[done.key]?.n}` : '');
    let ended = endOf(state(host.life()));
    /** The words that somebody had told by then. */
    let words = state(host.life()).words.filter(isCoined);
    /** Their line, as it was last seen. */
    let theirs = 0;

    const now = () => state(host.life());
    const pick = (to: Chosen) => {
      [chosen, follows, held, opened] = [to, false, performance.now() + (to.at === 'who' ? READING : WRITING), performance.now()];
      // Whoever touches what waits has seen it.
      const waiting = waits(now());
      if (to.at === 'petition' && waiting === 'petition') host.deed('hear');
      if ('law' in to && to.law === now().theirs && waiting === 'line') host.deed('heed');
      update(host.life());
      panel.scrollTop = 0;
    };
    const does = (key: string, args: Args) => {
      // What has been answered is done with. A word may want more than one.
      held = chosen.at === 'who' ? 0 : performance.now() + WRITING;
      const ends = retold(now()).map((o) => JSON.stringify([o.end, o.way]));
      host.deed(key, args);
      const s = now();
      moved = new Set(retold(s).flatMap((o, i) => (JSON.stringify([o.end, o.way]) === ends[i] ? [] : [i])));
      update(host.life());
      moved = new Set();
    };
    const doEdit = (e: Edit) => {
      if (e.do === 'count') does(e.on ? 'count' : 'uncount', { what: e.atom, as: e.word });
      else if (e.do === 'word') does('change', { at: `L${e.law}:${e.kind}`, to: e.to || 'none' });
      else if (e.do === 'strike') does('strike', { law: `L${e.law}` });
    };
    /** Whether their line leaves a hand alone with this. */
    const allowed = (s: Statute, e: Edit) => s.end === 5 || !barred(s, e.do === 'word' || e.do === 'strike' ? 'wipe' : 'add');
    const act = (key: string, say: string, go: () => void, on = true, cls = '') => h('button', { 'data-key': key, class: cls || undefined, disabled: !on, onclick: go }, say);
    /** The board as each button would leave it, for those that change it. */
    const boards = new WeakMap<Element, Board>();
    const besides = (board: Board, el: HTMLElement): HTMLElement => { boards.set(el, board); return el; };
    /** The board with a name beside a line, or away from all of them. */
    const named = (s: Statute, name: string, law?: Law): Board => ({ ...s, laws: s.laws.map((l) => (!law ? (l === theirLine(s) ? l : { ...l, names: l.names?.filter((x) => x !== name) ?? [] }) : l.id === law.id ? { ...l, names: [...(l.names ?? []), name].slice(-NAMES) } : l)) });
    const offer = (s: Statute, e: Edit | undefined, say: string, cls = '') => {
      if (!e || !valid(s, e)) return '';
      const el = act(`e-${JSON.stringify(e)}`, s.end === 5 ? `Ask: ${say}` : say, () => doEdit(e), allowed(s, e), cls);
      boards.set(el, with_(s, e));
      return el;
    };

    /** What would have become of somebody yesterday, for beside a button. */
    function went(p: Person, o: Outcome): string {
      switch (o.end) {
        // What is only remarked about it is left out, or two of them would fill the page.
        case 'wrong': case 'fine': return `${sayWay(p, o.way).replace(ACTS[keyOf(o.way.act)]!.tail ?? '\n', '')}.`;
        case 'without': return WANTS[p.want]!.nice ? `${p.name} is stopped, and meant no harm.` : `${p.name} goes without.`;
        case 'stuck': return `${p.name} has to, and may not.`;
        case 'turnips': return `${p.name} has turnips.`;
        case 'back': return `${p.name} makes up for it.`;
      }
    }
    /** What a few sentences would have made of yesterday, before one of them is said: once what is the same with all of them, and beside each what only that one does. Whoever is the worse for it comes first, since that is what it costs. */
    function previews<T>(s: Statute, all: readonly { x: T; would: WouldBe }[]): { common: string; own: Map<T, string> } {
      const { cast } = s.last;
      const is = ({ would: { then, worse, other } }: { would: WouldBe }) => new Map(other.map((i) => [i, { i, worse: worse.includes(i), who: sufferer(cast[i]!, then[i]!), say: went(cast[i]!, then[i]!) }]));
      const each = all.map(is);
      const shared = all.length > 1 ? [...(each[0]?.values() ?? [])].filter((x) => each.every((y) => y.get(x.i)?.say === x.say && y.get(x.i)?.worse === x.worse)) : [];
      const some = (list: readonly { i: number; worse: boolean; who: string; say: string }[]) => {
        const [bad, rest] = [list.filter((x) => x.worse), list.filter((x) => !x.worse).sort((a, b) => Number(!!cast[b.i]!.for) - Number(!!cast[a.i]!.for))];
        const whom = listed(new Set(bad.map((x) => x.who)));
        const say = bad[0]?.say ?? '';
        const shown = bad.length > 0 ? 1 : 2;
        return [...(bad.length > 0 ? [midway(`Worse for ${whom}${say.startsWith(`${whom} `) ? `, who${say.slice(whom.length)}` : `: ${say}`}`)] : []), ...rest.slice(0, shown).map((x) => x.say), ...(rest.length > shown ? [`And ${many(rest.length - shown)} more of them.`] : [])].join(' ');
      };
      return { common: some(shared) || (each.every((x) => x.size === 0) && all.length > 0 ? SAME : ''), own: new Map(all.map(({ x }, n) => [x, some([...each[n]!.values()].filter((y) => !shared.some((z) => z.i === y.i)))])) };
    }
    const listed = (names: Iterable<string>) => list([...names]);
    /** The same without one of them: whoever is waited for, or tries to get past a line. Nobody is the worse for what the one waits for whose side somebody has taken. */
    const without = (would: WouldBe, i: number): WouldBe => ({ ...would, worse: would.worse.filter((j) => j !== i), other: would.other.filter((j) => j !== i) });
    /** Says beside each button that changes the board what it would have made of yesterday, and before them what all of them would. Of many words that lie side by side it is only said for whom one of them would be worse. */
    function foretell(real: Statute) {
      const mine = real.sides.open?.mine;
      // Somebody who has taken a side is told what counts there: a day with every line in it.
      const s = mine ? withAll(real) : real;
      const doer = mine ? doerOf(s, mine) : -1;
      for (const words of panel.querySelectorAll('.means, .instead')) {
        const all = [...words.children].flatMap((el) => { const board = boards.get(el); return board ? [{ el, would: without(wouldGo(s, board), doer) }] : []; })
          .map(({ el, would }) => ({ el, whom: listed(new Set(would.worse.map((i) => sufferer(s.last.cast[i]!, would.then[i]!)))) }));
        // What nearly all of them would do is said once.
        const most = all.find(({ whom }) => whom !== '' && 2 * all.filter((x) => x.whom === whom).length > all.length)?.whom ?? '';
        if (most) words.before(h('p', { class: 'dim' }, `It would be worse for ${midway(`, ${most}`).slice(2)}, but where it says otherwise.`));
        for (const { el, whom } of all) if (whom !== most) el.append(h('small', {}, midway(`worse for ${whom || 'nobody'}`)));
      }
      for (const acts of panel.querySelectorAll('.acts')) {
        const all = [...acts.children].flatMap((x) => { const board = boards.get(x); return board ? [{ x, would: { ...wouldGo(s, board), worse: wouldGo(s, board).worse.filter((i) => i !== doer) } }] : []; });
        const { common, own } = previews(s, all);
        for (const [el, say] of own) if (say) el.append(h('small', {}, say));
        if (common) acts.before(h('p', { class: 'dim' }, sayCommon(common)));
      }
    }
    const sayCommon = (common: string): string => (common === SAME ? common : common.startsWith('Worse') ? `Then it is w${common.slice(1)}` : `Then ${midway(`, ${common}`).slice(2)}`);

    /** The board as it would be, for whoever is reading what somebody asks for. */
    const drafted = (s: Statute): Board | undefined => (chosen.at === 'petition' && s.petition?.seen && valid(s, s.petition.edit) ? with_(s, s.petition.edit) : undefined);

    function drawBoard(s: Statute) {
      const all = retold(s);
      const o = chosen.at === 'who' && told > chosen.i ? all[chosen.i] : undefined;
      const draft = drafted(s) ?? s;
      // What is spoken of is in sight: the line that somebody would get past, or the one that is in their way.
      const staked = chosen.at === 'dare' ? s.dares.open?.line : chosen.at === 'side' && s.sides.open && !s.last.still ? (chosen.wall ? undefined : between(s, chosen.x)?.laws[0]?.id) ?? theirLine(s)?.id : undefined;
      lines.replaceChildren(...draft.laws.map((l) => {
        const about = o && !(s.last.dark && o.way.when === 'when:night') && (o.law === l.id || o.against === l.id) && (o.end !== 'fine' && o.end !== 'back');
        const off = l.id === s.last.off;
        const real = lawOf(s, l.id);
        const upside = l.id === s.last.fest?.line;
        const words = lawWords(upside ? { ...l, must: true } : l, draft.laws.length > 1).map((w, n, line) => {
          const slip = about && o.end === 'wrong' && !o.made && o.misses.includes(w.kind);
          const means = countsAs(draft, l[w.kind]).length;
          const open = chosen.at === 'word' && chosen.law === l.id && chosen.kind === w.kind;
          const other = real && real[w.kind] !== l[w.kind];
          const holds = l.id === theirLine(s)?.id && guarded(s, { do: 'count', atom: l[w.kind], word: l[w.kind], on: false });
          const off_ = w.kind !== 'why' && l[w.kind] !== '' && !countsAs(draft, l[w.kind]).includes(l[w.kind]) && !isCoined(l[w.kind]);
          const el = h('button', {
            class: ['word', off_ && 'turned', holds && 'held', about && (slip ? 'slips' : 'fits'), open && 'open', other && 'other'].filter(Boolean).join(' '), 'data-key': `w-${l.id}-${w.kind}`, 'aria-pressed': String(open),
            'aria-label': `${w.text}${means > 1 ? `, which means ${means} things` : ''}${off_ ? ', and not that' : ''}${holds ? ', with somebody’s finger on it' : ''}${slip ? '. They got past this word' : ''}`, onclick: () => pick(open ? rests(s) : { at: 'word', law: l.id, kind: w.kind }),
          }, w.text, means > 1 && h('sup', { 'aria-hidden': 'true' }, String(means)));
          el.style.setProperty('--n', String(n));
          return h('span', {}, ' ', el, w.after ?? '', line[n + 1]?.kind === 'why' && ',');
        });
        const last = words.at(-1)!;
        const more = real && (s.how === 'names' || s.how === 'turns' || (s.can.when && !l.when) || (s.can.why && !l.why) || s.room > 1);
        return h('li', { class: [l.by === 'them' ? 'theirs' : l.must ? 'must' : '', !real && 'other', off && 'rests', upside && 'upside', l.id === staked && 'staked'].filter(Boolean).join(' ') || undefined }, ...words.slice(0, -1), h('span', { class: 'whole' }, last, '.',
          s.how === 'names' && h('span', { class: 'beside' }, ` ${midway(`about ${(l.names ?? []).join(', ') || 'nobody'}`)}`), off && h('span', { class: 'beside' }, ' day off'), l === theirLine(s) && h('span', { class: 'beside' }, ` ${s.sides.open![other(s.sides.open!.mine as Which)].who}’s`),
          more && h('button', { class: `more${chosen.at === 'more' && chosen.law === l.id ? ' open' : ''}`, 'data-key': `m-${l.id}`, 'aria-label': `More about this line: ${sayLaw(l)}`, onclick: () => pick({ at: 'more', law: l.id }) }, '…')));
      }), ...(s.room > 1 && free(s) > 0 && !s.kept && draft === s ? [h('li', { class: 'blank' }, free(s) === 1 ? 'room for one more' : 'room for more')] : []), ...(hasCustoms(s) && !s.last.still ? [h('li', { class: 'blank' }, h('button', { class: 'passing', 'data-key': 'customs', 'aria-pressed': String(chosen.at === 'customs'), onclick: () => pick({ at: 'customs' }) }, s.customs.length === 0 ? 'Room for what nobody minds' : `Nobody minds ${list(s.customs.map((c) => sayAtom(c.act)))}.`))] : []));
      board.classList.toggle('washed', s.end === 6 || s.last.still);
      old.hidden = s.end < 7;
      old.disabled = s.end < 9 || s.last.still;
      old.textContent = s.end >= 7 ? 'ᚼ ᛅ ᛬ ᛋ ᛁ ᛏ ᛬ ᚦ ᛅ ᛚ ᛬ ᚢ ᛁ ᚾ ᛏ ᛅ' : '';
      board.dataset.n = String(draft.laws.length);
      unroll.textContent = draft.laws.length === 1 ? 'The board: one line' : `The board: ${draft.laws.length} lines`;
      slate.classList.toggle('many', draft.laws.length > 3);
      // On a phone lines that take two rows each stand closer, so that all of them are in sight.
      slate.classList.remove('tight');
      slate.classList.toggle('tight', lines.offsetHeight > TALL);
      // What it is about is in sight: the word, or a line that is not yours and was not there before.
      const fresh = (s.unread || s.theirs !== theirs) && lawOf(s, s.theirs) ? lines.querySelector('.theirs') : undefined;
      theirs = s.theirs;
      spoken = (lines.querySelector('.open') ?? fresh ?? lines.querySelector('.slips, .fits, .other, .staked'))?.closest('li');
      spoken?.scrollIntoView({ block: 'nearest' });
      overBoard.look();
    }

    const worst = (s: Statute) => Math.max(0, retold(s).findIndex(bad));
    /** What is before whoever has picked nothing: the one whose side they are on, two who have only just begun, or whoever went without. */
    const rests = (s: Statute): Chosen => {
      const q = s.sides.open;
      return waits(s) === 'petition' ? { at: 'petition' } : s.sides.done && !s.last.fest && !s.last.still ? { at: 'over' } : s.dares.done && !s.last.fest && !s.last.still ? { at: 'dare' } : q && !s.last.fest && !s.last.still && !(s.end > 0 && s.end < 7) ? { at: 'side', x: q.mine || 'a' } : s.dares.open && !s.last.fest && !s.last.still ? { at: 'dare' } : { at: 'who', i: worst(s) };
    };
    const SELF = (p: Person) => WANTS[p.want]!.self;

    function drawFolk(s: Statute) {
      const draft = drafted(s);
      const all = retold(s, draft);
      const plain = draft && retold(s);
      const you = invited(s, host.life().ennui);
      const note = s.answered && !s.petition ? (s.answered.how === 'refused' ? 'refused' : 'granted') : '';
      const turn = chosen.at === 'head' || tempts(s);
      const late = undecided(s) && !s.last.fest;
      const told_ = coins(s).length > 0;
      folk.dataset.n = String(Number(told_) + all.length + (s.petition ? 1 : 0) + Number(you !== '') + Number(note !== '') + Number(turn) + Number(late));
      folk.replaceChildren(...all.map((o, i) => {
        const p = s.last.cast[i]!;
        const seen = i < told;
        const on = chosen.at === 'who' && chosen.i === i;
        const end = s.last.still ? 'still' : seen ? o.end : 'yet';
        const text = end === 'yet' ? '' : end === 'still' ? 'looks' : o.end === 'wrong' || o.end === 'fine' ? sayShort(o.way, p.want, all.length > 4) : SHORT[o.end];
        const el = h('button', {
          class: `one ${end}${on ? ' chosen' : ''}${moved.has(i) || (plain && plain[i]!.end !== o.end) ? ' moved' : ''}`, 'data-key': `p-${i}`, 'aria-pressed': String(on),
          'aria-label': seen && !s.last.still ? `${sayWay(p, o.way)}. ${cap({ wrong: `somebody is the worse for it`, without: 'the law stops them, and there was no harm in it', stuck: 'they have to, and they may not', turnips: o.law === undefined ? `${why(s, p, o)?.say ?? 'nobody does that here any more'}. Turnips` : 'the law stops them. Turnips', fine: 'nobody minds', back: 'and makes up for it' }[o.end])}.` : p.name,
          onclick: () => pick({ at: 'who', i }),
        }, h('span', { class: 'pic' }, person(i, SELF(p), end === 'wrong' ? 'up' : end === 'fine' || end === 'back' ? 'out' : 'down', end === 'wrong' || end === 'fine' || end === 'back' ? keyOf(o.way.who) : undefined), end !== 'yet' && end !== 'still' && thing(o.end === 'turnips' ? 'turnip' : keyOf(o.way.thing))),
        h('b', {}, p.name), h('small', {}, text));
        return el;
      }), s.petition ? h('button', { class: `one note${chosen.at === 'petition' ? ' chosen' : ''}`, 'data-key': 'petition', 'aria-pressed': String(chosen.at === 'petition'), onclick: () => pick({ at: 'petition' }) },
        h('span', { class: 'pic' }, thing('letter')), h('b', {}, 'A petition'), h('small', {}, `from ${s.petition.by}`)) : '',
      note === '' ? '' : h('button', { class: `one note${chosen.at === 'answered' ? ' chosen' : ''}`, 'data-key': 'answered', 'aria-pressed': String(chosen.at === 'answered'), 'aria-label': `A petition that ${s.answered!.habit === 0 ? 'you have' : 'a habit has'} ${note}`, onclick: () => pick({ at: 'answered' }) },
        h('span', { class: 'pic' }, thing('letter')), h('b', {}, note === 'refused' ? 'Refused' : 'Granted'), h('small', {}, s.answered!.habit === 0 ? 'by you' : 'by a habit')),
      !late ? '' : h('button', { class: `one note upside${chosen.at === 'stay' ? ' chosen' : ''}`, 'data-key': 'stay', 'aria-pressed': String(chosen.at === 'stay'), 'aria-label': 'One thing of the day on its head can stay', onclick: () => pick({ at: 'stay' }) },
        h('span', { class: 'pic' }, person(5, undefined, 'out')), h('b', {}, 'One thing'), h('small', {}, 'can stay')),
      !turn ? '' : h('button', { class: `one note upside${chosen.at === 'head' ? ' chosen' : ''}`, 'data-key': 'head', 'data-want': 'head', 'aria-pressed': String(chosen.at === 'head'), 'aria-label': 'Stand a line on its head, for a day', onclick: () => pick({ at: 'head' }) },
        h('span', { class: 'pic' }, person(5, undefined, 'out')), h('b', {}, 'Stand a line'), h('small', {}, 'on its head')),
      !told_ ? '' : h('button', { class: `one note upside${chosen.at === 'coins' ? ' chosen' : ''}`, 'data-key': 'coins', 'data-want': 'word', 'aria-pressed': String(chosen.at === 'coins'), 'aria-label': 'Ask for a word of their own, for the board', onclick: () => pick({ at: 'coins' }) },
        h('span', { class: 'pic' }, thing('letter')), h('b', {}, 'Ask for a word'), h('small', {}, 'of their own')),
      you === '' ? '' : h('button', { class: `one note you${chosen.at === 'day' ? ' chosen' : ''}`, 'data-key': 'day', 'data-want': 'day', 'aria-pressed': String(chosen.at === 'day'), 'aria-label': `You, by your own laws, ${you}`, onclick: () => pick({ at: 'day' }) },
        h('span', { class: 'pic' }, person(6, undefined, 'out')), h('b', {}, 'You'), h('small', {}, you)));
      const n = all.filter((o, i) => i < told && bad(o)).length;
      const fed = all.filter((o, i) => i < told && o.end === 'turnips').length;
      when.textContent = s.day === 0 ? 'It is the first evening. Nobody has read it yet.' : s.last.still ? 'No law, and nothing has happened.' : s.end === 6 ? 'Nobody is thinking about yesterday any more.'
        : waits(s) === 'petition' && chosen.at !== 'petition' && told >= all.length ? 'No morning before you have read the petition.' : s.last.fest ? 'A line stands on its head, and everybody has to:' : s.head.next > 0 ? 'Tomorrow a line stands on its head.' : told < all.length ? 'What they did about it:' : draft ? 'Yesterday, if it were granted:' : `${s.sides.open?.mine ? '' : `${s.asis ? 'Yesterday' : 'Yesterday, by this board'}: `}${n === 0 ? `all well${fed > 0 ? `, and ${NUM[fed]} had turnips` : ''}` : n === 1 ? 'one matter for the law' : `${n} matters for the law`}.${told < all.length || draft ? '' : rival(s)}`;
      when.classList.toggle('good', n === 0 && told >= all.length && s.day > 0);
    }

    const quip = (o: Outcome, p: Person): string => {
      const atom = o.misses.map((k) => o.way[k]).find((a) => FOUND[a]);
      const what = THINGS[keyOf(o.way.thing)]!.a.replace(/^an? /, '');
      return atom ? midway(FOUND[atom]!({ who: p.name, of: p.of, x: `${p.of}’s ${what}` })) : '';
    };

    /** What a hand can do about a way round: a word that it is to count as, another word, or a line of its own. */
    function closing(s: Statute, o: Outcome, i: number): (Node | string | false | undefined)[] {
      const slip = slipOf(s, o);
      const line = !slip || o.misses.length > 1 ? s.laws.filter((l) => !l.must && l.by === 'you') : [];
      const own = () => {
        const { who, act: deed, thing } = o.way;
        const e: Edit = { do: 'law', law: { must: false, who, act: deed, thing, when: '', why: '' } };
        const el = act('forbid', s.end === 5 ? 'Ask for a line of its own' : 'Give it a line of its own', () => does('forbid', { what: `p${i}`, over: 'room' }), allowed(s, e));
        boards.set(el, with_(s, e));
        return el;
      };
      return [
        slip && s.counts && offer(s, { do: 'count', atom: slip.atom, word: slip.word, on: slip.kind !== 'why' }, sayCount(slip.atom, slip.word, slip.kind !== 'why'), s.can.why ? '' : 'main'),
        slip && slip.kind !== 'why' && o.misses.length === 1 && offer(s, { do: 'word', law: slip.law.id, kind: slip.kind, to: slip.atom }, `Write “${slip.kind === 'act' ? sayAct(slip.atom, slip.law.thing) : sayWord(slip.atom)}” instead`),
        s.counts && s.room > 1 && free(s) > 0 && own(),
        ...(s.counts ? line.map((l) => ({ l, edits: under(s, l, o.way).filter((e) => valid(s, e)) })).filter(({ edits }) => edits.length > 1 && edits.length < 4)
          .map((x) => { const board = x.edits.reduce<Board>((b, e) => edited(b, e, 0, s.day), boardOf(s)); return { ...x, board, n: retold(s, board).filter(bad).length }; }).sort((a, b) => a.n - b.n).slice(0, 3).map(({ l, edits, board }) => {
          const el = act(`under-${l.id}`, `${s.end === 5 ? 'Ask: ' : ''}${edits.map((e) => (e.do === 'count' ? sayCount(e.atom, e.word, e.on) : '')).join('. ')}.`, () => edits.forEach((e) => { if (now().end !== 6) doEdit(e); }), edits.every((e) => allowed(s, e)));
          boards.set(el, board);
          return el;
        }) : []),
      ];
    }

    /** What has stayed in the street because of somebody. */
    const since = (s: Statute, name: string): string => Object.entries(s.sides.ends).flatMap(([key, e]) => (['a', 'b'] as const).filter((x) => e[x] === name && (e.how === x || e.how === 'both')).map((x) => ` It is because of ${name} that ${STAYS[`${key}.${x}`]!.say}.`)).join('');
    const nothing = () => h('button', { 'data-key': 'custom-none', onclick: () => does('custom', { what: 'none' }) }, 'Let nothing of it stay');
    /** What is minded again if one thing more is not. */
    const givesWay = (s: Statute): string => (s.customs.length >= roomFor(s) ? ` There is room for ${NUM[roomFor(s)]!} customs, so ${sayAtom(s.customs[0]!.act)} would be minded again.` : '');
    /** What of a day on its head can still stay, for whoever has not said so on that day. */
    function aboutStay(s: Statute): (Node | string)[] {
      return [h('p', { class: 'did asks' }, 'One thing of the day on its head can stay for good.'),
        h('div', { class: 'acts' }, ...done(s).map((act) => { const n = helped(s, act).length; return h('button', { 'data-key': `custom-${act}`, onclick: () => does('custom', { what: act }) }, cap(sayAtom(act)), h('small', {}, n > 0 ? ` would help ${NUM[n]}` : ' would help nobody')); }), nothing()),
        h('p', { class: 'dim' }, `Nobody minds it any more then, and no line speaks of it.${midway(givesWay(s))}`)];
    }

    /** Somebody who owes you a favour could see to them. */
    const seen = (s: Statute, i: number): HTMLElement | undefined => {
      const [who, p] = [seesTo(s, i), s.last.cast[i]];
      return !who || !p ? undefined : h('button', { 'data-key': `see-${i}`, onclick: () => { does('see', { whom: `p${i}` }); pick({ at: 'who', i }); } }, midway(`Have ${who} see to ${p.name}`), h('small', {}, midway(`It is a favour that ${who} owes you. For five days ${p.name} is not in the street then. ${WANTS[p.want]!.self ? 'After that it all begins again.' : `After that ${p.name} means no harm, and ${who} has listened to all of it.`}`)));
    };
    /** What somebody did, and what there is to be done about it: with the words, and by whoever owes you something. */
    function aboutWho(s: Statute, i: number): (Node | string)[] {
      const all = whatDid(s, i);
      const button = i < told && !s.last.still && !!s.last.cast[i] && bad(retold(s)[i]!) && seen(s, i);
      if (!button) return all;
      const acts = all.find((x): x is HTMLElement => x instanceof HTMLElement && x.className === 'acts');
      if (acts) acts.append(button);
      else all.splice(1, 0, h('div', { class: 'acts' }, button));
      return all;
    }
    function whatDid(s: Statute, i: number): (Node | string)[] {
      const p = s.last.cast[i];
      if (!p || s.day === 0) return [h('p', {}, `${s.cast[0]!.name} ${WANTS[s.cast[0]!.want]!.say}, and is reading the board.`)];
      if (i >= told) return [h('p', { class: 'dim' }, 'It is still going on.')];
      if (s.last.still) return [h('p', {}, `${p.name} ${WANTS[p.want]!.say}, as a rule. Today there is none.`)];
      const o = retold(s)[i]!;
      const law = lawOf(s, o.law);
      const wants = h('p', { class: 'dim' }, `${p.name} ${WANTS[p.want]!.say}.${since(s, p.name)}`);
      const did = (text: string, cls = '') => h('p', { class: `did ${cls}` }, text);
      const ahead = s.reader === 'here' ? next(s, i) : undefined;
      // Nobody gives away what somebody has staked something on.
      const soon = ahead && s.dares.open?.who !== p.name ? h('p', { class: 'soon' }, `“Next,” says the one by the board, “${sayWay(ahead.p, ahead.way)}.”`) : undefined;
      if (s.last.fest) {
        const act = o.way.act;
        const help = helped(s, act);
        return [did(`${sayWay(p, o.way)}.`, 'good'),
          h('div', { class: 'acts' }, ...(done(s).includes(act) ? [h('button', { 'data-key': `custom-${act}`, class: 'main', onclick: () => does('custom', { what: act }) }, `Let nobody mind ${sayAtom(act)} any more`), nothing()] : [])),
          h('p', {}, `It is the law, for one day, and nobody is the worse for it.${s.last.chosen ? ` Of all that was done nobody minds ${sayAtom(s.last.chosen)} any more.` : done(s).length > 0 ? ' One thing that somebody has done can stay for good. It will not be morning until you have said which, or that nothing does.' : ''}`),
          s.last.chosen ? wants : h('p', { class: 'dim' }, midway(`${help.length > 0 ? `${list(help)} could get what they are after like that.` : 'None of those who are here is after anything that one gets like that.'}${givesWay(s)}`))];
      }
      const buttons = (...all: (Node | string | false | undefined)[]) => h('div', { class: 'acts' }, ...all.filter((x) => !!x));
      const strike = (l: Law | undefined, say = 'Strike the line out') => l && s.room > 1 && l.by === 'you' && offer(s, { do: 'strike', law: l.id }, say);
      switch (o.end) {
        case 'wrong': {
          if (o.made && law) return [did(`${sayWay(p, o.way)}. It is the law.`, 'bad'), wants, buttons(strike(law, `Strike out “${sayLaw(law)}”`))];
          const asks = lawOf(s, o.by);
          if (o.less && asks && o.duty) return [did(`${sayWay(p, o.way)}, and makes up for ${sayAtom(o.duty.thing)}.`, 'bad'), h('p', {}, `That is what the board asks for: ${sayWord(asks.thing)}, which can be a number of things by now.`),
            buttons(offer(s, { do: 'count', atom: o.duty.thing, word: asks.thing, on: false }, `${sayCount(o.duty.thing, asks.thing, false)}`))];
          if (s.last.dark && o.way.when === 'when:night' && !o.made) return [did(`${sayWay(p, o.way)}.`, 'bad'), h('p', {}, 'Your candle was out, and after dark nobody could read the board. No word can help that.'), wants];
          if (law && o.misses.length === 0) return s.how === 'names' ? [
            did(`${sayWay(p, o.way)}.`, 'bad'), h('p', {}, `“${sayLaw(law)}.” ${law.names?.length ? midway(`That is about ${law.names.join(' and ')}.`) : 'It does not say about whom.'}`),
            buttons(besides(named(s, p.name, law), act('name', (law.names ?? []).length >= NAMES ? `Write ${p.name} there, and take ${law.names![0]} off` : `Write ${p.name} beside it`, () => does('name', { who: `p${i}`, line: `L${law.id}` })))), wants,
          ] : [did(`${sayWay(p, o.way)}.`, 'bad'), h('p', {}, `“${sayLaw(law)}.” It had its day off. ${p.name} had been looking forward to that.`), nextOff(s), wants];
          const quiet = quip(o, p);
          const slip = slipOf(s, o);
          return [
            did(`${sayWay(p, o.way)}.`, 'bad'), h('p', { class: 'quip' }, quiet || (slip ? '' : 'No line on the board says anything about that.')),
            buttons(
              ...closing(s, o, i),
            ), wants,
          ];
        }
        case 'without': {
          const pass = passFor(s, o);
          const loose = looseOf(s, o);
          const near = loose && nearly(s, loose.word, loose.atom);
          const why = law?.why && o.way.why !== 'why:none' ? law.why : '';
          return [
            did(midway(WANTS[p.want]!.without.replaceAll('X', p.name)), 'stop'),
            buttons(
              pass?.do === 'word' && offer(s, pass, pass.kind === 'why' ? cap(sayWord(pass.to)) + (why ? ' instead' : '') : `Only ${sayWord(pass.to)}`, s.can.must ? '' : 'main'),
              why && s.words.includes(o.way.why) && offer(s, { do: 'count', atom: o.way.why, word: why, on: true }, sayCount(o.way.why, why, true)),
              loose && offer(s, { do: 'count', atom: loose.atom, word: loose.word, on: false }, `${sayCount(loose.atom, loose.word, false)}${near ? '' : ' after all'}`),
              s.how === 'names' && besides(named(s, p.name), act('unname', `Take ${p.name} off the board`, () => does('unname', { who: `p${i}` }))),
              strike(law),
            ), (s.can.why || s.can.when || loose ? wants : h('p', { class: 'dim' }, 'There is no word on the board that would let them pass. Not yet.')),
          ];
        }
        case 'stuck': {
          const other = lawOf(s, o.against);
          return [did(`${p.name} has to, and may not.`, 'stop'), h('p', {}, other && other !== law ? 'One line makes them, and another keeps them from it.' : 'Nobody here can do what that line asks for.'),
            buttons(...[law, other !== law ? other : undefined].map((l) => l && strike(l, `Strike out “${sayLaw(l)}”`)))];
        }
        case 'turnips': {
          const reason = why(s, p, o);
          return [did(`${sayWay(p, o.way)}, or would have. ${law ? 'It is forbidden' : reason?.say ?? 'Nobody does that here any more'}.`), reason ? h('p', { class: 'dim' }, midway(`It is like that because of ${reason.who}, and no line can change it.`)) : nextOff(s), h('p', {}, s.how === 'turns' && law ? `${p.name} is having turnips, and counting the days.` : law?.names?.includes(p.name) ? `${p.name} is having turnips, upright, like somebody who is being looked at.` : `${p.name} is having turnips, and thinking.`), soon ?? (reason?.who === p.name ? h('p', { class: 'dim' }, `${p.name} ${WANTS[p.want]!.say}.`) : wants)];
        }
        case 'back': return [did(`${sayWay(p, o.way)}, and makes up for it, as the board says.`, 'good'), wants];
        case 'fine': return [did(`${sayWay(p, o.way)}.`, 'good'), h('p', {}, s.customs.some((c) => c.act === o.way.act) ? `Nobody minds ${sayAtom(o.way.act)} any more. It has been like that since a day on its head.` : o.duty ? `Before that, ${p.name} has seen to what everybody has to do.` : WANTS[p.want]!.nice ? 'Nobody minds. It is worth keeping it that way.' : 'It turns out that one can simply do it like that.'), soon ?? wants];
      }
    }

    /** Whose turn it is to have a day off next, and who else could. */
    function nextOff(s: Statute, only?: Law): Node | string {
      if (s.how !== 'turns' || s.laws.length === 0) return '';
      if (!offers(s)) return h('p', { class: 'dim' }, 'Tomorrow no line has its day off.');
      const all = rested(s);
      const next = all.find((l) => l.id === s.off) ?? all[0]!;
      const list = only ? all.filter((l) => l === only) : all;
      if (only && list.length === 0) return h('p', { class: 'dim' }, only.id === s.last.off ? 'It has its day off today.' : 'It has had its day off, and waits for the others to have theirs.');
      return h('div', { class: 'instead offs' }, h('span', { class: 'dim' }, 'Tomorrow it is the day off of'), ...list.map((l) => h('button', { 'data-key': `off-${l.id}`, 'aria-pressed': String(l === next), onclick: () => { if (l !== next || s.off === 0) does('dayoff', { line: `L${l.id}` }); } }, `“${sayLaw({ ...l, when: '', why: '' })}”`)));
    }

    /** Why a hand cannot do what it is about to do: the law is read to whoever is touched, and now that is you. */
    function barredNote(s: Statute): HTMLElement | undefined {
      if (s.end < 2 || s.end > 5) return undefined;
      const law = lawOf(s, s.theirs);
      if (!law) return undefined;
      if (s.end === 5) return h('p', { class: 'theirs' }, 'Whatever you do is wiping out, and everybody who could do it is somebody. Unless they have asked. Any word on the board can be asked about.');
      if (!barred(s, 'wipe')) {
        return s.end === 2 ? h('p', { class: 'theirs' }, '“Nobody wipes out a word.” You are not on the list of who counts as somebody.')
          : h('p', { class: 'theirs' }, `The chalk is with ${WHO[keyOf(s.chalk)]!.a}, who is not somebody. Whatever you touch now, it was them.`);
      }
      const can = holders(s);
      if (!barred(s, 'add')) return h('p', { class: 'theirs' }, `“${sayLaw(law)}.” It would be you, and you are somebody. It would be a word. But to say what counts as what is not wiping out. It is adding.`);
      if (s.end < 4) return undefined;
      return h('div', { class: 'theirs' }, h('p', {}, can.length > 0 ? 'Whatever you do to the board is wiping out, and you are somebody. Somebody else would have to hold the chalk, who is not.'
        : 'Whatever you do is wiping out, and everything that can hold a piece of chalk is somebody. You have seen to that yourself, over the years.'),
      ...can.map((w) => act(`lend-${w}`, `Give the chalk to ${WHO[keyOf(w)]!.a}`, () => does('lend', { who: w }))));
    }

    const hands = (law: Law): Node | string => host.habits(`L${law.id}`, `“${sayLaw(law)}”`) ?? '';

    function aboutWord(s: Statute, law: Law, kind: Kind): (Node | string)[] {
      const word = law[kind];
      const means = countsAs(s, word);
      const all = known(s, kind);
      const passing = kind === 'why' ? means : [];
      const lately = new Set(retold(s).map((o) => o.way[kind]));
      const rank = (a: string) => (means.includes(a) ? 0 : lately.has(a) ? 1 : 2);
      // What counts comes first, then what somebody did yesterday.
      const atoms = [...new Set([word, ...(isCoined(word) || passing.length > 0 ? means : []), ...all, ...s.amends.filter((a) => a.word === word).map((a) => a.atom)])].filter((a) => !isCoined(a)).sort((a, b) => rank(a) - rank(b));
      const others = [...all.filter((a) => a !== word && (kind !== 'why' || EXCEPT.includes(a)))].sort((a, b) => Number(isCoined(b)) - Number(isCoined(a)));
      const text = kind === 'act' ? sayAct(word, law.thing) : sayWord(word);
      const edit = (to: string): Edit => ({ do: 'word', law: law.id, kind, to });
      const other = chosen.at === 'word' && !!chosen.other;
      const tab = (to: boolean, say: string) => h('button', { 'data-key': `tab-${to}`, 'aria-pressed': String(other === to), onclick: () => pick({ at: 'word', law: law.id, kind, other: to }) }, say);
      const more = kind === 'why' || kind === 'when' || others.length > 0;
      const tabs = s.counts && h('div', { class: 'tabs2' }, tab(false, 'what it means'), more && !guarded(s, { do: 'strike', law: law.id }) && tab(true, 'another word'));
      if (s.counts && !other) return [tabs || '', guarded(s, { do: 'count', atom: word, word, on: false }) ? h('p', { class: 'theirs' }, `Somebody else has a finger on “${text}”, and nobody can say that it is not that.`) : '',
        h('p', { class: 'dim' }, kind === 'who' ? 'Who counts as somebody: ' : `What counts as ${kind === 'why' ? sayAtom(word) : `“${text}”`}: `, hands(law)),
        h('div', { class: 'means' }, ...atoms.map((a) => {
          const on = means.includes(a);
          // What is as good as the same can only be said not to be.
          const near = !on && nearly(s, word, a);
          const e: Edit = { do: 'count', atom: a, word, on: !on && !near };
          const el = h('button', { 'data-key': `c-${a}`, 'aria-pressed': near ? 'mixed' : String(on), class: !on && lately.has(a) ? 'lately' : undefined, disabled: !valid(s, e) || !allowed(s, e), onclick: () => doEdit(e) }, h('i', { 'aria-hidden': 'true' }, on ? '✓' : near ? '≈' : s.how === 'meant' ? '✗' : '+'), sayAtom(a)); if (valid(s, e)) boards.set(el, with_(s, e)); return el;
        }))];
      return [tabs || '',
        h('p', { class: 'dim' }, s.end === 5 ? 'Ask for another word: ' : 'Write something else instead: ', hands(law)),
        h('div', { class: 'instead' },
          ...others.map((a) => offer(s, edit(a), kind === 'act' ? sayAct(a, law.thing) : sayWord(a))),
          kind === 'who' && offer(s, edit('all:who:grown'), 'Everybody'), law.must && kind === 'who' && offer(s, edit('who:grown'), 'Nobody'),
          (kind === 'why' || kind === 'when') && offer(s, edit(''), kind === 'why' ? 'no exception' : 'at any time'),
          others.length === 0 && h('span', { class: 'dim' }, 'There is no other word yet. They will think of some.')),
      ];
    }

    /** Whom a line kept from something yesterday. */
    function stops(s: Statute, law: Law): string {
      const names = retold(s).flatMap((o, i) => (o.law === law.id && o.end !== 'wrong' && o.end !== 'fine' ? [s.last.cast[i]!.name] : []));
      return names.length === 0 ? 'Yesterday it was in nobody’s way.' : midway(`Yesterday it was in the way of ${names.join(' and ')}.`);
    }

    function aboutLine(s: Statute, law: Law): (Node | string)[] {
      const add = (kind: Kind) => (law[kind] || !(kind === 'why' ? s.can.why : s.can.when) ? '' : h('div', { class: 'instead' },
        ...known(s, kind).filter((a) => kind !== 'why' || EXCEPT.includes(a)).map((a) => offer(s, { do: 'word', law: law.id, kind, to: a }, sayWord(a)))));
      // What was said when they wrote it can be read again here, before anything that can be done about it.
      const said = law.id === s.theirs && [1, 2, 5].includes(s.end) ? tales[`hand${s.end}`]?.say[0]!({ law: sayLaw(law) }) : undefined;
      const q = s.sides.open;
      if (q?.mine && law === theirLine(s)) {
        const it = between(s, q.mine);
        return [h('p', { class: 'theirs' }, `“${sayLaw(law)}.” ${q[other(q.mine)].who} has written that, so that ${q[q.mine].who} does not get what ${q[q.mine].who} waits for.`), ...(it ? aboutWall(s, q.mine, it) : [])];
      }
      return [
        said ? h('p', { class: 'theirs' }, said) : h('p', { class: 'did' }, `${sayLaw(law)}.`), nextOff(s, law),
        s.how === 'names' && h('div', { class: 'means' }, ...s.last.cast.map((p, i) => { const on = !!law.names?.includes(p.name); const el = h('button', { 'data-key': `n-${i}`, 'aria-pressed': String(on), onclick: () => (on ? does('unname', { who: `p${i}` }) : does('name', { who: `p${i}`, line: `L${law.id}` })) }, h('i', { 'aria-hidden': 'true' }, on ? '✓' : '+'), p.name); boards.set(el, named(s, p.name, on ? undefined : law)); return el; })), add('when'), add('why'),
        h('div', { class: 'acts' }, s.room > 1 && offer(s, { do: 'strike', law: law.id }, 'Strike it out'), heads(s).includes(law) && h('button', { 'data-key': 'to-head', onclick: () => pick({ at: 'head', law: law.id }) }, 'Stand it on its head for a day …')),
        !said && h('p', { class: 'dim' }, law.by === 'them' ? 'It is not your writing.' : s.day - law.used > 3 ? 'It has not kept anybody from anything for days.' : stops(s, law), ' ', hands(law)),
      ].filter((x) => x !== false);
    }

    /** What a day on which a line stands on its head takes of it, all of it, before it is paid for. */
    function upend(s: Statute, law: Law): HTMLElement {
      const [n, ennui] = [price(s, law), host.life().ennui];
      const lost = loses(s, law).filter((x) => x.lose > 0).map(({ word, of, lose }) => `${lose} of the ${of} things that “${kindOf(word) === 'act' ? sayAct(word, law.thing) : sayWord(word)}” means`);
      return h('button', { 'data-key': `upend-${law.id}`, 'aria-disabled': String(ennui < n), onclick: () => { if (performance.now() - opened < ON_ITS_WAY) return; if (ennui < n) return host.hinder(`It takes ${n} ennui to stand that line on its head, and there is less than that.`); host.deed('upend', { line: `L${law.id}` }); if (host.life().ennui >= ennui) return; [chosen, held] = [{ at: 'who', i: 0 }, 0]; update(host.life()); } },
        `“${sayLaw({ ...law, when: '', why: '' })}”, tomorrow`, h('small', {}, `It takes ${lost.length > 0 ? list([`${n} ennui`, ...lost]) : `${n} ennui, and nothing of its words`}.`));
    }
    function aboutHead(s: Statute, only?: number): (Node | string)[] {
      const all = heads(s).filter((l) => only === undefined || l.id === only);
      return [h('p', {}, 'For one day everybody has to do what a line forbids, in every sense of its words. One thing that is done may stay for good. The rest its words do not mean any more after that:'),
        h('div', { class: 'acts costly' }, ...all.map((l) => upend(s, l))),
        h('p', { class: 'dim' }, 'It takes more, the more a line has come to mean. It takes half as much again each time, until they have forgotten the last one, and less for every day with turnips. Nothing comes of saying nothing.')];
    }
    function aboutCustoms(s: Statute): (Node | string)[] {
      const left = roomFor(s) - s.customs.length;
      if (s.customs.length === 0) return [h('p', { class: 'did' }, `There is room for ${NUM[left]} things that nobody minds.`), ...comesBy(s)];
      return [h('p', { class: 'did' }, `Nobody minds ${list(s.customs.map((c) => sayAtom(c.act)))}.`), h('p', {}, 'No line speaks of it, whatever its words mean, and nobody is the worse for it. What nobody does for long enough is minded again by itself.'),
        h('div', { class: 'acts' }, ...s.customs.map((c) => h('button', { 'data-key': `mind-${c.act}`, onclick: () => does('object', { what: c.act }) }, `Mind ${sayAtom(c.act)} again`))), ...(left > 0 ? [h('p', {}, `There is room for ${left === 1 ? 'one thing' : `${NUM[left]} things`} more.`), ...comesBy(s)] : [])];
    }
    /** Whether there is anything to say about what nobody minds, or room that somebody has got for it. */
    const hasCustoms = (s: Statute) => s.customs.length > 0 || s.street.includes('board.b');
    /** Where a thing that nobody minds comes from. */
    const comesBy = (s: Statute): HTMLElement[] => [h('p', { class: 'dim' }, `Such a thing comes of a day on which a line stands on its head: one thing that is done then can stay for good.${s.head.open ? '' : ' Nobody has thought of such a day yet.'}`),
      ...(heads(s).length > 0 ? [h('div', { class: 'acts' }, h('button', { 'data-key': 'to-head', onclick: () => pick({ at: 'head' }) }, 'Stand a line on its head for a day …'))] : [])];
    /** What has just stayed in the street, and what that is good for. */
    const aboutOver = (s: Statute, { key: quarrel, how, a, b, kept, by }: Over): HTMLElement[] => {
      const all = (how === 'both' ? ['a', 'b'] : [how]).map((x) => `${quarrel}.${x}`);
      const [w, o] = how === 'b' ? [b, a] : [a, b];
      return [h('p', { class: `did ended ${how === 'both' ? 'good' : `who-${how}`}` }, how === 'both' ? `${a} and ${b} both have it.` : kept ? `${w} keeps it.` : `${w} has it.`),
        h('p', { class: 'since' }, `${kept ? 'And so' : 'From now on'} ${all.map((key) => STAYS[key]!.say).join(', and ')}.`), ...(by ? [h('p', {}, `${by} has sat between them in your place.`)] : how === 'both' ? [] : [h('p', {}, `${o} has gone home, and can ask to have it back one day.`)]), ...whatFor(s, all)];
    };
    const whatFor = (s: Statute, all: readonly string[]): HTMLElement[] => [
      ...(all.includes('board.b') ? comesBy(s) : all.includes('board.a') ? [] : [h('p', { class: 'dim' }, 'It is so by itself from now on, whatever the board says.')]), ...coinsOf(s, all)];
    /** What nobody can read, for whoever would like to know what it is. */
    const aboutOld = (): HTMLElement[] => [h('p', { class: 'did' }, 'Nobody can read that.'), h('p', {}, 'It is not chalk, and it does not come off. It was there before there was a board, and everybody has always kept it.'), h('p', { class: 'dim' }, 'Nothing here depends on it any more.')];
    /** Whoever has just got it has something to tell, which nobody could have asked them for before. */
    const coinsOf = (s: Statute, all: readonly string[]): HTMLElement[] => {
      const some = coins(s).filter((c) => all.includes(c.key));
      return some.length === 0 ? [] : [h('p', {}, `${list(some.map((c) => c.who))} ${some.length > 1 ? 'have each' : 'has'} a word of their own for the board, and would tell it to you now.`), h('div', { class: 'acts' }, h('button', { 'data-key': 'to-coins', onclick: () => pick({ at: 'coins' }) }, 'Ask about it …'))];
    };
    /** The words that those who have got what they wanted could tell you, with all that each of them means. */
    function aboutCoins(s: Statute): (Node | string)[] {
      const n = wordPrice(s);
      const all = coins(s);
      const told = chosen.at === 'coins' ? chosen.told : undefined;
      return [...(told ? [h('p', { class: 'did good' }, `“${sayCoin(told)}” is yours. It can be written in any line now: press the word that it is to take the place of, up there, and then “another word”.`)] : []),
        ...(all.length === 0 ? [] : [h('p', {}, `Whoever has got what they wanted has a word of their own, and would tell it to you. It stands for a number of things from the first day, and it takes more ennui each time.`)]),
        h('div', { class: 'acts costly' }, ...all.map(({ key, who, atom }) => h('button', { 'data-key': `coin-${key}`, 'aria-disabled': String(host.life().ennui < n), onclick: () => { if (performance.now() - opened < ON_ITS_WAY) return; if (host.life().ennui < n) return host.hinder(`It takes ${n} ennui to be told that word, and there is less than that.`); does('coin', { whose: key }); } },
          `“${sayCoin(atom)}”`, h('small', {}, `From ${who}, for ${n} ennui. It means ${list(meansOf(atom))}.`)))),
        h('p', { class: 'dim' }, 'Such a word is yours for as long as this life lasts, for any line and for your habits.')];
    }
    /** What a hand has answered, or a habit before anybody had read it. */
    function aboutAnswered(s: Statute): (Node | string)[] {
      const { petition: { by }, what, how, habit } = s.answered!;
      const x = host.life().habits.find((y) => y.id === habit);
      return [h('p', { class: 'dim' }, `${by} asked for this, and ${habit === 0 ? 'you have' : !x || x.name === UNNAMED ? 'one of your habits has' : `your habit “${x.name}” has`} ${how} it${habit === 0 ? '' : ' before you had read it'}.`), h('p', { class: 'did asks' }, `${what}.`),
        how === 'refused' ? habit === 0 ? h('p', {}, `${by} has kept the paper.`) : h('div', { class: 'acts' }, h('button', { 'data-key': 'reopen', class: 'main', onclick: () => { host.deed('reopen', { what: 'petition' }); pick({ at: 'petition' }); } }, 'Have it back')) : h('p', {}, standing(s, s.answered!.petition.edit) !== 'so' ? 'The board has changed since then.' : s.answered!.petition.edit.do === 'strike' ? 'That line is gone from the board.' : 'It stands on the board by now, and any word there can be changed.')];
    }

    /** How far each of the two has got, on either side of how the day went. */
    function drawSides(s: Statute) {
      const q = s.sides.open;
      for (const x of ['a', 'b'] as const) {
        const on = chosen.at === 'side' && chosen.x === x;
        const dots = q ? [...Array(STEPS).keys()].map((i) => h('i', { class: i < q[x].step ? 'got' : '' })) : [];
        sides[x].replaceChildren(...(q ? [h('button', { class: `who-${x}${on ? ' chosen' : ''}${q.mine === x ? ' mine' : ''}`, 'data-key': `side-${x}`, 'data-want': 'sides', 'aria-pressed': String(on), 'aria-label': `${q[x].who} ${storyOf(q, x).wants}: ${q[x].step === 0 ? 'none' : NUM[q[x].step]} of three${q.mine === x ? ', and you are on that side' : ''}`, onclick: () => pick({ at: 'side', x }) }, h('b', {}, q[x].who), h('span', { class: 'dots' }, ...dots))] : []));
      }
      const d = s.dares.open ?? s.dares.done;
      if (d && !q) {
        const on = chosen.at === 'dare';
        // Theirs stand on the left and yours on the right, and nobody needs more than there are dots.
        const row = (x: '0' | '1') => h('span', { class: 'dots' }, ...[...Array(needs(d, x === '1')).keys()].map((i) => h('i', { class: i < marks(s, x) ? 'got' : '' })));
        const side = (x: '0' | '1', name: string, say: string, cls: string) => h('button', { class: `${cls}${on ? ' chosen' : ''}`, 'data-key': `dare-${x}`, 'aria-pressed': String(on), 'aria-label': say, onclick: () => pick({ at: 'dare' }) }, h('b', {}, name), row(x));
        sides.a.replaceChildren(side('1', d.who, `${d.who} has got past you on ${many(marks(s, '1'))} of ${many(needs(d))} mornings`, 'who-a'));
        sides.b.replaceChildren(...(!('on' in d) || d.on ? [side('0', 'You', `You have been ahead of ${d.who} on ${many(marks(s, '0'))} of ${many(NEED)} mornings`, 'who-b')] : []));
      }
      slate.classList.toggle('quarrel', !!q || !!d);
    }
    /** What one of them would do, as a thing to be named: “standing in a soup”. */
    const doing = (s: Statute, x: Which): string => {
      const [act, thing, when] = (['act', 'thing', 'when'] as const).map((k) => wishOf(s.sides.open!, x).find((a) => kindOf(a) === k));
      return act ? sayDoing({ act, thing, when }) : `something with ${sayDoing({ thing, when })}`;
    };
    /** What has come to mind before what is waited for since that began, by its words, and how often at most: what is gone of it stays on the sheet, struck out. */
    let sheets = { of: '', had: new Map<string, number>() };
    /** So many rows of it are read. */
    const ROWS = 5;
    /** Everything that comes to somebody sooner than what is waited for, as a sheet of chalk marks. The rows and columns are the words that can be said something about. */
    function sheetOf(s: Statute, x: Which, it: Between): HTMLElement | '' {
      const q = s.sides.open!;
      const of = [q.key, q.round, x, q[x].step, it.p.name].join();
      if (sheets.of !== of) sheets = { of, had: new Map() };
      const { had } = sheets;
      const now = sheet(s, it, wishOf(q, x), [...had.keys()].map((id) => id.split(' ') as [string, string]));
      const at = (act: string, col: string) => `${act} ${col}`;
      // After the first quarrel the order is what there is to read, and so each has its number.
      const shown = (all: readonly number[]) => { const at = (it.theirs ?? -1) + 1; return all.indexOf(at) >= NUMBERS ? [...all.slice(0, NUMBERS - 1), at] : all.slice(0, NUMBERS); };
      const numbered = (all: readonly number[]) => [...shown(all).map((n) => h('b', n - 1 === it.theirs ? { class: `nth who-${other(x)}` } : { class: 'nth' }, String(n))), all.length > NUMBERS && '…'];
      for (const { act, cells } of now.rows) cells.forEach(({ n }, i) => { const id = at(act, now.cols[i]!); if (n > (had.get(id) ?? 0)) had.set(id, n); });
      if (had.size === 0) return '';
      // What is struck out gives way first, and what is furthest off after that.
      const left = (r: Sheet['rows'][number]) => (r.cells.some((c) => c.goal || (it.theirs !== undefined && c.at.includes(it.theirs + 1))) ? 2 : Number(r.cells.some((c) => c.n > 0)));
      const kept = new Set(now.rows.map((r, i) => ({ r, i })).sort((a, b) => left(b.r) - left(a.r) || a.i - b.i).slice(0, ROWS).map(({ r }) => r));
      const more = now.rows.filter((r) => !kept.has(r)).reduce((n, r) => n + r.cells.reduce((k, c) => k + c.n, 0), 0);
      const name = (a: string) => (kindOf(a) === 'act' ? sayAtom(a).replace(/ on it$/, '') : sayWord(a));
      const cell = (act: string, col: string, { n, goal, at: places }: Sheet['rows'][number]['cells'][number]) => {
        const gone = Math.max(0, (had.get(at(act, col)) ?? 0) - n);
        const say = [goal && (goal === 'open' ? 'what is waited for' : 'what is waited for, with a line against it'), n > 0 && (q.asks ? `number ${shown(places).join(' and ')}${n > NUMBERS ? ' and more' : ''}` : `${many(n)} left`), n === 0 && gone > 0 && 'none left'].filter(Boolean).join(', ');
        return h('td', {}, goal && h('i', { class: `ring who-${x} ${goal}`, 'aria-hidden': 'true' }), q.asks && n > 0 ? h('span', { 'aria-hidden': 'true' }, ...numbered(places)) : n > MARKS ? h('span', { 'aria-hidden': 'true' }, String(n)) : h('span', { 'aria-hidden': 'true' }, ...[...Array(n).keys()].map(() => h('i', { class: 'chalked' })), ...[...Array(Math.min(gone, MARKS - n)).keys()].map(() => h('i', { class: 'chalked off' }))), h('span', { class: 'unseen' }, say || 'nothing'));
      };
      return h('table', { class: 'sooner' }, h('caption', { class: 'unseen' }, `What comes to ${it.p.name} first`), h('thead', {}, h('tr', {}, h('td', {}), ...now.cols.map((c) => h('th', { scope: 'col' }, name(c))))),
        h('tbody', {}, ...now.rows.filter((r) => kept.has(r)).map(({ act, cells }) => h('tr', {}, h('th', { scope: 'row' }, name(act)), ...cells.map((c, i) => cell(act, now.cols[i]!, c)))), more > 0 && h('tr', {}, h('td', { colspan: String(now.cols.length + 1) }, `and ${many(more)} more, further off`))));
    }
    /** What is right already about what they do in its place. Nobody who waits goes by what the board says that a thing is. */
    function short(s: Statute, x: Which, { o: { way }, sooner: { length: n } }: Between): string {
      const wish = wishOf(s.sides.open!, x);
      const [right, wrong] = [wish.filter((a) => way[kindOf(a)] === a), wish.filter((a) => way[kindOf(a)] !== a)];
      return `${right.length > 0 ? `${cap(sayAtom(right[0]!))} it is, but not ${wrong.map((a) => (kindOf(a) === 'when' ? sayWord(a) : sayAtom(a))).join(' or ')}` : 'That is not it'}, and ${countdown(n)}.`;
    }
    /** How many more there are of what comes sooner. */
    const countdown = (n: number): string => (n > 1 ? `${many(n - 1)} more like that ${n === 2 ? 'comes' : 'come'} sooner` : 'nothing else comes sooner any more');
    /** The words by which a line speaks of something that it does not name. */
    const counting = (s: Statute, law: Law, way: Way): string => (law.must ? [] : (['act', 'thing', 'when', 'who'] as const).filter((k) => law[k] !== '' && law[k] !== way[k]).map((k) => ` ${countsAs(s, law[k]).includes(way[k]) ? sayCount(way[k], law[k], true) : `${cap(sayAtom(way[k]))} is nearly ${sayAtom(law[k])}`}.`)).join('');
    /** Where the other one waits for the same person, how soon that one would do it for them. */
    const forOther = (s: Statute, x: Which, { theirs: at }: Between): string => (at === undefined ? '' : `${s.sides.open![other(x)].who} waits for number ${at + 1}, and takes back a word against it every evening.`);
    /** What there is between them and it. Where it is `drawn` as well, what is right about it can be seen. */
    function missingWords(s: Statute, x: Which, it: Between, drawn: boolean): string {
      const { p: { name }, laws: [law], sooner: { length: n }, way, next } = it;
      const nights = it.nights ? `It has not occurred to ${name} yet: that takes ${many(it.nights)} ${it.nights === 1 ? 'evening' : 'evenings'} with turnips.` : '';
      // The nearest way of doing it may be forbidden as well, where another one is open that is further off.
      const shut = it.shut ? ` ${drawn ? `${cap(sayDoing(it.shut.way))} is forbidden` : `Nor may ${name} do it`}: “${sayLaw(it.shut.laws[0]!)}.”${counting(s, it.shut.laws[0]!, it.shut.way)}` : '';
      const but = it.wall?.law.must ? 'But for what they all have to do: ' : '';
      switch (it.why) {
        case 'done': { const off = spoils(s, x); return `By this board ${name} would do it${off ? `, but not tomorrow: “${sayLaw(off)}” has its day off then` : ''}.`; }
        case 'law': return `${name} may not: “${sayLaw(law!)}.”${counting(s, law!, way)}`;
        case 'wall': return `Nothing would come to ${name} sooner any more. But “${sayLaw(it.wall!.law)}.”`;
        case 'nearer': return drawn && s.sides.open!.asks ? `${but}${went(it.p, it.o).slice(0, -1)}: always the lowest number that no line forbids.`
          : drawn ? `${but}${went(it.p, it.o)} ${cap(countdown(n))}. ${name} always does the nearest thing that no line forbids.${shut}` : `${sayWay(it.p, it.o.way)}. ${short(s, x, it)}${shut}`;
        case 'nights': return n > 0 ? `${name} goes without, and is thinking. ${n === 1 ? 'One thing' : `${cap(many(n))} things`} would come to ${name} before that${next > 0 ? `, the first in ${many(next)} ${next === 1 ? 'evening' : 'evenings'}` : ''}.${shut}` : `Nothing would come to ${name} sooner any more. ${nights}`;
      }
    }
const asking = (s: Statute): HTMLElement | '' => (isTold(s) ? '' : s.sides.open!.asks!.due ? h('p', { class: 'dim' }, 'They are going round with it. In the morning you will be told what would come of each.')
      : h('div', { class: 'acts' }, h('button', { 'data-key': 'ask', class: 'quiet', onclick: () => does('ask', {}) }, 'Ask what would come of each', h('small', {}, s.sides.open!.asks!.n === 0 ? 'This once somebody can tell you at once.' : 'They go round with it, and you will be told in the morning.'))));
    /** The lines that a sentence is about, the one first in which most of its words stand. */
    function linesOf(s: Statute, { moves }: Pick<Step, 'moves'>): Law[] {
      const words = new Set(moves.flatMap((m) => (m.do === 'count' ? [m.word] : [])));
      const has = (l: Law) => KINDS.filter((k) => words.has(l[k])).length;
      return s.laws.filter((l) => l !== theirLine(s) && has(l) > 0).sort((a, b) => has(b) - has(a));
    }
    /** A line, and what of all that is on the sheet has come to mean the words of it: nobody could tell otherwise what a word forbids. What follows from it is not said. */
    function meaning(s: Statute, law: Law, { sooner, way }: Between): string {
      const means = (['thing', 'when'] as const).flatMap((k) => {
        const some = law[k] === '' ? [] : [...new Set([...sooner, way].map((w) => w[k]))].filter((a) => a !== law[k] && countsAs(s, law[k]).includes(a));
        return some.length === 0 ? [] : [`${list(some.map(sayAtom))} ${some.length > 1 ? 'are' : 'is'} ${sayAtom(law[k])}`];
      });
      return `“${sayLaw(law)}.”${means.length > 0 ? ` ${cap(means.join(', and '))}.` : ''}`;
    }
    /** The line of the other one: what its words could be made to mean instead, and what it would be wiped out for. */
    function aboutWall(s: Statute, x: Which, it: Between): (Node | string)[] {
      const q = s.sides.open!;
      const [law, r, { held, no }] = [theirLine(s)!, q[other(x)].who, q.chalk!];
      const line = (say: string) => h('p', {}, h('i', { class: 'theirs' }, `“${sayLaw(law)}.” `), say);
      const off = bent(s);
      if (off && !off.vain) return [line(`That is ${r}’s, and it says so still. ${off.as ? `But “${sayCount(off.as, off.word, true)}${countsAs(s, off.word).includes(off.word) ? '' : `, and ${sayAtom(off.word)} is not`}.”` : ''} That holds for tomorrow, and in the evening ${r} sets it right.`)];
      const all = turnings(s).map((turn) => ({ turn, say: sayTurn(s, turn) })).sort((a, b) => shuffled(a.say) - shuffled(b.say));
      const { common, own } = previews(s, all.map(({ turn }) => ({ x: turn, would: without(wouldStep(s, turn), it.i) })));
      const finger = held && !law.must ? ` Just now ${r} has a finger on “${held === 'act' ? sayAct(law.act, law.thing) : sayWord(law.thing)}”.` : '';
      return [line(law.must ? `That is ${r}’s, and only ${r} strikes it out. As long as they all have to do that, nobody does anything of their own. But you say what is what. ${off ? `Just now ${sayAtom(off.as)} is ${sayAtom(off.word)}, and somebody minds that as well. ` : ''}What would nobody mind their doing it to?` : `That is ${r}’s, and only ${r} strikes it out. But you say what is what. What does it forbid instead?`),
        h('div', { class: 'acts thoughts' }, ...all.map(({ turn, say }) => {
          const come = comesOfStep(s, x, turn);
          // That what the line forbids comes in is what all of them are for.
          const head = sayComes({ ...come, lets: come.lets.filter((w) => w.act !== law.act || w.thing !== law.thing) });
          const else_ = own.get(turn);
          return h('button', { 'data-key': `turn-${turn.word}-${turn.to}`, onclick: () => does('turn', { word: turn.word, to: turn.to }) }, `${say}.`, ...(!isTold(s) ? [] : [head && h('small', {}, `${head}.`), else_ ? h('small', { class: hurt(s, turn).length > 0 ? 'worse' : undefined }, else_) : '']));
        }), deals(s) ? h('button', { 'data-key': 'deal', onclick: () => does('deal', {}) }, `Let ${r} have the next of it, for the line`, h('small', {}, `${r} wipes it out, and writes no other before ${q[x].who} has got this. ${r} has ${NUM[q[other(x)].step + 1]} of three then, and does that once.`)) : ''),
        ...(isTold(s) && common && common !== SAME ? [h('p', { class: 'dim' }, sayCommon(common))] : []), asking(s),
        h('p', { class: 'dim' }, `What you make of it holds for one day. ${r} comes by every evening, sets it right${law.must ? `, and will not hear of the same thing twice` : ', and leaves a finger on that word'}.${finger}${law.must && no.length > 0 ? ` ${cap(list(no.map(sayAtom)))} will not do any more.` : ''}`)];
    }
    /** What can be said about it, in no order that would give anything away, and who else would be the worse for it. Which of it does more than it should is for whoever reads it to say. */
    function nearing(s: Statute, x: Which, it: Between): (Node | string)[] {
      if (it.why === 'done' || (it.why === 'nights' && it.sooner.length === 0)) return bent(s) ? aboutWall(s, x, it) : [];
      const { fresh, wrong, been, out } = advice(s, x);
      const q = s.sides.open!;
      const button = (step: Step, ...small: (Node | string)[]) => h('button', { 'data-key': `n-${JSON.stringify(step.moves)}`, onclick: () => { for (const m of step.moves) { const { key, args } = deedOf(m, it.i); does(key, args); } } }, ...small);
      const again = (step: Step) => { const worse = hurt(s, step); return button(step, sayStep(s, step), h('small', {}, `As it was before.${worse.length > 0 ? ` Worse for ${list(worse)}.` : ''}`)); };
      // Whoever has been wronged opens the door to whoever comes round, and that is known before it is said.
      const free = q.put || (!q.asks && (q.help || due(q) <= 2)) ? '' : h('p', { class: 'dim' }, `${q.said === 0 ? 'The first word of a morning is free.' : 'You have said your word for this morning.'} With each ${q.said === 0 ? 'one more' : 'further one'}${extra(q) > 1 ? ` ${q[other(x)].who} is ${many(extra(q))} mornings nearer, and one` : ','} ${extra(q) > 1 ? '' : 'and '}for each of those who are the worse for it${extra(q) > 1 ? '' : `, ${q[other(x)].who} is a morning nearer`}.`);
      const wall = it.wall && walled(it) ? h('div', { class: 'acts' }, h('button', { 'data-key': 'to-wall', onclick: () => pick({ at: 'side', x, wall: true }) }, `Do something about ${q[other(x)].who}’s line …`, h('small', {}, `“${sayLaw(it.wall.law)}.” That is in the way as well.`))) : '';
      if (fresh.length > 0) {
        const { name } = it.p;
        const all = [...fresh, ...wrong].map((step) => ({ step, say: sayStep(s, step), come: comesOfStep(s, x, step) })).sort((a, b) => shuffled(a.say) - shuffled(b.say));
        // What the line means that most of them are about is said once, and under each only what is about another one.
        const about = new Map(isTold(s) ? [] : all.map(({ step }) => [step, linesOf(s, step)] as const));
        const firsts = [...about.values()].flatMap(([l]) => l ?? []);
        const most = firsts.reduce<Law | undefined>((a, b) => (firsts.filter((l) => l === b).length > Math.max(1, firsts.filter((l) => l === a).length) ? b : a), undefined);
        const where = (step: Step): string => { const [law, ...more] = about.get(step)!; return [law && law !== most && meaning(s, law, it), more.length > 0 && `${law === most ? 'It stands' : 'And'} in ${more.length === 1 ? 'another line' : `${many(more.length)} other lines`}${law === most ? ' as well' : ''}.`].filter(Boolean).join(' '); };
        const ask = q.asks ? 'What do you say?' : it.why === 'law' ? `Which of these lets in ${doing(s, x)}, and no more than that?` : `What should ${name} not think of any more${all.some(({ come }) => come.lets.length > 0) ? ', or be allowed' : q[x].step === 0 ? `, until nothing is left but ${doing(s, x)}` : ''}?`;
        // Whoever has shut out what they are waiting for can always take that back.
        const back = it.why === 'law' ? been.slice(0, 1) : [];
        // What becomes of whoever is waited for stands on the sheet.
        const { common, own } = previews(s, all.map(({ step }) => ({ x: step, would: without(wouldStep(s, step), it.i) })));
        const turned = bent(s) ? h('p', { class: 'dim' }, `What you have made of ${q[other(x)].who}’s line holds for tomorrow, and in the evening it is set right.`) : '';
        return [h('p', {}, back.length + all.length > 1 ? ask : 'There is one thing to be done about it:', isTold(s) && common && common !== SAME && h('span', { class: 'dim' }, ` ${sayCommon(common)}`)),
          most && !(it.why === 'law' && most === it.laws[0]) ? h('p', { class: 'dim about-line' }, meaning(s, most, it)) : '',
          // First what it comes to, then how that is said about the board, and then what it costs.
          h('div', { class: 'acts thoughts' }, ...back.map(again), ...all.map(({ step, say, come }) => { if (!isTold(s)) { const own = where(step); return button(step, `${say}.`, own && h('small', {}, own)); } const head = sayComes(come); const else_ = own.get(step); return button(step, head || say, head && h('small', {}, `${say}.`), else_ ? h('small', { class: hurt(s, step).length > 0 ? 'worse' : undefined }, else_) : ''); })), asking(s), wall, turned, free];
      }
      return [h('p', {}, out ? `No word would do it on this board: whatever would stop that would forbid ${doing(s, x)} as well. Without one of the lines it can be done.` : `No word would do it on this board. ${owes(s) ? 'It would take a favour.' : 'Any word on it can still be changed, and so can the side that you are on.'}`),
        h('div', { class: 'acts' }, ...(out ? [offer(s, { do: 'strike', law: out.id }, `Strike out “${sayLaw(out)}”`)] : []), ...been.map(again)), wall, free];
    }
    const morning = (n: number) => (n <= 1 ? 'tomorrow' : `in ${many(n)} mornings`);
    /** How soon the one whose side you have not taken has the next of it, for between the two names. */
    function rival(s: Statute): string {
      const q = s.sides.open;
      if (!q?.mine || q.put || (s.end > 0 && s.end < 7)) return '';
      const y = other(q.mine);
      const it = q.one ? between(s, q.mine) : undefined;
      return ` ${q[y].who}: ${q[y].step === STEPS - 1 ? 'the last one' : 'one more'} ${morning(it?.theirs === 0 && it.why === 'nearer' ? 1 : due(q))}.`;
    }
    /** What somebody is after for longer than a day, and what is between them and the next of it. */
    function aboutSide(s: Statute, x: Which): (Node | string)[] {
      const q = s.sides.open!;
      const { who, step } = q[x];
      const { wish, why } = waiting(q, x)!;
      const [{ wants }, theme] = [storyOf(q, x), themeOf(q, x)];
      const it = between(s, x);
      const n = settling(s);
      const enough = host.life().ennui >= n;
      const { put } = q;
      const mine = q.mine === x;
      const had = s.sides.ends[q.key];
      if (s.end > 0 && s.end < 7) return [h('p', { class: `did side-${x}` }, `${who} ${wants}.`), h('p', {}, 'While there is a line on the board that is not yours, the two of them wait.')];
      const { help, mine: ours } = q;
      const reason = h('p', { class: 'quip' }, `${why}${step === 0 ? ' It does not count if they have to.' : ''}`);
      const shared = q.one && it ? h('p', { class: 'dim' }, `Both of them wait for ${it.p.name}, who does one thing a day. ${q[other(x)].who} waits for somebody who ${sayWish(wishOf(q, other(x)), theme)}.`) : '';
      // Their line is read alone, whether there is anything else in the way or not.
      const wall = mine && it && help?.x !== x && theirLine(s) && (it.why === 'wall' || (chosen.at === 'side' && chosen.wall)) ? [...aboutWall(s, x, it), it.why === 'wall' || it.why === 'done' ? '' : h('div', { class: 'acts' }, h('button', { 'data-key': 'from-wall', onclick: () => pick({ at: 'side', x }) }, `What else comes to ${it.p.name} first …`))] : undefined;
      const drawn = mine && !wall && it && help?.x !== x ? sheetOf(s, x, it) : '';
      const soon = mine && it && nothingLeft(s) ? ' There is nothing left to say, so it is getting light by itself.' : '';
      const now = h('p', { class: 'now' }, it ? `${missingWords(s, x, it, drawn !== '')}${soon}` : 'Nobody knows yet who that could be.');
      // What is done as a favour comes in any case. How soon, the other one's friends do not hide.
      const y = ours && other(ours);
      const theirs = mine && q.asks && y && help?.x === y ? h('p', { class: `who-${y}` }, `${help.who} will do it for ${q[y].who} tomorrow, as a favour, and before breakfast.`) : !y || q.put || mine ? '' : h('p', { class: `who-${y}` }, help?.x === y ? `${help.who} will do it for ${q[y].who} tomorrow, as a favour.` : `${q[y].who} is going from door to door, and will have somebody who does it ${morning(due(q))}, as a favour.`);
      const friend = owes(s);
      const favour = !mine || it?.why === 'done' ? '' : help?.x === x ? h('p', {}, `${help.who} will do it tomorrow, ${help.yours ? 'because you have asked' : 'as a favour'}.`)
        : friend ? h('div', { class: 'acts' }, h('button', { 'data-key': 'favour', onclick: () => does('favour', {}) }, `Ask ${friend} to do it`, h('small', {}, `${friend} owes you a favour. You can ask for one like that once for these two.`))) : '';
      const stays = h('p', {}, `If ${who} gets there first, ${STAYS[`${q.key}.${x}`]!.say}.${brink(s) ? ' If you sit between them, both of them have what they wanted, for good.' : ''}`);
      return [
        h('p', { class: `did side-${x}` }, step === 0 && !mine ? `${who} ${wants}. First it takes ` : `${who} ${step === 0 ? '' : 'still '}waits for `, h('b', {}, `somebody who ${sayWish(wish, theme)}`), '.'),
        ...(sitting(s) ? [h('div', { class: 'acts' }, h('button', { 'data-key': 'seat', class: 'main', onclick: () => does('seat', {}) }, `Have ${sitting(s)!} sit between them`, h('small', {}, `It is the large favour that ${sitting(s)!} owes you. Both of them have what they wanted then, for good.`)))] : []),
        // What sitting between them comes to is read before it is done.
        ...(brink(s) ? [stays, h('div', { class: 'acts' }, h('button', { 'data-key': 'settle', class: 'main', 'aria-disabled': String(!enough), onclick: () => (enough ? does('settle', {}) : host.hinder(`It takes ${n} ennui to sit between them until it is light, and there is less than that.`)) }, `Sit between them until it is light (${n} ennui)`),
            put || !enough ? h('button', { 'data-key': 'promise', onclick: () => does('promise', { when: put ? 'not' : 'soon' }) }, put ? 'Do not have them wait for that' : 'Say that you will, and have them wait') : '')] : []),
        ...(mine ? [theirs, ...(wall ?? [now, it && drawn !== '' && forOther(s, x, it) ? h('p', { class: 'about-other' }, forOther(s, x, it)) : '', drawn, ...(it && help?.x !== x ? nearing(s, x, it) : [])]), shared, favour, it?.why === 'done' && spoils(s, x) ? nextOff(s) : '', reason, h('p', { class: 'dim' }, `${who} ${wants}.`), brink(s) ? '' : stays]
          : [h('div', { class: 'acts' }, h('button', { 'data-key': `mine-${x}`, class: q.mine ? '' : 'main', onclick: () => does('side', { who: x }) }, `Take ${who}’s side${q.mine ? ' instead' : ''}`)), shared, brink(s) ? '' : stays, theirs, reason, now]),
        h('p', { class: 'dim' }, mine ? 'You are on this side, so nobody is the worse for what they wait for, and it is no matter for the law.' : `${had && had.how === x ? 'It is like that now. ' : ''}Whose side you take is no secret. It can be changed.`),
      ];
    }

    /** Somebody who says that they will get past a line: whether they may, and after that what they will think of next. */
    function aboutDare(s: Statute): (Node | string)[] {
      const d = s.dares.open!;
      const law = lawOf(s, d.line);
      const { who } = d;
      if (!law) return [h('p', { class: 'did' }, `The line is gone, and ${who} is looking at the place where it was.${d.stake ? ` The ${d.stake} ennui on it are gone as well.` : ''}`)];
      const was = (k: Kind) => ({ act: 'did something else', thing: 'did it to something else', when: 'came at another hour', who: 'sent somebody, or did not come alone', why: 'had something to say for it' })[k];
      // What they are like stands there from the beginning, and is what there is to go by.
      const says = h('p', { class: 'quip' }, saysOf(who));
      const doer = s.cast.find((p) => p.name === who);
      const rule = doer && d.rule ? sayWay(doer, wayOf(d.rule)) : `${who} has been thinking`;
      const before = `${d.marks ? 'This time' : 'The last time'} ${who} ${was(d.by)}, and ${d.worked ? 'it worked' : 'it did not work'}.`;
      if (!d.on) return [h('p', { class: 'did side-a' }, `“${sayLaw(law)}.” `, h('b', {}, `${who} will be past that on ${many(NEED)} mornings of ${many(2 * NEED - 1)}.`)), says,
        h('div', { class: 'acts' }, h('button', { 'data-key': 'dare-yes', class: 'main', onclick: () => does('dare', { what: 'yes' }) }, `Let ${who} try`, h('small', {}, costs(s, who))), ...(useful(s) ? [bet(s)] : []), h('button', { 'data-key': 'dare-no', onclick: () => does('dare', { what: 'no' }) }, 'Not now')),
        h('p', {}, `${useful(s) ? `If ${who} loses, ${who} owes you a favour, and takes somebody out of the street for you, or does what somebody waits for. With ennui on it that is a large one: ${who} sits between two people in your place, but needs only ${many(needs({ stake: 1 }))} of the mornings.` : `If ${who} loses, ${who} means no harm to anybody from then on.`}`),
        h('p', { class: 'dim' }, `What it forbids is this: ${rule}. Every evening ${who} makes up their mind which word of that to change, and you may say one word before it is morning. It is never the same thing on two days running, so it is no use to forbid what was done yesterday.`)];
      const last = d.marks.at(-1);
      const all = guesses(s);
      const labels = { act: 'if something else is done', thing: 'if it is done to something else', when: 'if it is at another hour', who: 'if it is somebody else who does it', why: 'if there is something to be said for it' };
      // Whoever has lost a morning reads what gave it away.
      const gave = last === '1' && d.was ? `It could have been known: the time before, ${who} ${was(d.was.by)}, and that ${d.was.worked ? 'worked' : 'did not work'}, so it was ${again(who, d.was.worked) && d.by === d.was.by ? 'that way again' : 'the next one down the list'}. ` : '';
      return [h('p', { class: `did ${last === '1' ? 'bad' : last ? 'good' : ''}` }, !last ? `${rule}: “${sayLaw(law)}” forbids that, so every morning ${who} is going to change one word of it.` : last === '1' ? `${d.did}.` : `${who} came with something that you had thought of first.`), says,
        h('p', { class: 'now' }, all.length === 0 ? `There is nothing left that ${who} could think of.` : d.said === 0 ? `${gave}${d.marks && !d.was ? '' : `${before} `}And tomorrow?` : `You have said your word.${d.said > 1 ? ` You have also said ${many(d.said - 1)} more, and ${who} has heard that, and will come with whatever is left.` : ` With another one ${who} would hear what is forbidden, and come with whatever is left.`}`),
        h('div', { class: 'acts list' }, ...all.map(({ way: _, ...e }) => h('button', { 'data-key': `g-${kindOf(e.atom)}`, onclick: () => doEdit(e) }, `${sayEdit(s, e)}.`, h('small', {}, `That does it ${labels[kindOf(e.atom)]}.`)))),
        h('p', { class: 'dim' }, `Whoever takes the next one goes down this list, and from its end to its beginning. ${last ? `It is about this still: ${rule}. ` : ''}${who} needs ${many(needs(d))} mornings, and you need ${many(NEED)}${d.stake ? `, and there are ${d.stake} ennui on it` : ''}. What your habits say costs nothing.`)];
    }
    /** What has come of one that is over, for whoever has not read it yet. What was said about it is not said again. */
    function aboutEnd(s: Statute, { who, law, marks: all, won, came, act, stake }: Ended): (Node | string)[] {
      const owes = came === 'large' ? s.dares.large.includes(who) : s.dares.owes.includes(who);
      const n = (x: string) => [...all].filter((m) => m === x).length;
      const mornings = (k: number) => (k === 0 ? 'none' : many(k));
      return [h('p', { class: `did ${won ? 'good' : 'bad'}` }, won ? `You have won: ${mornings(n('0'))} of the mornings ${n('0') === 1 ? 'is' : 'are'} yours, and ${mornings(n('1'))} ${n('1') < 2 ? 'is' : 'are'} ${who}’s.` : `${who} has won: ${mornings(n('1'))} of the mornings, and you have ${mornings(n('0'))}.`),
        h('p', {}, { favour: !owes ? `${who} owed you a favour for it, and has done it.` : `${who} owes you a favour for it. When somebody waits for something, ${who} can do it on the next morning, or can see to somebody for some days, so that they are not in the street.`,
          large: !owes ? `${who} owed you a large favour for it, and has done it.` : `${who} owes you a large favour for it. When two people want something of each other and both have got some of it, ${who} can sit between them in your place.`,
          mends: `${who} means no harm to anybody from now on.`, custom: `${s.customs.some((c) => c.act === act) ? `Nobody minds ${sayAtom(act)} any more, and no line speaks of it.` : `For a while nobody minded ${sayAtom(act)}.`}${stake > 0 ? ` The ${stake} ennui are gone.` : ''}` }[came]),
        h('p', { class: 'dim' }, `It was about “${law}”.`)];
    }
    /** What it costs if they win, read with the hand on it. */
    const costs = (s: Statute, who: string): string => `If ${who} wins, nobody minds any more what ${who} did last, whatever the board says.${s.customs.length > 0 && s.customs.length >= roomFor(s) ? ` ${cap(sayAtom(s.customs[0]!.act))} is minded again for it.` : ''}`;
    /** The same with something on it, and what that is, whether or not there is enough. */
    const bet = (s: Statute): HTMLElement => {
      const n = stakeOf(s);
      const enough = host.life().ennui >= n;
      return h('button', { 'data-key': 'dare-dear', 'data-want': 'stake', 'aria-disabled': String(!enough), onclick: () => (enough ? does('dare', { what: 'dear' }) : host.hinder(`It takes ${n} ennui to have something on it, and there is less than that.`)) }, `With ${n} ennui on it`, h('small', {}, `${s.dares.open!.who} needs only ${many(needs({ stake: n }))} mornings then. If ${s.dares.open!.who} wins, the ${n} ennui are gone as well.`));
    };
    /** What habits have done to the board since the day was told, with the way to each. */
    function byHabit(s: Statute): HTMLElement[] {
      const { hands, habits } = host.life();
      const seen = new Set<number>();
      return hands.all.filter((t) => t.p === 'statute' && t.at >= s.rang && t.at > s.hand && /^L\d/.test(t.what) && !t.say.startsWith('gave')).reverse().flatMap((t) => {
        const [law, habit] = [lawOf(s, Number(t.what.slice(1))), habits.find((y) => y.id === t.by)];
        if (!habit || seen.has(t.by) || seen.size > 1) return [];
        seen.add(t.by);
        const whose = habit.name === UNNAMED ? 'one of your habits' : `your habit “${habit.name}”`;
        // Of a line that is gone it can only be said that it is.
        if (!law) return t.say.startsWith('struck') ? [h('p', {}, `${cap(whose)} struck a line out. `, host.habits(t.what, 'the line that is gone') ?? '')] : [];
        const line = `“${sayLaw({ ...law, when: '', why: '' })}”`;
        const way = host.habits(t.what, line);
        const named = way?.textContent?.startsWith('“');
        return [h('p', {}, `${line}: `, named ? '' : `${whose} ${t.say}. `, way ?? '')];
      });
    }

    function aboutPetition(s: Statute): (Node | string)[] {
      const { by, edit, idle, seen, day: since } = s.petition!;
      if (!seen && valid(s, edit)) return [h('p', { class: 'did asks' }, `${by} stands before the board, and has a petition.`), h('div', { class: 'acts apart' }, h('button', { 'data-key': 'hear', class: 'main', onclick: () => pick({ at: 'petition' }) }, 'Read it')), h('p', { class: 'dim' }, 'It will not be morning before you have.')];
      const left = since + SILENCE - s.day;
      const answer = (key: string, say: string) => h('button', { 'data-key': key, onclick: () => { host.deed(key); if (now().answered) pick({ at: 'answered' }); } }, say);
      return [
        h('p', { class: 'did asks' }, `${sayEdit(s, edit)}.`),
        // The answers stand right below the question, whatever else there is to say about it.
        s.end === 0 || s.end >= 7 ? h('div', { class: 'acts' }, valid(s, edit) ? answer('grant', 'Grant it') : '', answer('refuse', 'Refuse it')) : '',
        h('p', {}, comesOf(s)),
        edit.do === 'law' && free(s) <= 0 && h('p', { class: 'dim' }, 'There is no room. It would take the place of the line that is least needed.'),
        h('p', { class: 'dim' }, `${by} would like a yes or a no${idle ? ', and gives no reason' : ''}${valid(s, edit) ? `. If you say nothing, that is a yes ${left > 1 ? `in ${NUM[left]} days` : 'tomorrow'}.${quicker()}` : ', and it does not matter any more.'}`),
      ].filter((x) => x !== false && x !== '') as Node[];
    }
    /** What would have been otherwise yesterday, whom that would have helped or hurt, and why somebody asks for it all the same. */
    function comesOf(s: Statute): string {
      const { by, edit, idle } = s.petition!;
      const is = standing(s, edit);
      if (is !== 'open') return is === 'so' ? 'The board says so already.' : 'What it is about is not on the board any more.';
      const { then, better, worse, other, for: why } = wouldBe(s, { by, edit });
      const { cast } = s.last;
      const mine = cast.findIndex((p) => p.name === by);
      const says = (i: number) => { const [p, o] = [cast[i]!, then[i]!]; return `${sayWay(p, o.way)}${{ wrong: o.made ? ', because the board says so' : `, and ${p.of} is the worse for it`, without: ', or would have, and there was no harm in it', stuck: ', or has to, and may not', turnips: ', or would have, and has turnips', fine: '', back: ', and makes up for it' }[o.end]}.`; };
      const all = [...worse.filter((i) => i !== mine), ...(worse.includes(mine) || other.includes(mine) ? [mine] : [])];
      const [another] = other;
      const what = better.length + all.length > 0 ? [better.length > 0 && `Yesterday ${list(better)} would have been better off.`, all.length > 0 && `${better.length > 0 ? `${worse.length > 0 ? 'But' : 'And'} like that` : 'Yesterday would have gone like this'}: ${all.slice(0, 2).map(says).join(' ')}${all.length > 2 ? ` And ${NUM[all.length - 2]} more of them.` : ''}`].filter(Boolean).join(' ')
        : another !== undefined ? `Yesterday would only have gone another way: ${says(another)}`
          : then[mine]?.end === 'turnips' ? `Yesterday it would have been no use: ${by} would have had turnips all the same.` : 'Yesterday would have been no different.';
      // Whoever gives no reason has none.
      const reason = idle || another === undefined ? '' : { gets: 'That is what it is for.', better: '', same: `If it has to be the one or the other, says ${by}, then rather this.`, worse: `${by} has thought of that, and says that it would at least be something else for once.`, '': `It is for the others, says ${by}.` }[why];
      return midway(`${what} ${reason}`.trim());
    }

    /** Whether a habit would answer it: not while somebody has it before them. */
    function quicker(): string {
      if (now().petition?.yours) return ' No habit touches it any more.';
      const waits = !!now().petition?.open;
      const x = host.life().habits.find((y) => y.on && y.when.p === 'statute' && y.when.key === 'petition' && y.dos.some((d) => d.p === 'statute' && (d.key === 'grant' || d.key === 'refuse')));
      const says = waits ? 'leaves it to you for as long as you stay on this page.' : 'may be quicker than you.';
      return !x ? '' : x.name === UNNAMED ? ` One of your habits ${says}` : ` Your habit “${x.name}” ${says}`;
    }

    function drawPanel(s: Statute) {
      const law = 'law' in chosen ? lawOf(s, chosen.law) : undefined;
      const body = s.last.still ? [h('p', {}, s.end === 7 ? 'They have all put down what they were carrying. Nobody says anything. There is something left on the board.' : 'Nobody wrote it, and everybody has kept it. It will be morning when you say so.')]
        : s.end === 6 ? [h('p', {}, 'The board is wet. It will be dry in the morning.')]
          : told !== Infinity && chosen.at === 'who' ? aboutWho(s, chosen.i).slice(0, 1) : chosen.at === 'side' && s.sides.open ? aboutSide(s, chosen.x) : chosen.at === 'dare' && s.dares.open ? aboutDare(s) : chosen.at === 'dare' && s.dares.done ? aboutEnd(s, s.dares.done) : chosen.at === 'petition' && s.petition ? aboutPetition(s) : chosen.at === 'answered' && s.answered ? aboutAnswered(s) : chosen.at === 'head' && heads(s).length > 0 ? aboutHead(s, chosen.law) : chosen.at === 'stay' && undecided(s) ? aboutStay(s) : chosen.at === 'customs' && hasCustoms(s) ? aboutCustoms(s) : chosen.at === 'over' && s.sides.done ? aboutOver(s, s.sides.done) : chosen.at === 'old' ? aboutOld() : chosen.at === 'coins' && (chosen.told || coins(s).length > 0) ? aboutCoins(s) : chosen.at === 'day' && invited(s, 0) ? aboutDay(host, s, host.life().ennui) : chosen.at === 'word' && law && law[chosen.kind] ? aboutWord(s, law, chosen.kind) : chosen.at === 'more' && law ? aboutLine(s, law) : aboutWho(s, chosen.at === 'who' ? chosen.i : worst(s));
      // Once a word has been touched, what can be done about it needs the room.
      const adding = chosen.at === 'word' && !chosen.other && !barred(s, 'add');
      const note = (s.end === 2 && chosen.at !== 'word') || adding ? undefined : s.end === 5 && chosen.at !== 'who' ? h('p', { class: 'theirs' }, 'Whatever you touch, you ask for.') : barredNote(s);
      panel.replaceChildren(...(note ? [note] : []), ...body.slice(0, 1), ...(['who', 'side', 'dare'].includes(chosen.at) && !s.last.still && s.end !== 6 && told === Infinity ? byHabit(s) : []), ...body.slice(1));
      if (!s.last.still && !s.last.fest) foretell(s);
      // The board and what somebody waits for are read together: the words that forbid it, and what they still leave open.
      const about = JSON.stringify(chosen);
      if (about !== rolled) {
        rolled = about;
        slate.classList.remove('unrolled');
        unroll.setAttribute('aria-expanded', 'false');
      }
      slate.classList.toggle('sided', (chosen.at === 'over' || (chosen.at === 'side' && !!s.sides.open) || (chosen.at === 'dare' && !!(s.dares.open ?? s.dares.done))) && !s.last.still);
      slate.classList.toggle('invites', (chosen.at === 'day' || chosen.at === 'head' || chosen.at === 'coins') && !s.last.still);
      // Whatever waits for somebody is answered in the row of buttons, which has to stay for it.
      const stays = chosen.at === 'stay' || (chosen.at === 'who' && told === Infinity && !!s.last.fest && undecided(s));
      // A question is read whole, and the board is rolled for it to the line that it is about. Of anything else there is to be done about somebody two answers are in sight.
      const reads = (stays || ['petition', 'day', 'head', 'side', 'dare', 'answered', 'over', 'old', 'coins'].includes(chosen.at)) && !s.last.still;
      slate.classList.toggle('words', (slate.classList.contains('tight') || (chosen.at === 'word' && !!law) || reads) && !s.last.still);
      const asks = ('law' in chosen || ['day', 'head', 'answered', 'customs', 'stay', 'over', 'old', 'coins'].includes(chosen.at) || (chosen.at === 'side' && (performance.now() < held || brink(s) || !!panel.querySelector('.thoughts'))) || (chosen.at === 'dare' && !s.dares.open?.on) || stays) && !s.last.still && s.end !== 6 && !s.petition && (!waits(s) || waits(s) === 'custom');
      // The morning is what comes of every word that is changed, and is as near while one is open.
      if (asks) panel.dataset.asks = 'morning';
      // A petition is read and answered up here, and nothing comes into the place of the morning, which is only empty until then. What there is to do about somebody else needs the room as well.
      else if (waits(s) === 'petition' || (chosen.at === 'petition' && s.petition && !s.last.still && s.end !== 6)) panel.dataset.asks = 'morning';
      else delete panel.dataset.asks;
      const answers = panel.querySelectorAll<HTMLElement>('.acts button, .instead button, .means button');
      // Where there is nothing to be done, as much of what is said.
      const lines = answers.length > 0 ? answers : panel.querySelectorAll<HTMLElement>('p');
      const last = reads || s.last.still ? undefined : lines[Math.min(lines.length, ENOUGH) - 1];
      slate.classList.toggle('reads', reads || !!last);
      const needs = last ? last.offsetTop + last.offsetHeight + BELOW : 0;
      slate.style.setProperty('--needs', last ? `${needs}px` : 'auto');
      // Where that is not enough they are only names.
      if (overPanel.el.clientHeight < needs) slate.classList.add('words');
      spoken?.scrollIntoView({ block: 'nearest' });
      overBoard.look();
      overPanel.look();
      // Of what can be said one answer at least is in sight as a whole. What can be read after it gives way first, one thing after the other, and then the names.
      slate.classList.remove(...CLOSER);
      const [first] = panel.querySelectorAll<HTMLElement>('.thoughts button');
      if (first && slate.classList.contains('sided')) for (const closer of CLOSER) {
        if (first.offsetTop + first.offsetHeight <= panel.clientHeight) break;
        slate.classList.add(closer);
        overPanel.look();
      }
    }

    function update(life: Life) {
      last = life;
      const s = state(life);
      outing.update(s, life.ennui);
      slate.hidden = turned(s);
      if (turned(s)) { before = said(s); return; }
      if (s.day !== day) {
        // A page that is opened does not tell yesterday over again.
        const fresh = day >= 0 && s.told > 0 && !reduced();
        day = s.day;
        [began, told] = [performance.now(), fresh ? 0 : Infinity];
        // What a hand has opened stays open while it is being read.
        if ((performance.now() >= held && chosen.at !== 'petition') || chosen.at === 'answered' || chosen.at === 'over' || (chosen.at === 'who' && !s.last.cast[chosen.i])) [chosen, follows] = [fresh ? { at: 'who', i: 0 } : rests(s), fresh];
      }
      const waiting = waits(s);
      // What somebody has just got is said where one looks, with what it is good for.
      if (endOf(s) !== ended) {
        ended = endOf(s);
        if (ended) [chosen, follows, held] = [{ at: 'over' }, false, performance.now() + WRITING];
      }
      // A word that has just been told is there with what can be done with it.
      const own = s.words.filter(isCoined);
      const [heard] = own.filter((x) => !words.includes(x));
      words = own;
      if (heard && s.day > 0) [chosen, follows, held] = [{ at: 'coins', told: heard }, false, performance.now() + WRITING];
      // Read in another way than by its button, it opens here.
      if (waited === 'petition' && waiting !== 'petition' && s.petition) [chosen, follows, held] = [{ at: 'petition' }, false, performance.now() + WRITING];
      if (waited === 'line' && waiting !== 'line' && lawOf(s, s.theirs) && !('law' in chosen)) [chosen, follows, held] = [{ at: 'more', law: s.theirs }, false, performance.now() + WRITING];
      waited = waiting;
      if ((chosen.at === 'petition' && !s.petition) || (chosen.at === 'side' && !s.sides.open) || (chosen.at === 'over' && !s.sides.done) || (chosen.at === 'dare' && !s.dares.open && !s.dares.done) || (chosen.at === 'day' && !invited(s, 0)) || (chosen.at === 'answered' && !s.answered) || (chosen.at === 'head' && !heads(s).some((l) => chosen.at !== 'head' || chosen.law === undefined || l.id === chosen.law)) || (chosen.at === 'stay' && !undecided(s)) || (chosen.at === 'customs' && !hasCustoms(s)) || (chosen.at === 'coins' && !chosen.told && coins(s).length === 0)) [chosen, held] = [rests(s), 0];
      if ((chosen.at === 'word' && !lawOf(s, chosen.law)?.[chosen.kind]) || (chosen.at === 'more' && !lawOf(s, chosen.law))) [chosen, held] = [rests(s), 0];
      // Whoever has been seen to is left for the next one, once nothing is wrong with them any more.
      const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
      drawBoard(s);
      drawFolk(s);
      drawSides(s);
      drawPanel(s);
      if (focus && !stage.contains(document.activeElement)) (stage.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus)}"]:not(:disabled)`) ?? folk.querySelector<HTMLElement>('.chosen'))?.focus();
      before = said(s);
    }

    update(host.life());
    // Only once the page has its size is there anything to bring into sight.
    requestAnimationFrame(() => { if (slate.isConnected) drawBoard(now()); });
    return {
      draw(life) {
        const s = state(life);
        if (life !== last) {
          if (said(s) !== before || ((ready(s) || s.head.open || s.dares.open?.on === false || chosen.at === 'coins') && life.ennui !== purse)) update(life);
          else last = life;
          purse = life.ennui;
        }
        if (told === Infinity) return;
        const n = Math.floor((performance.now() - began) / EACH);
        if (n === told) return;
        told = n >= s.last.cast.length ? Infinity : n;
        if (follows) chosen = told === Infinity ? rests(s) : { at: 'who', i: Math.max(0, told - 1) };
        update(life);
      },
      destroy() { /* Nothing outlives the stage. */ },
    };
  },
};
