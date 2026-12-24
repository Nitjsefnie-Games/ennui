import { sayTale } from '../core/chronicle.ts';
import { HEART, placeOf } from '../core/habits.ts';
import { goneThrough, learning } from '../core/lives.ts';
import type { Ctx, DoCard, Life, Pastime, Room, SignalSpec, Tale, TaleData, Tick } from '../core/types.ts';

/**
 * What somebody knows by heart. It is a moment of their life, whichever they choose, and one word of it. A habit can wait for its like to happen again, and it is told on, in fewer
 * words each time, until the one word is enough. Whoever hears that has to laugh, and no habit gets anything done meanwhile in the place that it is from.
 */
export interface Heart {
  /** What there is to choose from: the gravest that has been told in this life, the oldest first. */
  moments: Moment[];
  lines: Partial<Record<Slot, Line>>;
  /** Up to when company has been counted, and whether nobody has been there for long since. */
  at: Tick;
  slept: boolean;
  /** Until when they laugh in each place. */
  laughs: Record<string, Tick>;
}
export type Moment = Pick<Tale, 'at' | 'p' | 'kind' | 'd' | 'w'> & { way?: number };
export interface Line extends Moment {
  word: string;
  /** How far it has got: `WORD` once the word is enough. */
  step: number;
  /** Seconds of company until it goes further. */
  wait: number;
  /** How often its like has happened since. */
  n: number;
  /** When the word was last said, and how often in a row. */
  said: Tick;
  row: number;
  /** It is from a life before this one, and nobody here was there. */
  old?: true;
}
export const SLOTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export type Slot = (typeof SLOTS)[number];

const MINUTE = 60;
const BEAT = 10;
const LONG = 3600;
/** Company it takes from each step to the next, and after a night. */
const WAITS = [3 * MINUTE, 5 * MINUTE, 7 * MINUTE, 7 * MINUTE] as const;
const SOON = 40;
export const WORD = WAITS.length;
/** What it was worth when it was told, and what is left of that in a story that is over. */
const [WORTH, LEFT] = [12, 8];
/** So many moments are remembered, and of one kind so many. */
const [MOST, ALIKE] = [120, 2];
/** For how long they laugh, the first time and each time after that, until nobody has said it for so long. */
const LAUGH = [60, 30, 15];
const RESTED = 600;

export const heartOf = (life: Pick<Life, 'pastimes'>): Heart | undefined => life.pastimes[HEART]?.s as Heart | undefined;
export function linesOf(s: Heart | undefined): [Slot, Line][] {
  const all: [Slot, Line][] = [];
  if (s) for (const x of SLOTS) if (s.lines[x]) all.push([x, s.lines[x]]);
  return all;
}
const isLike = (a: Pick<Moment, 'p' | 'kind'>, b: Pick<Moment, 'p' | 'kind'>) => a.p === b.p && a.kind === b.kind;
/** Its name among them, for whoever chooses it. */
export const nameOf = ({ p, kind, at }: Pick<Moment, 'p' | 'kind' | 'at'>): string => `${p}.${kind}.${at}`;

type Known = ReadonlyMap<string, Pastime>;
export const sayMoment = (m: Moment, pastimes: Known): string => sayTale({ ...m, h: 0, card: 0 }, pastimes);
/** What there is to learn by heart: nothing of which its like is known already. */
export const toLearn = (s: Heart | undefined): Moment[] => (s?.moments ?? []).filter((m) => !linesOf(s).some(([, l]) => !l.old && isLike(l, m)));
export const canLearn = (life: Life): boolean => learning(life) !== undefined && toLearn(heartOf(life)).length > 0;

