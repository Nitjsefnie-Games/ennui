/** The dead language: its words, its signs, and what a row of them says. Made anew from the seed of every life. */

export const THINGS = ['fire', 'water', 'tree', 'bird', 'wind', 'door', 'cat', 'moon', 'stone', 'me'] as const;
export type Thing = (typeof THINGS)[number];
export const DOINGS = ['come', 'go', 'sleep', 'grow', 'shrink', 'rise', 'fall', 'sing', 'eat', 'become'] as const;
export type Doing = (typeof DOINGS)[number];
export const MARKS = ['not', 'many', 'then'] as const;
export type Word = Thing | Doing | (typeof MARKS)[number];
export const WORDS: readonly Word[] = [...THINGS, ...DOINGS, ...MARKS];
/** One of the shapes in `art.ts`. */
export type Sign = string;

/** What each shape looks like, for as long as nobody knows what it means. None of them looks like what is in the yard. */
export const SHAPES = [
  'the comb', 'the hook', 'the ladder', 'the fork', 'the snail', 'the arrow', 'the cup', 'the bow', 'the kite', 'the chair', 'the key', 'the net',
  'the eye', 'the tooth', 'the bridge', 'the needle', 'the hourglass', 'the flag', 'the anchor', 'the table', 'the ring', 'the crossing', 'the stairs', 'the scales',
  'the basket', 'the rake', 'the bell', 'the bench', 'the button', 'the spoon', 'the tent', 'the wheel',
] as const;
export const shapeOf = (sign: Sign): string => SHAPES[Number(sign.slice(1))] ?? 'a scratch';

export const isThing = (w: Word | undefined): w is Thing => (THINGS as readonly string[]).includes(w ?? '');
export const isDoing = (w: Word | undefined): w is Doing => (DOINGS as readonly string[]).includes(w ?? '');
const TWO: readonly Doing[] = ['eat', 'become'];
/** Whether it is done to somebody. */
export const takesTwo = (d: Doing | ''): boolean => TWO.includes(d as Doing);

export interface Tongue {
  signs: Record<Word, Sign>;
  /** In what order who, does and whom stand. */
  order: 'wdo' | 'wod' | 'dwo' | 'dow' | 'owd' | 'odw';
  /** On which side of its word each of these marks stands. */
  not: 'before' | 'after';
  many: 'before' | 'after';
}
const ORDERS = ['wdo', 'wod', 'dwo', 'dow', 'owd', 'odw'] as const;

export function makeTongue(lot: (salt: number, n: number) => number): Tongue {
  const left = SHAPES.map((_, i) => `s${i}`);
  const signs = Object.fromEntries(WORDS.map((w, i) => [w, left.splice(lot(100 + i, left.length), 1)[0]!])) as Record<Word, Sign>;
  return { signs, order: ORDERS[lot(90, 6)]!, not: lot(91, 2) ? 'before' : 'after', many: lot(92, 2) ? 'before' : 'after' };
}

export const wordOf = (t: Tongue, sign: Sign): Word | undefined => WORDS.find((w) => t.signs[w] === sign);

/** One thing said. Without `w` it is said to everybody, and without `d` somebody is only named. */
export interface Clause {
  w: Thing | '';
  d: Doing | '';
  o: Thing | '';
  not?: true;
  many?: true;
}
export interface Sentence {
  /** What has to happen each time before the rest does. */
  when?: Clause;
  /** Whom it is addressed to, if somebody is named before all that. */
  to?: Thing;
  all: Clause[];
  /** Marks that lean on nothing. */
  stray: Word[];
}
export const clause = (w: Clause['w'], d: Clause['d'] = '', o: Clause['o'] = '', more: Pick<Clause, 'not' | 'many'> = {}): Clause => ({ w, d, o, ...more });

type Grammar = Pick<Tongue, 'order' | 'not' | 'many'>;
type Piece = { thing: Thing; many?: true } | { doing: Doing; not?: true };

