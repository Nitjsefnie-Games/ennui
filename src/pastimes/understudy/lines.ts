import { h } from '../../ui/dom.ts';
import { EDGE, nearest, paintLine, taken, type Mark, type Op, type Sense, type Stop } from './curtain.ts';
import { READ } from './hour.ts';
import { isSharp } from './strip.ts';

/** One line of a card that is open: what there is to see on it, and where its curtains can hang. */
export interface Line {
  marks: readonly Mark[];
  /** The places for either curtain, and where it hangs: a `key` as in `Stop`. */
  stops: Readonly<Record<Op, readonly Stop[]>>;
  hangs: Readonly<Record<Op, string>>;
  /** What the card would say with the curtain there. */
  says: string;
  /** What is in the way of either. */
  shut: Readonly<Record<Op, string | false>>;
  /** Nothing that it could ask about this does anything for tonight. */
  pale: boolean;
  /** The number at the ring that was pressed. */
  read: string;
}

const NAMES: Readonly<Record<Sense, string>> = { wick: 'Wick', wax: 'Tallow', stale: 'Air', force: 'Draught' };
const OPS: readonly Op[] = ['atLeast', 'under'];
const HOW: Readonly<Record<Op, string>> = { atLeast: 'at least', under: 'under' };

/**
 * The four lines of a card. They stay on the page for as long as somebody has a finger on them. `pick` hangs a curtain, or takes it down with '', `shut` is told what is in the way,
 * and `touched` that somebody has begun with one of them.
 */
export function lines(pick: (k: Sense, key: string) => void, shut: (why: string) => void, touched: (k: Sense) => void) {
  let now: Readonly<Record<Sense, Line>> | undefined;
  let lanes = 1;
  const hemAt = (line: Line, op: Op): number => line.stops[op].find((s) => s.key === line.hangs[op])?.x ?? (op === 'atLeast' ? 0 : 1);
  const hang = (k: Sense, op: Op, key: string) => {
    const line = now![k];
    if (line.shut[op]) shut(line.shut[op]);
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
      const { stops, hangs } = now[k];
      const drawn = (op: Op) => hangs[op] !== '' && !hangs[op].startsWith('-');
      const from = (op: Op) => stops[op].filter((s) => s.key !== '' && !s.key.startsWith('-'));
      const [a, b] = [from('atLeast'), from('under')];
      if (drawn('under') || (drawn('atLeast') && b.length === 0)) hang(k, drawn('under') ? 'under' : 'atLeast', '');
      else if (drawn('atLeast') || a.length === 0) hang(k, 'under', b[b.length >> 1]?.key ?? '');
      else hang(k, 'atLeast', a[a.length >> 1]!.key);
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
    draw(all: Readonly<Record<Sense, Line>>, of: number) {
      [now, lanes] = [all, of];
      for (const { k, el: row, canvas, sliders, name, read } of rows) {
        const line = all[k];
        row.classList.toggle('pale', line.pale);
        row.classList.toggle('changed', OPS.some((op) => line.hangs[op] !== ''));
        read.textContent = line.read;
        name.setAttribute('aria-label', `${NAMES[k]}${line.read ? ` ${line.read}` : ''}${line.pale ? ', can do nothing tonight' : ''}`);
        paintLine(canvas, k, lanes, line.marks, { left: hemAt(line, 'atLeast'), right: hemAt(line, 'under') }, line.pale);
        OPS.forEach((op, i) => {
          const one = sliders[i]!;
          const stops = [...line.stops[op]].sort((a, b) => a.x - b.x);
          one.hidden = stops.length === 0;
          one.setAttribute('aria-valuemax', String(Math.max(0, stops.length - 1)));
          one.setAttribute('aria-valuenow', String(Math.max(0, stops.findIndex((s) => s.key === line.hangs[op]))));
          one.setAttribute('aria-valuetext', line.hangs[op] ? line.says : 'drawn back');
          one.setAttribute('aria-disabled', String(!!line.shut[op]));
          one.style.left = `calc(${EDGE}px + ${hemAt(line, op)} * (100% - ${2 * EDGE}px))`;
        });
      }
    },
    isSharp: () => rows.every((r) => isSharp(r.canvas)),
  };
}
