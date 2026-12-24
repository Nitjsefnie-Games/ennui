import { h } from '../../ui/dom.ts';
import { EDGE, hemOf, nearest, paintLine, taken, type Mark, type Op, type Sense, type Stop } from './curtain.ts';
import type { Way } from './deal.ts';
import { READ, type Card } from './hour.ts';
import { isSharp } from './strip.ts';

/** One line of a card that is open: what there is to see on it, and where its curtains can hang. */
export interface Line {
  marks: readonly Mark[];
  /** The places for either curtain, and where it hangs: a `key` as in `Stop`. */
  stops: Readonly<Record<Op, readonly Stop[]>>;
  hangs: Readonly<Record<Op, string>>;
  /** What the card would say with the curtain there. */
  says: string;
  /** Nothing that it could ask about this does anything for tonight. */
  pale: boolean;
  /** The number at the ring that was pressed. */
  read: string;
}

const NAMES: Readonly<Record<Sense, string>> = { wick: 'Wick', wax: 'Tallow', stale: 'Air', force: 'Draught' };
const OPS: readonly Op[] = ['atLeast', 'under'];
const SPOKEN: Readonly<Record<string, string>> = { draw: 'draw a curtain', 'take off': 'take the curtain off', 'turn round': 'turn the curtain round', move: 'move the curtain', 'put back': 'put the curtain back' };
/** Where the curtains of a line can hang, by what can be changed about this card. `shut` says what is in the way of a change. */
export function stopsOf(card: Card, k: Sense, ways: readonly Way[], shut: (w: Way) => string | false): Line['stops'] {
  const own = card.ifs.findIndex((c) => c.key === k);
  const is = card.ifs[own];
  const these = ways.filter((w) => (is ? w.card === own + 1 : w.card === -1 && w.draft.ifs.at(-1)!.key === k));
  const drop = these.find((w) => w.key.startsWith('-'));
  const stops = (op: Op): Stop[] => {
    if (is && is.op !== op) return [];
    const edge = op === 'atLeast' ? 0 : 1;
    return [is ? { x: edge, key: drop?.key ?? '', shut: !!drop && shut(drop) } : { x: edge, key: '' }, ...(is ? [{ x: hemOf(k, Number(is.v)), key: '' }] : []),
      ...these.filter((w) => w.key.split('.')[1] === op).map((w) => ({ x: hemOf(k, Number(w.key.split('.')[2])), key: w.key, shut: shut(w) }))].filter((x, i, all) => all.findIndex((y) => y.key === x.key) === i || (is && x.x !== edge));
  };
  return { atLeast: stops('atLeast'), under: stops('under') };
}
/** What a press on the name of a line does to it: one after the other all that can be done there, and nothing that something is in the way of. A curtain that is on the card comes off first. */
export function turn({ stops, hangs }: Pick<Line, 'stops' | 'hangs'>): { op: Op; key: string; say: string } {
  const isOff = (key: string) => key.startsWith('-');
  const all = OPS.flatMap((op) => stops[op].map((s) => ({ op, ...s })));
  // A card that asks about it already has the place of its own curtain among the stops, beside the edge.
  const own = OPS.find((op) => stops[op].filter((s) => s.key === '' || isOff(s.key)).length > 1);
  const off = all.find((s) => isOff(s.key) && !s.shut);
  const drawn = (op: Op) => { const free = stops[op].filter((s) => s.key !== '' && !isOff(s.key) && !s.shut); return free[free.length >> 1]; };
  const goes = [...(off ? [{ op: off.op, key: off.key, say: 'take off', is: (key: string) => isOff(key) }] : []),
    ...OPS.flatMap((op, i) => { const to = drawn(op); return to ? [{ op, key: to.key, say: own ? 'move' : i > 0 && drawn('atLeast') ? 'turn round' : 'draw', is: (key: string, at: Op) => at === op && key !== '' && !isOff(key) }] : []; })];
  const hung = OPS.find((op) => hangs[op] !== '');
  const next = goes[hung ? goes.findIndex((g) => g.is(hangs[hung], hung)) + 1 : 0];
  if (next) return next;
  if (hung) return { op: hung, key: '', say: own ? 'put back' : 'take off' };
  // Nothing can be done there, and whoever presses it is told why.
  const shut = all.find((s) => s.shut);
  return { op: shut?.op ?? 'atLeast', key: shut?.key ?? '', say: '' };
}

const HOW: Readonly<Record<Op, string>> = { atLeast: 'at least', under: 'under' };

/**
 * The four lines of a card. They stay on the page for as long as somebody has a finger on them. `pick` hangs a curtain, or takes it down with '', `shut` is told what is in the way,
 * and `touched` that somebody has begun with one of them.
 */
