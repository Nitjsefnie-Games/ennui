import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { beyond } from '../../ui/beyond.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { bodyArt, HEIGHT, shapeOf, signArt, WIDTH } from './art.ts';
import { agrees, lineRead, lineSeen, sayReading, SHELF, STEPS, writable, type Cipher, type Entry, type Stone } from './rules.ts';
import { isDoing, isThing, sayEvent, sayOrder, sayOut, WORD_SAY, type Sign, type Word } from './tongue.ts';
import { lit, YARD } from './yard.ts';

const state = (life: Life) => life.pastimes.cipher!.s as Cipher;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
type Page = 'stone' | 'own' | 'book' | 'wall';
const PAGES: readonly [Page, string][] = [['stone', 'The stone'], ['own', 'Your words'], ['book', 'What was said'], ['wall', 'The wall']];
/** The longest row somebody can lay out. */
const LONGEST = 7;

/** What came of a row, as it was seen. */
const happened = (e: Entry): string =>
  (e.when ? `It hangs on a nail now. Each time ${sayEvent(e.when)}: ${e.out.map(sayOrder).join(' ')}` : e.out.map(sayOut).join(' '));
const HAPPENED = 'What happened: ';
const from = (id: string) => STEPS.findIndex((x) => x.id === id);

export const cipherView: View = {
  describe(life) {
    const s = state(life);
    const yard = YARD.filter((w) => s.yard[w].n > 0).map((w) => {
      const it = s.yard[w];
      return [it.n === 2 ? 'many' : '', ['small', '', 'large'][it.big], w, it.up && w !== 'moon' ? 'in the air' : !it.up && w === 'moon' ? 'on the ground' : '', it.awake ? (w === 'door' ? 'open' : '') : w === 'door' ? 'shut' : 'asleep'].filter(Boolean).join(' ');
    });
    const stone = !lit(s.yard) ? 'It is too dark to read.' : s.bed ? `The stone says: ${s.bed.row.map((x) => (s.gloss[x] ? WORD_SAY[s.gloss[x]!] : shapeOf(x))).join(', ')}.` : 'There is no stone in front of you.';
    return `In the yard: ${yard.join(', ') || 'nothing'}. ${stone}`;
  },
  now(life) {
    const s = state(life);
    const there = YARD.filter((w) => s.yard[w].n > 0);
    const list = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
    const asleep = there.filter((w) => !s.yard[w].awake && w !== 'door').map((w) => `the ${w}`);
    return `${!lit(s.yard) ? 'It is too dark to read.' : s.bed ? 'A stone lies in front of you.' : 'There is light to read by.'} ${there.length === 0 ? 'Nobody is left in the yard' : asleep.length === 0 ? 'Everybody in the yard is awake'
      : asleep.length > 3 ? 'Most of the yard is asleep' : `${cap(list(asleep))} ${asleep.length === 1 ? 'is' : 'are'} asleep`}.`;
  },
  nothing: [
    'Nothing moves in the yard.',
    'It makes a small sound on the stone, and that is all.',
    'Whoever is behind the wall has stopped to listen, and goes on.',
  ],
  left(life) {
    const s = state(life);
    if (isDone(life, 'cipher')) return 'Everything on the wall has been said, and whoever is behind it goes on talking.';
    return s.door ? 'There is a door in the wall, and nobody has been through it.' : s.read ? 'You can read the whole of the wall, and it is still waiting.' : s.lines.length > 0 ? 'The wall has begun to give in, and has not said everything.' : 'There is writing on the wall that you cannot read yet.';
  },

  mount(stage, host) {
    const root = h('div', { class: 'slab' });
    /** What came of the last thing said, for whoever cannot see the yard. It stays put, or it would not be read out. */
    const heard = h('p', { class: 'unseen', role: 'status' });
    stage.append(root, heard);
    let last = state(host.life()).book[0]?.id;
    let page: Page = 'stone';
    /** The sign whose slip is being written. */
    let word: Sign | undefined;
    /** Where the finger was when it was opened, to go back there. */
    let origin = '';
    /** Whether the words under other signs are laid out as well. */
    let every = false;
    let row: Sign[] = [];
    /** Whether pressing a sign among one's own writes under it, or lays it out. */
    let writing = false;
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

    const mark = (sign: Sign, cls = '') => {
      const el = h('i', { class: `glyph ${cls}` });
      el.innerHTML = signArt(sign);
      return el;
    };
    /** A sign with its slip under it, to be pressed. */
    const signButton = (s: Cipher, sign: Sign, at: string, press: () => void, label: string) => {
      const gloss = s.gloss[sign];
      return h('button', { class: `sign${gloss ? '' : ' open'}${word === sign ? ' chosen' : ''}`, 'data-at': at, 'aria-label': `${cap(shapeOf(sign))}, ${gloss ? `read as ${WORD_SAY[gloss]}` : 'no word yet'}. ${label}`, onclick: press },
        mark(sign), h('span', { class: 'slip' }, gloss ? (gloss === 'then' ? 'then' : WORD_SAY[gloss]) : '?'));
    };
    const rowOf = (s: Cipher, signs: readonly Sign[], cls = '') => h('span', { class: `row-of ${cls}`, 'aria-hidden': 'true' }, ...signs.map((x) => mark(x, s.gloss[x] ? '' : 'open')));

    const frieze = (s: Cipher) => {
      const el = h('div', { class: 'frieze', 'aria-hidden': 'true' });
      el.innerHTML = `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}"><path class="ground" d="M2 101H390"/>${YARD.map((w, i) =>
        (s.seen.includes(w) || s.yard[w].n > 0 ? bodyArt(w, i, s.yard[w], s.signs.find((x) => s.gloss[x] === w)) : '')).join('')}</svg>`;
      return el;
    };

    /** What a row says as the player reads it, and what came of it when it was said. */
    const entry = (s: Cipher, e: Entry) => {
      const ok = agrees(s, e);
      return h('div', { class: `entry${ok === true ? ' fits' : ok === false ? ' off' : ''}` },
        h('span', { class: 'row-of' }, ...e.row.map((x, i) => h('button', { class: `mini${s.gloss[x] ? '' : ' open'}`, 'data-at': `said-${e.id}-${i}`, 'aria-label': `${cap(shapeOf(x))}, ${s.gloss[x] ? `read as ${WORD_SAY[s.gloss[x]!]}` : 'no word yet'}. Write under it.`, onclick: () => { if (word !== x) open(x); } }, mark(x)))),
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
        : bed ? face(bed.row, `${bed.hand} hard${bed.hard}`, s.ready ? 'A habit of yours is drawing breath to say it.' : bed.yours && habits() ? 'This one has been cut for you, and your habits leave it alone.' : bed.news && habits() ? 'There is something new on this one. It waits for you, and your habits leave it alone.' : bed.row.join(' ') === bed.was ? '' : 'Not as it was cut, but as you read it.', h('p', { class: 'read' }, bed.row.length === 0 ? 'There is nothing on it.' : h('small', {}, 'You read: '), sayReading(s, bed.row)))
          : last ? face(last.row, 'said', '', h('p', { class: 'was' }, h('small', {}, HAPPENED), happened(last)),
            h('p', { class: 'note' }, s.still > 0 ? 'No stone comes. Nobody is carving.' : last.row.filter((x) => !s.gloss[x]).length > 1 ? 'Touch a sign to write under it. It could be either way round.' : last.row.some((x) => !s.gloss[x]) ? 'Touch a sign to write under it what it means.' : 'The next stone is still being cut.'))
            : h('div', { class: 'stone empty' }, h('p', {}, 'Something is being pushed through the wall.'));
      return h('section', { class: 'page stone-page', 'aria-label': 'The stone' }, now,
        (s.shelf.length > 0 || s.nails.length > 0) && h('div', { class: 'ledge' },
          s.shelf.length > 0 && h('div', { class: 'shelf' }, h('small', {}, `On the shelf, ${s.shelf.length} of ${SHELF}`), ...s.shelf.map((x: Stone) =>
            h('button', { class: `little ${x.hand}`, 'data-at': `shelf-${x.id}`, 'aria-label': `Take down: ${dark ? 'too dark to read' : sayReading(s, x.row)}`, onclick: () => host.deed('take', { which: String(x.id) }) }, rowOf(s, x.row)))),
          ...s.nails.map((n) => h('p', { class: 'nail' }, h('span', {}, h('small', {}, 'On a nail: '), sayReading(s, n.row)), h('button', { 'data-at': `nail-${n.id}`, 'aria-label': `Take down: ${sayReading(s, n.row)}`, onclick: () => host.deed('off', { nail: String(n.id) }) }, 'Take it down')))));
    }

    function ownPage(s: Cipher): HTMLElement {
      row = row.filter((x) => s.signs.includes(x));
      if (s.step <= from('water')) return h('section', { class: 'page own-page', 'aria-label': 'Your words' }, h('p', { class: 'note' }, 'You do not know enough of it yet to say anything yourself.'));
      const say = () => {
        host.deed('speak', { who: `=${row.join(' ')}`, does: 'name', whom: 'none' });
        row = [];
        redraw();
      };
      const last = s.book.find((e) => e.by === 'you');
      return h('section', { class: 'page own-page', 'aria-label': 'Your words' },
        h('div', { class: 'laid', role: 'group', 'aria-label': 'What you are going to say' },
          h('div', { class: 'signs' }, ...(row.length > 0 ? row.map((x, i) => signButton(s, x, `row-${i}`, () => { row.splice(i, 1); redraw(); }, 'Take it out.'))
            : [h('p', { class: 'note' }, last ? `${happened(last)} Lay out what to say next.` : 'Lay out signs in a row and say them. One alone will do.')])),
          h('button', { class: 'main', 'data-at': 'speak', disabled: row.length === 0, onclick: say }, 'Say it')),
        row.length > 0 && h('p', { class: 'read' }, h('small', {}, row.length === LONGEST ? 'As much as fits into one breath: ' : 'As you read it: '), sayReading(s, row)),
        h('div', { class: 'mode', role: 'group', 'aria-label': 'What touching a sign does' }, h('small', {}, 'Touch a sign to'),
          ...([[false, 'lay it out'], [true, 'write under it']] as const).map(([on, say2]) => h('button', { class: 'chip', 'data-at': `mode-${on}`, 'aria-pressed': String(writing === on), onclick: () => { writing = on; redraw(); } }, say2))),
        h('div', { class: 'tray', role: 'group', 'aria-label': 'Every sign you have seen' }, ...s.signs.map((x) => signButton(s, x, `tray-${x}`,
          () => { if (writing) return open(x); if (row.length < LONGEST) row.push(x); redraw(); }, writing ? 'Write under it.' : 'Add it.'))));
    }

    /** Which of two that are named does it, as far as the player knows. */
    const orderOf = (s: Cipher) => s.words.includes('eat') && h('div', { class: 'order', role: 'group', 'aria-label': 'Of two that are named, which comes first' },
      h('span', {}, 'Of two that are named, first comes '),
      ...([['doer', 'whoever does it'], ['done', 'whoever it is done to']] as const).map(([k, say]) =>
        h('button', { class: 'chip', 'data-at': `order-${k}`, 'aria-pressed': String(s.first === k), onclick: () => host.deed('gloss', { sign: 'order', word: k }) }, say)));

    const bookPage = (s: Cipher) => h('section', { class: 'page book-page', 'aria-label': 'What was said' }, orderOf(s),
      s.book.length === 0 && h('p', { class: 'note' }, 'Nothing has been said yet.'), ...s.book.map((e) => entry(s, e)));

    const wallPage = (s: Cipher) => h('section', { class: 'page wall-page', 'aria-label': 'The wall' }, ...s.wall.map((l, i) => (lineSeen(s, i)
      ? h('div', { class: `line${s.lines.includes(i) ? ' given' : ''}${lineRead(s, l) ? ' whole' : ''}` }, h('div', { class: 'signs' }, ...l.row.map((x, k) => signButton(s, x, `wall-${i}-${k}`,
        () => open(x), 'Write under it.'))),
      s.lines.includes(i) && h('p', { class: 'read' }, sayReading(s, l.row), l.name !== '' && h('small', {}, ` You called it “${l.name}”.`)))
      : s.lines.length === i && h('p', { class: 'note' }, 'Below this the wall is smooth, by this light.'))));

    function wordPage(s: Cipher, sign: Sign): HTMLElement {
      const gloss = s.gloss[sign];
      const taken = (w: Word) => Object.keys(s.gloss).find((x) => x !== sign && s.gloss[x] === w);
      const can = writable(s).includes(sign);
      const chip = (w: Word) => h('button', { class: `chip${taken(w) ? ' taken' : ''}`, 'data-at': `chip-${w}`, 'aria-pressed': String(gloss === w), 'aria-label': `${WORD_SAY[w]}${taken(w) ? `, now under ${shapeOf(taken(w)!)}` : ''}`,
        onclick: () => host.deed('gloss', { sign, word: gloss === w ? '' : w }) }, WORD_SAY[w], taken(w) ? mark(taken(w)!) : false);
      const all = s.book.filter((e) => e.row.includes(sign));
      const sorted = [...s.seen.filter(isThing), ...s.seen.filter(isDoing), ...s.seen.filter((w) => !isThing(w) && !isDoing(w))];
      const [free, used] = [sorted.filter((w) => !taken(w)), sorted.filter((w) => taken(w))];
      const { bed } = s;
      const canSwap = s.step > from('small') && bed?.row.includes(sign) && isThing(gloss) && lit(s.yard);
      const onWall = s.wall.filter((l, i) => lineSeen(s, i) && l.row.includes(sign)).length;
      return h('section', { class: 'page word-page', 'aria-label': `What ${shapeOf(sign)} means` },
        h('div', { class: 'top' }, mark(sign, 'big'), h('p', {}, `${cap(shapeOf(sign))} means `, h('b', {}, gloss ? WORD_SAY[gloss] : '…')),
          h('button', { class: 'shut', 'data-at': 'shut', 'aria-label': 'Done writing', onclick: () => { word = undefined; redraw(); } }, 'Done')),
        host.habits(sign, shapeOf(sign)) ?? false,
        can && free.length > 0 && h('div', { class: 'chips', role: 'group', 'aria-label': 'Words that are under no other sign' }, ...free.map(chip)),
        can && used.length > 0 && h('details', { open: every, ontoggle: (e: Event) => { every = (e.currentTarget as HTMLDetailsElement).open; } },
          h('summary', { 'data-at': 'every' }, free.length > 0 ? 'Or a word from under another sign' : 'Every word is under some sign. Take one from there'),
          h('div', { class: 'chips', role: 'group', 'aria-label': 'Words from under other signs' }, ...used.map(chip))),
        canSwap ? h('div', { class: 'chips swap', role: 'group', 'aria-label': 'On this stone alone' }, h('span', {}, `On this stone, read ${WORD_SAY[gloss]} for`),
          ...s.signs.map((x) => s.gloss[x]).filter((w): w is Word => isThing(w) && w !== gloss).map((w) => h('button', { class: 'chip', 'data-at': `swap-${w}`, onclick: () => { host.deed('swap', { this: gloss, that: w }); word = undefined; redraw(); } }, WORD_SAY[w]))) : false,
        gloss === 'eat' || gloss === 'become' ? orderOf(s) : false,
        all.length > 0 ? h('div', { class: 'proof' }, ...all.map((e) => entry(s, e))) : h('p', { class: 'note' }, s.signs.includes(sign) ? 'It has not been said yet, so nobody knows.' : 'It has not been on a stone yet. Whoever is behind the wall is saving it up.'),
        onWall > 0 && h('p', { class: 'note' }, `It stands in ${onWall === 1 ? 'one line' : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][onWall]} lines`} of the wall.`));
    }

    return {
      draw(life) {
        const s = state(life);
        const night = !lit(s.yard);
        const print = JSON.stringify([s.yard, s.bed, s.shelf, s.nails, s.gloss, s.first, s.signs, s.seen, s.book[0]?.id, s.wall, s.lines, s.moonlit, s.step, s.still > 0, s.ready, page, word, row, writing, habits(), night]);
        if (print === drawn) return;
        drawn = print;
        const said = s.book[0];
        if (said && said.id !== last) [last, heard.textContent] = [said.id, happened(said)];
        const light = document.getElementById('game')!.classList;
        light.toggle('night', night);
        // The stone is dealt with where the stone is.
        light.toggle('elsewhere', page !== 'stone' || (!!word && !night));
        light.toggle('moon', !night && !(s.yard.fire.n > 0 && s.yard.fire.awake));
        const at = (document.activeElement as HTMLElement | null)?.dataset?.at;
        const scroll = root.querySelector('.page:not(.side)')?.scrollTop ?? 0;
        const here = `${page} ${word}`;
        const whole = s.wall.filter((l, i) => lineSeen(s, i) && lineRead(s, l)).length;
        const tab = ([id, say]: readonly [Page, string]) => h('button', { 'data-at': `tab-${id}`, 'aria-current': page === id && !word ? 'page' : undefined, onclick: () => go(id) }, say,
          id === 'stone' && !!s.bed?.news && (page !== 'stone' || !!word) && h('small', { class: 'new' }, ' new'),
          id === 'own' && s.step > from('water') && s.signs.length < 9 && s.book.every((e) => e.by !== 'you') && h('small', { class: 'new' }, ' new'),
          id === 'wall' && whole > 0 ? h('small', {}, ` ${whole} of ${s.moonlit ? s.wall.length : s.wall.length - 1}`) : false);
        const main = word && !(night && page === 'stone') ? wordPage(s, word) : { stone: stonePage, own: ownPage, book: bookPage, wall: wallPage }[page](s);
        // On a desk everything lies side by side.
        const side = h('div', { class: 'side' }, ...(page === 'wall' && !word ? [bookPage(s)] : [wallPage(s), bookPage(s)]).map((x) => (x.classList.add('side'), x)));
        const more = main.classList.contains('stone-page') ? beyond(main, () => main.querySelectorAll('.stone, .shelf, .nail')) : undefined;
        root.replaceChildren(frieze(s), h('nav', { class: 'leaves', 'aria-label': 'What to look at' }, ...PAGES.map(tab)), more?.el ?? main, side);
        places.set(before, scroll);
        // Whoever has written a word goes on where they were.
        if (here === before || before.startsWith(`${page} s`)) main.scrollTop = places.get(here) ?? 0;
        else if (page === 'wall' && !word) {
          // It opens where it last gave in.
          const line = main.children[s.lines.at(-1) ?? 0] as HTMLElement | undefined;
          if (line) main.scrollTop = line.offsetTop - main.offsetTop - (main.clientHeight - line.offsetHeight) / 2;
        }
        // What it says is there before the focus goes back to it.
        more?.look();
        before = here;
        // What lies beside it on a desk is there on a phone as well, but not to be seen.
        const shown = (x: string) => [...root.querySelectorAll<HTMLElement>(`[data-at="${x}"]`)].find((el) => el.offsetParent !== null);
        if (at) (shown(at) ?? shown(at === 'shut' ? origin : 'shut') ?? main.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
      },
      destroy() {
        document.getElementById('game')!.classList.remove('night', 'moon', 'elsewhere');
        root.remove();
        heard.remove();
      },
    };
  },
};
