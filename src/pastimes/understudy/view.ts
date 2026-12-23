import './view.css';
import { passes } from '../../core/habits.ts';
import { isDone } from '../../core/lives.ts';
import type { Life, Lived } from '../../core/types.ts';
import { h } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { waysOf, type Way } from './deal.ts';
import { asked, blame, burns, does, effect, idle, live, outs, READ, SPAN, STEP, withWay, type Blame, type Card, type Evening, type Idle } from './hour.ts';
import { backsOf, wallTonight, type Understudy } from './rules.ts';
import { isSharp, lookAt, paint, type Ring } from './strip.ts';

const state = (life: Life) => life.pastimes.understudy!.s as Understudy;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const DRAUGHT = ['', 'a sigh', 'a gust', 'a gale'];
/** Never rounded up: what reads 3.0 is at least 3 tenths. */
const tenths = (v: number) => (Math.floor(v / 10) / 10).toFixed(1);
type Sense = (typeof READ)[number];
const TABS: Readonly<Record<Sense, string>> = { wick: 'Wick', wax: 'Tallow', stale: 'Air', force: 'Draught' };
/** Another “when”, in a word: the card above it says all of it. */
const WHENS: Readonly<Record<string, string>> = { draught: 'a draught', door: 'at the door', smoke: 'it smokes', low: 'tallow low', brim: 'brimming', dark: 'dark' };
const SENSE: Readonly<Record<string, string>> = { wick: 'the wick', wax: 'the tallow', stale: 'the air in the hand', force: 'the draught' };
const valueSaid = (key: string, v: number) => (key === 'force' ? DRAUGHT[v] || 'nothing yet' : key === 'stale' ? `${v} breaths old` : `at ${tenths(v)}`);
const short = (key: Sense, v: number) => (key === 'force' ? DRAUGHT[v]!.slice(2) || 'none' : key === 'stale' ? String(v) : tenths(v));
const minutes = (seconds: number) => { const n = Math.max(1, Math.round(seconds / 60)); return n === 1 ? 'a minute' : `${n} minutes`; };
const read = (night: Lived, key: string, t: number) => night.seen![`ember.${key}`]![lookAt(t)] as number;
/** Who came, in few words: two of them fit on a strip. */
const CAME: Readonly<Record<string, string>> = { gale: 'a gale', blow: 'somebody blows', tallow: 'more tallow', matches: 'matches lent' };
/** What it goes out of. */
const WENT: Readonly<Record<string, string>> = { blown: ' in the draught', smothered: ' for want of air', starved: ' for want of tallow', drowned: ' in too much tallow', snipped: ' for want of wick' };
const RULE = 'They find a card if, on one of their evenings, it goes out once more than it did, or stays dark half a minute longer.';
const PEN = { under: 'under', atLeast: 'at least' } as const;

/** One strip: an evening, whose wall it was lived with, and what was on it then. */
interface Strip {
  id: string;
  name: string;
  e: Evening;
  wall: Card[];
  habits?: Card[];
  /** The minute it is about, for as long as nobody has pressed another. */
  mark?: number;
}

