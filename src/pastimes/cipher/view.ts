import { hingesIn, HOLDS, scratches } from './latch.ts';
import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { beyond, wholeRows } from '../../ui/beyond.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { minutes } from '../wants.ts';
import { bodyArt, carverArt, crackArt, HEIGHT, heldArt, shapeOf, signArt, traceArt, WIDTH } from './art.ts';
import { isWornOut, leftBelow, PLACES, sayFloor } from './below.ts';
import { chiselled, DEAREST, EACH, ROOM, sayOffice } from './chisel.ts';
import { canLay, isGuess, SAID_ALOUD, sayFound, sayGuess, sayJoined, sayThem, sayWant } from './coined.ts';
import { sayEnds, sayHas, sayLonging, wouldDo } from './longing.ts';
import { agrees, lineRead, lineSeen, reading, sayReading, SHELF, signsOf, STEPS, writable, type Cipher, type Entry, type Stone } from './rules.ts';
import { clause, isDoing, isIdea, isJoined, isMade, isSingle, isThing, partsOf, readAs, sayEvent, sayIt, sayOrder, sayOut, the, wordsOf, type Sign, type Single, type Word } from './tongue.ts';
import { belowPage, newPile } from './under.ts';
import { lit, YARD, type Body } from './yard.ts';

const state = (life: Life) => life.pastimes.cipher!.s as Cipher;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
type Page = 'stone' | 'own' | 'words' | 'book' | 'wall' | 'cut' | 'below';
const PAGES: readonly [Page, string][] = [['stone', 'The stone'], ['own', 'Your words'], ['book', 'What was said'], ['wall', 'The wall']];
/** Seconds for which what somebody has done can be seen. */
const TRACED = 9;
const APART = 'Like that these are two sentences, one after the other. In another order the same signs would be one.';
/** What has happened takes more letters than there is room for beside the keys, unless it is written smaller. */
const LONG = 90;
/** The longest row somebody can lay out. */
const LONGEST = 7;
/** Seconds for which an order that has lost a sign is shown over the yard. */
const NEWS = 90;
/** So many who have left are called with one word. */
const MANY = 3;
const isNews = (s: Cipher): boolean => !!s.broken && s.time - s.broken.at < NEWS;
/** Who asks for something where the player lays out signs: somebody in the yard, whoever has a riddle, and whoever waits for a habit. */
type Asks = 'on' | 'riddle' | 'habit';

/** What came of a row, as it was seen. */
const happened = (e: Entry): string =>
  (e.when ? `It hangs on a nail now. Each time ${sayEvent(e.when)}: ${e.out.map(sayOrder).join(' ')}` : e.out.map(sayOut).join(' '));
const HAPPENED = 'What happened: ';
const from = (id: string) => STEPS.findIndex((x) => x.id === id);

/** What waits for whoever has begun to cut a line, or has said that they will. */
const owing = (s: Cipher): string => (!chiselled(s) || !s.cut.put ? '' : s.cut.smooth ? `There is a line on the wall that you have not cut to its end. ${s.cut.row.length === 0 ? 'Nothing stands in it yet.' : 'What stands there stands there.'}`
  : `There is a chalk line on the wall, and you have said that you will cut one of your own there. Whoever means to begin should have ${DEAREST} ennui.`);
/** What whoever has had an ear on the floor hears of the stone that is being cut. */
const sayBlows = ({ below: { ear, next } }: Cipher): string => (!ear || !next ? '' : next.row.length === 1 ? ' One blow, and a long pause: it is going to have one sign.' : ` ${cap(BLOWS[next.row.length] ?? 'many')} blows, and a pause: it is going to have ${BLOWS[next.row.length] ?? 'many'} signs.`);
const BLOWS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** Whether anybody is there to see to it, as far as the page is concerned: somebody is looking. */
const HERE = true;

/** What is said of it where nothing waits here any more. */
const OVER = 'Everything on the wall has been said, and whoever is behind it goes on talking.';