export function lines(pick: (k: Sense, key: string) => void, shut: (why: string) => void, touched: (k: Sense) => void) {
  let now: Readonly<Record<Sense, Line>> | undefined;
  const hemAt = (line: Line, op: Op): number => line.stops[op].find((s) => s.key === line.hangs[op])?.x ?? (op === 'atLeast' ? 0 : 1);
  const hang = (k: Sense, op: Op, key: string) => {
    const line = now![k];
    const why = line.stops[op].find((s) => s.key === key)?.shut;
    if (why) shut(why);
    else if (key !== line.hangs[op]) pick(k, key);
  };
  const rows = READ.map((k) => {
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const sliders = OPS.map((op) => h('div', {
      role: 'slider', tabindex: '0', class: 'hem', 'data-key': `${k} ${op}`, 'aria-label': `${NAMES[k]}, ${HOW[op]}`, 'aria-valuemin': '0',
      onkeydown: (ev: KeyboardEvent) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (!by || !now) return;
        ev.preventDefault();
        touched(k);
        const stops = [...now[k].stops[op]].sort((a, b) => a.x - b.x);
        const next = stops[stops.findIndex((s) => s.key === now![k].hangs[op]) + by];
        if (next) hang(k, op, next.key);
      },
    }));
    const line = h('div', { class: 'drawn' }, canvas, ...sliders);
    let held: Op | undefined;
    const draw = (ev: PointerEvent) => {
      if (!now || !held) return;
      const box = canvas.getBoundingClientRect();
      const stop = nearest(now[k].stops[held], (ev.clientX - box.left - EDGE) / (box.width - 2 * EDGE));
      if (stop) hang(k, held, stop.key);
    };
    line.addEventListener('pointerdown', (ev) => {
      if (!now) return;
      const box = canvas.getBoundingClientRect();
      const x = (ev.clientX - box.left - EDGE) / (box.width - 2 * EDGE);
      const side = (op: Op) => ({ hem: hemAt(now![k], op), stops: now![k].stops[op] });
      held = taken(x, side('atLeast'), side('under'));
      line.setPointerCapture(ev.pointerId);
      touched(k);
      draw(ev);
    });
    line.addEventListener('pointermove', draw);
    for (const end of ['pointerup', 'pointercancel']) line.addEventListener(end, () => { held = undefined; });
    const read = h('small', {});
    // Without a finger to draw with: in from the left, in from the right, and back.
    const name = h('button', { class: 'sensed', 'data-key': k, onclick: () => {
      if (!now) return;
      touched(k);
      const { op, key } = turn(now[k]);
      hang(k, op, key);
    } }, NAMES[k], read);
    return { k, el: h('div', { class: 'line' }, name, line), canvas, sliders, name, read };
  });
  const el = h('div', { class: 'lines', role: 'group', 'aria-label': 'What it should ask' }, ...rows.map((r) => r.el));
  return {
    el,
    /** Moves the curtain that hangs somewhere by one place. */
    nudge(k: Sense, by: number) {
      const op = OPS.find((x) => now?.[k].hangs[x]);
      if (!now || !op) return;
      const stops = [...now[k].stops[op]].sort((a, b) => a.x - b.x);
      const next = stops[stops.findIndex((s) => s.key === now![k].hangs[op]) + by];
      if (next) hang(k, op, next.key);
    },
    draw(all: Readonly<Record<Sense, Line>>, lanes: number) {
      now = all;
      for (const { k, el: row, canvas, sliders, name, read } of rows) {
        const line = all[k];
        row.classList.toggle('pale', line.pale);
        row.classList.toggle('changed', OPS.some((op) => line.hangs[op] !== ''));
        const { say } = turn(line);
        read.textContent = line.read || say;
        name.setAttribute('aria-label', `${NAMES[k]}${line.read ? ` ${line.read}` : ''}, ${SPOKEN[say] ?? 'nothing can be done here'}${line.pale ? ', can do nothing tonight' : ''}`);
        paintLine(canvas, k, lanes, line.marks, { left: hemAt(line, 'atLeast'), right: hemAt(line, 'under') }, line.pale);
        OPS.forEach((op, i) => {
          const one = sliders[i]!;
          const stops = [...line.stops[op]].sort((a, b) => a.x - b.x);
          one.hidden = stops.length === 0;
          one.setAttribute('aria-valuemax', String(Math.max(0, stops.length - 1)));
          one.setAttribute('aria-valuenow', String(Math.max(0, stops.findIndex((s) => s.key === line.hangs[op]))));
          one.setAttribute('aria-valuetext', line.hangs[op] ? line.says : 'drawn back');
          one.setAttribute('aria-disabled', String(stops.length > 0 && stops.every((s) => s.shut || s.key === '')));
          one.style.left = `calc(${EDGE}px + ${hemAt(line, op)} * (100% - ${2 * EDGE}px))`;
        });
      }
    },
    isSharp: () => rows.every((r) => isSharp(r.canvas)),
  };
}
