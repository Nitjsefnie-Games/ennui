import './view.css';
import type { Night } from '../../core/again.ts';
import type { Life } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { finger, LATEST, NAIL, planOf, SPAN, STEP, type Blame, type Card, type Finger } from './hour.ts';
import { SAY, THINGS, type Understudy } from './rules.ts';

const state = (life: Life) => life.pastimes.understudy!.s as Understudy;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const DRAUGHT = ['', 'a sigh', 'a gust', 'a gale'];
const tenths = (v: unknown) => `${Math.round(Number(v) / 100)}`;

const seen = (night: Night, key: string) => night.seen![`ember.${key}`]!;
/** Whether a hand is round it: the air in it grows older. */
const handUp = (night: Night, i: number) => i > 0 && (seen(night, 'stale')[i] as number) > (seen(night, 'stale')[i - 1] as number);
/** When draughts set out and arrive. A slow one is heard at the door. */
function draughts(night: Night) {
  const heard = night.heard!.map((x) => ({ key: x.key, at: x.at - night.from }));
  return heard.filter((x) => x.key === 'draught').map(({ at }) => {
    const slow = heard.some((x) => x.key === 'door' && x.at > at && x.at <= at + 70);
    return { from: at, to: at + (slow ? 70 : 30), force: seen(night, 'force')[Math.min(119, Math.floor(at / STEP))] as number };
  });
}

