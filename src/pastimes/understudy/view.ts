import './view.css';
import type { Life, Lived } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { asked, live, READ, SPAN, STEP, waysOf, withWay, type Blame, type Evening } from './hour.ts';
import { SAY, type Understudy } from './rules.ts';

const state = (life: Life) => life.pastimes.understudy!.s as Understudy;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const DRAUGHT = ['', 'a sigh', 'a gust', 'a gale'];
/** Never rounded up: what reads 3.0 is at least 3 tenths. */
const tenths = (v: number) => (Math.floor(v / 10) / 10).toFixed(1);

const seen = (night: Lived, key: string) => night.seen![`ember.${key}`]!;
const dark = (night: Lived, t: number) => seen(night, 'lit')[Math.min(119, Math.floor(t / STEP))] === 'out';
const handUp = (night: Lived, i: number) => seen(night, 'hand')[i] === 'up';
/** When draughts set out and arrive. A slow one is heard at the door. */
function draughts(night: Lived) {
  const heard = night.heard!.map((x) => ({ key: x.key, at: x.at - night.from }));
  return heard.filter((x) => x.key === 'draught').map(({ at }) => {
    const slow = heard.some((x) => x.key === 'door' && x.at > at && x.at <= at + 70);
    return { from: at, to: at + (slow ? 70 : 30), force: seen(night, 'force')[Math.min(119, Math.floor(at / STEP))] as number };
  });
}

