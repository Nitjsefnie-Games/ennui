import { sayTale } from '../core/chronicle.ts';
import { sayChoice, sayDo } from '../core/say.ts';
import type { Ctx, DoCard, Life, Option, Tale, TaleData, Twist } from '../core/types.ts';

/** The Chronicle is written before the events. It says what will happen if nobody does anything about it. */
interface Written {
  at: number;
  p: string;
  kind: string;
  /** The words it is told in, by which it is known again, and which of its tellings that is. */
  text: string;
  way?: number;
  bad: boolean;
  warned: boolean;
}
export interface Foretold {
  written: Written[];
  /** The places it can be about: every pastime that is open. */
  places: Option[];
  /** Up to when it has been thought through with nobody there. */
  until: number;
  /** How often it was right, and how often somebody has seen to it that it was not. */
  right: number;
  crossed: number;
  /** What a hand has done just now, as an order, and where, and the page that is looked at: after either it is read through again. */
  hand: { p: string; did: string } | null;
  page: string;
  /** How much of what it knows it writes down: all of it, only what goes wrong, or nothing. */
  how: How;
}
export type How = 'all' | 'bad' | 'none';
const HOWS: readonly How[] = ['all', 'bad', 'none'];

const AHEAD = 60;
const OFTEN = 20;
/** Seconds after which it is noticed that somebody has turned the page over something written: what they do on the next one is something else. */
const SOON = 4;
/** Seconds before it happens in which a habit is told. */
const NOTICE = 8;
/** With nobody there it is written by the hour, and only for a habit that reads it. */
const HOUR = 3600;
/** After a day nobody can be expected to read it, and it stops. */
const UNREAD = 86_400;
const WORTH = 4;
/** What was to happen by a certain moment and happens so many seconds after it has only taken its time. */
const LATE = 20;

export const foretoldOf = (life: Pick<Life, 'pastimes'>): Foretold | undefined => life.pastimes.foretold?.s as Foretold | undefined;

export const foretold: Twist<Foretold> = {
  id: 'foretold', no: -5, name: 'The Chronicle', v: 2,
  migrations: { 1: (old) => ({ ...(old as Foretold), hand: null, page: '', how: 'all' }) },
  rule: 'The Chronicle is written before the events, and is usually right.',

  begin: () => ({ written: [], places: [], until: 0, right: 0, crossed: 0, hand: null, page: '', how: 'all' }),

  beat(s, ctx) {
    const { life } = ctx.mind!;
    const away = ctx.now - ctx.here > 120;
    const read = life.habits.some((h) => h.on && h.when.p === 'foretold');
    const open = life.deal.filter((id) => life.pastimes[id]);
    if (open.length !== s.places.length) s.places = open.map((id) => ({ value: id, say: `the ${ctx.mind!.pastimes.get(id)!.name}` }));
    past(s, ctx);
    if (s.hand || s.page !== life.at) readsAgain(s, ctx);
    for (const w of s.written) if (w.bad && !w.warned && w.at - ctx.now <= NOTICE) {
      w.warned = true;
      ctx.first('sense', 'where');
      ctx.signal('ill', w.p);
    }
    if (away && (!read || ctx.now - ctx.here > UNREAD)) {
      s.written = [];
      return HOUR;
    }
    if (s.how === 'none') return away ? HOUR : OFTEN;
    // To an empty room it is written an hour at a time, and no hour twice.
    if (s.written.length === 0 && (!away || ctx.now >= s.until)) {
      s.until = ctx.now + HOUR;
      look(s, ctx, away ? HOUR : AHEAD);
    }
    const next = Math.min(...(away ? [s.until] : []), ...s.written.map((w) => (w.bad && !w.warned ? w.at - NOTICE : w.at + 1)));
    return Math.max(1, Math.min(next - ctx.now, away ? HOUR : s.written.length > 0 ? SOON : OFTEN));
  },

  did(s, { h, cards: [card] }, ctx) {
    if (h || !card || s.written.length === 0 || ctx.mind!.pastimes.get(card.p)!.no < 0) return;
    s.hand = { p: card.p, did: sayHand(card, ctx) };
    // What comes of it is known once it is over.
    ctx.mind!.wake(ctx.now + 1);
  },

  told(s, tale, _, ctx) {
    if (s.written.length === 0) return true;
    const i = s.written.findIndex((w) => w.p === tale.p && w.kind === tale.kind && w.text === sayTale({ ...tale, way: w.way }, ctx.mind!.pastimes));
    if (i < 0) return true;
    s.written.splice(i, 1);
    s.right += 1;
    // Whether anybody has read it there only the page knows, and it says nothing twice.
    return true;
  },

  signals: { ill: { say: 'the Chronicle has something bad to say' } },
  senses: {
    where: {
      say: 'the place it is about', read: (_, ctx) => ctx.subject,
      show: (v) => `the ${String(v).charAt(0).toUpperCase()}${String(v).slice(1)}`, options: (s) => s.places,
    },
  },
  deeds: {
    /** Only the page offers it, where somebody has asked who crosses things out. */
    pencil: {
      say: 'say how much of it is written beforehand', handOnly: true, light: true, can: (s, { how }) => HOWS.includes(how as How) && how !== s.how,
      act(s, { how }, ctx) {
        s.how = how as How;
        s.written = s.written.filter((w) => s.how === 'all' || (s.how === 'bad' && w.bad));
        ctx.tell(`how-${how}`, 12);
        return true;
      },
    },
  },
  tales: {
    soon: { so: isWritten, say: [(d) => `Before long: “${d.text}”`, (d) => `It is written already: “${d.text}”`] },
    first: { so: isWritten, say: [(d) => `The Chronicle has got ahead of itself. It says: “${d.text}” That has not happened.`] },
    right: { say: [() => 'It happened as it was written. The Chronicle does not look surprised.'] },
    crossed: { many: 'things that you have kept from happening', say: [
      (d) => (d.did ? `Crossed out: “${d.text}” You had to ${d.did}.` : `“${d.text}” That did not happen. It has been crossed out, very neatly.`),
      (d) => (d.did ? `It was written already: “${d.text}” Then you had to ${d.did}. Now it is crossed out, very neatly.` : `Crossed out: “${d.text}”`),
      (d) => (d.did ? `“${d.text}” Not any more. You had to ${d.did}.` : `Crossed out: “${d.text}”`),
    ] },
    'how-all': { say: [() => 'Everything is to be written beforehand again. The Chronicle has sharpened something.'] },
    'how-bad': { say: [() => 'Only what goes wrong is written beforehand from now on. That it was going to be a nice day you will have to find out by yourself.'] },
    'how-none': { say: [() => 'Nothing is written before it happens any more. The Chronicle knows it all the same, and hums.'] },
    sour: { say: [() => 'You have now made a liar of the Chronicle five times. It has begun to write in pencil.'] },
  },
};