/** Puts marks to the words they stand beside. */
function pieces(words: readonly Word[], g: Grammar, stray: Word[]): Piece[] {
  const all: Piece[] = [];
  let [not, many] = [false, false];
  words.forEach((w, i) => {
    if (isThing(w)) {
      const marked = g.many === 'before' ? many : words[i + 1] === 'many';
      all.push(marked ? { thing: w, many: true } : { thing: w });
      many = false;
    } else if (isDoing(w)) {
      const marked = g.not === 'before' ? not : words[i + 1] === 'not';
      all.push(marked ? { doing: w, not: true } : { doing: w });
      not = false;
    } else if (w === 'not') {
      if (g.not === 'before' ? isDoing(words[i + 1]) : isDoing(words[i - 1])) not = true;
      else stray.push(w);
    } else if (w === 'many') {
      if (g.many === 'before' ? isThing(words[i + 1]) : isThing(words[i - 1])) many = true;
      else stray.push(w);
    }
  });
  return all;
}

/** The clause that these pieces are, if they are exactly one. */
function oneClause(part: readonly Piece[], order: Tongue['order']): Clause | undefined {
  const doings = part.flatMap((p, i) => ('doing' in p ? [{ p, i }] : []));
  if (doings.length > 1) return undefined;
  if (doings.length === 0) {
    const [p] = part;
    return part.length === 1 && p && 'thing' in p ? clause(p.thing, '', '', p.many ? { many: true } : {}) : undefined;
  }
  const [{ p: { doing, not }, i: at }] = doings as [{ p: { doing: Doing; not?: true }; i: number }];
  const rest = part.filter((_, i) => i !== at) as { thing: Thing; many?: true }[];
  const marks = (who?: { many?: true }) => ({ ...(not ? { not } : {}), ...(who?.many ? { many: true as const } : {}) });
  if (rest.length === 0) return clause('', doing, '', marks());
  const [w, d, o] = ['w', 'd', 'o'].map((x) => order.indexOf(x)) as [number, number, number];
  if (rest.length === 1) {
    const [x] = rest as [{ thing: Thing; many?: true }];
    const side = (role: number) => (role < d) === (at === 1);
    if (side(w)) return clause(x.thing, doing, '', marks(x));
    return takesTwo(doing) && side(o) ? clause('', doing, x.thing, marks()) : undefined;
  }
  if (!takesTwo(doing) || at !== d) return undefined;
  const [who, whom] = w < o ? rest : [rest[1]!, rest[0]!];
  return clause(who!.thing, doing, whom!.thing, marks(who));
}

/** What a row says, word for word. Every row says something: what does not belong together is said one after another. */
export function parse(words: readonly Word[], g: Grammar): Sentence {
  const stray: Word[] = [];
  const cut = words.indexOf('then');
  const read = (part: readonly Word[]) => {
    const all: Clause[] = [];
    const list = pieces(part.filter((w) => w !== 'then'), g, stray);
    for (let i = 0; i < list.length;) {
      let n = Math.min(3, list.length - i);
      while (n > 1 && !oneClause(list.slice(i, i + n), g.order)) n -= 1;
      const c = oneClause(list.slice(i, i + n), g.order)!;
      all.push(c);
      // Only whoever does something can be many.
      if (!c.many && list.slice(i, i + n).some((p) => 'thing' in p && p.many)) stray.push('many');
      i += n;
    }
    return all;
  };
  if (cut < 0) return { all: read(words), stray };
  const [before, after] = [read(words.slice(0, cut)), read(words.slice(cut + 1))];
  if (before.length === 0 || after.length === 0) return { all: [...before, ...after], stray: [...stray, 'then'] };
  // Whoever is named first is only being spoken to.
  const [to] = before;
  return { when: before.at(-1)!, ...(before.length > 1 && to!.w !== '' && to!.d === '' ? { to: to!.w } : {}), all: after, stray };
}

