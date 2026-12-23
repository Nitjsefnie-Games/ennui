import { sayTale } from '../core/chronicle.ts';
import type { Ctx, Option, Tale, Twist } from '../core/types.ts';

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
  /** How often it was right, and how often not. */
  right: number;
  crossed: number;
}

const AHEAD = 60;
const OFTEN = 20;
/** Seconds before it happens in which a habit is told. */
const NOTICE = 8;
/** With nobody there it is written by the hour, and only for a habit that reads it. */
const HOUR = 3600;
/** After a day nobody can be expected to read it, and it stops. */
const UNREAD = 86_400;
const WORTH = 4;

/** What stands written and has not happened yet. */
export const forecast = (s: Foretold): readonly Written[] => s.written;

export const foretold: Twist<Foretold> = {
  id: 'foretold', no: -5, name: 'The Chronicle', v: 1,
  rule: 'The Chronicle is written before the events, and is usually right.',

  begin: () => ({ written: [], places: [], until: 0, right: 0, crossed: 0 }),

  beat(s, ctx) {
    const { life } = ctx.mind!;
    const away = ctx.now - ctx.here > 120;
    const read = life.habits.some((h) => h.on && h.when.p === 'foretold');
    const open = life.deal.filter((id) => life.pastimes[id]);
    if (open.length !== s.places.length) s.places = open.map((id) => ({ value: id, say: `the ${ctx.mind!.pastimes.get(id)!.name}` }));
    past(s, ctx);
    for (const w of s.written) if (w.bad && !w.warned && w.at - ctx.now <= NOTICE) {
      w.warned = true;
      ctx.first('sense', 'where');
      ctx.signal('ill', w.p);
    }
    if (away && (!read || ctx.now - ctx.here > UNREAD)) {
      s.written = [];
      return HOUR;
    }
    // To an empty room it is written an hour at a time, and no hour twice.
    if (s.written.length === 0 && (!away || ctx.now >= s.until)) {
      s.until = ctx.now + HOUR;
      look(s, ctx, away ? HOUR : AHEAD);
    }
    const next = Math.min(...(away ? [s.until] : []), ...s.written.map((w) => (w.bad && !w.warned ? w.at - NOTICE : w.at + 1)));
    return Math.max(1, Math.min(next - ctx.now, away ? HOUR : OFTEN));
  },

  told(s, tale, _, ctx) {
    if (s.written.length === 0) return true;
    const i = s.written.findIndex((w) => w.p === tale.p && w.kind === tale.kind && w.text === sayTale({ ...tale, way: w.way }, ctx.mind!.pastimes));
    if (i < 0) return true;
    s.written.splice(i, 1);
    s.right += 1;
    // It has been said.
    return false;
  },

  signals: { ill: { say: 'the Chronicle has something bad to say' } },
  senses: {
    where: {
      say: 'the place it is about', read: (_, ctx) => ctx.subject,
      show: (v) => `the ${String(v).charAt(0).toUpperCase()}${String(v).slice(1)}`, options: (s) => s.places,
    },
  },
  deeds: {},
  tales: {
    soon: { say: [(d) => `Before long: “${d.text}”`, (d) => `It is written already: “${d.text}”`] },
    first: { say: [(d) => `The Chronicle has got ahead of itself. It says: “${d.text}” That has not happened.`] },
    right: { say: [() => 'It happened as it was written. The Chronicle does not look surprised.'] },
    crossed: { many: 'things that were written and did not happen', say: [
      (d) => `“${d.text}” That did not happen. It has been crossed out, very neatly.`,
      (d) => `Crossed out: “${d.text}” The Chronicle would like to know who did that.`,
    ] },
    sour: { say: [() => 'You have now made a liar of the Chronicle five times. It has begun to write in pencil.'] },
  },
};

/** Whatever should have happened by now and did not is crossed out. */
function past(s: Foretold, ctx: Ctx) {
  for (const w of s.written.filter((x) => x.at < ctx.now)) {
    s.written.splice(s.written.indexOf(w), 1);
    s.crossed += 1;
    const first = ctx.first('rule', 'crossed');
    if (s.crossed === 5 && ctx.first('rule', 'sour')) ctx.tell('sour', 10);
    else ctx.tell('crossed', first ? 12 : 5, { text: w.text });
  }
  if (s.right > 0 && ctx.first('rule', 'right')) ctx.tell('right', 9);
}

function look(s: Foretold, ctx: Ctx, seconds: number) {
  const seen = ctx.mind!.ahead(seconds, WORTH).filter((x) => x.text !== '');
  // What goes wrong can be answered, so it is written first. Two at a time are enough to keep in one's head.
  const worst = (x: { tale: Tale; bad: boolean }) => (x.bad ? 100 : 0) + x.tale.w;
  for (const { tale, text, bad } of seen.sort((a, b) => worst(b) - worst(a)).slice(0, 2)) {
    if (tale.at - ctx.now < 3) continue;
    s.written.push({ at: tale.at, p: tale.p, kind: tale.kind, text, way: tale.way, bad, warned: false });
    const first = ctx.first('rule', 'written');
    ctx.tell(first ? 'first' : 'soon', first ? 12 : bad ? 7 : 4, { text });
  }
}
