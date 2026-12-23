import { ALOUD } from '../core/chronicle.ts';
import type { Game } from '../core/game.ts';
import type { Life, Story, Tale } from '../core/types.ts';
import { before, booksOf, howNow, isAccount, isFound, isPlain, MOST_TELLERS, NARRATOR, plain, rowsIn, sameKind, sayLine, tell, tellBy, tellingOf, type About, type Line, type TellDo, type Told, type Teller, type TellIf, type TellWhen } from '../twists/telling.ts';
import { h, reduced } from './dom.ts';
import type { Session } from './session.ts';
import { whole as readWhole } from './whole.ts';
import { nameIn } from './words.ts';

export interface Around {
  game: Game;
  session: Session;
  open(title: string, body: HTMLElement): void;
  shown(): string;
  /** A line in the words it has where the player is. */
  say(tale: Tale): string;
  deed(key: string, args?: Record<string, string>): void;
}

const WHEN: Record<TellWhen, string> = { any: 'something happens', wrong: 'something goes wrong', habit: 'a habit says how it did' };
const DO: Record<TellDo, string> = { say: 'say it', first: 'say it first', short: 'say it in a few words', count: 'only count it' };
type Say = [value: string, say: string, group?: string];
const STEM: Record<About, [string, string]> = {
  often: ['if it happens', 'if it does not happen'], worth: ['if it matters', 'if it does not matter'], at: ['if it is at', 'if it is not at'],
  by: ['if it is the doing of', 'if it is not the doing of'], what: ['if it is', 'if it is anything but'], like: ['if its like is', 'if its like is not'], you: ['if you are', 'if you are not'],
};
/** What can be asked of a habit, and in which words. */
const OF_HABITS: Partial<typeof STEM> = { by: ['if it is', 'if it is not'], often: ['if it did something', 'if it did not do anything'], at: ['if it is for', 'if it is not for'], you: STEM.you };
const VALUES: Partial<Record<About, Say[]>> = {
  often: [['1', 'only once'], ['3', 'three times or more'], ['10', 'ten times or more'], ['50', 'fifty times or more'], ['more', 'more than the night before'], ['less', 'less than the night before']],
  worth: [['2', 'at least a little'], ['5', 'at least somewhat'], ['8', 'a good deal'], ['12', 'more than most things']],
  like: [['new', 'new to you']], you: [['there', 'there'], ['gone', 'gone']],
};
const DID: Say[] = [['0', 'not at all'], ...VALUES.often!.slice(0, 4)];
const stemsOf = (x: Teller): Partial<typeof STEM> => (x.when === 'habit' ? OF_HABITS : STEM);
/** So many lines of a story are in sight over the cards, as it was told and as it would be. */
const SHOWN = [3, 5] as const;
/** As many of these lines as there is room for, in their order: the first, whatever is new among them, and then the others. */
export function inSight<T>(lines: readonly T[], isNew: (x: T) => boolean, most: number): T[] {
  if (lines.length <= most) return [...lines];
  const wanted = [lines[0]!, ...lines.slice(1).filter(isNew), ...lines.slice(1).filter((x) => !isNew(x))].slice(0, most - 1);
  return lines.filter((x) => wanted.includes(x));
}

type Cards = Pick<Teller, 'when' | 'ifs' | 'dos'>;
/** What is offered to whoever wants something told differently, one after the other. The first needs a night before. */
const OFFERS: readonly Cards[] = [
  { when: 'any', ifs: [{ about: 'often', v: 'more' }], dos: ['first'] },
  { when: 'wrong', ifs: [{ about: 'often', v: '1' }], dos: ['first'] },
  { when: 'any', ifs: [{ about: 'often', v: '1' }], dos: ['first', 'short'] },
  { when: 'habit', ifs: [{ about: 'by', v: 'last3' }], dos: ['first'] },
];
const cardsOf = ({ when, ifs, dos }: Cards) => JSON.stringify([when, ifs, dos]);