export const understudyView: View = {
  ownControls: true,
  describe: (life) => (state(life).sent ? 'What became of the hour next door.' : 'An hour next door as it would go, and the cards on their wall.'),
  mount(stage, host) {
    let [what, at, on] = ['', 300, '' as Finger];
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const strip = h('div', { class: 'strip' }, canvas);
    const now = h('p', { class: 'now', 'aria-live': 'polite' });
    const move = (by: number) => { at = Math.max(STEP, Math.min(LATEST, at + by)); drawn = ''; };
    const minute = h('div', { class: 'minute' }, h('button', { 'aria-label': 'Ten seconds earlier', onclick: () => move(-STEP) }, '‹'), now, h('button', { 'aria-label': 'Ten seconds later', onclick: () => move(STEP) }, '›'));
    const things = h('div', { class: 'things', role: 'group', 'aria-label': 'What to send' });
    const wall = h('ul', { class: 'wall', 'aria-label': 'Their cards' });
    const said = h('div', { class: 'said', role: 'status' });
    const go = h('button', { class: 'do' });
    const tally = h('div', { class: 'tally' });
    const root = h('div', { class: 'nextdoor' }, strip, minute, things, said, wall, go, tally);
    stage.append(root);
    let drawn = '';
    const point = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      at = Math.max(STEP, Math.min(LATEST, Math.round((((e.clientX - box.left) / box.width) * SPAN) / STEP) * STEP));
      drawn = '';
    };
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); point(e); });
    canvas.addEventListener('pointermove', (e) => { if (e.buttons) point(e); });

    const words = (s: Understudy, b: Blame): string => {
      const say = host.beside()!.say;
      const [id, card] = b.finger.split('.').map(Number) as [number, number];
      const c = s.wall.find((x) => x.id === id);
      const t = clock(b.at);
      switch (b.why) {
        case 'refused': {
          const q = c!.ifs[card - 1]!;
          return `At ${t} it was asked to ${say(c!.dos[0]!)}, and did not: “${say(q)}”. It was ${say({ ...q, v: b.saw! }).replace(/^.* (is at least|is under) /, '')}.`;
        }
        case 'early': return `At ${t} the hand went up, and it was tired and gone when the draught arrived.`;
        case 'full': return `At ${t} there was a hand round it already, which could not be put there again, and it let go too soon.`;
        case 'air': return `The hand was round it so often that by ${t} there was no air left in it.`;
        case 'empty': return `At ${t} a match was struck over an empty dish.`;
        case 'late': return `At ${t} it was fed, and that was not enough.`;
        case 'nobody': return `At ${t}: ${say({ p: 'ember', key: b.key! }).toLowerCase()}, nobody does anything. There is no card for it.`;
      }
    };

    function paint(night: Night, other: Night | undefined, s: Understudy) {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const [w, tall] = [canvas.clientWidth, canvas.clientHeight];
      canvas.width = w * ratio;
      canvas.height = tall * ratio;
      const g = canvas.getContext('2d')!;
      g.scale(ratio, ratio);
      g.font = '10px sans-serif';
      const x = (t: number) => (t / SPAN) * w;
      const lane = (n: Night, top: number, high: number) => {
        const y = (v: number) => top + high - 14 - (v / 1000) * (high - 34);
        // Where it is dark.
        seen(n, 'lit').forEach((v, i) => { if (v === 'out') { g.fillStyle = '#22252b'; g.fillRect(x(i * STEP), top, x(STEP) + 0.5, high - 13); } });
        // The hand.
        g.fillStyle = '#d99a5b';
        for (let i = 0; i < 120; i++) if (handUp(n, i)) g.fillRect(x(i * STEP), top + high - 12, x(STEP) + 0.5, 10);
        // Draughts: where they set out, and where they arrive.
        for (const d of draughts(n)) {
          g.fillStyle = g.strokeStyle = '#3f74a8';
          g.beginPath(); g.moveTo(x(d.from), top + 10); g.lineTo(x(d.to), top + 10); g.stroke();
          for (let k = 0; k < d.force; k++) g.fillRect(x(d.to) - 1 - k * 3, top + 4, 2, 13);
        }
        for (const [key, colour] of [['wax', '#c89a2b'], ['wick', '#111']] as const) {
          g.strokeStyle = colour; g.lineWidth = 1.6; g.beginPath();
          let was = '';
          seen(n, key).forEach((v, i) => {
            const dark = String(seen(n, 'lit')[i]);
            if (dark === 'out' && key === 'wick') g.strokeStyle = '#111';
            if (i === 0 || was === '') g.moveTo(x((i + 0.5) * STEP), y(v as number)); else g.lineTo(x((i + 0.5) * STEP), y(v as number));
            was = dark;
          });
          g.stroke(); g.lineWidth = 1;
        }
      };
      if (other) {
        lane(night, 0, tall / 2 - 2); lane(other, tall / 2 + 2, tall / 2 - 2);
        g.fillStyle = '#5d6470'; g.fillText('as it would have gone', 3, tall / 2 - 16); g.fillText('as it went', 3, tall - 16);
      } else lane(night, 0, tall);
      g.fillStyle = 'rgb(179 57 31 / 0.85)';
      g.fillRect(x(s.sent?.at ?? at) - 1, 0, 2, tall);
      if (!other) { g.fillStyle = 'rgb(233 231 225 / 0.6)'; g.fillRect(x(LATEST), 0, w, tall); }
    }

    return {
      draw(life) {
        const s = state(life);
        const print = JSON.stringify([s, what, at, on, canvas.clientWidth]);
        if (print === drawn) return;
        drawn = print;
        const beside = host.beside()!;
        if (what === s.last && !s.sent) what = '';
        if (!s.sent && on && !(on === NAIL || s.wall.some((c) => on === finger(c.id, 0) || c.ifs.some((_, i) => on === finger(c.id, i + 1))))) on = '';
        const night = beside.live(planOf(s.hour, s.wall))!;
        const other = s.sent ? beside.live(planOf(s.hour, s.wall, s.sent)) : undefined;
        strip.classList.toggle('told', !!other);
        minute.hidden = things.hidden = !!s.sent;
        paint(night, other, s);
        const i = Math.floor(at / STEP) - 1;
        const next = draughts(night).find((d) => d.to > at);
        const last = seen(night, 'force')[i] as number;
        now.textContent = `${clock(at)} · wick ${tenths(seen(night, 'wick')[i])} · tallow ${tenths(seen(night, 'wax')[i])} · ${handUp(night, i) ? 'a hand is round it' : 'no hand'}, air ${seen(night, 'stale')[i]} · `
          + (next && next.from <= at ? `${DRAUGHT[next.force]} is on its way, there in ${next.to - at} s` : `the last draught was ${DRAUGHT[last]}${next ? `, the next sets out in ${next.from - at} s` : ''}`);
        things.replaceChildren(...THINGS.map((t) => h('button', { 'aria-pressed': String(what === t), disabled: t === s.last, onclick: () => { what = t; drawn = ''; } }, t === s.last ? `${SAY[t]} (expected tonight)` : SAY[t]!)));
        const chip = (c: Card, card: number, say: string) => {
          const f = finger(c.id, card);
          return h('button', { 'aria-pressed': String((s.sent?.finger ?? on) === f), class: [card > 0 && 'if', s.fresh.includes(f) && 'fresh', s.sent?.gave.some((b) => b.finger === f) && 'gave'].filter(Boolean).join(' '), disabled: !!s.sent, onclick: () => { on = f; drawn = ''; } }, say);
        };
        const scroll = wall.scrollTop;
        wall.replaceChildren(
          ...s.wall.map((c) => h('li', {}, chip(c, 0, `${beside.say(c.when)}, ${c.dos.map((d) => beside.say(d)).join(' and ')}`), ...c.ifs.map((q, k) => chip(c, k + 1, beside.say(q))))),
          h('li', {}, h('button', { 'aria-pressed': String((s.sent?.finger ?? on) === NAIL), class: s.sent?.gave.some((b) => b.finger === NAIL) ? 'gave' : '', disabled: !!s.sent, onclick: () => { on = NAIL; drawn = ''; } }, 'An empty nail: there is no card for it')));
        wall.scrollTop = scroll;
        said.replaceChildren(...(s.sent ? [
          h('p', {}, h('b', {}, { right: 'You were right. The card is yours.', wrong: 'Something gave way, and it was not that. They have seen it too.', none: 'Nothing gave way.' }[s.sent.end])),
          ...s.sent.gave.map((b) => h('p', {}, words(s, b))),
          h('p', {}, h('i', {}, !s.next ? 'They sit up over it, and try one card after another.' : { taken: 'They look at the gap on the card, and leave it.', mended: 'They have found something that would have held.', 'given up': 'They have tried everything, and gone to bed.', '': 'They go to bed.' }[s.how])),
        ] : []));
        go.textContent = s.sent ? 'The next evening' : !what ? 'Choose what comes' : !on ? 'Lay a finger on the card that gives way' : `Send ${SAY[what]} at ${clock(at)}`;
        go.disabled = s.sent ? !s.next : !what || !on;
        go.onclick = () => {
          if (s.sent) { host.deed('on'); on = ''; } else host.deed('send', { what, at: String(at), card: on });
          drawn = '';
        };
        tally.textContent = `Evening ${s.hours + 1} · cards you took: ${s.mine} · holes they closed: ${s.theirs}`;
      },
      destroy() { root.remove(); },
    };
  },
};