/** Whether what was said to be coming is still to come. */
function isWritten({ written }: Foretold, { text }: TaleData): boolean { return written.some((w) => w.text === text); }

/** What a hand has done, as an order, or nothing where nobody can say to whom. */
function sayHand(card: DoCard, ctx: Ctx): string {
  const { life, pastimes } = ctx.mind!;
  const state = life.pastimes[card.p]?.s;
  // It has been done by now. Where one word has taken the place of another, what was chosen goes by the new one already, and it is said without either.
  const chosen = Object.keys(card.args).map((name) => sayChoice({ pastimes }, card, name, state, false));
  const anew = chosen.some((x, i) => chosen.some((y, j) => i !== j && y !== '' && x.includes(y)));
  const say = Object.values(card.args).includes('') ? '' : (anew && pastimes.get(card.p)!.deeds[card.key]!.called?.(card.args)) || sayDo({ pastimes }, card, state, false);
  // Some choices are only for the page to read.
  return /\S[.:+]\S|@|not here/.test(say) ? '' : say;
}

/** Whatever should have happened by now and did not was wrong, and that is nobody's doing. */
function past(s: Foretold, ctx: Ctx) {
  s.written = s.written.filter((w) => w.at >= ctx.now);
  if (s.right > 0 && ctx.first('rule', 'right')) ctx.tell('right', 9);
}

/** Somebody has done something, or has turned the page. What happens all the same stands there as it will be, and what does not is gone: only what a hand has done to that very place crosses it out, and that is said at once. */
function readsAgain(s: Foretold, ctx: Ctx) {
  const { life } = ctx.mind!;
  // Whoever has turned the page as well may have done nothing to it with the rest.
  const hand = s.page === life.at && s.hand?.did ? s.hand : undefined;
  [s.hand, s.page] = [null, life.at];
  if (s.written.length === 0) return;
  const seen = ctx.mind!.ahead(Math.max(...s.written.map((w) => w.at)) - ctx.now + LATE, 1);
  const gone: Written[] = [];
  for (const w of s.written) {
    const like = seen.filter((x) => x.tale.p === w.p && x.tale.kind === w.kind && x.text !== '');
    const same = like.find((x) => x.text === w.text) ?? like[0];
    if (same) Object.assign(w, { at: same.tale.at, text: same.text, way: same.tale.way });
    else gone.push(w);
  }
  s.written = s.written.filter((w) => !gone.includes(w));
  for (const { p, text, bad } of gone) {
    if (p !== hand?.p) continue;
    s.crossed += 1;
    const first = ctx.first('rule', 'crossed');
    if (s.crossed === 5 && ctx.first('rule', 'sour')) ctx.tell('sour', 10);
    // It is the answer to a hand, and is worth no less for having come before.
    else ctx.tell('crossed', first ? 12 : 5, { text, did: hand.did, ...(bad && { bad: 1 }) }, undefined, { way: s.crossed });
  }
}

function look(s: Foretold, ctx: Ctx, seconds: number) {
  const seen = ctx.mind!.ahead(seconds, WORTH).filter((x) => x.text !== '' && (s.how === 'all' || x.bad));
  // What goes wrong can be answered, so it is written first. Two at a time are enough to keep in one's head.
  const worst = (x: { tale: Tale; bad: boolean }) => (x.bad ? 100 : 0) + x.tale.w;
  for (const { tale, text, bad } of seen.sort((a, b) => worst(b) - worst(a)).slice(0, 2)) {
    if (tale.at - ctx.now < 3) continue;
    s.written.push({ at: tale.at, p: tale.p, kind: tale.kind, text, way: tale.way, bad, warned: false });
    const first = ctx.first('rule', 'written');
    ctx.tell(first ? 'first' : 'soon', first ? 12 : bad ? 7 : 4, { text });
  }
}