/** Words that nobody would laugh at. */
const SMALL = new Set('that this these those there then than them they their theirs were have been with from into what when where which while would could should about after before since only very much more most some such each both ever does your yours over for the one you and but not all its out too now nor any was had has how who why his her may can did got see say said way off own let put get two few him she yet'.split(' '));
/** A word as it is said by itself, or nothing where it is too small a one. */
export function bare(word: string): string {
  const it = word.replace(/^[^\p{L}]+|(?:[’']s)?[^\p{L}]*$/gu, '');
  return SMALL.has(it.toLowerCase()) ? '' : it.length >= 3 ? it : '';
}
const wordsIn = (text: string): string[] => text.split(/\s+/).map(bare).filter((x) => x !== '');
/** The word with what stands beside it. */
export function around(text: string, word: string): string {
  const all = text.split(/\s+/);
  const at = Math.max(0, all.findIndex((x) => bare(x) === word));
  const from = Math.max(0, at - 3);
  return all.slice(from, Math.max(at + 1, from + 4)).join(' ').replace(/[“”‘]/g, '').replace(/[^\p{L}]+$/u, '');
}
const short = (text: string): string => {
  const all = text.replace(/[“”]/g, '').split(' ');
  return all.length < 8 ? all.join(' ') : `${all.slice(0, 6).join(' ').replace(/[^\p{L}]+$/u, '')}…`;
};

const NAME = /^\p{Lu}\p{Ll}+$/u;
const NOBODY = /^(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Nobody|Somebody|Everybody)$/;
/** Who is named in it. */
export const whoIn = (d: TaleData): string[] => [...new Set(Object.values(d).filter((x): x is string => typeof x === 'string' && NAME.test(x) && !NOBODY.test(x)))];
/** The same with others in it: two change places, and one gives way to somebody else. Undefined where nobody is named. */
export function mistaken(m: Moment, others: readonly string[]): { d: TaleData; who: string } | undefined {
  const [a, b = others.find((x) => x !== a)] = whoIn(m.d);
  if (a === undefined || b === undefined) return undefined;
  return { d: Object.fromEntries(Object.entries(m.d).map(([k, v]) => [k, v === a ? b : v === b ? a : v])), who: a };
}

function remember(s: Heart, { at, p, kind, d, w, way }: Tale) {
  const m: Moment = { at, p, kind, d, w, ...(way !== undefined && { way }) };
  const alike = s.moments.filter((x) => isLike(x, m));
  if (alike.length >= ALIKE) s.moments = s.moments.filter((x) => x !== alike[0]);
  s.moments.push(m);
  if (s.moments.length <= MOST) return;
  const least = s.moments.reduce((a, b) => (b.w < a.w ? b : a));
  s.moments = s.moments.filter((x) => x !== least);
}

/** The words there are for what is known. */
function meet(s: Heart, ctx: Ctx) {
  for (const [slot, { step }] of linesOf(s)) {
    ctx.first('signal', slot);
    if (step >= WORD) ctx.first('deed', 'say');
  }
}

/** It is told once more, by others. */
function goOn(s: Heart, line: Line, ctx: Ctx) {
  const { life, pastimes } = ctx.mind!;
  const text = sayMoment(line, pastimes);
  const home = pastimes.get(line.p)!.name;
  const elsewhere = life.deal.filter((p) => life.pastimes[p] && p !== line.p);
  const where = elsewhere.length > 0 ? pastimes.get(elsewhere[ctx.roll(1, elsewhere.length)]!)!.name : home;
  line.step += 1;
  line.wait = WAITS[line.step] ?? 0;
  if (line.step === 1) return ctx.tell('aloud', 12, { text, where });
  if (line.step === 2) {
    const other = mistaken(line, s.moments.toReversed().flatMap((m) => whoIn(m.d)));
    if (other) return ctx.tell('theirs', 12, { text: sayMoment({ ...line, d: other.d }, pastimes), where, who: other.who });
    return ctx.tell('there', 12, { text, where });
  }
  if (line.step === 3) return ctx.tell('less', 12, { text: around(text, line.word), where });
  meet(s, ctx);
  ctx.first('rule', 'word');
  ctx.tell('word', 14, { word: line.word, home });
}

export const heart: Room<Heart> = {
  id: HEART, no: -97, name: 'By heart', v: 1, always: true, found: () => true,
  rule: 'What you know by heart, they know as well before long.',

  begin(ctx) {
    const { life } = ctx.mind!;
    const s: Heart = { moments: [], lines: {}, at: ctx.now, slept: false, laughs: {} };
    // A life from before anybody took note of it has what its stories have kept.
    for (const { best } of [...life.past, life.story]) for (const t of best) if (t.w >= LEFT && ctx.mind!.pastimes.get(t.p)!.no > 0) remember(s, t);
    return s;
  },
  /** One word is enough in the next life as well. */
  goesOn: ({ lines }) => ({
    moments: [], at: 0, slept: false, laughs: {},
    lines: Object.fromEntries(Object.entries(lines).filter(([, l]) => l.step >= WORD).map(([slot, l]) => [slot, { ...l, n: 0, said: -RESTED, row: 0, old: true as const }])),
  }),

  beat(s, ctx) {
    const past = ctx.now - s.at;
    s.at = ctx.now;
    const gone = ctx.now - ctx.here;
    if (gone > LONG) s.slept = true;
    if (gone > MINUTE) return MINUTE;
    meet(s, ctx);
    const going = linesOf(s).map(([, l]) => l).filter((l) => l.step < WORD);
    for (const l of going) l.wait -= Math.min(MINUTE, past);
    // A night does what company does.
    if (s.slept) for (const l of going) l.wait = Math.min(l.wait, SOON);
    s.slept = false;
    const due = going.find((l) => l.wait <= 0);
    if (due) {
      goOn(s, due, ctx);
      // One at a time, or nobody would hear any of them.
      for (const l of going) if (l !== due) l.wait = Math.max(l.wait, MINUTE);
    }
    return going.length > 0 ? BEAT : MINUTE;
  },

  told(s, tale, text, ctx) {
    if (tale.w >= WORTH) remember(s, tale);
    for (const slot of SLOTS) {
      const line = s.lines[slot];
      if (!line || !isLike(line, tale)) continue;
      line.n += 1;
      ctx.signal(slot);
      if (ctx.now - ctx.here <= MINUTE && !line.old) ctx.tell('again', line.n === 1 ? 10 : 5, { text: short(text()), word: line.word });
    }
    return true;
  },
  /** Nobody does anything while they laugh. */
  may(s, h, ctx) {
    for (const p in s.laughs) if (s.laughs[p]! > ctx.now && placeOf(h) === p) return false;
    return true;
  },
  unanswered: (s, { p }, _, ctx) => (s.laughs[p] ?? 0) > ctx.now,

  signals: Object.fromEntries(SLOTS.map((slot): [string, SignalSpec<Heart>] => [slot, {
    say: 'something you know by heart happens again', quiet: true,
    now: ({ lines }) => lines[slot] && `it happens again: “${lines[slot].word}”`,
  }])),
  senses: {},
  deeds: {
    /** `what` is a moment by its name, and `word` one of its words. */
    learn: {
      say: 'learn it by heart', handOnly: true, light: true,
      costs: (_, __, ctx) => { const n = learning(ctx.mind!.life); return n === undefined ? undefined : `${n} ennui`; },
      can(s, { what, word }, ctx) {
        if (!what || !word) return false;
        const [m, cost] = [toLearn(s).find((x) => nameOf(x) === what), learning(ctx.mind!.life)];
        return !!m && cost !== undefined && ctx.ennui >= cost && wordsIn(sayMoment(m, ctx.mind!.pastimes)).includes(word);
      },
      act(s, { what, word }, ctx) {
        const { life, pastimes } = ctx.mind!;
        const m = s.moments.find((x) => nameOf(x) === what)!;
        // There is a place for each that one life can learn. What is from another gives way.
        const named = (x: Slot) => life.habits.some((h) => (h.when.p === HEART && h.when.key === x) || h.dos.some((d) => d.p === HEART && d.args.which === x));
        const [free, old] = [SLOTS.filter((x) => !s.lines[x]), SLOTS.filter((x) => s.lines[x]?.old)];
        // A card of a habit goes on meaning the same for as long as there is another place.
        const slot = free.find((x) => !named(x)) ?? old.find((x) => !named(x)) ?? free[0] ?? old[0]!;
        ctx.spend(learning(life)!, `to know “${short(sayMoment(m, pastimes))}” by heart`);
        life.learnt = goneThrough(life, m.p);
        s.moments = s.moments.filter((x) => x !== m);
        s.lines[slot] = { ...m, word: word!, step: 0, wait: WAITS[0], n: 0, said: -RESTED, row: 0 };
        s.at = ctx.now;
        ctx.mind!.wake(ctx.now + BEAT);
        ctx.first('rule', 'learnt');
        meet(s, ctx);
        return true;
      },
    },
    say: {
      say: 'say {which}', light: true,
      called: ({ which = '' }, s) => `say ${s?.lines[which as Slot] ? `“${s.lines[which as Slot]!.word}”` : 'the word that is enough'}`,
      slots: [{ name: 'which', options: (s) => linesOf(s).filter(([, l]) => l.step >= WORD).map(([value, l]) => ({ value, say: `“${l.word}”` })) }],
      can: (s, { which }) => (s.lines[which as Slot]?.step ?? 0) >= WORD,
      because: () => 'nobody knew yet what was meant by it',
      act(s, { which }, ctx) {
        const line = s.lines[which as Slot]!;
        const long = laughsFor(line, ctx.now);
        line.row = ctx.now - line.said >= RESTED ? 0 : line.row + 1;
        line.said = ctx.now;
        const data = { word: line.word };
        if (long === 0) {
          ctx.first('failure', 'polite');
          ctx.tell('polite', 5, data);
          return false;
        }
        for (const p in s.laughs) if (s.laughs[p]! <= ctx.now) delete s.laughs[p];
        s.laughs[line.p] = Math.max(s.laughs[line.p] ?? 0, ctx.now + long);
        if (line.old && ctx.first('rule', 'stranger')) ctx.tell('stranger', 12, data);
        else ctx.tell(line.row === 0 ? 'laugh' : 'shorter', 5, data);
        return true;
      },
    },
  },
  tales: {
    aloud: { say: [
      (d) => `“${d.text}” You have caught yourself saying it aloud. In the ${d.where} somebody has stopped to listen.`,
      (d) => `“${d.text}” You say it while you wait for something else, and in the ${d.where} somebody says it after you, and has it right the second time.`,
      (d) => `Somebody in the ${d.where} has asked what it is that you are always muttering. “${d.text}” They have asked you to say it once more, slower.`,
    ] },
    theirs: { say: [
      (d) => `They tell it in the ${d.where} now. “${d.text}” That is not how it was. ${d.who} would have had something to say about that.`,
      (d) => `“${d.text}” So they tell it in the ${d.where}. They have got nearly everything right, but for who it was. You have not said anything.`,
      (d) => `In the ${d.where} they know better. “${d.text}” Somebody has said that it was ${d.who}, and was asked whether they had been there.`,
    ] },
    there: { say: [
      (d) => `“${d.text}” They tell it in the ${d.where} as if it had been there. Four of them have seen it by now.`,
      (d) => `In the ${d.where} somebody has told it to somebody who had told it to them. “${d.text}” Both were surprised at the end.`,
    ] },
    less: { say: [
      (d) => `“…${d.text}…” That is as much of it as anybody still says in the ${d.where}. The rest is understood.`,
      (d) => `“…${d.text}…” They have left out the beginning in the ${d.where}, and then the end. It has not become any worse for it.`,
      (d) => `They do not tell all of it any more in the ${d.where}. “…${d.text}…” Whoever is new has to ask, and is told that one had to be there.`,
    ] },
    word: { say: [
      (d) => `“${cap(d.word)}.” Somebody in the ${d.home} has said only that, and all of them have had to sit down. The new ones laugh as well, and have no idea. While they laugh none of your habits gets anything done there. You could say it, too.`,
    ] },
    laugh: { many: 'times one word was enough', say: [
      (d) => `“${cap(d.word)}.” They have had to put everything down. For a minute no habit of yours gets a word in.`,
      (d) => `“${cap(d.word)}.” It begins at the back, and then it is all of them. Your habits stand there and wait until it is over.`,
      (d) => `“${cap(d.word)}.” Somebody has tried not to, and that was the worst of it. Nobody is going to do anything for a minute.`,
    ] },
    shorter: { many: 'times one word was nearly enough', say: [
      (d) => `“${cap(d.word)}.” They laugh once more, but not for as long. It could do with a rest.`,
    ] },
    polite: { bad: true, many: 'times one word was not enough', say: [
      (d) => `“${cap(d.word)}.” One of them has smiled, to be polite. It had better not be said for a while.`,
      (d) => `“${cap(d.word)}.” “Yes,” somebody says. “You have said.”`,
    ] },
    stranger: { say: [(d) => `“${cap(d.word)}.” Nobody here was there, or knows what it was. They have had to sit down all the same.`] },
    again: { many: 'things you know by heart, once more', say: [
      (d) => `“${d.text}” You have said it along with them, as far as “${d.word}”.`,
      (d) => `“${d.text}” It has happened again. You had moved your lips before anybody opened their mouth.`,
      (d) => `“${d.text}” You know that one. You could have told them how it goes on.`,
    ] },
  },
};
const cap = (word: string | number | undefined): string => { const text = String(word); return text.charAt(0).toUpperCase() + text.slice(1); };

/** For how long they would laugh if it were said now: for so many seconds, or not at all. */
export const laughsFor = ({ said, row }: Pick<Line, 'said' | 'row'>, now: Tick): number => LAUGH[now - said >= RESTED ? 0 : row + 1] ?? 0;
/** Whether nobody gets anything done in this place just now, and for how long yet. */
export const laughing = (life: Life, p: string): number => Math.max(0, (heartOf(life)?.laughs[p] ?? 0) - life.now);
/** The words that are enough in this place, as cards, and whether it is news still that one is: nobody has said it since it was learnt. */
export const wordsOf = (life: Life, p: string): { word: string; long: number; news: boolean; card: DoCard }[] =>
  linesOf(heartOf(life)).filter(([, l]) => l.step >= WORD && l.p === p).map(([which, l]) => ({ word: l.word, long: laughsFor(l, life.now), news: l.said < 0 && !l.old, card: { p: HEART, key: 'say', args: { which } } }));