export const understudyView: View = {
  ownControls: true,
  describe(life) {
    const s = state(life);
    return s.home ? 'Your own wall, what they have asked about it, and the evenings you could keep.' : s.end === 3 ? 'The empty wall next door, and one card.'
      : s.slipped ? 'What came of it.' : s.tonight ? 'The evening that is coming next door, the evenings in their book, and the cards on their wall.' : 'It is still light next door.';
  },
  now(life) {
    const s = state(life);
    return s.home ? 'They have been asking about your own wall, and are waiting for you to choose an evening.' : s.end === 3 ? 'Next door the wall is empty, but for one card.'
      : s.slipped ? 'It is over next door for tonight, and you have not said yet that you have seen it.' : s.tonight ? 'An evening is coming next door, and nobody has slipped a card in yet.' : 'It is still light next door.';
  },
  nothing: [
    'Nothing comes of it, on either side of the wall.',
    'Next door nobody has noticed.',
    'Next door somebody has stopped to listen. It was nothing.',
  ],
  left(life) {
    const s = state(life);
    if (isDone(life, 'understudy')) return 'Nothing next door is waiting for you, except whoever lives there.';
    if (s.end > 0) return 'Something next door is done on purpose, and nobody has asked them about it.';
    return s.written > 0 ? 'They are writing cards of their own next door, and have not come to an end with it.' : 'They have your cards next door, and somebody ought to see how long that goes well.';
  },
  mount(stage, host) {
    /** The strip and the moment under the finger, the card that is open, what is asked of it, and what is changed about it. */
    /** The mark was moved by a key, which is exact where a finger is not. */
    let keyed = false;
    let [page, at, open, tab, way] = ['', 0, 0, '' as Sense | 'when' | '', ''];
    let kept = -1;
    /** The card that was open last, and what was chosen on each of them tonight: nobody has to set it twice who has only looked at something else. */
    let last = 0;
    /** What was read last: the next card opens with it, or there would be twice as much to press. */
    let reading: Sense | '' = '';
    const chosenBefore = new Map<string, string>();
    /** All there was to read at the ring that was pressed. */
    let pressed: (Record<Sense, number> & { where: string }) | undefined;
    let drawn = '';
    const again = () => { drawn = ''; };
    const reset = () => { [page, at, open, tab, way, kept] = ['', 0, 0, '', '', -1]; again(); };
    const wish = h('p', { class: 'wish' });
    const strips = h('div', { class: 'eves' });
    const now = h('p', { class: 'reads', 'aria-live': 'polite' });
    const wall = h('div', { class: 'papered' });
    const said = h('div', { class: 'after', role: 'status' });
    const go = h('button', { class: 'go' });
    const leave = h('button', { class: 'leave' });
    const root = h('div', { class: 'nextdoor' }, wish, strips, now, said, wall, h('div', { class: 'acts' }, leave, go));
    stage.append(root);

    const say = (...x: Parameters<NonNullable<ReturnType<typeof host.beside>>['say']>) => host.beside()!.say(...x);
    const button = (label: string, act: () => void, more: Record<string, unknown> = {}) => h('button', { 'data-key': label, ...more, onclick: () => { act(); again(); } }, label);
    const ago = (s: Understudy, e: Evening) => { const n = s.evenings - e.n; return n === 0 ? 'Tonight' : n === 1 ? 'Yesterday' : `${n} evenings ago`; };
    const lower = (x: string) => x[0]!.toLowerCase() + x.slice(1);
    const who = (e: Evening) => e.sent.map((v) => `${CAME[v.what]} at ${clock(v.at)}`).join(', ');
    const cardSaid = (c: Card) => [say(c.when), ...c.ifs.map((x) => say(x)), c.dos.map((d) => say(d)).join(' and ')].join(', ');

    const wanted = ({ goal: { kind, at: t, to } }: Evening): string => ({
      dark: 'Two minutes of darkness, whenever you like.',
      seen: `Somebody passes at ${clock(t)}. Have it out just then.`,
      stay: `Somebody sits across the yard from ${clock(t)} to ${clock(to)}. Have it dark all that time.`,
      two: `Two pass. Have it dark for the one at ${clock(t)}, and burning for the one at ${clock(to)}.`,
    })[kind];

    /** What happened at the card that gave way. */
    function words(on: readonly Card[], b: Blame): string {
      const [id, card] = b.finger.split('.').map(Number) as [number, number];
      const c = on.find((x) => x.id === id);
      const t = clock(b.at);
      switch (b.why) {
        case 'refused': return `At ${t} ${lower(say(c!.when)).replace(/^when /, '')}, and ${SENSE[b.key!]} is ${valueSaid(b.key!, b.saw as number)}. The card says: ${say(c!.ifs[card - 1]!)}.`;
        case 'early': return `At ${t} the hand went up, and was gone when the draught arrived.`;
        case 'full': return `At ${t} there was a hand round it already, and it let go too soon.`;
        case 'air': return `By ${t} there was no air left in the hand.`;
        case 'empty': return `At ${t} a match was struck over an empty dish.`;
        case 'lent': return `At ${t} it was out, and there was no match in the house.`;
        case 'drown': return `At ${t} there was more tallow in the dish than a flame can stand in.`;
        case 'out': return `At ${t} it went out.`;
        case 'late': return `At ${t} it was fed, and that was not enough.`;
        case 'nobody': return `At ${t} ${lower(say({ p: 'ember', key: b.key! })).replace(/^when /, '')}, and nobody does anything.`;
      }
    }

    /** What kept a change from coming to anything. */
    function because({ why, n }: Idle): string {
      switch (why) {
        case 'flame': return `the flame is strong enough for ${DRAUGHT[n!]}`;
        case 'hand': return 'there is a hand round it all the same';
        case 'dark': return 'it is out by then';
        case 'lent': return 'there is no match to strike';
        case 'same': return 'it goes out all the same';
        case 'over': return 'the evening is over before the draught arrives';
        case 'fed': return `the tallow lasts until it is fed at ${clock(n!)}`;
        case 'unfed': return 'the tallow lasts without it';
        case 'smoke': return `it smokes${n === undefined ? '' : ` until ${clock(n)}`}, and only eats faster`;
        case 'air': return 'the air in the hand lasts';
        case 'room': return 'the dish has room for it';
        case 'wick': return 'there is wick enough';
        case undefined: return '';
      }
    }

    /** What the changed card does to an evening when that is not what is wanted, and what keeps it from doing more. */
    function preview(e: Evening, was: Lived, night: Lived, h: Card, next: Card): string {
      const did = effect(was, night);
      if (does(e.goal, did)) return '';
      const [a, b] = did.spans.toSorted((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
      const [out] = did.outs;
      const { kind, at: when, to } = e.goal;
      if (b > a) return `Dark from ${clock(a)} to ${clock(b)}${kind === 'dark' ? '. That is not long enough.' : kind === 'seen' ? `, and burning at ${clock(when)}.` : '. That is not what is wanted.'}`;
      if (out !== undefined) return `It goes out at ${clock(out)}${WENT[night.wrongs.find((t) => t.at - night.from === out)!.kind] ?? ''}, and a match is struck at once. ${kind === 'seen' ? 'Nobody is passing then.' : 'A match mends everything.'}`;
      const all = idle(was, night, h, next);
      const [first, second] = all;
      if (!first) return h.when.key === next.when.key ? 'It never says no tonight. Nothing would come of it.' : 'Nothing is any different with it tonight.';
      const reasons = all.map(because);
      // Where they are not the same, what counts is the last before somebody has passed.
      const i = kind === 'dark' ? 0 : Math.max(0, all.findLastIndex((x) => x.at < to));
      const reason = reasons[i] && `: ${reasons.every((x) => x === reasons[i]) ? '' : `at ${clock(all[i]!.at)} `}${reasons[i]}`;
      const times = `at ${clock(first.at)}${!second ? '' : all.length > 2 ? ' and after that' : ` and at ${clock(second.at)}`}`;
      return `It ${{ no: 'says no', left: 'does nothing', more: 'does something more' }[first.how]} ${times}, and nothing comes of it${reason}.`;
    }

    /** Lays the strips out and draws them. `about` is the habit whose rings are shown, and `sense` what is written at each. */
    function lay(s: Understudy, list: Strip[], about: (x: Strip) => Card | undefined, sense: Sense | undefined, no: (x: Strip, saw: Record<string, number>) => boolean, side?: (x: Strip) => HTMLElement | false) {
      const beside = host.beside()!;
      const print = JSON.stringify([s.evenings, !!s.home, kept, list.map(({ id, name, e }) => [id, name, e.seed, e.sent])]);
      if (strips.dataset.of !== print) {
        strips.dataset.of = print;
        strips.replaceChildren(...list.map((x, i) => {
          const canvas = h('canvas', { tabindex: '0', role: 'img', 'aria-label': `${x.name}. Arrow keys read it.` });
          const point = (ev: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            keyed = false;
            [page, at] = [x.id, Math.max(STEP, Math.min(SPAN - STEP, Math.round((((ev.clientX - box.left) / box.width) * SPAN) / STEP) * STEP))];
            again();
          };
          canvas.addEventListener('pointerdown', point);
          canvas.addEventListener('pointermove', (ev) => { if (ev.buttons) point(ev); });
          canvas.addEventListener('keydown', (ev) => {
            const by = { ArrowLeft: -STEP, ArrowRight: STEP, PageUp: -60, PageDown: 60 }[ev.key];
            if (!by) return;
            ev.preventDefault();
            keyed = true;
            [page, at] = [x.id, Math.max(STEP, Math.min(SPAN - STEP, (page === x.id ? at : 0) + by))];
            again();
          });
          return h('div', { class: `eve${i === 0 ? ' tonight' : ''}${x.habits ? ' mine' : ''}` }, h('span', {}, h('b', {}, x.name), x.habits || !who(x.e) ? '' : ` ${who(x.e)}`), canvas, h('p', { class: 'unseen' }), side?.(x) || '');
        }));
      }
      let told = '';
      pressed = undefined;
      list.forEach((x, i) => {
        const night = live(beside, x.e, x.wall, x.habits);
        const card = about(x);
        const rings = card ? asked(night, card).map((d): Ring & { saw: typeof d } => ({ at: d.at, saw: d, no: no(x, d as unknown as Record<string, number>), ...(sense && { say: short(sense, d[sense]) }) })) : [];
        let cursor = x.mark;
        if (page === x.id && at > 0) {
          const near = rings.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
          const snap = near && Math.abs(near.at - at) <= (keyed ? STEP / 2 : 60) ? near : undefined;
          cursor = snap?.at ?? at;
          pressed = snap && { ...snap.saw, where: `${x.name}, ${clock(cursor)}` };
          // Whoever comes finds things as they were just before.
          const t = cursor - STEP * (x.e.sent.some((v) => v.at === cursor) ? 2 : 1);
          const v = snap?.saw ?? { wick: read(night, 'wick', t), wax: read(night, 'wax', t), stale: read(night, 'stale', t), force: read(night, 'force', t) };
          const out = !burns(night, cursor, cursor + STEP);
          told = `${x.name}, ${clock(cursor)}${snap ? `, ${lower(say(card!.when))}` : ''}: wick ${tenths(v.wick)}, tallow ${tenths(v.wax)}, air ${v.stale} old, last draught ${DRAUGHT[v.force] || 'none'}${out ? ', out' : ''}`;
        }
        const box = strips.children[i]!;
        paint(box.querySelector('canvas')!, night, x.e, rings, cursor, i === 0 || !!x.habits);
        const gone = outs(night);
        box.querySelector('.unseen')!.textContent = `${gone.length === 0 ? 'It never goes out.' : `It goes out at ${gone.map(clock).join(', ')}.`} ${rings.map((r) => `${clock(r.at)}: ${r.say ?? 'asked'}${r.no ? ', no' : ''}`).join('. ')}`;
      });
      return told;
    }

    /** The evening that is coming next door, and one card of theirs. */
    function before(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const chosen = s.wall.find((c) => c.id === open);
      const ways = chosen ? waysOf(beside, tonight, s.wall, chosen) : [];
      const mine = ways.find((w) => w.key === way);
      const habits = mine && withWay(s.wall, open, mine.draft);
      const known = (w: Way) => s.known.some((k) => k.id === open && k.kind === w.kind);
      wish.textContent = wanted(tonight);
      const idle = host.life().habits.some((x) => { const call = x.calls.at(-1); return x.on && x.when.p === 'understudy' && x.when.key === 'evening' && x.dos.some((d) => d.key === 'slip') && !!call && call.at >= s.asked && call.card > x.ifs.length; });
      const list: Strip[] = [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall }, ...(habits ? [{ id: 'mine', name: 'Tonight, with your card', e: tonight, wall: s.wall, habits }] : []),
        ...s.book.map((e): Strip => ({ id: `${e.n}`, name: ago(s, e), e, wall: s.wall })).reverse()];
      const asks = mine && mine.card !== 0 ? mine.draft.ifs : chosen?.ifs ?? [];
      const told = lay(s, list, (x) => (x.habits ?? x.wall).find((c) => c.id === open), tab === 'when' || tab === '' ? undefined : tab, (_, saw) => !!mine && !asks.every((c) => passes(c, saw[c.key]!)));
      const [was, night] = [live(beside, tonight, s.wall), habits && live(beside, tonight, s.wall, habits)];
      const wrong = night ? preview(tonight, was, night, chosen!, habits!.find((c) => c.id === open)!) : '';
      const line = night ? wrong || 'That does it tonight. How it goes on their evenings you have to see for yourself.'
        : pressed && chosen ? `${pressed.where}. Under each number: the least and the most this card saw on their evenings.`
        : told || (tab === 'when' ? 'It would wait for one of these, and no more for what it waits for now.' : chosen ? 'A ring for each time this card is asked. Press one, or choose what else the card should ask.'
        : idle ? 'Your habit has looked through tonight, and seen nothing of the kind it looks for.' : s.fresh > 0 ? 'With the new card on their wall, the evenings in their book go otherwise, too.' : s.evenings < 3 ? RULE : '');
      // The numbers stand on the tabs, for whoever sees them.
      now.replaceChildren(line, ...(told && told !== line ? [h('span', { class: 'unseen' }, ` ${told}`)] : []));
      said.replaceChildren();
      const sayKind = (kind: string) => { const [, key, op] = kind.split(/[.>-]/) as [string, string, 'under' | undefined]; return kind.includes('>') ? 'another “when”' : op ? `${SENSE[key]} ${PEN[op]}` : `without ${SENSE[key]}`; };
      if (!chosen) {
        wall.replaceChildren(...s.wall.map((c) => {
          const tricks = s.known.filter((k) => k.id === c.id).map((k) => sayKind(k.kind));
          return h('button', { 'data-key': `card${c.id}`, class: `pinned${s.wrote.includes(c.id) ? ' theirs' : ''}${s.fresh === c.id ? ' new' : ''}`, onclick: () => { [open, last, tab] = [c.id, c.id, reading]; way = chosenBefore.get(`${s.evenings} ${open} ${tab}`) ?? ''; again(); } },
            `${say(c.when)}, `, ...c.ifs.map((q) => h('em', {}, `${say(q)}, `)), c.dos.map((d) => say(d)).join(' and '), ...(tricks.length > 0 ? [h('small', { title: tricks.join('; ') }, ` They know ${tricks.length === 1 ? 'a trick' : `${tricks.length} tricks`}.`)] : []));
        }));
      } else {
        if (way) chosenBefore.set(`${s.evenings} ${open} ${tab}`, way);
        // One ring says what four presses would: each number, and between what there was on their evenings.
        const theirs = pressed ? s.book.flatMap((e) => asked(live(beside, e, s.wall), chosen)) : [];
        const reads = (k: Sense) => {
          if (!pressed) return [];
          const all = theirs.map((x) => x[k]);
          return [h('small', {}, short(k, pressed[k])), h('small', {}, all.length > 0 ? `${short(k, Math.min(...all))}–${short(k, Math.max(...all))}` : 'never')];
        };
        const turnTo = (to: Sense | 'when') => { if (to !== 'when') reading = to; [tab, way] = [to, chosenBefore.get(`${s.evenings} ${open} ${to}`) ?? '']; };
        const own = chosen.ifs.findIndex((c) => c.key === tab);
        const these = ways.filter((w) => (tab === 'when' ? w.card === 0 : own >= 0 ? w.card === own + 1 : w.card === -1 && w.draft.ifs.at(-1)!.key === tab));
        const op = mine && tab !== 'when' && !mine.key.startsWith('-') ? (mine.key.split('.')[1] as keyof typeof PEN) : undefined;
        const line = these.filter((w) => op && w.key.split('.')[1] === op);
        const value = (w: Way) => say(w.draft.ifs.at(own >= 0 ? own : -1)!).replace(/^.*?(is at least|is under) /, '');
        const step = (by: number) => { const to = line[line.indexOf(mine!) + by]; if (to) way = to.key; };
        const turn = (to: keyof typeof PEN) => {
          const mineNow = these.filter((w) => w.key.split('.')[1] === to);
          way = (mineNow.find((w) => mine && w.key.split('.')[2] === mine.key.split('.')[2]) ?? mineNow[Math.floor(mineNow.length / 2)])?.key ?? '';
        };
        const row: (HTMLElement | string)[] = tab === '' ? [] : tab === 'when' ? these.map((w) => button(WHENS[w.draft.when.key] ?? lower(say(w.draft.when)), () => { way = w.key; }, { 'aria-label': say(w.draft.when), 'aria-pressed': String(w === mine), disabled: known(w) }))
          : [...(['under', 'atLeast'] as const).filter((x) => these.some((w) => w.key.split('.')[1] === x)).map((x) => {
            const old = these.find((w) => w.key.split('.')[1] === x)!;
            return button(PEN[x], () => turn(x), { 'aria-pressed': String(op === x), disabled: known(old), title: known(old) ? 'They know that one.' : '' });
          }), ...these.filter((w) => w.key.startsWith('-')).map((w) => button('leave it out', () => { way = w.key; }, { 'aria-pressed': String(w === mine), disabled: known(w) })),
          ...(op ? [button('−', () => step(-1), { class: 'step', 'data-key': 'less', 'aria-label': 'less', disabled: line.indexOf(mine!) <= 0 }), h('output', {}, value(mine!)), button('+', () => step(1), { class: 'step', 'data-key': 'more', 'aria-label': 'more', disabled: line.indexOf(mine!) >= line.length - 1 })] : [])];
        const nows = mine ? mine.draft : chosen;
        const newer = nows.ifs.filter((c) => !chosen.ifs.some((x) => JSON.stringify(x) === JSON.stringify(c)));
        wall.replaceChildren(
          h('div', { class: 'pinned open' }, h(nows.when.key === chosen.when.key ? 'span' : 'mark', {}, say(nows.when)), ', ', ...nows.ifs.flatMap((c) => [h(newer.includes(c) ? 'mark' : 'span', {}, say(c)), ', ']), nows.dos.map((d) => say(d)).join(' and ')),
          h('div', { class: 'askers', role: 'group', 'aria-label': 'What it should ask' }, ...READ.map((k) => {
            const one = button(TABS[k], () => turnTo(k), { 'aria-pressed': String(tab === k) });
            one.append(...reads(k));
            return one;
          }), button('When', () => turnTo('when'), { 'aria-pressed': String(tab === 'when') })),
          h('div', { class: `answers${tab === 'when' ? ' whens' : ''}` }, ...row));
      }
      if (!chosen && (s.evenings > 2 || s.none)) wall.append(button('Nothing for tonight', () => { host.deed('leave'); reset(); }, { class: 'none' }));
      leave.hidden = !chosen;
      leave.textContent = '‹ Their wall';
      leave.onclick = () => { [page, open, tab, way] = ['', 0, '', '']; again(); };
      go.hidden = !chosen;
      go.textContent = 'Slip it in';
      go.disabled = !mine || wrong !== '';
      go.onclick = () => { host.deed('slip', { habit: String(open), way }); reset(); };
    }

    /** What came of it. */
    function after(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const done = s.slipped!;
      const on = done.page >= 0 ? s.book[done.page]! : tonight;
      const goOn = (say: string) => {
        wall.replaceChildren();
        leave.hidden = true;
        [go.hidden, go.disabled] = [false, false];
        go.textContent = say;
        go.onclick = () => { host.deed('on'); reset(); };
      };
      if (done.key === '') {
        wish.textContent = 'You were right.';
        now.textContent = lay(s, [{ id: 'was', name: `${ago(s, on)}, as it was`, e: on, wall: s.wall }], () => undefined, undefined, () => false);
        said.replaceChildren(h('p', {}, 'There was nothing for tonight.'));
        return goOn('Go on');
      }
      const draft = waysOf(beside, on, s.wall, s.wall.find((c) => c.id === done.id)!).find((w) => w.key === done.key)!;
      const with_ = withWay(s.wall, done.id, draft.draft);
      const mine = done.end === 'caught' || done.end === 'dark';
      wish.textContent = done.end === 'caught' ? 'They found it.' : done.end === 'right' ? 'You were right.' : done.end === 'dark' ? 'It worked.' : 'There was something.';
      const sense = READ.find((k) => done.key.slice(1).startsWith(k));
      const [was, night] = [live(beside, on, s.wall), live(beside, on, s.wall, with_)];
      now.textContent = lay(s, [{ id: 'was', name: `${ago(s, on)}, as it was`, e: on, wall: s.wall }, { id: 'is', name: `${ago(s, on)}, with ${mine ? 'your' : 'that'} card`, e: on, wall: s.wall, habits: with_ }],
        (x) => (x.habits ?? x.wall).find((c) => c.id === done.id), sense, (x, saw) => !!x.habits && draft.card !== 0 && !draft.draft.ifs.every((c) => passes(c, saw[c.key]!)));
      const line = (x: string, strong = false) => h('p', {}, strong ? h('b', {}, x) : x);
      const card = `“${cardSaid(with_.find((c) => c.id === done.id)!)}”`;
      const [a, b] = [outs(was).length, outs(night).length];
      const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
      const found = `${ago(s, on)} ${b > a ? `it ${a === 0 ? 'never went out' : `went out ${times(a)}`}. With this card it goes out ${times(b)}.` : 'it was not dark for nearly so long.'}`;
      const over = done.end !== 'caught' || s.backs >= backsOf(s);
      const best = s.open[0];
      said.replaceChildren(...{
        caught: () => [line(found, true), ...done.why.map((x) => line(words(with_, x))),
          ...(!over ? [] : [line(s.none ? 'There was nothing for tonight.' : `This would have done it: “${cardSaid(withWay(s.wall, best!.id, waysOf(beside, tonight, s.wall, s.wall.find((c) => c.id === best!.id)!).find((w) => w.key === best!.key)!.draft).find((c) => c.id === best!.id)!)}”.`)])],
        dark: () => [line(tonight.goal.kind === 'seen' ? 'It went out while somebody passed.' : `Dark for ${minutes(done.long)}.`, true), ...done.why.map((x) => line(words(with_, x))), line('They will know that trick on this card, for as long as it hangs there.')],
        right: () => [line(`Whatever would have done it tonight, they would have found. ${card}, for one: ${lower(found)}`)],
        wrong: () => [line(`${card} would have done it.`)],
        left: () => [],
      }[done.end]());
      if (done.due) said.append(line(s.writing ? 'Next door somebody is looking for a pencil.' : 'Next door somebody has been writing.'));
      goOn(over ? 'Go on' : 'Try another card');
    }

    /** They leave a hole themselves, and nobody has to do anything. */
    function hole(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const habits = wallTonight(s, beside);
      const c = habits.find((x) => x.id === s.hole!.id)!;
      wish.textContent = `Somebody passes at ${clock(tonight.goal.at)}. It is going to be dark, and you have not done anything.`;
      now.textContent = lay(s, [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall, habits }], () => c, READ.find((k) => s.hole!.key.slice(1).startsWith(k)), (_, saw) => !c.ifs.every((x) => passes(x, saw[x.key]!)));
      said.replaceChildren(h('p', {}, s.slipped ? 'Nobody next door struck a match. They were waiting for it.' : 'This one they have hung up themselves:'));
      wall.replaceChildren(h('div', { class: 'pinned yours' }, cardSaid(c)));
      leave.hidden = true;
      [go.hidden, go.disabled] = [false, false];
      go.textContent = s.slipped ? 'Go on' : 'Watch it get dark';
      go.onclick = () => { host.deed(s.slipped ? 'on' : 'leave'); reset(); };
    }

    /** Nobody looks after anything. */
    function empty(s: Understudy, tonight: Evening) {
      wish.textContent = 'Nobody looks after anything tonight.';
      now.textContent = lay(s, [{ id: 'tonight', name: 'Tonight', e: tonight, wall: s.wall, habits: [] }], () => undefined, undefined, () => false);
      said.replaceChildren();
      wall.replaceChildren(...s.wall.map(() => h('div', { class: 'patch' })), h('div', { class: 'pinned theirs' }, 'When somebody comes over, strike a match'));
      leave.hidden = true;
      [go.hidden, go.disabled] = [false, false];
      go.textContent = 'Go over';
      go.onclick = () => { host.deed('over'); reset(); };
    }

    /** The player has been over there. */
    function met(s: Understudy) {
      wish.textContent = 'They are bored, too.';
      strips.replaceChildren();
      strips.dataset.of = '';
      now.textContent = '';
      const line = (x: string) => h('p', {}, x);
      said.replaceChildren(line('There is a chair, a candle, a book, and your handwriting on everything that is not theirs.'), line('“It never went out by itself any more,” they say. “I waited for your cards. When you were slow about it I hung one up myself.”'),
        line('You say that you will keep it up, then. They say that they will, too.'), ...(s.gift ? [line('They have looked at your wall as well. There is a card they would put there:')] : []));
      wall.replaceChildren(...(s.gift ? [h('div', { class: 'pinned theirs' }, cardSaid(s.gift))] : []));
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
      const has = !!s.gift && host.life().habits.some((x) => same([x.when, x.ifs, x.dos], [s.gift!.when, s.gift!.ifs, s.gift!.dos]));
      if (has) said.append(line('It hangs on your wall now.'));
      const draft = s.gift && { name: '', when: s.gift.when, ifs: s.gift.ifs, dos: s.gift.dos };
      leave.hidden = !draft || !host.write || has;
      leave.textContent = 'Write it down';
      leave.onclick = () => { if (draft) host.write?.(draft); };
      [go.hidden, go.disabled] = [false, false];
      go.textContent = 'Go home';
      go.onclick = () => { host.deed('on'); reset(); };
    }

    /** The same evening over here. */
    function here(s: Understudy, tonight: Evening) {
      const beside = host.beside()!;
      const home = s.home!;
      const mine = home.wall;
      const { done } = home;
      const kind = home.kinds.find((k) => k === way);
      const [, sense, op] = (kind ?? '').split(/[.>-]/) as [string, Sense, 'under' | undefined];
      const card = mine.find((c) => c.id === home.cards.find((x) => x.kind === kind)?.id);
      const numbers = card ? waysOf(beside, tonight, mine, card).filter((w) => home.cards.some((x) => x.kind === kind && x.key === w.key)) : [];
      const kindSaid = (k: string) => { const [, key, o] = k.split(/[.>-]/) as [string, string, 'under' | undefined]; const c = mine.find((x) => x.id === home.cards.find((y) => y.kind === k)!.id)!;
        return `${c.dos.map((d) => say(d)).join(' and ')} ${k.includes('>') ? `when ${lower(say({ p: 'ember', key })).replace(/^when /, '')}` : o ? `only if ${SENSE[key]} is ${PEN[o]} …` : `whatever ${SENSE[key]}`}`; };
      const tryOf = done && home.cards[done.card]!;
      const their = tryOf && withWay(mine, tryOf.id, waysOf(beside, tonight, mine, mine.find((c) => c.id === tryOf.id)!).find((w) => w.key === tryOf.key)!.draft);
      wish.textContent = done ? (done.held ? 'You found it.' : 'They got one past you.') : `This is your own wall. They will try ${home.kinds.length > 1 ? 'one of these' : 'this'} on it. Which evening would show it up${home.kinds.length > 1 ? ', whichever it is' : ''}? They wait until you have kept one.`;
      const name = (e: Evening) => `${ago(s, e)}${s.saved[e.n] ? ` · saved you ${s.saved[e.n] === 1 ? 'once' : `${s.saved[e.n]} times`}` : ''}`;
      const on = done?.held ? home.from[done.kept]! : tonight;
      const [why] = their ? blame(live(beside, on, mine), live(beside, on, mine, their), their) : [];
      const missed = done && !done.held && home.from[tryOf!.no.at(-1)!]!;
      const list: Strip[] = done ? [{ id: 'tried', name: `${ago(s, on)}, with their card`, e: on, wall: mine, habits: their!, ...(why && { mark: why.at }) }, ...(missed ? [{ id: 'missed', name: `${ago(s, missed)}, with it`, e: missed, wall: mine, habits: their! }] : [])]
        : [{ id: 'tonight', name: 'Tonight', e: tonight, wall: mine }, ...home.from.map((e, i): Strip => ({ id: `${i}`, name: name(e), e, wall: mine })).reverse()];
      const shown = done ? tryOf!.id : card?.id;
      const says = (ifs: Card['ifs'], saw: Record<string, number>) => !ifs.every((c) => passes(c, saw[c.key]!));
      const told = lay(s, list, (x) => (x.habits ?? x.wall).find((c) => c.id === shown), done ? READ.find((k) => tryOf!.key.slice(1).startsWith(k)) : op ? sense : undefined,
        (x, saw) => (x.habits ? says(x.habits.find((c) => c.id === shown)!.ifs, saw) : numbers.length > 0 && numbers.every((w) => says(w.draft.ifs, saw))),
        (x) => !done && x.id !== 'tonight' && button(kept === Number(x.id) ? 'kept' : 'keep', () => { kept = Number(x.id); }, { class: 'cross', 'data-key': `keep${x.id}`, 'aria-pressed': String(kept === Number(x.id)), 'aria-label': `${x.name}: ${kept === Number(x.id) ? 'kept' : 'keep it'}` }));
      now.textContent = told || (done ? (why ? words(their!, why) : '') : `${!kind ? 'Press a card to see when it is asked.' : op ? 'A filled ring is a no, whatever number they write.' : 'A ring for each time it is asked.'} An evening shows it up if it goes out once more, or stays dark half a minute longer.`);
      if (done) {
        const c = `“${cardSaid(their!.find((x) => x.id === tryOf!.id)!)}”`;
        said.replaceChildren(h('p', {}, h('b', {}, done.held ? `They tried ${c}. ${ago(s, home.from[done.kept]!)} showed it up.` : `${c}. Dark for ${minutes(tryOf!.dark * STEP)}.`)),
          ...(!missed ? [] : [h('p', {}, `${ago(s, missed)} would have shown it up. You had let it go.`)]));
        wall.replaceChildren();
      } else {
        said.replaceChildren();
        wall.replaceChildren(...home.kinds.map((k) => button(kindSaid(k), () => { way = k; }, { class: 'pinned', 'aria-pressed': String(k === kind) })));
      }
      leave.hidden = true;
      go.hidden = false;
      go.disabled = !done && kept < 0;
      go.textContent = done ? 'Go on' : 'Keep that one';
      go.onclick = () => { if (done) host.deed('on'); else host.deed('keep', { which: String(kept) }); reset(); };
    }

    function waiting(s: Understudy) {
      strips.replaceChildren();
      strips.dataset.of = '';
      wish.textContent = 'It is still light.';
      now.textContent = s.writing ? 'Next door somebody is writing.' : 'Nobody has gone to bed yet.';
      said.replaceChildren();
      wall.replaceChildren(...s.wall.map((c) => h('div', { class: `pinned${s.wrote.includes(c.id) ? ' theirs' : ''}` }, cardSaid(c))));
      [leave.hidden, go.hidden] = [true, true];
    }

    return {
      draw(life) {
        const s = state(life);
        if (!host.beside()) return;
        const print = () => JSON.stringify([s.evenings, s.slipped, s.tonight, s.home?.done ?? !!s.home, s.wall, s.end, !!s.writing, page, at, open, tab, way, kept, life.habits.length, life.habits.map((x) => (x.when.p === 'understudy' ? x.calls.at(-1)?.at : 0)), strips.clientWidth, strips.clientHeight]);
        if (print() === drawn) return;
        const held = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : undefined;
        root.dataset.is = !s.tonight ? 'waiting' : s.home ? 'home' : s.end === 3 ? 'empty' : s.hole ? 'hole' : s.slipped ? 'over' : open > 0 ? 'writing' : 'before';
        if (!s.tonight) waiting(s);
        else if (s.home) here(s, s.tonight);
        else if (s.end === 3) empty(s, s.tonight);
        else if (s.slipped?.id === 0) met(s);
        else if (s.hole) hole(s, s.tonight);
        else if (s.slipped) after(s, s.tonight);
        else before(s, s.tonight);
        // Whoever goes by the keyboard stays where they were, or as near to it as there is something to press.
        if (held && (!held.isConnected || held.hidden || held.matches(':disabled'))) {
          const key = held.dataset.key ?? `card${last}`;
          const all = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled, [hidden])')];
          (all.find((x) => x.dataset.key === key) ?? all.find((x) => x.dataset.key === (key === 'more' ? 'less' : 'more')) ?? (go.hidden || go.disabled ? all[0] : go))?.focus({ preventScroll: true });
        }
        // Only once the strips are there do they have a width.
        drawn = [...strips.querySelectorAll('canvas')].every(isSharp) ? print() : '';
      },
      destroy() { root.remove(); },
    };
  },
};
