import './view.css';
import type { Life, Lived } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { waysOf } from './deal.ts';
import { asked, live, outs, READ, SPAN, STEP, withWay, type Blame, type Card, type Evening } from './hour.ts';
import { PAGES, SAY, wallHere, type Understudy } from './rules.ts';

const state = (life: Life) => life.pastimes.understudy!.s as Understudy;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const DRAUGHT = ['', 'a sigh', 'a gust', 'a gale'];
/** Never rounded up: what reads 3.0 is at least 3 tenths. */
const tenths = (v: number) => (Math.floor(v / 10) / 10).toFixed(1);

const SENSE: Readonly<Record<string, string>> = { wick: 'the wick', wax: 'the tallow', stale: 'the air in the hand', force: 'the draught' };
const valueSaid = (key: string, v: number) => (key === 'force' ? DRAUGHT[v] || 'nothing yet' : key === 'stale' ? `${v} breaths old` : `at ${tenths(v)}`);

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

/** One strip: an evening, whose wall it was lived with, and what was on it then. */
interface Strip {
  id: string;
  name: string;
  e: Evening;
  wall: Card[];
  habits?: Card[];
}

export const understudyView: View = {
  ownControls: true,
  describe: (life) => {
    const s = state(life);
    return s.here?.tried ? 'Your own wall, what was tried on it tonight, and the evenings you have kept.' : s.slipped ? 'What came of it.' : 'The evening that is coming next door, the evenings in their book, and the cards on their wall.';
  },
  mount(stage, host) {
    /** The strip and the moment under the finger, the habit that is open, and what is changed about it. */
    let [page, at, open, kind, way] = ['', 0, 0, '', ''];
    let drawn = '';
    /** Over here: the evening that would go, and the kind of card that is looked at. */
    let [out, armed] = ['', ''];
    const again = () => { drawn = ''; };
    const reset = () => { [page, at, open, kind, way, out, armed] = ['', 0, 0, '', '', '', '']; again(); };
    const strips = h('div', { class: 'eves' });
    const now = h('p', { class: 'reads', 'aria-live': 'polite' });
    const wall = h('div', { class: 'wall' });
    const said = h('div', { class: 'after', role: 'status' });
    const go = h('button', { class: 'act' });
    const leave = h('button', { class: 'leave', onclick: () => { host.deed('leave'); reset(); } }, 'Nothing for tonight');
    const tally = h('div', { class: 'count' });
    const root = h('div', { class: 'nextdoor' }, strips, now, said, wall, h('div', { class: 'acts' }, leave, go), tally);
    stage.append(root);

    const words = (on: readonly Card[], b: Blame): string => {
      const say = host.beside()!.say;
      const [id, card] = b.finger.split('.').map(Number) as [number, number];
      const c = on.find((x) => x.id === id);
      const t = clock(b.at);
      switch (b.why) {
        case 'refused': return `At ${t} ${say(c!.when).replace(/^When /, '')}, and ${SENSE[b.key!]} is ${valueSaid(b.key!, b.saw as number)}. The card says: ${say(c!.ifs[card - 1]!)}.`;
        case 'early': return `At ${t} the hand went up, and was gone when the draught arrived.`;
        case 'full': return `At ${t} there was a hand round it already, and it let go too soon.`;
        case 'air': return `By ${t} there was no air left in the hand.`;
        case 'empty': return `At ${t} a match was struck over an empty dish.`;
        case 'lent': return `At ${t} it was out, and there was no match in the house.`;
        case 'out': return `At ${t} it was out, once more than it would have been. Somebody had to strike a match, and they count that.`;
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
      // Out, and lit again at once: too short to be seen as darkness.
      g.fillStyle = '#22252b';
      for (const t of outs(n)) g.fillRect(x(t) - 0.75, 8, 1.5, tall - 14);
      g.fillStyle = '#b3391f';
      seen(n, 'lent').forEach((v, i) => { if (v === 'lent') g.fillRect(x(i * STEP), 0, one, 3); });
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
      const ends = [-Infinity, -Infinity, -Infinity];
      for (const { at: t, say } of dots) {
        if (!say) continue;
        const half = g.measureText(say).width / 2;
        const mid = Math.max(half + 1, Math.min(w - half - 1, x(t)));
        const free = ends.findIndex((end) => mid - half >= end + 2);
        const up = free < 0 ? 0 : free;
        ends[up] = mid + half;
        const y0 = Math.max(9, tall - 17 - up * 11);
        g.lineWidth = 3;
        g.strokeStyle = dark(n, t) ? '#22252b' : '#fff';
        g.strokeText(say, mid, y0);
        g.fillStyle = dark(n, t) ? '#fff' : '#22252b';
        g.fillText(say, mid, y0);
      }
      if (cursor !== undefined) { g.fillStyle = 'rgb(34 37 43 / 0.55)'; g.fillRect(x(cursor) - 1, 0, 2, tall); }
    }

    /** What a kind of card is about, in the words of the cards. */
    const kindSaid = (name: string) => {
      const say = host.beside()!.say;
      const [own, key, op] = name.split(/[.>]/) as [string, string, string?];
      if (name.includes('>')) return `another when`;
      if (!op) return `without its “if”`;
      void own;
      return say({ p: 'ember', key, op: op as 'under', v: 0 }).replace(/(is at least|is under) .*$/, '$1');
    };
    const ago = (s: Understudy, e: Evening) => { const n = s.evenings - e.n; return n === 0 ? 'Tonight' : n === 1 ? 'Yesterday' : `${n} evenings ago`; };
    const who = (e: Evening) => e.sent.map((v) => `${SAY[v.what]} at ${clock(v.at)}`).join(', ');
    const button = (label: string, act: () => void, more: Record<string, unknown> = {}) => h('button', { ...more, onclick: act }, label);

    /** Lays the strips out and draws them. `about` is the habit whose rings are shown, and `sense` what is written at each. */
    function lay(list: Strip[], about: (x: Strip) => Card | undefined, sense: string | undefined, two: boolean, cross?: (x: Strip) => HTMLElement | false) {
      const beside = host.beside()!;
      const print = JSON.stringify(list.map(({ id, name, e }) => [id, name, e.seed]));
      if (strips.dataset.of !== print || cross) {
        strips.dataset.of = print;
        strips.classList.toggle('two', two);
        strips.replaceChildren(...list.map((x, i) => {
          const canvas = h('canvas', { 'aria-hidden': 'true' });
          const point = (ev: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            [page, at] = [x.id, Math.max(STEP, Math.min(SPAN - STEP, Math.round((((ev.clientX - box.left) / box.width) * SPAN) / STEP) * STEP))];
            again();
          };
          canvas.addEventListener('pointerdown', point);
          canvas.addEventListener('pointermove', (ev) => { if (ev.buttons) point(ev); });
          return h('div', { class: i === 0 ? 'eve tonight' : 'eve' }, h('span', {}, h('b', {}, x.name), x.habits ? '' : ` ${who(x.e)}`), canvas, cross?.(x) || '');
        }));
      }
      let told = '';
      list.forEach((x, i) => {
        const night = live(beside, x.e, x.wall, x.habits);
        const card = about(x);
        const dots = card ? asked(night, card).map((d) => ({ ...d, ...(sense && { say: sense === 'force' ? DRAUGHT[d.force]!.slice(2) : sense === 'stale' ? String(d.stale) : tenths(d[sense as 'wick']) }) })) : [];
        let cursor: number | undefined;
        if (page === x.id && at > 0) {
          const near = dots.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
          const snap = near && Math.abs(near.at - at) <= 60 ? near : undefined;
          cursor = snap?.at ?? at;
          // Whoever comes finds things as they were just before.
          const k = Math.max(0, Math.floor(cursor / STEP) - (x.e.sent.some((v) => v.at === cursor) ? 2 : 1));
          const read = (key: string) => seen(night, key)[k] as number;
          const v = snap ?? { wick: read('wick'), wax: read('wax'), stale: read('stale'), force: read('force') };
          told = `${x.name}, ${clock(cursor)}${snap ? `, ${beside.say(card!.when).toLowerCase()}` : ''}: wick ${tenths(v.wick)}, tallow ${tenths(v.wax)}, air ${v.stale} old, last draught ${DRAUGHT[v.force]}`;
        }
        paint(strips.children[i]!.querySelector('canvas')!, night, x.e, dots, cursor);
      });
      return told;
    }

    /** What a card says that was changed: the whole habit. */
    const cardSaid = (id: number, key: string, on: Card[], e: Evening) => {
      const { say } = host.beside()!;
      const d = waysOf(host.beside()!, e, on, on.find((c) => c.id === id)!).find((w) => w.key === key)!.draft;
      return `“${say(d.when)}, ${[...d.ifs, ...d.dos].map((c) => say(c)).join(', ')}”`;
    };
    const changed = (id: number, key: string, on: Card[], e: Evening) => withWay(on, id, waysOf(host.beside()!, e, on, on.find((c) => c.id === id)!).find((w) => w.key === key)!.draft);
    const minutes = (seconds: number) => { const n = Math.max(1, Math.round(seconds / 60)); return n === 1 ? 'a minute' : `${n} minutes`; };

    function waiting(s: Understudy) {
      strips.replaceChildren();
      strips.dataset.of = '';
      now.textContent = 'It is still light. Nobody has gone to bed yet.';
      said.replaceChildren();
      const { say } = host.beside()!;
      wall.replaceChildren(...(s.known.length > 0 ? [h('p', { class: 'arms' }, 'By their door hang the cards that have fooled them:')] : []),
        ...s.known.map((k) => h('p', { class: 'arms' }, `${say({ p: 'ember', key: k.split(/[.>-]/)[0]! })}: ${kindSaid(k)} …`)));
      leave.hidden = true;
      go.textContent = 'Wait for the evening';
      go.disabled = true;
    }

    /** The evening that is coming next door, and one card of theirs. */
    function before(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const chosen = s.wall.find((c) => c.id === open);
      const ways = chosen ? waysOf(beside, tonight, s.wall, chosen) : [];
      const mine = ways.find((w) => w.key === way);
      const book = s.book.map((e): Strip => ({ id: `${e.n}`, name: ago(s, e), e, wall: s.wall })).reverse();
      const list: Strip[] = [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall },
        ...(mine ? [{ id: 'mine', name: 'Tonight, with your card', e: tonight, wall: s.wall, habits: withWay(s.wall, open, mine.draft) }] : []), ...book];
      const sense = READ.find((k) => mine?.draft.ifs.at(mine.card > 0 ? mine.card - 1 : -1)?.key === k);
      const told = lay(list, (x) => (x.habits ?? x.wall).find((c) => c.id === open), sense, false);
      now.textContent = told || (chosen ? 'A ring for each time it is asked. Touch one.' : s.evenings < 2 ? 'Change one card so that it goes dark tonight, and would have been fine on every evening in their book. Touch a strip to read it.' : 'Black: the wick. Yellow: the tallow. Blue: draughts. Below: the hand. Red along the top: no matches. Upright: out, and lit again.');
      said.replaceChildren();
      const theirsBy = (c: Card) => s.known.filter((k) => k.split(/[.>-]/)[0] === c.when.key).map(kindSaid);
      if (!chosen) {
        wall.replaceChildren(...s.wall.map((c) => button('', () => { [open, kind, way] = [c.id, '', '']; again(); })));
        s.wall.forEach((c, i) => wall.children[i]!.append(`${beside.say(c.when)}, `, ...c.ifs.map((q) => h('em', {}, `${beside.say(q)}, `)), c.dos.map((d) => beside.say(d)).join(' and '),
          ...(theirsBy(c).length > 0 ? [h('small', {}, `They know: ${theirsBy(c).join(' …; ')} …`)] : [])));
      } else {
        const value = (w: (typeof ways)[number]) => (w.card === 0 ? beside.say(w.draft.when) : beside.say(w.draft.ifs.at(w.card > 0 ? w.card - 1 : -1)!).replace(/^.*?(is at least|is under) /, ''));
        const group = (w: (typeof ways)[number]) => `${w.card}${w.kind}`;
        const name = (w: (typeof ways)[number]) => `${w.card > 0 && !w.key.startsWith('-') ? 'rather ' : ''}${w.key.startsWith('-') ? `without “${beside.say(chosen.ifs[w.card - 1]!)}”` : w.card === 0 ? 'another when …' : `${kindSaid(w.kind)} …`}`;
        const kinds = new Map(ways.map((w) => [w.card === 0 ? 'when' : group(w), { say: name(w), known: w.card !== 0 && s.known.includes(w.kind) }]));
        const these = ways.filter((w) => (w.card === 0 ? 'when' : group(w)) === kind);
        const pick = (label: string, options: { v: string; say: string; known?: boolean }[], value: string, set: (v: string) => void) => h('select', { 'aria-label': label, onchange: (ev: Event) => { set((ev.target as HTMLSelectElement).value); again(); } },
          ...options.map(({ v, say, known }) => h('option', { value: v, selected: v === value, disabled: !!known }, known ? `${say} (they know that one)` : say)));
        wall.replaceChildren(
          h('button', { class: 'back', onclick: () => { [page, open, kind, way] = ['', 0, '', '']; again(); } }, '‹ ', `${beside.say(chosen.when)}, ${[...chosen.ifs, ...chosen.dos].map((c) => beside.say(c)).join(', ')}`),
          pick('What to change', [{ v: '', say: 'change one card …' }, ...[...kinds].map(([v, k]) => ({ v, ...k }))], kind, (v) => {
            kind = v;
            const of = ways.filter((w) => (w.card === 0 ? 'when' : group(w)) === v && !s.known.includes(w.kind));
            way = of[Math.floor(of.length / 2)]?.key ?? '';
          }),
          ...(these.length > 1 ? [pick('To what', these.map((w) => ({ v: w.key, say: value(w), known: s.known.includes(w.kind) })), way, (v) => { way = v; })] : []));
      }
      leave.hidden = !!chosen || s.evenings < 3;
      go.textContent = !chosen ? 'Choose a card of theirs' : !mine ? 'Change one thing about it' : 'Slip it in';
      go.disabled = !mine;
      go.onclick = () => { host.deed('slip', { habit: String(open), way }); reset(); };
    }

    /** What came of it. */
    function after(s: Understudy, tonight: Evening) {
      const done = s.slipped!;
      const on = done.end === 'caught' || done.end === 'right' ? s.book[done.page]! : tonight;
      const with_ = changed(done.id, done.key, s.wall, on);
      const told = lay([
        { id: 'was', name: done.end === 'right' ? ago(s, on) : 'As it would have gone', e: on, wall: s.wall },
        { id: 'is', name: `${on === tonight ? 'Tonight' : ago(s, on)}, with ${done.end === 'right' || done.end === 'wrong' ? 'a' : 'your'} card`, e: on, wall: s.wall, habits: with_ },
      ], (x) => (x.habits ?? x.wall).find((c) => c.id === done.id), READ.find((k) => done.key.slice(1).startsWith(k)), true);
      now.textContent = told;
      const best = s.open[0]!;
      const could = s.page < 0 && done.end !== 'dark' && done.end !== 'wrong' ? `There was one for tonight: ${cardSaid(best.id, best.key, s.wall, tonight)}, for ${minutes(best.dark * STEP)}.`
        : s.page < 0 && done.end === 'dark' && best.dark * STEP >= done.long + 180 ? `There was one for ${minutes(best.dark * STEP)}.`
          : done.end === 'caught' && s.page >= 0 ? `There was nothing for tonight. ${ago(s, s.book[s.page]!)} would have shown up everything.` : '';
      const title = {
        caught: () => `They noticed. It would not have done ${ago(s, on).toLowerCase()}.`,
        dark: () => `Dark for ${minutes(done.long)}${done.dark >= done.long + 60 ? `, and for ${minutes(done.dark)} in all` : ''}${done.long >= 600 ? '. They will talk about it' : ''}.`,
        idle: () => 'Nothing came of it.',
        right: () => `You were right. Whatever would have done it tonight would not have done ${ago(s, on).toLowerCase()}.`,
        wrong: () => `There was something: ${cardSaid(done.id, done.key, s.wall, on)}, for ${minutes(best.dark * STEP)}.`,
      }[done.end]();
      said.replaceChildren(h('p', {}, h('b', {}, title)), ...done.why.map((b) => h('p', {}, words(with_, b))), could && h('p', {}, could),
        h('p', {}, h('i', {}, `${done.end === 'dark' ? 'They will know that kind of card from now on. ' : ''}Tonight goes into their book.`)));
      wall.replaceChildren();
      leave.hidden = true;
      go.disabled = false;
      go.textContent = s.here || s.learnt.length >= 3 ? 'Look after your own' : 'The next evening';
      go.onclick = () => { host.deed('on'); reset(); };
    }

    /** The same evening over here. */
    function here(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const mine = wallHere(beside);
      const { tried, book } = s.here!;
      const t = tried!;
      const own = armed ? mine.find((c) => c.when.key === armed.split(/[.>-]/)[0]) : undefined;
      const full = book.length >= PAGES;
      const list: Strip[] = [
        ...(t.end !== 'past' ? [] : [{ id: 'tried', name: 'Tonight, with their card', e: tonight, wall: mine, habits: changed(t.id, t.key, mine, tonight) }]),
        { id: `${tonight.n}`, name: 'Tonight', e: tonight, wall: mine },
        ...book.map((e): Strip => ({ id: `${e.n}`, name: ago(s, e), e, wall: mine })).reverse(),
      ];
      // What has just shown itself to be missing is not the one to go.
      if (full && !out && t.end !== 'past') out = String(tonight.n);
      const told = lay(list, (x) => own && (x.habits ?? x.wall).find((c) => c.id === own.id), READ.find((k) => armed.split('.')[1] === k), false,
        (x) => full && x.id !== 'tried' && h('button', { class: 'cross', 'aria-pressed': String(out === x.id), 'aria-label': `${x.name} ${out === x.id ? 'goes' : 'stays'}`, onclick: () => { out = x.id; again(); } }, out === x.id ? 'goes' : 'stays'));
      now.textContent = told || (own ? 'What there is on each evening for a card of that kind to say no to.' : full ? `Your own book has room for ${PAGES}. One of these goes.` : 'You keep evenings, too. Whatever is on your wall has to do on each of them.');
      const card = t.end === 'idle' ? '' : cardSaid(t.id, t.key, mine, tonight);
      said.replaceChildren(h('p', {}, h('b', {}, t.end === 'past' ? `They got one past you: ${card}. Dark for ${minutes(t.dark * STEP)}.` : t.end === 'held' ? `They tried ${card}. ${t.only ? `Only ${ago(s, t.by!).toLowerCase()}` : ago(s, t.by!)} showed it up.` : 'They had nothing for tonight.')),
        ...(t.end === 'past' ? [h('p', {}, t.by ? `${ago(s, t.by)} would have shown it up. You had let it go.` : 'No evening that you have seen would have shown it up, before this one.')] : []));
      const kinds = s.learnt.map((k) => ({ k, c: mine.find((x) => x.when.key === k.split(/[.>-]/)[0]) }));
      wall.replaceChildren(h('select', { 'aria-label': 'What they have learnt from you', onchange: (ev: Event) => { armed = (ev.target as HTMLSelectElement).value; again(); } },
        h('option', { value: '', selected: armed === '' }, 'What they have learnt from you …'),
        ...kinds.map(({ k, c }) => h('option', { value: k, selected: armed === k }, `${c ? beside.say(c.dos[0]!) : k}, ${kindSaid(k)} …`))));
      leave.hidden = true;
      go.disabled = full && !out;
      go.textContent = !full ? 'Keep this evening' : !out ? 'Choose the one that goes' : out === String(tonight.n) ? 'Let tonight go' : `Keep tonight, let ${ago(s, book.find((e) => String(e.n) === out)!).toLowerCase()} go`;
      go.onclick = () => { host.deed('keep', { out: out || 'none' }); reset(); };
    }

    return {
      draw(life) {
        const s = state(life);
        const print = () => JSON.stringify([s.evenings, s.slipped, s.learnt.length, s.tonight, s.here, page, at, open, kind, way, out, armed, strips.clientWidth]);
        if (print() === drawn) return;
        root.classList.toggle('editing', !s.slipped && open > 0);
        root.classList.toggle('home', !!s.here?.tried);
        if (!s.tonight) waiting(s);
        else if (s.here?.tried) here(s, s.tonight);
        else if (s.slipped) after(s, s.tonight);
        else before(s, s.tonight);
        // Only once the strips are there do they have a width.
        drawn = print();
        tally.textContent = `Evening ${s.evenings + 1} · dark there ${s.won}×, ${Math.round(s.dark / 60)} min · noticed ${s.caught}×${s.here ? ` · dark here ${s.here.past}×` : ''}`;
      },
      destroy() { root.remove(); },
    };
  },
};