export const cipherView: View = {
  describe(life) {
    const s = state(life);
    if (s.below.down) return 'You are a long way below the yard, at the foot of a wall that somebody is still cutting.';
    const yard = YARD.filter((w) => s.yard[w].n > 0).map((w) => {
      const it = s.yard[w];
      return [it.n === 2 ? 'many' : '', ['small', '', 'large'][it.big], w, it.up && w !== 'moon' ? 'in the air' : !it.up && w === 'moon' ? 'on the ground' : '', it.awake ? (w === 'door' ? 'open' : '') : w === 'door' ? 'shut' : 'asleep'].filter(Boolean).join(' ');
    });
    const stone = !lit(s.yard) ? 'It is too dark to read.' : s.bed ? `The stone says: ${s.bed.row.map((x) => sayIt(readAs(s.gloss, x) ?? (shapeOf(x) as Word))).join(', ')}.` : 'There is no stone in front of you.';
    return `In the yard: ${yard.join(', ') || 'nothing'}. ${stone}${sayFloor(s) && ` ${sayFloor(s)}`}${sayThem(s, life.now) && ` ${sayThem(s, life.now)}`}${sayHas(s).map((x) => ` ${x}`).join('')}`;
  },
  became(_, life, since) {
    const s = state(life);
    return owing(s) || (s.own && s.cut.at >= since ? `It was the first night for the line that you cut into the wall. ${sayOffice(s, HERE)}` : undefined);
  },
  now(life) {
    const s = state(life);
    if (owing(s)) return owing(s);
    if (s.coined.want) return s.coined.want.w === 'name' ? 'Whoever carves is still waiting for a word for themselves.' : `They are still waiting to hear which two signs make “${sayIt(s.coined.want.w)}”, ${s.below.been > 0 ? 'below the floor' : 'behind the wall'}.`;
    const there = YARD.filter((w) => s.yard[w].n > 0);
    const list = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
    const asleep = there.filter((w) => !s.yard[w].awake && w !== 'door').map((w) => `the ${w}`);
    return `${!lit(s.yard) ? 'It is too dark to read.' : s.bed ? 'A stone lies in front of you.' : 'There is light to read by.'} ${there.length === 0 ? 'Nobody is left in the yard' : asleep.length === 0 ? 'Everybody in the yard is awake'
      : asleep.length > 3 ? 'Most of the yard is asleep' : `${cap(list(asleep))} ${asleep.length === 1 ? 'is' : 'are'} asleep`}.`;
  },
  decides(life) {
    const s = state(life);
    const waits = !s.latch.hinged;
    return !scratches(s) ? [] : [{
      want: 'cat', deed: 'hold', say: 'Hold the door for the cat', note: s.latch.put && life.ennui < HOLDS ? `you have ${life.ennui} of ${HOLDS} ennui for it` : waits ? 'it would like to go out, and there are no hinges yet' : `it would like to go out, and that takes ${HOLDS} ennui`,
      lead: `A cat does not go through a door that is open. It sits in it. Somebody has to hold it until the cat has made up its mind, and that is not before it is light. After that it is out, in this life and in every other, and goes wherever it likes, and lies down on whatever is warm. That is mostly one of your habits, and nobody gets up who has a cat on them.${waits ? ` Whoever carves is still cutting the hinges. That takes ${minutes(hingesIn(s, life.now))} more.` : ''}`,
      choices: [{ args: { what: 'door' }, say: 'Hold it', note: 'It is a heavy door, and there is a draught.' }],
      put: s.latch.put ? { deed: 'wont', args: { what: 'door' }, say: 'Tell it that it has to wait' } : { deed: 'will', args: { what: 'door' }, say: 'Tell it that you will' },
    }];
  },
  nothing: [
    'Nothing moves in the yard.',
    'It makes a small sound on the stone, and that is all.',
    'Whoever is behind the wall has stopped to listen, and goes on.',
  ],
  over: OVER,
  left(life) {
    const s = state(life);
    const done = isDone(life, 'cipher');
    if (chiselled(s)) return `${done ? 'Everything on the wall has been said, but' : 'You have not read all that there is, and'} ${s.cut.row.length > 0 ? 'there is a line of your own on it that you have not finished' : 'there is room on it for one more line, and a chisel'}.`;
    if (leftBelow(s) !== '') return leftBelow(s);
    if (s.coined.want) return s.coined.want.w === 'name' ? 'Somebody below the floor has looked for a word for themselves, and there is none.' : `Somebody ${s.below.been > 0 ? 'below the floor' : 'behind the wall'} would like to know which two signs make “${sayIt(s.coined.want.w)}”.`;
    if (s.coined.name && s.coined.visits === 0) return `Somebody is called ${sayIt(s.coined.name)} by now, and nobody has called them.`;
    if (done && s.below.been > 0 && s.below.lines.length < PLACES) return 'Everything on the wall has been said, and below the floor there is room for more of your habits on the one of your next life.';
    if (done) return OVER;
    return s.door ? 'There is a door in the wall, and nobody has been through it.' : s.read ? 'You can read the whole of the wall, and it is still waiting.' : s.lines.length > 0 ? 'The wall has begun to give in, and has not said everything.' : 'There is writing on the wall that you cannot read yet.';
  },

  mount(stage, host) {
    const root = h('div', { class: 'slab' });
    /** What came of the last thing said, for whoever cannot see the yard. It stays put, or it would not be read out. */
    const heard = h('p', { class: 'unseen', role: 'status' });
    stage.append(root, heard);
    let last = state(host.life()).book[0]?.id;
    // Whoever comes back to a yard in which words are made finds that first: it is the one thing here that is never done with.
    let page: Page = canLay(state(host.life())) && state(host.life()).step === STEPS.length ? 'own' : 'stone';
    /** Whether what lies and hangs about beside the stone is laid out as well. */
    let laidBy: boolean | undefined;
    /** The sign whose slip is being written. */
    let word: Sign | undefined;
    /** Where the finger was when it was opened, to go back there. */
    let origin = '';
    /** Whether the words under other signs are laid out as well. */
    let every = false;
    /** Whether what has come of one's words is laid out. */
    let ended = false;
    let row: Sign[] = [];
    /** Whether two signs that could have been a new word were only said aloud. */
    let aloud = false;
    /** Whose turn it is to be read, of several that ask for something. */
    let turned: Asks | undefined;
    let wanted: string | undefined;
    /** Whether pressing a sign among one's own writes under it, or lays it out. */
    let writing = false;
    /** The sign that has been drawn on the wall in chalk, and not cut yet. */
    let chalk: Sign | undefined;
    /** What is laid out down there. */
    const heaps = newPile();
    let opened = heaps.good;
    let drawn = '';
    let before = '';
    /** How far down each page was when it was last left. */
    const places = new Map<string, number>();

    const redraw = () => { drawn = ''; };
    /** Whether there is a habit that might take a stone. */
    const habits = () => host.life().habits.some((x) => x.on && x.when.p === 'cipher' && x.when.key === 'stone');
    const go = (to: Page) => { [page, word] = [to, undefined]; redraw(); };
    const open = (sign: Sign) => {
      if (!word) origin = (document.activeElement as HTMLElement | null)?.dataset?.at ?? '';
      word = word === sign ? undefined : sign;
      redraw();
    };

    /** Whoever has only just come has a stone before them, and the wall. The others are there once there is something on them. */
    const shows = (s: Cipher, id: Page): boolean => id === page || (id === 'own' ? s.step > from('water') : id === 'book' ? s.book.length > 1 : true);
    const mark = (sign: Sign, cls = '') => {
      const el = h('i', { class: `glyph ${cls}` });
      el.innerHTML = signArt(sign);
      return el;
    };
    /** A sign with its slip under it, to be pressed. */
    const signButton = (s: Cipher, sign: Sign, at: string, press: () => void, label: string) => {
      const gloss = readAs(s.gloss, sign);
      return h('button', { class: `sign${gloss ? '' : ' open'}${word === sign ? ' chosen' : ''}`, 'data-at': at, 'aria-label': `${cap(shapeOf(sign))}, ${gloss ? `read as ${sayIt(gloss)}` : 'no word yet'}. ${label}`, onclick: press },
        mark(sign), h('span', { class: `slip${gloss && gloss !== 'then' && sayIt(gloss).length > 7 ? ' long' : ''}` }, gloss ? (gloss === 'then' ? 'then' : sayIt(gloss)) : '?'));
    };
    const rowOf = (s: Cipher, signs: readonly Sign[], cls = '') => h('span', { class: `row-of ${cls}`, 'aria-hidden': 'true' }, ...signs.map((x) => mark(x, readAs(s.gloss, x) ? '' : 'open')));

    /** What was done just now is drawn, for as long as it takes to look. */
    const fresh = (s: Cipher) => !!s.coined.just && host.life().now - s.coined.just.at < TRACED;
    const traces = (s: Cipher) => (!fresh(s) ? '' : s.coined.just!.all.flatMap(({ w, d }) => {
      const all: Single[] = isMade(d) ? partsOf(d) : isIdea(d) || d === '' || d === 'eat' || d === 'become' ? [] : [d];
      return YARD.flatMap((x, i) => ((w === '' ? s.yard[x].n > 0 : w === x) ? all.map((one, n) => traceArt(one, i, s.yard[x], x === 'moon', n)) : []));
    }).join(''));
    const frieze = (s: Cipher) => {
      const el = h('div', { class: 'drawn', 'aria-hidden': 'true' });
      el.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}"><path class="ground" d="M2 101H390"/>${s.below.crack > 0 && s.below.by !== '' ? crackArt(YARD.indexOf(s.below.by), s.below.crack, s.below.lamp !== '') : ''}${YARD.map((w, i) =>
        (s.seen.includes(w) || s.yard[w].n > 0 ? bodyArt(w, i, s.yard[w], s.signs.find((x) => s.gloss[x] === w)) : '')).join('')}${host.life().now < s.coined.up ? carverArt(YARD.indexOf(s.below.by || 'bird')) : ''}${YARD.map((w, i) => (s.yard[w].n > 0 && (s.longing.has[w]?.left ?? 0) > 0 ? heldArt(i, s.yard[w]) : '')).join('')}${traces(s)}</svg>`;
      return h('div', { class: 'frieze' }, h('div', { class: 'picture' }, el, ...hollows(s)), broken(s));
    };
    /** Whoever has left can be told to come where they stood, by whoever has the words for that. */
    const hollows = (s: Cipher): HTMLElement[] => {
      const all = YARD.flatMap((w: Body, i) => {
        if (s.yard[w].n > 0 || !s.words.includes(w)) return [];
        const signs = wordsOf(clause(w, 'come'), s.tongue).map((x) => s.signs.find((sign) => readAs(s.gloss, sign) === x));
        return signs.some((x) => x === undefined) ? [] : [h('button', { class: 'hollow', 'data-at': `call-${w}`, style: `left: ${(((4 + i * 48) * 100) / WIDTH).toFixed(2)}%`, 'aria-label': `Call ${the(w)}, which has left`, onclick: () => host.deed('speak', { who: `=${signs.join(' ')}`, does: 'name', whom: 'none' }) }, h('span', {}, 'call'))];
      });
      const come = s.signs.find((x) => readAs(s.gloss, x) === 'come');
      return all.length < MANY || !come || isNews(s) ? all : [...all, h('button', { class: 'hollow all', 'data-at': 'call-all', onclick: () => host.deed('speak', { who: `=${come}`, does: 'name', whom: 'none' }) }, h('span', {}, 'Call them all: “come”'))];
    };
    /** The order that has lost a sign, with what it said and what it says now, for as long as that is news. After that it can still be put right beside the stone. */
    const broken = (s: Cipher) => !!s.broken && isNews(s) && h('div', { class: 'broken' }, h('p', {}, h('s', {}, sayReading(s, s.broken.nail.row).replace(/\.$/, '')), ' has lost a sign. ', h('b', {}, `Now: ${s.broken.now.length === 0 ? 'nothing.' : sayReading(s, s.broken.now)}`)),
      h('button', { 'data-at': 'mend', 'aria-label': `Put it back: ${sayReading(s, s.broken.nail.row)}`, onclick: () => host.deed('mend') }, 'Put it back'));

    /** What a row says as the player reads it, and what came of it when it was said. */
    const entry = (s: Cipher, e: Entry) => {
      const ok = agrees(s, e);
      return h('div', { class: `entry${ok === true ? ' fits' : ok === false ? ' off' : ''}` },
        h('span', { class: 'row-of' }, ...e.row.map((x, i) => h('button', { class: `mini${readAs(s.gloss, x) ? '' : ' open'}`, 'data-at': `said-${e.id}-${i}`, 'aria-label': `${cap(shapeOf(x))}, ${readAs(s.gloss, x) ? `read as ${sayIt(readAs(s.gloss, x)!)}` : 'no word yet'}. Write under it.`, onclick: () => { if (word !== x) open(x); } }, mark(x)))),
        h('p', { class: 'read' }, h('small', {}, 'You read: '), sayReading(s, e.row)),
        h('p', { class: 'was' }, h('small', {}, HAPPENED), happened(e), ok !== undefined && h('small', { class: 'mark-of' }, ok ? ' It fits.' : ' That is not what you read.')));
    };

    function stonePage(s: Cipher): HTMLElement {
      const dark = !lit(s.yard);
      // What a habit says in between does not take the last stone away.
      const last = s.book.find((e) => e.by !== 'habit');
      const { bed } = s;
      const face = (row: readonly Sign[], cls: string, note: string, ...more: (HTMLElement | false)[]) => h('div', { class: `stone ${cls}` },
        mark(s.tongue.signs.me, 'head'),
        h('div', { class: 'signs' }, ...row.map((x, i) => signButton(s, x, `bed-${i}`, () => open(x), 'Write under it.'))),
        note !== '' && h('p', { class: 'note' }, note), ...more);
      const now = dark ? h('div', { class: 'stone dark' }, h('p', {}, 'It is too dark to read.'),
        s.step > from('water') ? h('p', { class: 'note' }, 'Something you know by heart can still be said.') : false,
        h('button', { class: 'wide', 'data-at': 'heart', onclick: () => go('own') }, 'Say something of your own'))
        : bed ? face(bed.row, `${bed.hand} hard${bed.hard}`, s.ready ? 'A habit of yours is drawing breath to say it.' : bed.asked && s.coined.step === 1 && bed.row.some(isJoined) ? 'Two signs, and one of them lies on top of the other.' : bed.asked ? (bed.asked === 'cross' ? 'Nobody has asked for this one. You had asked for the same three times running.' : 'This is one that you have asked for.') : bed.yours && habits() ? 'This one has been cut for you, and your habits leave it alone.' : bed.news && habits() ? 'There is something new on this one. It waits for you, and your habits leave it alone.' : bed.row.join(' ') === bed.was ? '' : 'Not as it was cut, but as you read it.', h('p', { class: 'read' }, bed.row.length === 0 ? 'There is nothing on it.' : h('small', {}, 'You read: '), sayReading(s, bed.row)))
          : last ? face(last.row, 'said', '', h('p', { class: 'was' }, h('small', {}, HAPPENED), happened(last)),
            h('p', { class: 'note' }, s.still > 0 ? 'No stone comes. Nobody is carving.' : last.row.filter((x) => !readAs(s.gloss, x)).length > 1 ? 'Touch a sign to write under it. It could be either way round.' : last.row.some((x) => !readAs(s.gloss, x)) ? 'Touch a sign to write under it what it means.' : sayThem(s, host.life().now) || `The next stone is still being cut${s.coined.mild > 0 ? ', by somebody who has seen what it is about' : ''}.${sayBlows(s)}`))
            : h('div', { class: 'stone empty' }, h('p', {}, 'Something is being pushed through the wall.'));
      const beside = s.shelf.length > 0 || s.nails.length > 0 || !!s.own || !!s.broken;
      // Where there is much of it one line says so, and the stone has the page to itself.
      const much = Number(s.shelf.length > 0) + s.nails.length + Number(!!s.own) > 1 && s.step >= STEPS.length;
      const tell = [s.shelf.length > 0 && `${s.shelf.length} on the shelf`, s.nails.length > 0 && `${s.nails.length} on nails`, !!s.broken && 'a sign on the floor', s.own && 'and your line'].filter(Boolean).join(', ');
      if (much && beside) return h('section', { class: 'page stone-page', 'aria-label': 'The stone' }, now, h('details', { class: 'kept-by', open: !!laidBy, ontoggle: (e: Event) => { laidBy = (e.currentTarget as HTMLDetailsElement).open; } }, h('summary', { 'data-at': 'by' }, cap(tell)), ledge(s, dark)));
      return h('section', { class: 'page stone-page', 'aria-label': 'The stone' }, now, ledge(s, dark));
    }
    /** What lies on the shelf, hangs on nails and has been cut into the wall. */
    const ledge = (s: Cipher, dark: boolean): HTMLElement | false => {
      const { bed } = s;
      return (s.shelf.length > 0 || s.nails.length > 0 || !!s.own || !!s.broken || (s.read && s.below.been === 0 && sayFloor(s) !== '') || sayThem(s, host.life().now) !== '') && h('div', { class: 'ledge' },
          !!bed && sayThem(s, host.life().now) !== '' && h('p', { class: 'nail' }, sayThem(s, host.life().now)),
          !!s.own && h('p', { class: 'nail' }, h('span', {}, h('small', {}, 'On the wall: '), sayReading(s, s.own.row.slice(1)), h('small', {}, ` ${sayOffice(s, HERE, host.life().now)}`))),
          s.read && s.below.been === 0 && sayFloor(s) !== '' && h('p', { class: 'nail' }, sayFloor(s)),
          !!s.broken && !isNews(s) && h('p', { class: 'nail' }, h('span', {}, h('small', {}, 'It has lost a sign: '), h('s', {}, sayReading(s, s.broken.nail.row))), h('button', { 'data-at': 'mend', 'aria-label': `Put it back: ${sayReading(s, s.broken.nail.row)}`, onclick: () => host.deed('mend') }, 'Put it back')),
          s.shelf.length > 0 && h('div', { class: 'shelf' }, h('small', {}, `On the shelf, ${s.shelf.length} of ${SHELF}`), ...s.shelf.map((x: Stone) =>
            h('button', { class: `little ${x.hand}`, 'data-at': `shelf-${x.id}`, 'aria-label': `Take down: ${dark ? 'too dark to read' : sayReading(s, x.row)}`, onclick: () => host.deed('take', { which: String(x.id) }) }, rowOf(s, x.row)))),
          ...s.nails.map((n) => h('p', { class: 'nail' }, h('span', {}, h('small', {}, 'On a nail: '), sayReading(s, n.row)), h('button', { 'data-at': `nail-${n.id}`, 'aria-label': `Take down: ${sayReading(s, n.row)}`, onclick: () => host.deed('off', { nail: String(n.id) }) }, 'Take it down'))));
    };

    function ownPage(s: Cipher): HTMLElement {
      row = row.filter((x) => s.signs.includes(x));
      // While somebody waits for a word there is nothing to press for the other.
      const lays = canLay(s);
      // Nor for whoever has a slip under every sign: whatever is to be changed is changed on the stone or the wall.
      const known = lays && s.step === STEPS.length && s.signs.every((x) => readAs(s.gloss, x));
      const [on, habit] = [sayLonging(s, 'on'), sayLonging(s, 'habit')];
      const [riddles, waits] = [['riddle', sayWant(s)], ['habit', habit]] as const;
      const asks = [['on', on] as const, ...(habit?.fresh ? [waits, riddles] : [riddles, waits])].flatMap(([x, is]) => (lays && is ? [x] : []));
      const asked = turned && asks.includes(turned) ? turned : asks[0];
      if (asked || known) writing = false;
      if (s.step <= from('water')) return h('section', { class: 'page own-page', 'aria-label': 'Your words' }, h('p', { class: 'note' }, 'You do not know enough of it yet to say anything yourself.'));
      const say = () => {
        aloud = asks.length > 0 && sayJoined(s, row) !== '';
        host.deed('speak', { who: `=${row.join(' ')}`, does: 'name', whom: 'none' });
        row = [];
        redraw();
      };
      // What has come of two signs that went down is somebody else’s doing, and the answer all the same.
      const last = s.book.find((e) => e.by === 'you' || (e.by === 'stone' && e.row.some(isJoined)));
      const { wish, been } = s.below;
      const no = row.length === 0 ? 'Nothing is laid out yet that could be said.' : isWornOut(s, host.life().now) ? 'The chisel lies on the floor down there. Whoever carves would like not to be asked for anything, for a while.' : undefined;
      const ask = () => {
        aloud = false;
        host.deed('ask', { who: `=${row.join(' ')}`, does: 'name', whom: 'none' });
        row = [];
        redraw();
      };
      const two = row.length === 2 && !row.some(isJoined);
      const lay = () => {
        aloud = false;
        host.deed('lay', { who: `=${row.join(' ')}` });
        row = [];
        redraw();
      };
      const found = s.coined.tried.length;
      const riddle = sayGuess(s) !== '';
      /** What somebody in the yard would like, or waits for a habit to do. */
      const longing = ({ who, what, more }: NonNullable<typeof on>) => h('p', { class: 'want' }, h('b', {}, cap(who)), what === '' ? ` ${more}` : ` would like ${what}.`, what !== '' && more !== '' && h('span', {}, more));
      const answer = habit && wouldDo(s);
      const box = asked === 'on' ? longing(on!) : asked === 'habit' ? longing(habit!)
        : asked === 'riddle' ? h('p', { class: 'want' }, riddle && h('b', {}, 'A riddle. '), sayWant(s), riddle && h('span', {}, sayGuess(s))) : undefined;
      /** Whoever waits for a habit is helped by none of the keys, so one that is takes the place of the first. */
      const writes = asked === 'habit' && row.length === 0 && !!host.write && h('button', { class: 'main lay', 'data-at': 'write', onclick: () => host.write!({ name: '', when: { p: 'cipher', key: 'asleep' }, ifs: [], dos: [{ p: 'cipher', key: 'lay', args: { who: answer ? `=${partsOf(answer).map((x) => s.tongue.signs[x]).join(' ')}` : `=${s.coined.tried.slice(-1).flatMap(partsOf).map((x) => s.tongue.signs[x]).join(' ')}` } }] }) }, 'Write a habit');
      const TURNS: Readonly<Record<Asks, string>> = { on: cap(on?.who ?? ''), riddle: 'The riddle', habit: cap(habit?.who ?? '') };
      return h('section', { class: `page own-page${lays ? ' lays' : ''}`, 'aria-label': 'Your words' },
        h('div', { class: 'laid', role: 'group', 'aria-label': 'What you are going to say' },
          h('div', { class: 'signs' }, ...(row.length > 0 ? row.map((x, i) => signButton(s, x, `row-${i}`, () => { row.splice(i, 1); redraw(); }, 'Take it out.'))
            : [box ?? (lays && sayFound(s, last?.row) !== '' ? h('p', { class: 'want' }, sayFound(s, last?.row)) : h('p', { class: lays && last && happened(last).length > LONG ? 'note much' : 'note' }, lays && found < 4 ? 'Lay out two signs, and lay one on the other. Nearly any two come to a word that nobody had.' : last ? `${happened(last)} Lay out what to say next.` : 'Lay out signs in a row and say them. One alone will do.'))])),
          h('div', { class: 'ways' }, writes || lays && h('button', { class: 'main lay', 'data-at': 'lay', 'aria-disabled': String(!two), onclick: () => (two ? lay() : host.hinder('It takes two signs for that, the one and then the other.')) }, two ? mark(row.join('*')) : false, 'One on the other', two && s.coined.want && asked === 'riddle' ? h('small', {}, s.coined.want.w === 'name' ? 'a name?' : `“${sayIt(s.coined.want.w)}”?`) : false),
            h('button', { class: lays ? '' : 'main', 'data-at': 'speak', disabled: row.length === 0, onclick: say }, 'Say it'),
            been > 0 && h('button', { class: '', 'data-at': 'ask', 'aria-disabled': String(!!no), 'aria-label': 'Say it down through the floor', onclick: () => (no ? host.hinder(no) : ask()) }, 'Down the crack'))),
        // This line is always there and as high as ever, so that no sign moves under a finger.
        lays && h('div', { class: 'below-laid' }, ...(row.length === 0 && aloud && !!asked ? [h('p', { class: 'note' }, SAID_ALOUD)] : row.length === 0 ? [found > 0 && h('button', { class: 'found', 'data-at': 'found', onclick: () => go('words') }, asks.length > 1 ? `Your ${found} words` : found === 1 ? 'One word is made of two signs so far' : `${found} words are made of two signs so far`),
            ...asks.filter((x) => x !== asked).map((x) => h('button', { class: 'found', 'data-at': `turn-${x}`, 'aria-label': `${TURNS[x]} is waiting as well`, onclick: () => { turned = x; redraw(); } }, TURNS[x]))]
          : [isApart(s, row) ? h('p', { class: 'note' }, APART) : two ? h('p', { class: 'note' }, sayJoined(s, row) || sayReading(s, row)) : h('p', { class: 'read' }, h('small', {}, row.length === LONGEST ? 'As much as fits into one breath: ' : 'As you read it: '), sayReading(s, row))])),
        !lays && row.length > 0 && h('p', { class: 'read' }, h('small', {}, row.length === LONGEST ? 'As much as fits into one breath: ' : 'As you read it: '), sayReading(s, row)),
        !lays && isApart(s, row) && h('p', { class: 'note' }, APART),
        !!wish && !s.coined.want && row.length === 0 && h('p', { class: 'note' }, `${wish.left === 1 ? 'One more stone is' : `${wish.left} more stones are`} going to be about ${wish.no ? 'anybody but ' : ''}${the(wish.w)}, as you have asked.`),
        !known && !asked && h('div', { class: 'mode', role: 'group', 'aria-label': 'What touching a sign does' }, h('small', {}, 'Touch a sign to'),
          ...([[false, 'lay it out'], [true, 'write under it']] as const).map(([on, say2]) => h('button', { class: 'chip', 'data-at': `mode-${on}`, 'aria-pressed': String(writing === on), onclick: () => { writing = on; redraw(); } }, say2))),
        h('div', { class: 'tray', role: 'group', 'aria-label': 'Every sign you have seen', ...(asked && { 'data-asks': true }) }, ...laidOut(s).map((x) => signButton(s, x, `tray-${x}`,
          () => { if (writing) return open(x); if (row.length < LONGEST) row.push(x); redraw(); }, writing ? 'Write under it.' : 'Add it.'))));
    }

    /** Whether whoever is to become or to eat something is laid out with it, and the order makes two sentences of that. */
    function isApart(s: Cipher, all: readonly Sign[]): boolean {
      const { words, sentence } = reading(s, all);
      return !!sentence && sentence.all.length > 1 && words.some((w) => w === 'eat' || w === 'become') && words.filter((w) => isThing(w)).length > 1;
    }

    /** All the words that have been made of two signs, by the first of the two. A press lays the two out again. */
    function wordsPage(s: Cipher): HTMLElement {
      const all = s.coined.tried.map((w) => ({ w, parts: partsOf(w) }));
      const bySign = s.signs.filter((x) => !isJoined(x)).map((x) => ({ x, of: all.filter((q) => s.tongue.signs[q.parts[0]] === x) }));
      return h('section', { class: 'page words-page', 'aria-label': 'Words made of two signs' },
        h('div', { class: 'top' }, h('p', {}, 'What two signs have come to, by the one that lies on top. Touch a word to lay it out.'), h('button', { class: 'shut', 'data-at': 'shut', onclick: () => go('own') }, 'Back')),
        ...sayHas(s).map((x) => h('p', { class: 'note' }, x)),
        s.longing.ended.length > 0 && h('details', { class: 'came', open: ended, ontoggle: (e: Event) => { ended = (e.currentTarget as HTMLDetailsElement).open; } }, h('summary', { 'data-at': 'came' }, 'What has come of them in the yard'), ...sayEnds(s).map((x) => h('p', {}, x))),
        ...bySign.toSorted((a, b) => b.of.length - a.of.length).map(({ x, of }) => h('div', { class: `heap${of.length === 0 ? ' none' : ''}` }, mark(x), h('small', {}, sayIt(readAs(s.gloss, x) ?? (shapeOf(x) as Word))),
          h('div', { class: 'chips' }, ...of.map(({ w, parts }) => h('button', { class: 'chip', 'data-at': `word-${w}`, 'aria-label': `${sayIt(w)}: lay it out`, onclick: () => { row = parts.map((q) => s.tongue.signs[q]); go('own'); } }, sayIt(w))), of.length === 0 && h('small', {}, 'nothing yet')))));
    }

    /** Every sign, and first those that could go into the word that somebody is waiting for. */
    function laidOut(s: Cipher): Sign[] {
      const { want } = s.coined;
      // Whoever has only just been called something is to be found at once.
      if (!want) return s.coined.name && s.coined.visits === 0 ? s.signs.toSorted((a, b) => Number(readAs(s.gloss, b) === s.coined.name) - Number(readAs(s.gloss, a) === s.coined.name)) : [...s.signs.filter((x) => !isJoined(x)), ...s.signs.filter(isJoined)];
      const fits = (x: Sign) => { const w = s.gloss[x]; return isIdea(want.w) ? !isJoined(x) : want.w === 'name' ? isThing(w) && w !== 'me' : isSingle(w); };
      return [...s.signs.filter(fits), ...s.signs.filter((x) => !fits(x))];
    }

    /** Which of two that are named does it, as far as the player knows. */
    const orderOf = (s: Cipher) => s.words.includes('eat') && h('div', { class: 'order', role: 'group', 'aria-label': 'Of two that are named, which comes first' },
      h('span', {}, 'Of two that are named, first comes '),
      ...([['doer', 'whoever does it'], ['done', 'whoever it is done to']] as const).map(([k, say]) =>
        h('button', { class: 'chip', 'data-at': `order-${k}`, 'aria-pressed': String(s.first === k), onclick: () => host.deed('gloss', { sign: 'order', word: k }) }, say)));

    const bookPage = (s: Cipher) => h('section', { class: 'page book-page', 'aria-label': 'What was said' }, orderOf(s),
      s.book.length === 0 && h('p', { class: 'note' }, 'Nothing has been said yet.'), ...s.book.map((e) => entry(s, e)));

    /** The place below the last line. While a line is being cut nobody says what it says. */
    function cutPage(s: Cipher): HTMLElement {
      const { cut } = s;
      const { ennui } = host.life();
      const note = (text: string) => h('p', { class: 'note' }, text);
      const all = (...x: (HTMLElement | false)[]) => h('section', { class: 'page cut-page', 'aria-label': 'The place below the last line' }, ...x);
      const button = (key: string, say: string, go: () => void, no?: string) => h('button', { class: 'main', 'data-at': key, 'aria-disabled': String(!!no), onclick: () => (no ? host.hinder(no) : go()) }, say);
      if (!cut.smooth) {
        const enough = ennui >= DEAREST;
        // Whoever has done it in another life knows how it goes.
        const known = 'rule:cipher.smooth' in host.life().known;
        return all(h('p', {}, known ? 'One more line, for as long as this life lasts. What is cut stays, right or wrong, as you may remember.' : 'You could cut a line of your own there. It would hold for as long as this life lasts. No sign of it wears off, and none comes off again, right or wrong.'),
          h('div', { class: 'laid' }, enough || cut.put ? button('smooth', enough ? `Rub the place smooth (${DEAREST - EACH * (ROOM + 1)} ennui)` : `You are not bored enough (${DEAREST} ennui)`, () => host.deed('smooth', { what: 'line' }), enough ? undefined : `Whoever begins should have ${DEAREST} ennui, and there is less than that.`) : button('mark', `Say that you will (${DEAREST} ennui)`, () => host.deed('mark', { what: 'line' })),
            cut.put && button('wipe', 'Not yet', () => host.deed('wipe', { what: 'line' }))),
          h('p', {}, 'What stands at its head says who is to see to it, for as long as they are there and awake. While you cut, nobody tells you what it says.'),
          note(`Smoothing takes ${DEAREST - EACH * (ROOM + 1)} ennui, and each sign ${EACH}: ${DEAREST} for the longest line that there is room for, and a short one leaves you the rest. ${cut.put ? 'No habit spends what is put by for it.' : 'Nothing comes of saying nothing.'}`));
      }
      const n = cut.row.length;
      const full = n > ROOM;
      if (full) chalk = undefined;
      const left = ROOM + 1 - n;
      return all(
        h('div', { class: 'cutting' }, ...cut.row.map((x, i) => h('span', { class: `cut${i === 0 ? ' at-head' : ''}`, role: 'img', 'aria-label': `${shapeOf(x)}${i === 0 ? ', at the head' : ''}, cut` }, mark(x))),
          !full && h('span', { class: `cut chalk${n === 0 ? ' at-head' : ''}` }, chalk ? mark(chalk) : h('i', { class: 'glyph' }))),
        note(n === 0 ? 'At the head of every stone there stands the sign for you. Whoever stands at the head of this line sees to it.' : full ? 'There is no room for another sign.' : `${n === 1 ? 'Now what is to be so, sign by sign, in the order in which they say things here.' : 'What is cut stays.'} There is room for ${['', 'one more', 'two more', 'three more', 'four more', 'five more', 'six'][left]}.`),
        h('div', { class: 'laid' },
          !full && button('cut', chalk ? `Cut it (${EACH} ennui)` : 'Cut it', () => { const sign = chalk!; chalk = undefined; host.deed('cut', { sign }); redraw(); }, !chalk ? 'Nothing is drawn there yet. Touch a sign, and it is only chalk at first.' : !lit(s.yard) ? 'It is too dark to see where the chisel stands.' : ennui < EACH ? `Each sign takes ${EACH} ennui.` : undefined),
          n > 1 && button('down', 'Put the chisel down', () => { chalk = undefined; host.deed('down', { what: 'line' }); go('wall'); })),
        !full && h('div', { class: 'tray', role: 'group', 'aria-label': 'Every sign you have seen' }, ...s.signs.map((x) => signButton(s, x, `chalk-${x}`, () => { chalk = chalk === x ? undefined : x; redraw(); }, 'Draw it in chalk.'))));
    }

    const ownLine = (s: Cipher) => !!s.own && h('div', { class: 'line given own' }, h('div', { class: 'signs' }, ...s.own.row.map((x, k) => signButton(s, x, `own-${k}`, () => open(x), 'Write under it.'))),
      h('p', { class: 'read' }, h('small', {}, 'Your own: '), sayReading(s, s.own.row.slice(1)), h('small', {}, ` ${sayOffice(s, HERE, host.life().now)}`)));

    /** What the wall waits for, or what there is of it once it has said everything. */
    const waitsFor = (s: Cipher): string => {
      if (s.read) return 'The wall has said all that it had to say to you. The lines on it were your habits once.';
      const i = s.wall.findIndex((_, k) => !s.lines.includes(k));
      if (i < 0 || !lineSeen(s, i)) return '';
      const none = s.wall[i]!.row.filter((x) => !readAs(s.gloss, x)).length;
      return `The next line waits for somebody who has the right word under each of its signs. ${none === 0 ? 'All of them have one.' : none === 1 ? 'One of them has none yet.' : `${cap(BLOWS[none] ?? 'many')} of them have none yet.`}`;
    };
    /** What the crack in the floor is good for, for whoever has been down there: what is cut there, and the two ways to have a say in it. */
    const crackLine = (s: Cipher) => {
      if (s.below.been === 0) return s.read && leftBelow(s) !== '' && h('p', { class: 'note' }, leftBelow(s));
      const [n, tired] = [s.below.lines.length, isWornOut(s, host.life().now)];
      const fall = () => host.deed('speak', { who: `=${signsOf(s, [{ w: 'me', d: 'fall', o: '' }]).join(' ')}`, does: 'name', whom: 'none' });
      return h('div', { class: 'floor' }, h('p', { class: 'note' }, `Below the crack in the floor somebody cuts the wall of your next life. ${n === 0 ? 'There is room on it for six of your habits.' : `${cap(BLOWS[n]!)} of your habits ${n === 1 ? 'is' : 'are'} on it${n < PLACES ? `, and there is room for ${BLOWS[PLACES - n]} more` : ''}.`} `
        + `${tired ? 'At present they rest.' : 'They cut your stones as well, and listen to what is said down there.'}`),
      h('div', { class: 'ways' }, h('button', { 'data-at': 'fall', onclick: fall }, 'Go down there'), h('button', { 'data-at': 'say-down', onclick: () => go('own') }, 'Say something down there')));
    };
    const wallPage = (s: Cipher) => h('section', { class: 'page wall-page', 'aria-label': 'The wall' }, ...s.wall.map((l, i) => (lineSeen(s, i)
      ? h('div', { class: `line${s.lines.includes(i) ? ' given' : ''}${lineRead(s, l) ? ' whole' : ''}` }, h('div', { class: 'signs' }, ...l.row.map((x, k) => signButton(s, x, `wall-${i}-${k}`,
        () => open(x), 'Write under it.'))),
      s.lines.includes(i) && h('p', { class: 'read' }, sayReading(s, l.row), l.name !== '' && h('small', {}, l.cut ? ` You called it “${l.name}”, and had it cut.${l.says ? l.off ? ' Nobody keeps it at present.' : ' It is kept.' : ''}` : ` You called it “${l.name}”.`)),
      s.lines.includes(i) && !!l.says && h('button', { class: 'chip', 'data-at': `keep-${i}`, 'aria-pressed': String(!l.off), 'aria-label': `${l.off ? 'Have it kept' : 'Let it be'}: ${sayReading(s, l.row)}`, onclick: () => host.deed('heed', { line: String(i) }) }, l.off ? 'Have it kept' : 'Let it be'))
      : s.lines.length === i && h('p', { class: 'note' }, 'Below this the wall is smooth, by this light.'))),
    !!s.coined.line && h('div', { class: 'line given own' }, h('div', { class: 'signs' }, ...s.coined.line.row.map((x, k) => signButton(s, x, `theirs-${k}`, () => open(x), 'Look at it.'))),
      h('p', { class: 'read' }, h('small', {}, `By ${sayIt(s.coined.name as Word)}: `), sayReading(s, s.coined.line.row))),
    chiselled(s) && h('button', { class: 'wide room', 'data-at': 'room', 'data-want': 'line', onclick: () => go('cut') }, s.cut.smooth ? 'Go on with the line that you are cutting' : 'Here there is room for one more'), ownLine(s), s.below.been === 0 && waitsFor(s) !== '' && h('p', { class: 'note' }, waitsFor(s)), crackLine(s));

    function wordPage(s: Cipher, sign: Sign): HTMLElement {
      const gloss = readAs(s.gloss, sign);
      const taken = (w: Word) => Object.keys(s.gloss).find((x) => x !== sign && s.gloss[x] === w);
      // What is made of two says what they say.
      const can = writable(s).includes(sign);
      const chip = (w: Word) => h('button', { class: `chip${taken(w) ? ' taken' : ''}`, 'data-at': `chip-${w}`, 'aria-pressed': String(gloss === w), 'aria-label': `${sayIt(w)}${taken(w) ? `, now under ${shapeOf(taken(w)!)}` : ''}`,
        onclick: () => host.deed('gloss', { sign, word: gloss === w ? '' : w }) }, sayIt(w), taken(w) ? mark(taken(w)!) : false);
      const all = s.book.filter((e) => e.row.includes(sign));
      const sorted = [...s.seen.filter(isThing), ...s.seen.filter(isDoing), ...s.seen.filter((w) => !isThing(w) && !isDoing(w))];
      const [free, used] = [sorted.filter((w) => !taken(w)), sorted.filter((w) => taken(w))];
      const { bed } = s;
      const canSwap = s.step > from('small') && bed?.row.includes(sign) && isThing(gloss) && lit(s.yard);
      const onWall = s.wall.filter((l, i) => lineSeen(s, i) && l.row.includes(sign)).length;
      return h('section', { class: 'page word-page', 'data-asks': true, 'aria-label': `What ${shapeOf(sign)} means` },
        h('div', { class: 'top' }, mark(sign, 'big'), h('p', {}, `${cap(shapeOf(sign))} means `, h('b', {}, gloss ? sayIt(gloss) : '…')),
          h('button', { class: 'shut', 'data-at': 'shut', 'aria-label': 'Done writing', onclick: () => { word = undefined; redraw(); } }, 'Done')),
        !!gloss && isMade(gloss) && h('p', { class: 'note' }, `First “${partsOf(gloss)[0]}”, and then “${partsOf(gloss)[1]}”.`),
        host.habits(sign, shapeOf(sign)) ?? false,
        can && free.length > 0 && h('div', { class: 'chips', role: 'group', 'aria-label': 'Words that are under no other sign' }, ...free.map(chip)),
        can && used.length > 0 && h('details', { open: every, ontoggle: (e: Event) => { every = (e.currentTarget as HTMLDetailsElement).open; } },
          h('summary', { 'data-at': 'every' }, free.length > 0 ? 'Or a word from under another sign' : 'Every word is under some sign. Take one from there'),
          h('div', { class: 'chips', role: 'group', 'aria-label': 'Words from under other signs' }, ...used.map(chip))),
        canSwap ? h('div', { class: 'chips swap', role: 'group', 'aria-label': 'On this stone alone' }, h('span', {}, `On this stone, read ${sayIt(gloss)} for`),
          ...s.signs.map((x) => s.gloss[x]).filter((w): w is Word => isThing(w) && w !== gloss).map((w) => h('button', { class: 'chip', 'data-at': `swap-${w}`, onclick: () => { host.deed('swap', { this: gloss, that: w }); word = undefined; redraw(); } }, sayIt(w)))) : false,
        gloss === 'eat' || gloss === 'become' ? orderOf(s) : false,
        all.length > 0 ? h('div', { class: 'proof' }, ...all.map((e) => entry(s, e))) : h('p', { class: 'note' }, s.signs.includes(sign) ? 'It has not been said yet, so nobody knows.' : 'It has not been on a stone yet. Whoever is behind the wall is saving it up.'),
        onWall > 0 && h('p', { class: 'note' }, `It stands in ${onWall === 1 ? 'one line' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][onWall]} lines`} of the wall.`));
    }

    return {
      draw(life) {
        const s = state(life);
        const night = !lit(s.yard);
        // Whoever begins to want something is read first, whatever somebody had turned to before.
        const plot = s.longing.on?.plot;
        if (plot && plot !== wanted) turned = undefined;
        wanted = plot;
        const print = JSON.stringify([s.yard, s.bed, s.shelf, s.nails, s.gloss, s.first, s.signs, s.seen, s.book[0]?.id, s.wall, s.lines, s.moonlit, s.step, s.still > 0, s.ready, page, word, row, writing, habits(), night, s.cut, s.own, !!s.own && s.own.till > life.now, chalk, page === 'cut' && Math.min(DEAREST, life.ennui), s.below, s.coined.want, s.longing, s.broken, isNews(s), turned, sayLonging(s, 'habit')?.fresh, s.coined.tried.length, canLay(s), s.coined.name, s.coined.line, life.now < s.coined.up, fresh(s) && s.coined.just, s.below.been > 0 && isWornOut(s, life.now), s.below.down && life.habits.map((x) => [x.id, x.name])]);
        if (print === drawn) return;
        if (page === 'cut' && !chiselled(s)) page = 'wall';
        if (s.below.down !== (page === 'below')) [page, word] = [s.below.down ? 'below' : 'own', undefined];
        drawn = print;
        const said = s.book[0];
        if (said && said.id !== last) [last, heard.textContent] = [said.id, `${happened(said)}${isGuess(s, said.row) ? ` ${sayGuess(s)}` : ''}`];
        const light = document.getElementById('game')!.classList;
        const under = page === 'below';
        light.toggle('night', under ? s.below.lamp !== 'moon' : night);
        light.toggle('under-floor', under);
        // The stone is dealt with where the stone is.
        light.toggle('elsewhere', page !== 'stone' || (!!word && !night));
        // Whoever cuts a line has a hand for nothing else.
        light.toggle('carving', page === 'cut' && !word);
        light.toggle('moon', under ? s.below.lamp === 'moon' : !night && !(s.yard.fire.n > 0 && s.yard.fire.awake));
        const at = (document.activeElement as HTMLElement | null)?.dataset?.at;
        const scroll = root.querySelector('.page:not(.side)')?.scrollTop ?? 0;
        // What lies there to be cut stays under the finger, whatever is put on the wall above it.
        const scraps = () => root.querySelector<HTMLElement>('.scraps')?.offsetTop ?? 0;
        const cards = () => [...root.querySelectorAll<HTMLElement>('.scrap')].filter((x) => !x.closest('details:not([open])'));
        const [lay, nth] = [scraps(), cards().findIndex((x) => x === document.activeElement)];
        const here = `${page} ${word}`;
        const whole = s.wall.filter((l, i) => lineSeen(s, i) && lineRead(s, l)).length;
        const tab = ([id, say]: readonly [Page, string]) => h('button', { 'data-at': `tab-${id}`, 'data-want': id === 'wall' && page !== 'wall' && page !== 'cut' && chiselled(s) && 'line', 'aria-current': (page === id || (page === 'cut' && id === 'wall') || (page === 'words' && id === 'own')) && !word ? 'page' : undefined, onclick: () => go(id) }, say,
          id === 'stone' && !!s.bed?.news && (page !== 'stone' || !!word) && h('small', { class: 'new' }, ' new'),
          id === 'own' && s.step > from('water') && s.signs.length < 9 && s.book.every((e) => e.by !== 'you') && h('small', { class: 'new' }, ' new'),
          id === 'wall' && chiselled(s) && page !== 'cut' ? h('small', { class: 'new' }, ' room') : id === 'wall' && whole > 0 ? h('small', {}, ` ${whole} of ${s.moonlit ? s.wall.length : s.wall.length - 1}`) : false);
        const main = word && !(night && page === 'stone') ? wordPage(s, word) : { stone: stonePage, own: ownPage, words: wordsPage, book: bookPage, wall: wallPage, cut: cutPage, below: () => belowPage(s, life, host, heaps, redraw) }[page](s);
        // What was said, and whatever covers the stone, is read or written at leisure. Nobody can cut in the dark, and somebody has to be able to end that.
        main.toggleAttribute('data-still', main.matches(lit(s.yard) ? '.word-page, .words-page, .book-page, .cut-page, .below-page' : '.word-page, .words-page, .book-page, .below-page'));
        // On a desk everything lies side by side.
        const side = h('div', { class: 'side' }, ...((page === 'wall' && !word) ? [bookPage(s)] : [wallPage(s), bookPage(s)]).map((x) => (x.classList.add('side'), x)));
        const more = main.classList.contains('stone-page') ? beyond(main, () => [...main.querySelectorAll('.stone, summary, .shelf, .nail')].filter((x) => !x.matches('details:not([open]) :not(summary)'))) : undefined;
        root.replaceChildren(frieze(s), h('nav', { class: 'leaves', 'aria-label': 'What to look at' }, ...PAGES.filter(([id]) => shows(s, id)).map(tab)), more?.el ?? main, side);
        if (under) wholeRows(main)(main);
        places.set(before, scroll);
        // Whoever has written a word goes on where they were.
        if (here === before || before.startsWith(`${page} s`)) main.scrollTop = (places.get(here) ?? 0) + (under && lay > 0 && scraps() > 0 ? scraps() - lay : 0);
        else if (page === 'wall' && !word) {
          // It opens where it last gave in.
          const line = (main.querySelector('.room') ?? main.querySelector('.floor') ?? main.querySelector('.own') ?? main.children[s.lines.at(-1) ?? 0]) as HTMLElement | undefined;
          if (line) main.scrollTop = line.offsetTop - main.offsetTop - (main.clientHeight - line.offsetHeight) / 2;
        }
        // Whoever has opened a heap wants to see what lies in it.
        const heap = under && heaps.good !== opened ? main.querySelector<HTMLElement>('details[open] > .scrap')?.parentElement : undefined;
        opened = heaps.good;
        if (heap) main.scrollTop = heap.offsetTop - main.offsetTop;
        // What it says is there before the focus goes back to it.
        more?.look();
        before = here;
        // What lies beside it on a desk is there on a phone as well, but not to be seen.
        const shown = (x: string) => [...root.querySelectorAll<HTMLElement>(`[data-at="${x}"]`)].find((el) => el.offsetParent !== null);
        if (nth >= 0 && at && !shown(at)) (cards()[nth] ?? shown('climb'))?.focus({ preventScroll: true });
        else if (at) (shown(at) ?? shown(at === 'shut' ? origin : 'shut') ?? main.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
      },
      destroy() {
        document.getElementById('game')!.classList.remove('night', 'moon', 'elsewhere', 'carving', 'under-floor');
        root.remove();
        heard.remove();
      },
    };
  },
};