export const understudyView: View = {
  ownControls: true,
  describe: (life) => (state(life).slipped ? 'What came of the card.' : 'The evening that is coming next door, the evenings in their book, and the cards on their wall.'),
  mount(stage, host) {
    /** The evening and the moment under the finger, the habit that is open, and what is changed about it. */
    let [page, at, open, kind, way] = [-1, 0, 0, '', -1];
    let drawn = '';
    const again = () => { drawn = ''; };
    const strips = h('div', { class: 'eves' });
    const now = h('p', { class: 'reads', 'aria-live': 'polite' });
    const wall = h('div', { class: 'cards' });
    const said = h('div', { class: 'after', role: 'status' });
    const go = h('button', { class: 'act' });
    const tally = h('div', { class: 'count' });
    const root = h('div', { class: 'nextdoor' }, strips, now, said, wall, go, tally);
    stage.append(root);

    const words = (s: Understudy, b: Blame): string => {
      const say = host.beside()!.say;
      const [id, card] = b.finger.split('.').map(Number) as [number, number];
      const c = s.slipped!.wall.find((x) => x.id === id);
      const t = clock(b.at);
      switch (b.why) {
        case 'refused': return `At ${t} it should have been: ${say(c!.dos[0]!)}. But “${say(c!.ifs[card - 1]!)}”.`;
        case 'early': return `At ${t} the hand went up, and was gone when the draught arrived.`;
        case 'full': return `At ${t} there was a hand round it already, and it let go too soon.`;
        case 'air': return `By ${t} there was no air left in the hand.`;
        case 'empty': return `At ${t} a match was struck over an empty dish.`;
        case 'late': return `At ${t} it was fed, and that was not enough.`;
        case 'nobody': return `At ${t}: ${say({ p: 'ember', key: b.key! }).toLowerCase()}, nobody does anything.`;
      }
    };

    function paint(canvas: HTMLCanvasElement, n: Lived, e: Evening, dots: readonly { at: number; say?: string }[], cursor: number | undefined) {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const [w, tall] = [canvas.clientWidth, canvas.clientHeight];
      canvas.width = w * ratio;
      canvas.height = tall * ratio;
      const g = canvas.getContext('2d')!;
      g.scale(ratio, ratio);
      const x = (t: number) => (t / SPAN) * w;
      const y = (v: number) => tall - 9 - (v / 1000) * (tall - 20);
      const one = x(STEP) + 0.5;
      seen(n, 'lit').forEach((v, i) => { if (v === 'out') { g.fillStyle = '#22252b'; g.fillRect(x(i * STEP), 0, one, tall); } });
      g.fillStyle = '#d99a5b';
      for (let i = 0; i < 120; i++) if (handUp(n, i)) g.fillRect(x(i * STEP), tall - 6, one, 6);
      for (const d of draughts(n)) {
        g.fillStyle = '#3f74a8';
        for (let k = 0; k < d.force; k++) g.fillRect(x(d.to) - 1 - k * 3, 0, 2, 8);
      }
      for (const [key, colour] of [['wax', '#c89a2b'], ['wick', '#111']] as const) {
        g.strokeStyle = colour;
        g.lineWidth = 1.5;
        g.beginPath();
        seen(n, key).forEach((v, i) => g.lineTo(x((i + 0.5) * STEP), y(v as number)));
        g.stroke();
      }
      g.fillStyle = '#b3391f';
      for (const { at: t } of e.sent) { g.beginPath(); g.moveTo(x(t) - 5, 0); g.lineTo(x(t) + 5, 0); g.lineTo(x(t), 9); g.fill(); g.fillRect(x(t) - 0.5, 0, 1, tall); }
      for (const d of dots) { g.beginPath(); g.arc(x(d.at), tall - 11, 3.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#b3391f'; g.lineWidth = 2; g.stroke(); }
      // What the card that is being written asks, at each ring. Where two would touch, the later one steps up.
      g.font = '700 10px sans-serif';
      g.textAlign = 'center';
      let [end, up] = [-Infinity, 0];
      for (const { at: t, say } of dots) {
        if (!say) continue;
        const half = g.measureText(say).width / 2;
        const mid = Math.max(half + 1, Math.min(w - half - 1, x(t)));
        up = mid - half < end + 2 ? (up + 1) % 3 : 0;
        end = mid + half;
        const y0 = tall - 17 - up * 11;
        g.lineWidth = 3;
        g.strokeStyle = dark(n, t) ? '#22252b' : '#fff';
        g.strokeText(say, mid, y0);
        g.fillStyle = dark(n, t) ? '#fff' : '#22252b';
        g.fillText(say, mid, y0);
      }
      if (cursor !== undefined) { g.fillStyle = 'rgb(34 37 43 / 0.55)'; g.fillRect(x(cursor) - 1, 0, 2, tall); }
    }

    return {
      draw(life) {
        const s = state(life);
        root.classList.toggle('editing', !s.slipped && open > 0);
        const print = JSON.stringify([s, page, at, open, kind, way, strips.clientWidth]);
        if (print === drawn) return;
        const beside = host.beside()!;
        const chosen = s.wall.find((c) => c.id === open);
        const done = s.slipped;
        const ways = chosen && !done ? waysOf(beside, s.tonight, s.wall, chosen).map((v, i) => ({ ...v, i })) : [];
        const tried = way >= 0 ? withWay(s.wall, open, ways[way]!.draft) : undefined;
        // Tonight first, then the book, the last evening first.
        const list = done
          ? [{ e: done.page < 0 ? s.tonight : s.book[done.page]!, name: 'As it would have gone', wall: s.wall, id: -1 }, { e: done.page < 0 ? s.tonight : s.book[done.page]!, name: done.page < 0 ? 'Tonight, with your card' : 'That evening, with your card', wall: done.wall, id: 0 }]
          : [{ e: s.tonight, name: 'Tonight', wall: s.wall, id: -1 }, ...(tried ? [{ e: s.tonight, name: 'Tonight, with your card', wall: tried, id: -2 }] : []), ...s.book.map((e, i) => ({ e, name: s.book.length - i === 1 ? 'Yesterday' : `${s.book.length - i} evenings ago`, wall: s.wall, id: i })).reverse()];
        if (strips.children.length !== list.length || strips.dataset.of !== `${s.evenings}${!!done}${!!tried}`) {
          strips.dataset.of = `${s.evenings}${!!done}${!!tried}`;
          strips.classList.toggle('two', !!done);
          strips.replaceChildren(...list.map(({ e, name, id }) => {
            const canvas = h('canvas', { 'aria-hidden': 'true' });
            const point = (ev: PointerEvent) => {
              const box = canvas.getBoundingClientRect();
              [page, at] = [id, Math.max(STEP, Math.min(SPAN - STEP, Math.round((((ev.clientX - box.left) / box.width) * SPAN) / STEP) * STEP))];
              again();
            };
            canvas.addEventListener('pointerdown', (ev) => { canvas.setPointerCapture(ev.pointerId); point(ev); });
            canvas.addEventListener('pointermove', (ev) => { if (ev.buttons) point(ev); });
            return h('div', { class: id < 0 && !done ? 'eve tonight' : 'eve' }, h('span', {}, h('b', {}, name), ` ${e.sent.map((v) => `${SAY[v.what]} at ${clock(v.at)}`).join(', ')}`), canvas);
          }));
        }
        // Only once the strips are there do they have a width.
        drawn = JSON.stringify([s, page, at, open, kind, way, strips.clientWidth]);
        let told = '';
        list.forEach(({ e, wall: on, id, name }, i) => {
          const night = live(beside, e, on);
          const about = done ? on.find((c) => c.id === done.id) : chosen;
          const sense = READ.find((k) => ways[way]?.draft.ifs.at(-1)?.key === k);
          const dots = about ? asked(night, about).map((d) => ({ ...d, ...(sense && { say: sense === 'force' ? DRAUGHT[d.force]!.slice(2) : sense === 'stale' ? String(d.stale) : tenths(d[sense]) }) })) : [];
          let cursor: number | undefined;
          if (page === id && at > 0) {
            const near = dots.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
            const snap = near && Math.abs(near.at - at) <= 60 ? near : undefined;
            cursor = snap?.at ?? at;
            // Whoever comes finds things as they were just before.
            const k = Math.max(0, Math.floor(cursor / STEP) - (e.sent.some((v) => v.at === cursor) ? 2 : 1));
            const v = snap ?? { wick: seen(night, 'wick')[k] as number, wax: seen(night, 'wax')[k] as number, stale: seen(night, 'stale')[k] as number, force: seen(night, 'force')[k] as number };
            told = `${name}, ${clock(cursor)}${snap ? `, ${beside.say(about!.when).toLowerCase()}` : ''}: wick ${tenths(v.wick)}, tallow ${tenths(v.wax)}, air ${v.stale} old, last draught ${DRAUGHT[v.force]}`;
          }
          paint(strips.children[i]!.querySelector('canvas')!, night, e, dots, cursor);
        });
        now.textContent = told || (done ? '' : chosen ? 'A ring for each time it is asked. Touch one.' : s.evenings < 2 ? 'Change one card so that it goes dark tonight, and would have been fine on every evening in their book. Touch a strip to read it.' : 'Black line: the wick. Yellow: the tallow. Blue: draughts. Below: the hand. Touch a strip to read it.');

        said.replaceChildren(...(done ? [
          h('p', {}, h('b', {}, done.end === 'caught' ? `They noticed. It would not have done ${s.book.length - done.page === 1 ? 'yesterday' : `${s.book.length - done.page} evenings ago`}.` : done.end === 'dark' ? `Dark for ${Math.round(done.dark / 60)} minutes.` : 'It is on their wall now, and nobody knows.')),
          ...done.why.map((b) => h('p', {}, words(s, b))),
          h('p', {}, h('i', {}, `${done.end === 'caught' ? `Meanwhile ${s.tonight.sent.map((v) => SAY[v.what]).join(' and ')} has been and gone. ` : ''}${done.end === 'nothing' ? '' : 'The card is off the wall again. '}Tonight goes into their book.`)),
        ] : []));

        wall.hidden = !!done;
        if (!done && !chosen) {
          wall.replaceChildren(...s.wall.map((c) => h('button', { onclick: () => { [open, kind, way] = [c.id, '', -1]; again(); } },
            `${beside.say(c.when)}, `, ...c.ifs.map((q) => h('em', {}, `${beside.say(q)}, `)), c.dos.map((d) => beside.say(d)).join(' and '))));
        } else if (!done && chosen) {
          const kindOf = (v: (typeof ways)[number]) => {
            if (v.card === 0) return ['when', 'another when …'];
            if (v.card > 0 && v.draft.ifs.length < chosen.ifs.length) return [`-${v.card}`, `without “${beside.say(chosen.ifs[v.card - 1]!)}”`];
            const c = v.draft.ifs[v.card > 0 ? v.card - 1 : v.draft.ifs.length - 1]!;
            return [`${v.card}${c.key}${c.op}`, `${v.card > 0 ? 'rather ' : ''}${beside.say(c).replace(/(is at least|is under|is) .*$/, '$1')} …`];
          };
          const valueOf = (v: (typeof ways)[number]) => (v.card === 0 ? beside.say(v.draft.when) : beside.say(v.draft.ifs[v.card > 0 ? v.card - 1 : v.draft.ifs.length - 1]!).replace(/^.*?(is at least|is under|is) /, ''));
          const kinds = new Map(ways.filter((v) => !v.draft.ifs.some((c) => c.key === 'hand')).map((v) => kindOf(v) as [string, string]));
          const these = ways.filter((v) => kindOf(v)[0] === kind);
          const pick = (label: string, options: [string, string][], value: string, set: (v: string) => void) => h('select', { 'aria-label': label, onchange: (ev: Event) => { set((ev.target as HTMLSelectElement).value); again(); } },
            ...options.map(([v, say]) => h('option', { value: v, selected: v === value }, say)));
          wall.replaceChildren(
            h('button', { class: 'back', onclick: () => { [page, open, kind, way] = [-1, 0, '', -1]; again(); } }, '‹ ', `${beside.say(chosen.when)}, ${[...chosen.ifs, ...chosen.dos].map((c) => beside.say(c)).join(', ')}`),
            pick('What to change', [['', 'change one card …'], ...kinds], kind, (v) => { kind = v; way = ways.find((x) => kindOf(x)[0] === v)?.i ?? -1; }),
            ...(these.length > 1 ? [pick('To what', these.map((v) => [String(v.i), valueOf(v)]), String(way), (v) => { way = Number(v); })] : []));
        }
        go.textContent = done ? 'The next evening' : !chosen ? 'Choose a card of theirs' : way < 0 ? 'Change one thing about it' : 'Slip it in';
        go.disabled = !done && (!chosen || way < 0);
        go.onclick = () => {
          if (done) host.deed('on'); else host.deed('slip', { habit: String(open), way: String(way) });
          [page, at, open, kind, way] = [-1, 0, 0, '', -1];
          again();
        };
        tally.textContent = `Evening ${s.evenings + 1} · dark ${s.won} times, ${Math.round(s.dark / 60)} minutes · noticed ${s.caught} times`;
      },
      destroy() { root.remove(); },
    };
  },
};