/** What is told, and how: on the page, in the Chronicle, and where the player says so. */
export class Tellers {
  readonly #to: Around;
  /** Lines that are to be said in a few words. */
  readonly #short = new WeakSet<Tale>();
  constructor(to: Around) { this.#to = to; }

  get #life(): Life { return this.#to.session.life; }
  get #all(): Teller[] { return tellingOf(this.#life)?.tellers ?? [plain()]; }
  /** Whether nobody has said how it is to be told. */
  get asEver(): boolean { return isPlain(this.#all); }
  get #known(): boolean { return tellingOf(this.#life)?.asked === true; }

  /** What is said aloud of something that has just been written down: nothing, or a line. What is to come first weighs as much as one that is `grave`. */
  hear(tale: Tale, grave: number): Tale[] {
    const how = howNow(this.#to.game.pastimes, this.#life, tale);
    if (!how.say) return [];
    const said = { ...tale, w: Math.max(tale.w, how.first !== undefined ? grave : ALOUD) };
    if (how.short) this.#short.add(said);
    return [said];
  }
  aloud(tale: Tale, text: string): string {
    return this.#short.has(tale) ? sayLine(this.#to.game.pastimes, { t: tale, n: 1, short: true }, text) : text;
  }

  /** What there is to say of a story, and what is left out. */
  tell(story: Story): Told {
    return tell(this.#to.game.pastimes, this.#life, story);
  }
  say(line: Line, text = this.#to.say(line.t)): string {
    return sayLine(this.#to.game.pastimes, line, text);
  }

  /** The way to it from the page of habits. */
  entry(): HTMLElement | false {
    const n = this.#all.filter((x) => x.on).length;
    return this.#known && h('div', { class: 'row' }, h('button', { onclick: () => this.open() }, 'How it is told'), h('span', { class: 'note' }, n === 0 ? 'by nobody' : isPlain(this.#all) ? 'by one that has always done it' : n === 1 ? 'by one of them' : `by ${n} of them`));
  }

  /** What stands at the end of a story: that somebody has told it, for whoever reads that far, and after that what was not told. */
  end({ rest, gaps }: Told, behind: (tale: Tale) => HTMLElement, last: boolean): HTMLElement | false {
    const { game: { pastimes }, deed, say } = this.#to;
    const s = tellingOf(this.#life);
    if (last && s && isFound(s)) {
      return h('p', { class: 'note who-tells' }, `And ${s.said} things that were said. Nobody has ever asked by whom. `, h('button', { onclick: () => this.#ask() }, 'By whom?'));
    }
    if (!this.#known) return false;
    const forgotten = gaps && h('p', { class: 'note' }, 'Whatever else was not said then nobody knows any more.');
    if (rest.length === 0) return forgotten;
    const list = h('div', {});
    return h('details', { class: 'untold', ontoggle: () => {
      if (list.childElementCount > 0) return;
      if (!s!.heard.includes('left')) deed('leaf');
      const places = [...new Set([...this.#life.deal, ...rest.map((x) => x.t.p)])];
      list.append(...places.map((p) => ({ name: pastimes.get(p)!.no > 0 ? pastimes.get(p)!.name : 'Elsewhere', all: rest.filter((x) => x.t.p === p) })).filter((x) => x.all.length > 0)
        .flatMap(({ name, all }) => [h('h4', {}, name), ...all.map((x) => this.line({ ...x, short: true }, x.only && x.n > 1 && pastimes.get(x.t.p)!.tales[x.t.kind]!.many ? '' : say(x.t), x.only ? h('p', {}) : behind(x.t), true))]), forgotten || '');
    } }, h('summary', {}, `What was not said: ${rest.length} ${rest.length === 1 ? 'thing' : 'things'}`), list);
  }
  /** One thing that was said, or was not, with what was behind it. One in a few words has the others in it. */
  line(line: Line, text: string, behind: HTMLElement, untold = false): HTMLElement {
    const { name, no, tales } = this.#to.game.pastimes.get(line.t.p)!;
    const said = [!untold && line.t.p !== this.#to.shown() && no > 0 && h('small', { class: 'of' }, `${name}: `), this.say(line, text)] as const;
    const more = this.#differently(line, untold);
    // What a habit goes on getting wrong is told in few words, and the habit still stands beside it.
    if (!line.short || line.again) return h('article', {}, h('p', {}, ...said), behind, more);
    return h('details', { class: `brief${untold && tales[line.t.kind]?.bad ? ' bad' : ''}` }, h('summary', {}, h('span', {}, ...said, untold && tales[line.t.kind]?.bad && h('span', { class: 'unseen' }, ' This went wrong.'))),
      !line.only && said[1] !== text && h('p', {}, text), behind, more);
  }
  /** From a line to the cards that would have it told in another way. */
  #differently(line: Line, untold = false): HTMLElement | false {
    const { p, kind, h: id } = line.t;
    if (!this.#known || (this.#to.game.pastimes.get(p)!.no < 0 && !isAccount(line.t))) return false;
    const more = (): Cards => (isAccount(line.t) ? { when: 'habit', ifs: [{ about: 'by', v: String(id) }], dos: ['first'] }
      : { when: 'any', ifs: [{ about: 'what', v: `${p}.${kind}` }], dos: [untold ? 'first' : line.short ? 'count' : 'short'] });
    return h('button', { class: 'differently', onclick: () => this.open(more()) }, untold ? 'Have it said' : 'Tell it differently');
  }

  /** Somebody has asked, and there it is. */
  #ask(): void {
    this.#to.deed('ask');
    const life = this.#life;
    const s = tellingOf(life)!;
    const busiest = life.habits.reduce<Life['habits'][number] | undefined>((a, b) => (a && a.done >= b.done ? a : b), undefined);
    this.#to.open('“Say it”', h('div', {},
      this.#cards(s.tellers.find((x) => x.id === NARRATOR)!),
      h('p', {}, `It has done this ${s.said} times.${busiest ? ` “${nameIn(this.#to.game, life, busiest)}”, which does more than any other habit of yours, has done what it does ${busiest.done} times.` : ''} You did not write this one. It does not say who did.`),
      h('p', { class: 'note' }, 'It can be rewritten like any of the others, and others can be put beside it. Whatever is not said can still be read, at the end of each story. All this can be found again at the top of your habits.'),
      h('div', { class: 'row foot' }, h('button', { class: 'main', onclick: () => this.open() }, 'See how it tells a night'))));
  }
  #cards(x: Teller): HTMLElement {
    return h('ol', { class: 'cards' }, h('li', { class: 'card when' }, `When ${WHEN[x.when]}`), ...x.ifs.map((c) => h('li', { class: 'card if' }, this.#sayIf(x, c))), ...x.dos.map((d) => h('li', { class: 'card do' }, DO[d])));
  }
  #sayIf(x: Teller, c: TellIf): string {
    return `${(stemsOf(x)[c.about] ?? STEM[c.about])[c.not ? 1 : 0]} ${this.#values(x, c.about, c.v).find(([v]) => v === c.v)![1]}`;
  }
  #sayTeller(x: Teller): string {
    return `When ${WHEN[x.when]}, ${[...x.ifs.map((c) => this.#sayIf(x, c)), ...x.dos.map((d) => DO[d])].join(', ')}.`;
  }

  /** What a card can be about. What it says `now` is always among them. */
  #values(x: Teller, about: About, now?: string): Say[] {
    const { game } = this.#to;
    const life = this.#life;
    const known: () => Say[] = () => {
      if (about === 'often' && x.when === 'habit') return DID;
      if (VALUES[about]) return VALUES[about];
      if (about === 'at') return life.deal.filter((p) => life.pastimes[p]).map((p) => [p, `the ${game.pastimes.get(p)!.name}`]);
      if (about === 'by') return [...(x.when === 'habit' ? [] : [['any', 'any habit'] as Say]), ['last', 'the one you wrote last'], ['last3', 'one of the last three you wrote'], ...life.habits.map((y): Say => [String(y.id), `“${nameIn(game, life, y)}”`])];
      const met = new Map(booksOf(tellingOf(life)!).flatMap((b) => [...rowsIn(b)].map(([name, [row]]) => [name, row!.t] as const)));
      return [...new Set([...met.keys(), ...(now ? [now] : [])])].flatMap((name): Say[] => {
        const [p, kind] = name.split('.') as [string, string];
        const many = game.pastimes.get(p)?.tales[kind]?.many;
        const say = many ?? (met.has(name) ? sayLine(game.pastimes, { t: met.get(name)!, n: 1, short: true }) : undefined);
        return say ? [[name, `“${say}”`, game.pastimes.get(p)!.name]] : [];
      }).sort((a, b) => a[1].localeCompare(b[1]));
    };
    const all = known();
    return now === undefined || all.some(([v]) => v === now) ? all : [[now, about === 'by' ? 'a habit since forgotten' : 'something that is not here'], ...all];
  }

  /** Where it is said how things are told, with the same night told before and after over the cards. `more` is one more that tells it. */
  open(more?: Cards): void {
    const life = this.#life;
    const story = this.#to.session.night() ?? life.story;
    const was = this.#all;
    const draft: Teller[] = structuredClone(was);
    const add = (x: Cards) => { draft.push({ ...x, id: Math.max(NARRATOR, ...draft.map((y) => y.id)) + 1, on: true }); };
    const room = () => draft.length < MOST_TELLERS;
    if (more && room()) add(more);
    /** Which of them is open to be rewritten. */
    let at = draft.length > was.length ? draft.length - 1 : -1;
    /** Whether the lines over the cards are to be read to their ends. */
    let whole = false;
    const { pastimes } = this.#to.game;
    const old = tellBy(pastimes, life, story, was).lines;
    // What is said of a change to whoever cannot see it stays where it is while all else is drawn anew.
    const [status, box] = [h('p', { class: 'unseen', role: 'status' }), h('div', {})];
    const list = (lines: readonly Line[], others: readonly Line[], kind: 'was' | 'now') => {
      const other = (x: Line) => !others.some((y) => sameKind(x, y));
      const seen = inSight(lines, other, SHOWN[kind === 'was' ? 0 : 1]);
      return h('ol', { class: kind }, lines.length === 0 && h('li', { class: 'more' }, 'Nothing.'),
        ...seen.map((x) => h('li', { class: other(x) ? 'other' : undefined }, this.say(x))),
        seen.length < lines.length && h('li', { class: 'more' }, `and ${lines.length - seen.length} more`));
    };
    /** The same for whoever cannot see it. */
    const sayChange = (now: readonly Line[]) => {
      const [come, gone] = [now.filter((x) => !old.some((y) => sameKind(x, y))), old.filter((x) => !now.some((y) => sameKind(x, y)))];
      if (now.length === 0) return 'Now nothing is said.';
      const begins = !old[0] || !sameKind(now[0]!, old[0]) ? ` It begins with: ${this.say(now[0]!)}` : '';
      return come.length + gone.length === 0 && !begins ? 'It is told as before.' : `Now ${now.length} said, ${come.length} of them new, and ${gone.length} left out.${begins}`;
    };

    const draw = (focus?: string, sweep = true) => {
      const now = tellBy(pastimes, life, story, draft);
      const same = JSON.stringify(was) === JSON.stringify(draft);
      const pick = (id: string, label: string, value: string, all: readonly Say[], set: (v: string) => void) => {
        const option = ([v, say]: Say) => h('option', { value: v, selected: v === value }, say);
        const groups = [...new Set(all.map((x) => x[2]))];
        const el = h('select', { 'data-at': id, 'aria-label': label, onchange: () => { set(el.value); draw(id); } },
          ...groups.flatMap((g) => { const of = all.filter((x) => x[2] === g).map(option); return g ? [h('optgroup', { label: g }, ...of)] : of; }));
        return readWhole(el);
      };
      const drop = (all: unknown[], i: number) => h('button', { class: 'drop', 'aria-label': 'Throw this card away', onclick: () => { all.splice(i, 1); draw('add'); } }, '×');
      const cards = (x: Teller, i: number) => [
        h('ol', { class: 'cards' },
          h('li', { class: 'card when' }, 'When ', pick('when', 'What to wait for', x.when, Object.entries(WHEN), (v) => {
            x.when = v as TellWhen;
            x.ifs = x.ifs.filter((c) => stemsOf(x)[c.about] && this.#values(x, c.about).some(([y]) => y === c.v));
          })),
          ...x.ifs.map((c, j) => h('li', { class: 'card if' },
            pick(`if${j}`, 'What to check', c.about + (c.not ? ' not' : ''), Object.entries(stemsOf(x)).flatMap(([about, [yes, no]]): Say[] => [[about, yes], [`${about} not`, no]]), (v) => {
              const [about, not] = v.split(' ') as [About, string?];
              x.ifs[j] = { about, ...(not && { not: true as const }), v: about === c.about ? c.v : this.#values(x, about)[0]![0] };
            }),
            pick(`if${j}-v`, 'Against what', c.v, this.#values(x, c.about, c.v), (v) => { c.v = v; }), drop(x.ifs, j))),
          ...x.dos.map((d, j) => h('li', { class: 'card do' }, 'then ', pick(`do${j}`, 'How to tell it', d, Object.entries(DO), (v) => { x.dos[j] = v as TellDo; }), x.dos.length > 1 && drop(x.dos, j)))),
        h('div', { class: 'row' },
          h('button', { 'data-at': 'add', onclick: () => { const about = (Object.keys(stemsOf(x)) as About[]).find((a) => !x.ifs.some((c) => c.about === a)) ?? 'you'; x.ifs.push({ about, v: this.#values(x, about)[0]![0] }); draw('add'); } }, '+ if'),
          h('button', { onclick: () => { x.dos.push(x.dos.includes('short') ? 'first' : 'short'); draw('add'); }, disabled: x.dos.length > 1 }, '+ then'),
          h('button', { 'data-at': 'on', onclick: () => { x.on = !x.on; draw('on'); } }, x.on ? 'Let it rest' : 'Wake it'),
          x.id === NARRATOR ? !isPlain([x]) && h('button', { onclick: () => { draft[i] = plain(); draw('add'); } }, 'As it always was')
            : h('button', { onclick: () => { draft.splice(i, 1); at = -1; draw('new'); } }, 'Throw it away'),
          i < draft.length - 1 && h('button', { onclick: () => { draft.push(...draft.splice(i, 1)); at = draft.length - 1; draw('add'); } }, 'Ask it last'))];
      const lit = list(now.lines, old, 'now');
      box.replaceChildren(
        h('section', { class: `last-night${whole ? ' whole' : ''}`, 'aria-label': story === life.story ? 'This visit, told' : 'Your last absence, told' },
          h('button', { 'data-at': 'whole', class: 'differently', onclick: () => { whole = !whole; draw('whole', false); } }, whole ? 'only the beginnings' : 'to the end of each line'),
          h('small', {}, same ? 'as it is told' : 'as it was told'), same ? list(old, old, 'now') : list(old, now.lines, 'was'),
          ...(same ? [] : [h('small', {}, 'like this'), lit])),
        ...draft.map((x, i) => h('details', {
          class: `habit${x.on ? '' : ' resting'}`, open: i === at,
          ontoggle: (e: Event) => {
            const { open } = e.currentTarget as HTMLDetailsElement;
            if (open === (i === at)) return;
            at = open ? i : -1;
            draw(`s${i}`, false);
          },
        }, h('summary', { 'data-at': `s${i}` }, h('span', {}, this.#sayTeller(x))), ...(i === at ? cards(x, i) : []))),
        h('button', { 'data-at': 'new', class: 'wide', disabled: !room(), onclick: () => {
          const free = OFFERS.filter((x) => (x !== OFFERS[0] || before(life, story)) && !draft.some((y) => cardsOf(y) === cardsOf(x)));
          add(structuredClone(free[0] ?? OFFERS[1]!));
          at = draft.length - 1;
          draw('when');
        } }, room() ? 'Have something told differently' : 'So many can tell it, and no more'),
        h('p', { class: 'note' }, 'All of them are asked, one after the other. Where they disagree, the last of them is right, and if several want something said first, the last of them has the first word. What is said in a few words leaves room for more. Whatever nobody says stands at the end of each story.'),
        h('div', { class: 'row foot' },
          h('button', { class: 'main', disabled: same, onclick: () => { this.#to.deed('tell', { all: JSON.stringify(draft) }); this.open(); } }, 'So be it'),
          h('button', { disabled: same, onclick: () => this.open() }, 'Leave it as it was')));
      status.textContent = same ? '' : sayChange(now.lines);
      if (focus) box.querySelector<HTMLElement>(`[data-at="${focus}"]`)?.focus();
      // It comes in from the side on which it begins, as a night does that is lived again.
      if (sweep && !same && !reduced()) lit.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 500, easing: 'ease-out' });
    };
    draw(undefined, !!more);
    this.#to.open('How it is told', h('div', { class: 'telling' }, status, box));
    if (more) box.querySelector<HTMLElement>('[data-at="do0"]')?.focus();
  }
}