/** The words of one thing said, in the order they have to stand in. */
export function wordsOf({ w, d, o, not, many }: Clause, g: Grammar): Word[] {
  const said: Word[] = [];
  for (const x of g.order) {
    if (x === 'w' && w !== '') said.push(...(many ? (g.many === 'before' ? ['many', w] as const : [w, 'many'] as const) : [w]));
    else if (x === 'd' && d !== '') said.push(...(not ? (g.not === 'before' ? ['not', d] as const : [d, 'not'] as const) : [d]));
    else if (x === 'o' && o !== '') said.push(o);
  }
  return said;
}

const PAST: Record<Doing, string> = {
  come: 'came', go: 'went away', sleep: 'fell asleep', grow: 'grew', shrink: 'shrank', rise: 'rose into the air', fall: 'came down', sing: 'sang', eat: 'ate', become: 'became',
};
const PRESENT: Record<Doing, string> = {
  come: 'comes', go: 'goes', sleep: 'sleeps', grow: 'grows', shrink: 'shrinks', rise: 'rises', fall: 'falls', sing: 'sings', eat: 'eats', become: 'becomes',
};
export const WORD_SAY: Record<Word, string> = {
  ...(Object.fromEntries(WORDS.map((w) => [w, w])) as Record<Word, string>), me: 'you', then: 'each time, then',
};
export const the = (w: Thing | '', many?: boolean): string => (w === '' ? 'everything' : w === 'me' ? 'you' : many ? `many ${w}s` : `the ${w}`);
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const object = (o: Clause['o'], d: Clause['d']) => (o === '' ? '' : d === 'become' ? (o === 'me' ? ' you' : ` a ${o}`) : ` ${the(o)}`);

/** As an order: “Let the fire sleep.” */
export function sayOrder({ w, d, o, not, many }: Clause): string {
  if (d === '') return `${cap(w === 'me' ? 'you' : many ? `many ${w}s` : w)}.`;
  if (w === 'me') return `You ${not ? 'do not ' : ''}${d}${object(o, d)}.`;
  return `Let ${the(w, many)} ${not ? 'not ' : ''}${d}${object(o, d)}.`;
}
/** As something that happens now and then: “the fire sleeps”. */
export function sayEvent({ w, d, o, not, many }: Clause): string {
  if (d === '') return `${the(w, many)} is named`;
  const more = many || w === 'me';
  return `${the(w, many)} ${not ? (more ? 'do not ' : 'does not ') : ''}${not || more ? d : PRESENT[d]}${object(o, d)}`;
}
export const saySentence = ({ when, to, all }: Sentence): string => {
  const said = all.map(sayOrder).join(' ');
  if (!when) return said;
  const each = `each time ${sayEvent(when)}, ${said.charAt(0).toLowerCase()}${said.slice(1)}`;
  return cap(to ? `${the(to)}: ${each}` : each);
};

/** What came of one thing that was said. */
export interface Out extends Clause {
  /** It was done; there was nobody to do it; it had been forbidden; it is not to be from now on; or it is to follow something each time. */
  r: 'did' | 'absent' | 'told' | 'law' | 'order';
}
/** As something that has happened: “The fire fell asleep.” */
export function sayOut({ w, d, o, many, r }: Out): string {
  if (r === 'absent') return 'Nothing moved. It was meant for somebody who is not here.';
  if (r === 'told') return 'Nothing moved. Somebody has been told not to.';
  if (r === 'law') return `${cap(the(w, many))} ${w === 'me' || many ? 'were' : 'was'} told not to ${d}${object(o, d)}.`;
  if (o === '' && d === 'become') return `${cap(the(w, many))} tried to become something else.`;
  if (o === '' && d === 'eat' && w === '') return 'Everything wanted to eat, and nothing began.';
  if (d === '') return w === 'me' ? 'Nothing moved. You looked up, though.' : `${cap(the(w, many))} looked up.`;
  return `${cap(the(w, many))} ${PAST[d]}${object(o, d)}.`;
}
