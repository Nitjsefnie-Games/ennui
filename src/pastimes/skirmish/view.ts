import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { beyond } from '../../ui/beyond.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { cloud, double, emblem, fallen, keepsake, person, snuffer, sampler, stranger, svg, wool } from './art.ts';
import { listeners, telling } from './bore.ts';
import { causeOf, type Cause } from './cause.ts';
import { DEEP, MIDDLE, OURS, WIDE, type Figure, type Keep, type Order, type Post, type Turn } from './fight.ts';
import { didKept, isKeep, KEEP_NAME, KEEP_RULE, keptOn, pairKey } from './keeps.ts';
import { askable, inAll } from './pair.ts';
import { against, ahead, arranged, BUSY, cards, clanOf, lastOf, midway, nightArg, onceMore, recalled, sayNight, seatsOf, SKETCH, tellAgain, unread, waiting, willful, type Foe, type Past, type Skirmish, type Spot } from './rules.ts';
import { asked, lastWord, unless, would } from './reckon.ts';
import { comesTrue, granted, sayWish, wishOf } from './wishes.ts';
import { foes, laid, own, thought, whole } from './supper.ts';
import { overnight, owing, table } from './table.ts';
import { ACT_SAY, BANNER_SAY, BENT_SAY, CHECK_SAY, THEY_ASK, THING_SAY, THINGS, type Banner } from './words.ts';

const state = (life: Life) => life.pastimes.skirmish!.s as Skirmish;
const capital = (x: string) => x[0]!.toUpperCase() + x.slice(1);
/** Milliseconds of half a beat, and of one in a fight whose end is known already. */
const HALF = 500;
const KNOWN = 190;
/** Seconds of peace left under which a hand that moves asks for more. */
const HOLD = 150;
/** As in the style sheet: a phone with the bars of its browser. */
const NARROW = '(max-width: 59.99rem)';
const SHORT = `${NARROW} and (max-height: 50rem)`;

const sayOrder = ({ if: check, do: then, if2, do2, else: otherwise }: Order) =>
  (check === 'always' ? capital(ACT_SAY[then]) : `If ${CHECK_SAY[check]}, ${ACT_SAY[then]}, ${if2 && do2 ? `or if ${CHECK_SAY[if2]}, ${ACT_SAY[do2]}, ` : ''}otherwise ${ACT_SAY[otherwise]}`);
const standing = (a: readonly Spot[], b: readonly Spot[]) => JSON.stringify(a.filter((p) => p.on)) === JSON.stringify(b.filter((p) => p.on))
  && a.every((p, i) => p.on === (b[i]?.on ?? false));

/** All of a state that the cloth and what is beside it are drawn from. */
const said = (s: Skirmish) => JSON.stringify([s.phase, s.asks, lastOf(s)?.id, s.line, s.people, s.nights.map((n) => n.id), s.acts, s.checks, s.clans, s.taken, s.offer, s.also, s.dark, s.ready, s.plan, s.noticed, s.mine && Object.keys(s.mine), s.wishes?.all, s.wished, s.supper.open, s.supper.friend, s.supper.put, s.supper.chairs, s.supper.course]);

/** One of ours. Those who have stayed look as they always have. */
const figureOf = (s: Skirmish, trait: string, seat: number): SVGElement => (isKeep(trait) ? keepsake(trait) : trait === 'guest' ? stranger(s.supper.friend as Banner, []) : person(trait, wool(seat)));

/** While there is only one band, both sides are shown card against card. */
const first = (s: Skirmish) => s.clans.length < 2;

function put(el: Element, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}

type Part = 'if' | 'do' | 'if2' | 'do2' | 'else';
/** What is laid out on the cloth: the fight to come, or one that has been. */
interface Scene {
  key: string;
  frames: Figure[][];
  turns: Turn[];
  seats: number[];
  names: string[];
  foes: readonly Foe[];
  /** What there is on the cloth besides people, and where it is in each frame. */
  kept?: { what: Keep; at: readonly number[] } | undefined;
  /** All who are on the other side: the foes, and the goat if they have it. */
  band: readonly Post[];
  /** Who it was, on either side, that it came down to, and what there is to say about it. Only where the candle went out. */
  cause?: Cause | undefined;
  /** Whether it is not how it went, but how it would have gone, or is going to go. */
  other: boolean;
  held: boolean;
}

const didWhat = (t: Turn, name: (i: number) => string, foe: boolean, friend: boolean, kept?: Keep): string => {
  const to = t.to >= 0 ? name(t.to) : '';
  if (t.kept && kept) return didKept(t, kept, to);
  if (t.act === 'fallen') return 'is still lying there';
  if (t.act === 'rise') return 'gets up';
  if (t.act === 'bored') return 'has done that three times running, and looks at the ceiling';
  switch (t.act) {
    case 'wait': return 'waits';
    case 'hold': return 'holds on';
    case 'lie': return 'lies down';
    case 'help': return to ? `helps ${to} up` : 'looks for somebody to help up';
    case 'throw': return t.fate === 'hit' ? `throws a shoe, and hits ${to}` : t.fate === 'candle' ? 'throws a shoe, and hits the candle' : t.fate === 'nothing' ? 'has no shoe left to throw' : 'throws a shoe at nobody';
    case 'swap': return t.fate === 'moved' ? `changes places with ${to}` : to ? `wants to change places, but ${to} holds on` : 'has nobody to change places with';
    case 'shove':
      switch (t.fate) {
        case 'nothing': return 'shoves the air, and falls over';
        case 'moved': return `shoves ${to} ${friend ? 'forward' : 'back'}`;
        case 'braced': return `shoves ${to}, who holds on, and sits down`;
        case 'many': return `shoves ${to}, who has somebody behind, and sits down`;
        case 'gone': return `shoves ${to} out of the light`;
        case 'both': return `shoves ${to} into the one behind, and both fall`;
        case 'candle': return `shoves ${to} into the candle`;
        default: return `shoves ${to} over`;
      }
    default: {
      const way = t.act === 'step' ? 'steps forward' : t.act === 'back' ? 'steps back' : `steps to the ${t.act}`;
      if (t.fate === 'candle') return foe ? 'walks up to the candle and blows' : 'reaches their candle';
      if (t.fate === 'over') return `steps over ${to}`;
      if (t.fate === 'tripped') return `falls over ${to}`;
      if (t.fate === 'blocked') return `would have ${way.replace('steps', 'stepped')}, but there is no room`;
      return way;
    }
  }
};

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** Why nobody can see yet how it is going to end. */
const strange = (s: Skirmish): string => {
  const n = unread(s);
  return first(s) || s.dark || s.look || s.banner === 'light' || n === 0 ? '' : `How it ends nobody can see yet. ${n === cards(s).length ? 'None of their cards has been read.' : n === 1 ? 'There is one card that nobody has read.' : `There are ${COUNT[n] ?? n} cards that nobody has read.`}`;
};
/** What is said of it where nothing waits here any more. */
const OVER = 'Nothing here waits for you, and they will come all the same.';

export const skirmishView: View = {
  describe(life) {
    const s = state(life);
    const where = (p: { x: number; y: number }) => `row ${p.y + 1}, place ${p.x + 1}`;
    return [
      s.phase === 'edge' ? `At the edge of the light, ${s.dark ? 'somebody, too far in the dark to count' : `under ${BANNER_SAY[s.banner]}: ${waiting(s).map((p) => (p.bent === 'goat' ? `the goat, ${where(p)}` : where(p))).join('; ')}`}.` : s.phase === 'fight' ? 'They are coming.' : 'Nobody is at the edge of the light.',
      ...s.line.map((p, i) => `${s.people[i]!.name}: ${s.taken.goat && s.people[i]!.trait === 'goat' ? 'taken.' : !p.on ? 'by the wall.' : `${where(p)}.${isKeep(s.people[i]!.trait) ? '' : ` ${sayOrder(p.order)}.`}`}${((w) => (w ? ` ${s.people[i]!.name} ${sayWish(s, w)}` : ''))(wishOf(s, i))}`),
      'The candle is in row 6, place 3.', s.banner === 'light' && 'Theirs is in row 1, place 3.',
    ].filter(Boolean).join(' ');
  },
  became: (_, life, since) => overnight(state(life), since),
  now(life) {
    const s = state(life);
    if (owing(s)) return owing(s);
    const been = foes(s).flatMap((c) => (c.past && !c.past.far ? [c.past] : []));
    const all = been.map((p) => would(life, p));
    const kept = all.filter((x) => x.holds).length;
    const as = all.some((x) => x.by === 'habit') ? 'the way your habits have them stand' : all.some((x) => x.by === 'hand') ? 'the way you worked it out' : 'as they stand now';
    const lost = THINGS.filter((t) => s.taken[t]).map((t) => THING_SAY[t]);
    const count = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);
    return [
      been.length === 0 ? 'Nobody has got as far as the candle yet.' : been.length === 1 ? `The only ones who have been here ${kept ? 'would not get through' : 'would get through'} ${as}.`
        : kept === 0 ? `Everybody who has been here would get through ${as}.` : kept === been.length ? `Nobody who has been here would get through ${as}.` : `${capital(count(been.length - kept))} of the ${count(been.length)} who have been here would get through ${as}.`,
      lost.length > 0 && `They still have ${lost.length > 2 ? `${count(lost.length)} things of yours` : lost.length === 1 ? lost[0] : `${lost.slice(0, -1).join(', ')} and ${lost.at(-1)}`}.`,
    ].filter(Boolean).join(' ');
  },
  nothing: [
    'Nobody moves.',
    'A stitch is pulled tight, and that is all.',
    'They look at each other, and stay as they are.',
  ],
  decides(life) {
    const s = state(life);
    const all = listeners(s);
    const two = s.phase === 'quiet' && !laid(s) && s.rush.length === 0 && isDone(life, 'skirmish') ? askable(s) : [];
    return [...(two.length === 0 ? [] : [{
      want: 'two', deed: 'two', say: 'Ask two of them at once', note: 'who have left nothing here together yet',
      lead: 'They come at once, and as one. If they are sent home, something that belongs to neither stays behind. Before the next two are asked, that has to have been on the cloth for a visit.',
      choices: two.map(([a, b]) => ({ args: { pair: pairKey(a, b) }, say: `${capital(BANNER_SAY[a])} and ${BANNER_SAY[b]}`, note: 'Nobody knows what those two would leave.' })),
    }]), ...(all.length === 0 ? [] : [{
      want: 'bore', deed: 'bore', say: 'Talk about your life', note: `to one of theirs, until they do not get up any more, for ${telling(s)} ennui`,
      lead: 'From the beginning. Whoever hears it sits down by your wall, and is missing on their next five visits. After that they are back, and will have told the others how it goes on.',
      choices: all.map((of) => ({ args: { of }, say: `One of those with ${BANNER_SAY[of]}`, note: ((c) => `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][c.line.length] ?? 'Several'} of them come. ${c.line.some((f) => f.large) ? 'It would be the large one.' : 'It would be whoever stands nearest.'}`)(clanOf(s, of)!) })),
    }])];
  },
  over: OVER,
  left(life) {
    const s = state(life);
    if (thought(s)) return isDone(life, 'skirmish') ? 'Nothing here waits for you but a table, and they have all looked at it.' : 'They have been here so often, and nobody has ever asked them to sit down.';
    if (s.supper.hints > 0 && s.supper.friend === '' && !isDone(life, 'skirmish')) return 'One of them has counted your chairs.';
    if (s.wishes) return `Yours would like something: ${granted(s)} of ${s.wishes.all.length} have it so far.`;
    if (isDone(life, 'skirmish')) return s.wished === null ? OVER : 'Nobody here waits for you. But yours would like something, if somebody asked them.';
    return s.relit ? 'A light has gone on over there, and nobody has seen who lit it.' : clanOf(s, 'light') ? 'There is a light over there, and it is not yours.' : 'Not everybody who wants your light has come for it yet.';
  },

  mount(stage, host) {
    const lines = svg('svg', { class: 'lines', viewBox: `0 0 ${WIDE * 10} ${DEEP * 10}`, 'aria-hidden': 'true' });
    const light = (cls: string) => svg('svg', { class: `candle ${cls}`, viewBox: '0 0 40 50', 'aria-hidden': 'true' },
      svg('path', { d: 'M20 4c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z', class: 'flame' }), svg('path', { d: 'M14 27h12v17H14z', class: 'wax' }), svg('path', { d: 'M7 44h26l-4 5H11z', class: 'dish' }));
    const candle = light('home');
    const cells = h('div', { class: 'cells' });
    const folk = h('div', { class: 'folk' });
    const cloth = h('div', { class: 'cloth' });
    cloth.append(lines, cells, candle, light('away'), folk);
    /** What it breaks at: beside whoever it is, or where somebody was missing. */
    const stitched = () => svg('svg', { class: 'cross', viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: 'M3 3l10 10M13 3L3 13' }));
    const cross = stitched();
    /** What two bands have left there, under everybody's feet or in their way. */
    const odd = h('button', { class: 'one left-here', onclick: () => { const seat = now().people.findIndex((p) => p.trait === scene?.kept?.what); if (seat >= 0) { [chosen, asking, copying] = [{ seat }, '', false]; update(host.life()); } } });
    folk.append(odd, cross);
    const slide = h('input', { type: 'range', min: 0, step: 0.05, value: 0, 'aria-label': 'Wind it back and forth' });
    const marks = h('div', { class: 'marks', 'aria-hidden': 'true' });
    const verdict = h('p', { class: 'verdict', role: 'status' });
    const spool = h('div', { class: 'spool' }, marks, slide);
    const thread = h('div', { class: 'thread' }, spool, verdict);
    const card = h('div', { class: 'order' });
    /** The other side of the first fights, card against card. */
    const facing = h('div', { class: 'facing' });
    const nights = h('div', { class: 'nights', role: 'group', 'aria-label': 'Stand as you once did' });
    const flags = h('div', { class: 'flags', role: 'group', 'aria-label': 'Every band, as it last came' });
    const side = h('div', { class: 'side' }, card, facing, nights);
    /** A list of words that is open hangs out of it, and is not to be cut off. */
    const below = () => side.querySelectorAll('.clause, .nights:not([hidden])');
    const overSide = beyond(side, below, () => (asking === '' ? below() : []));
    stage.append(h('div', { class: 'frame' }, cloth), flags, thread, overSide.el);

    /** Somebody is at the table, or looks at what it would take. */
    let atTable = laid(state(host.life()));
    /** Whether they have said already what they would like. */
    let heard = !!state(host.life()).wishes;
    /** How many things have been left here by two bands, and the one that was looked at last. */
    const left = (s: Skirmish): number[] => s.people.flatMap((p, i) => (isKeep(p.trait) ? [i] : []));
    let found = left(state(host.life())).length;
    const dinner = table(host, () => { atTable = false; update(host.life()); });
    stage.append(dinner.el);

    let last: Life | undefined;
    let scene: Scene | undefined;
    /** Who is looked at: a seat, or a stranger by place in their line. */
    let chosen: { seat: number } | { foe: number } = { seat: 0 };
    let asking: '' | Part = '';
    /** Somebody is to be told what the next one touched has been told. */
    let copying = false;
    /** Half beats since the start, in parts, and whether it runs by itself. */
    let t = 0;
    let running = 0;
    let fightSeen = lastOf(state(host.life()))?.id ?? 0;
    /** The band whose last visit is laid out, when it is not simply the latest thing. */
    let pinned: Banner | undefined;
    /** A flag has been opened, and no hand has done anything about it yet. */
    let opened = false;
    /** The last fight whose end has been taken in. */
    let judged = fightSeen;
    const bodies: HTMLButtonElement[] = [];

    const now = () => state(host.life());
    const pastOf = (s: Skirmish): Past | null => (pinned && clanOf(s, pinned)!.past) ?? (s.phase === 'edge' ? null : lastOf(s));
    /** Whether habits wait for whoever is at the edge of the light, and a hand is in their way. */
    const minded = (life: Life) => {
      const s = state(life);
      return s.phase === 'edge' && life.now < s.hand + BUSY && life.habits.some((x) => x.on && x.when.p === 'skirmish' && x.when.key === 'edge');
    };
    let hand = false;
    /** What the flags reckon with besides how everybody stands. */
    const rules = (life: Life) => `${life.now < state(life).hand + BUSY}${JSON.stringify(asked(life).map((h) => [h.when.key, h.ifs, h.dos]))}`;
    let says = '';
    /** What is going on cannot be changed. What has been can. */
    const live = (s: Skirmish) => s.phase === 'fight' && !pinned;
    const max = () => (scene ? scene.frames.length - 1 : 0);
    /** What the page has said the end of, or what a habit saw to, is not worth walking through. */
    const pace = () => (scene?.other || pinned || now().ready ? KNOWN : HALF);

    function lay(s: Skirmish): Scene {
      const past = pastOf(s);
      const next = past ? undefined : ahead(s);
      if (!past && !next) {
        const foes = cards(s);
        const band = waiting(s);
        const seats = seatsOf(s.people, s.line, s.taken);
        const still = (x: number, y: number, ours: boolean): Figure => ({ ours, x, y, down: 0, low: false, held: false, gone: false, shoes: 2 });
        const kept = keptOn(s.people, s.line);
        return {
          kept: kept && { what: kept.what, at: [kept.y * WIDE + kept.x] },
          key: `edge${s.raids}`, seats, foes, band, turns: [], other: false, held: true, names: seats.map((i) => midway(s.people[i]!.name)),
          frames: [[...seats.map((i) => still(s.line[i]!.x, s.line[i]!.y, true)), ...band.map((f) => still(f.x, f.y, false))]],
        };
      }
      const real = (past ?? next)!;
      // What has been taken since is missing if they come once more, also where everybody stands as they did.
      const again = onceMore(s, real);
      const other = !live(s) && (!past || !standing(s.line, real.ours) || (s.phase !== 'fight' && !!pinned && against(s, real) !== (real.result.held !== real.far)));
      const of = other ? again : real;
      const { told, seats, result, band, foes } = other ? tellAgain(of, s.line, s.people) : tellAgain(of);
      const names = seats.map((i) => midway((other ? s.people : of.people)[i]!.name));
      const lost = !result.held && !of.far;
      const cause = lost ? causeOf(told.frames, told.turns, seats, (i) => names[i] ?? 'one of them', result.by, result.end) : undefined;
      const kept = keptOn(...(other ? [s.people, s.line] as const : [of.people, of.ours] as const));
      return { key: past ? `past${of.id}` : `edge${s.raids}`, kept: kept && !of.far ? { what: kept.what, at: told.kept ?? [] } : undefined, cause, seats, foes: other ? foes : of.theirs, band, turns: told.turns, frames: told.frames, other, held: result.held !== of.far, names };
    }

    const nameOf = (i: number) => scene!.names[i] ?? (scene!.band[i - scene!.seats.length]?.bent === 'goat' ? 'the goat' : 'one of them');
    const friends = (x: Turn) => (x.who < scene!.seats.length) === (x.to < scene!.seats.length);
    /** The turn somebody is having at this moment, or has just had. */
    const turnOf = (i: number): Turn | undefined => {
      const half = Math.ceil(t - 0.001) - 1;
      const beat = Math.floor(half / 2);
      const mine = i < scene!.seats.length;
      // Theirs is the second half of a beat.
      return half < 0 ? undefined : scene!.turns.find((x) => x.who === i && x.beat === (mine || half % 2 === 1 ? beat : beat - 1));
    };
    const spoken = (): string => {
      const half = Math.round(t) - 1;
      if (half < 0) return 'Before it began.';
      const mine = half % 2 === 0;
      return scene!.turns.filter((x) => x.beat === Math.floor(half / 2) && x.who < scene!.seats.length === mine)
        .map((x) => `${capital(nameOf(x.who))} ${didWhat(x, nameOf, !mine, friends(x), scene!.kept?.what)}.`).join(' ') || 'Nothing.';
    };

    /** Who falls at this moment, and why. */
    const fell = (): string => {
      const half = Math.round(t);
      if (running || !scene || half < 1 || half >= max()) return '';
      const [was, is] = [scene.frames[half - 1]!, scene.frames[half]!];
      const down = is.flatMap((f, i) => ((f.down > 0 && was[i]!.down === 0) || (f.gone && !was[i]!.gone) ? [i] : []));
      return scene.turns.filter((x) => 2 * x.beat + (x.who < scene!.seats.length ? 1 : 2) === half && (down.includes(x.to) || (down.includes(x.who) && x.act !== 'fallen')))
        .map((x) => `${capital(nameOf(x.who))} ${didWhat(x, nameOf, x.who >= scene!.seats.length, friends(x), scene!.kept?.what)}.`).join(' ');
    };
    /** What the page says of it as a whole. */
    let overall = '';
    function speak() {
      const at = scene?.cause && !live(now()) ? scene.cause.at : -1;
      const text = Math.round(t) === at ? overall : fell() || overall;
      const marked = at >= 0 && text === overall && !opened;
      if (verdict.dataset.say === `${marked}${text}`) return;
      verdict.dataset.say = `${marked}${text}`;
      // The same mark as on the cloth and on the thread.
      verdict.replaceChildren(...(marked ? [stitched()] : []), text);
    }

    /** As long as an old visit is open and somebody is at it, nobody comes. */
    const plan = () => host.deed('plan', { of: pinned ?? '' });
    for (const el of [cloth, flags, thread, side]) for (const sign of ['pointerdown', 'keydown', 'input'])
      el.addEventListener(sign, () => { if (pinned && now().hand - host.life().now < HOLD) plan(); });

    const pick = (i: number) => {
      const mine = i < scene!.seats.length;
      asking = '';
      if (copying && mine && 'seat' in chosen) {
        copying = false;
        host.deed('same', { who: `s${chosen.seat}`, as: `s${scene!.seats[i]}` });
        return update(host.life());
      }
      copying = false;
      chosen = mine ? { seat: scene!.seats[i]! } : { foe: i - scene!.seats.length };
      side.scrollTop = 0;
      update(host.life());
    };
    const tell = (what: string) => {
      if (!('seat' in chosen)) return;
      asking = '';
      opened = false;
      host.deed('tell', { who: `s${chosen.seat}`, what });
      update(host.life());
      // From the moment looked at it goes on as it would have gone.
      if (scene!.turns.length > 0 && t > 0.5) running = performance.now() - Math.max(0, Math.min(t, max()) - 1.5) * pace();
    };
    const place = (to: string) => {
      if (!('seat' in chosen)) return;
      opened = false;
      host.deed('place', { who: `s${chosen.seat}`, to });
      update(host.life());
    };

    for (let y = OURS; y < DEEP; y++) for (let x = 0; x < WIDE; x++) {
      if (x === MIDDLE && y === DEEP - 1) continue;
      const el = h('button', { class: 'cell', 'data-to': `c${x}${y}`, onclick: () => place(`c${x}${y}`) });
      el.style.cssText = `--x:${x};--y:${y}`;
      cells.append(el);
    }

    slide.addEventListener('input', () => {
      [running, opened] = [0, false];
      t = Number(slide.value);
      pose();
      speak();
      drawCard();
    });
    slide.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (by === undefined) return;
      e.preventDefault();
      running = 0;
      t = Math.max(0, Math.min(max(), Math.round(t) + by));
      pose();
      speak();
      drawCard();
    });

    /** Puts everybody where they are at this moment. */
    function pose() {
      if (!scene) return;
      const { frames } = scene;
      const i = Math.min(max(), Math.floor(t));
      const [a, b] = [frames[i]!, frames[Math.min(max(), i + 1)]!];
      const part = t - i;
      const ease = reduced() ? Math.round(part) : part * part * (3 - 2 * part);
      a.forEach((p, k) => {
        const q = b[k]!;
        const el = bodies[k];
        if (!el) return;
        const turn = scene!.turns.find((x) => x.who === k && x.beat === Math.floor(i / 2) && (i % 2 === 0) === p.ours);
        // Whoever does something leans into it.
        const reach = part > 0 && part < 1 && turn && ['shove', 'throw', 'swap'].includes(turn.act) ? Math.sin(part * Math.PI) * (p.ours ? -0.22 : 0.22) : 0;
        const gone = q.gone && !p.gone;
        const x = p.x + (q.x - p.x) * ease;
        const y = (gone ? p.y - ease * 0.9 : p.y + (q.y - p.y) * ease) + reach;
        el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
        el.style.zIndex = String(10 + Math.round(y * 10));
        el.style.opacity = p.gone ? '0' : gone ? String(1 - ease) : '1';
        const s = part > 0.5 ? q : p;
        el.classList.toggle('flat', s.down > 0 || s.low);
        el.classList.toggle('low', s.low);
        el.classList.toggle('held', s.held);
        el.classList.toggle('busy', reach !== 0);
      });
      const at = scene.kept?.at[i] ?? -1;
      // Whoever has knocked it over, or blown it out, has not carried it off.
      const there = at >= 0 ? at : (scene.kept?.at.findLast((c, k) => c >= 0 && k <= i) ?? -1);
      odd.hidden = there < 0;
      odd.classList.toggle('is-over', at < 0);
      odd.style.transform = `translate(${scene.kept?.what === 'laces' ? 0 : (there % WIDE) * 100}%, ${Math.floor(there / WIDE) * 100}%)`;
      const { cause } = scene;
      const blamed = cause?.seat === undefined ? -1 : scene.seats.indexOf(cause.seat);
      cross.classList.toggle('here', !!cause && !live(now()));
      cross.classList.toggle('gap', !!cause?.gap);
      cross.style.transform = cause?.gap ? `translate(${cause.gap.x * 100}%, ${cause.gap.y * 100}%)` : bodies[blamed]?.style.transform ?? '';
      const end = t >= max() - 0.02 && !scene.held;
      const far = cloth.parentElement!.parentElement!.classList.contains('far');
      cloth.classList.toggle('out', end && !far);
      cloth.classList.toggle('won', far && t >= max() - 0.02 && scene.held && scene.turns.length > 0);
      slide.value = String(t);
      put(slide, 'aria-valuetext', spoken());
      cloth.classList.toggle('start', t < 0.05);
      for (const el of lines.querySelectorAll<SVGPathElement>('.done')) el.setAttribute('d', trail(Number(el.dataset.who), t));
    }

    function trail(k: number, until: number): string {
      const { frames } = scene!;
      const shift = ((k % 5) - 2) * 0.7;
      const at = (p: Figure) => `${(p.x * 10 + 5 + shift).toFixed(2)} ${(p.y * 10 + 7.5 + shift * 0.4).toFixed(2)}`;
      let d = `M${at(frames[0]![k]!)}`;
      for (let i = 1; i <= Math.min(max(), Math.floor(until)); i++) if (!frames[i]![k]!.gone) d += `L${at(frames[i]![k]!)}`;
      const i = Math.floor(until);
      if (i < max()) {
        const [p, q] = [frames[i]![k]!, frames[i + 1]![k]!];
        if (!q.gone) d += `L${at({ ...p, x: p.x + (q.x - p.x) * (until - i), y: p.y + (q.y - p.y) * (until - i) })}`;
      }
      return d;
    }

    function drawBodies(s: Skirmish) {
      const { seats, band } = scene!;
      const past = pastOf(s);
      const people = past && !scene!.other ? past.people : s.people;
      const banner = past ? past.banner : s.banner;
      const taken = past && !scene!.other ? past.taken : s.taken;
      const loot = THINGS.filter((x) => taken[x] === banner);
      const want = [...seats.map((i) => `o${i}${people[i]!.name}${people[i]!.trait}`), ...band.map((f, i) => `t${i}${scene!.foes[i]?.of ?? banner}${f.bent}${i === 0 ? loot.join() : ''}`)];
      want.forEach((key, i) => {
        const old = bodies[i];
        if (old?.dataset.is === key) return;
        const mine = i < seats.length;
        const el = h('button', { class: `one ${mine ? 'ours' : band[i - seats.length]!.bent === 'large' ? 'theirs large' : 'theirs'}`, 'data-is': key, onclick: () => pick(i) });
        el.append(mine ? figureOf(s, people[seats[i]!]!.trait, seats[i]!) : band[i - seats.length]!.bent === 'goat' ? person('goat', '') : banner === 'match' ? double(i - seats.length, i === seats.length ? loot : []) : banner === 'light' ? person('', '#7681a8') : stranger(scene!.foes[i - seats.length]?.of ?? banner, i === seats.length ? loot : []));
        if (mine) {
          // Of two of a kind the first word is enough: a name is no wider than whoever has it.
          const name = people[seats[i]!]!.name.replace(/^The /, '').replace(/^(other|small|spare|left|right) .*/, '$1');
          el.append(h('span', { class: name.length > 7 ? 'long-name' : '' }, name), cloud());
        }
        if (old) old.replaceWith(el);
        else folk.append(el);
        bodies[i] = el;
      });
      while (bodies.length > want.length) bodies.pop()!.remove();
      const thing = scene!.kept?.what;
      if (odd.dataset.is !== thing) {
        odd.dataset.is = thing ?? '';
        odd.replaceChildren(...(thing ? [keepsake(thing)] : []));
      }
      if (thing) put(odd, 'aria-label', KEEP_NAME[thing]);
      const its = 'seat' in chosen && !!thing && s.people[chosen.seat]?.trait === thing;
      odd.classList.toggle('chosen', its);
      put(odd, 'aria-pressed', String(its));
      bodies.forEach((el, i) => {
        const on = i < seats.length ? 'seat' in chosen && chosen.seat === seats[i] : 'foe' in chosen && chosen.foe === i - seats.length;
        el.classList.toggle('chosen', on);
        put(el, 'aria-pressed', String(on));
        const w = i < seats.length && !live(s) ? wishOf(s, seats[i]!) : undefined;
        put(el, 'data-wish', w ? (comesTrue(s.line, w) ? 'has' : 'wants') : '');
        put(el, 'aria-label', i < seats.length ? `${capital(nameOf(i))}, ${w ? sayWish(s, w) : people[seats[i]!]!.rested ? 'has slept in' : BENT_SAY[people[seats[i]!]!.trait]}` : `${capital(nameOf(i))}${((of) => (of ? `, with ${BANNER_SAY[of]}` : ''))(scene!.foes[i - seats.length]?.of)}, number ${i - seats.length + 1} on their side`);
      });
      lines.replaceChildren(...bodies.flatMap((_, k) => {
        const colour = k < seats.length ? wool(seats[k]!) : '#2b3352';
        const far = trail(k, max());
        return [svg('path', { d: far, class: 'yet', stroke: colour }), svg('path', { d: '', class: 'done', stroke: colour, 'data-who': k })];
      }));
      // The way of every shoe that is thrown at yours is there to be seen before it is thrown.
      lines.append(...scene!.turns.flatMap((x) => {
        if (x.act !== 'throw' || x.fate === 'nothing' || x.who < seats.length) return [];
        const from = scene!.frames[2 * x.beat + 1]![x.who]!;
        const to = x.fate === 'hit' ? scene!.frames[2 * x.beat + 1]![x.to]!.y : DEEP - 1;
        return [svg('path', { d: `M${from.x * 10 + 5} ${from.y * 10 + 7}V${to * 10 + (x.fate === 'candle' ? 4 : 5)}m-1.4-2l1.4 2 1.4-2`, class: 'shoe' })];
      }));
      // Whoever falls lies there, in their own colour, ours below the thread and theirs above it. The cross is where it breaks, and at the end of the thread is the candle.
      const at = (i: number) => `left:${(i / max()) * 100}%`;
      const knots = scene!.frames.slice(1).flatMap((f, i) => f.flatMap((p, k) => {
        const before = scene!.frames[i]![k]!;
        return (p.down > 0 && before.down === 0) || (p.gone && !before.gone) ? [{ mine: p.ours, i: i + 1, k }] : [];
      })).map(({ mine, i, k }, n, all) => {
        const beside = all.slice(0, n).filter((x) => x.i === i && x.mine === mine).length;
        return h('i', { class: mine ? 'ours' : 'theirs', style: `${at(i)};--n:${beside}` }, fallen(!mine ? '#2b3352' : own(people[seats[k]!]!.trait) ? '#59648c' : wool(seats[k]!)));
      });
      const { cause, held } = scene!;
      marks.replaceChildren(...knots, ...(live(s) || scene!.turns.length === 0 ? [] : [...(past?.far ? [] : [h('i', { class: 'end', style: at(max()) }, snuffer(held))]), ...(cause ? [h('i', { class: 'breaks', style: at(cause.at) }, stitched())] : [])]));
    }

    function drawCard() {
      const s = now();
      if (!scene) return;
      const locked = live(s);
      const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
      const word = (part: Part, text: string, lit: boolean, can: boolean) => {
        return can && (part.startsWith('if') ? s.checks.length > 2 || s.people.length > 1 : s.acts.length > 1)
          ? h('button', { class: `word${lit ? ' lit' : ''}${blamed === part ? ' blamed' : ''}${asking === part ? ' open' : ''}`, 'data-key': part, 'aria-expanded': asking === part, onclick: () => { asking = asking === part ? '' : part; drawCard(); } }, text)
          : h('b', { class: lit ? 'lit' : '' }, text);
      };
      const why = locked ? undefined : scene.cause;
      const blamed = why && 'seat' in chosen && chosen.seat === why.seat ? why.part : undefined;
      let title: string;
      let wished = false;
      let note = '';
      let parts: HTMLElement[] = [];
      const clause = (...of: (Node | string)[]) => parts.push(h('span', { class: 'clause' }, ...of));
      if ('foe' in chosen && scene.band[chosen.foe]?.bent === 'goat') {
        const turn = turnOf(scene.seats.length + chosen.foe);
        title = 'The goat is with them now.';
        if (turn) note = `It ${didWhat(turn, nameOf, true, friends(turn), scene.kept?.what)}.`;
        clause('It does not seem to have noticed the difference.');
      } else if ('foe' in chosen && scene.foes[chosen.foe]) {
        const f = scene.foes[chosen.foe]!;
        const turn = turnOf(scene.seats.length + chosen.foe);
        title = `${f.large ? 'A large one' : 'One of them'}${f.of ? `, with ${BANNER_SAY[f.of]}` : ''}.`;
        if (turn) note = `It ${didWhat(turn, nameOf, true, friends(turn), scene.kept?.what)}.`;
        if (s.dark && !pastOf(s)) clause('There is not enough light to see more than the eyes.');
        else if (f.read) sentence(f.order, turn, false, pastOf(s)?.far ?? s.banner === 'light' ? CHECK_SAY : THEY_ASK);
        else clause('It has a card pinned to its sleeve. Nobody has stood next to this one and got up again.');
      } else {
        const seat = 'seat' in chosen && s.people[chosen.seat] ? chosen.seat : 0;
        const p = s.people[seat]!;
        const i = scene.seats.indexOf(seat);
        const turn = i < 0 ? undefined : turnOf(i);
        // Whoever winds the fight wants to know what somebody does, and not what they would like.
        const what = isKeep(p.trait) ? p.trait : undefined;
        const w = locked || (t > 0.05 && t < max()) ? undefined : wishOf(s, seat);
        wished = !!w;
        title = what ? `${p.name}.` : first(s) ? `${p.name} has been told:` : w ? `${p.name} ${sayWish(s, w)}` : p.rested ? `${p.name} has slept in.` : `${p.name} ${BENT_SAY[p.trait]}.`;
        if (w) note = '';
        else if (!s.line[seat]!.on) note = 'By the wall, watching.';
        else if (turn) note = `${turn.bent ? 'Never mind the card: ' : ''}${p.name} ${didWhat(turn, nameOf, false, friends(turn), scene.kept?.what)}.`;
        if (what) {
          if (!s.line[seat]!.on) note = 'By the wall.';
          // Whatever it does it has been seen to do, here or in a visit that is only being gone through.
          clause(`rule:skirmish.found-keep-${what}` in host.life().firsts || (scene.kept?.what === what && scene.turns.some((x) => x.kept)) ? KEEP_RULE[what] : 'Nobody has been near it yet. One could put it somewhere in front of them, and see.');
        } else sentence(s.line[seat]!.order, turn, !locked && !(willful(p) && p.trait !== 'goat'));
      }
      function sentence(o: Order, turn: Turn | undefined, can: boolean, ask = CHECK_SAY) {
        const real = turn && turn.act !== 'fallen' && turn.act !== 'rise' && turn.act !== 'bored' && !turn.bent;
        const lit = (part: Turn['part']) => !!real && turn.part === part;
        if (o.if === 'always') return void clause(word('if', 'Always', false, can), ' ', word('do', ACT_SAY[o.do], lit('do'), can), '.');
        const more = s.also && can && !o.if2 && h('button', { class: 'word', 'data-key': 'more', 'aria-label': 'And a second half', onclick: () => tell(`if2:${s.checks.find((c) => c !== 'always' && c !== o.if) ?? 'always'}`) }, '+');
        clause('If ', word('if', ask[o.if], false, can), ', ', word('do', ACT_SAY[o.do], lit('do'), can), '.');
        if (o.if2 && o.do2) clause('Or if ', word('if2', ask[o.if2], false, can), ', ', word('do2', ACT_SAY[o.do2], lit('do2'), can), '.');
        // What there is no other word for yet is not worth saying.
        if (s.acts.length > 2 || o.else !== 'wait') clause('Otherwise ', word('else', ACT_SAY[o.else], lit('else'), can), '. ', more || '');
      }
      const able = 'seat' in chosen && !locked && s.people.length > 2 && !willful(s.people[chosen.seat]!);
      const on = 'seat' in chosen && s.line[chosen.seat]?.on;
      const tools = on && !locked && 'seat' in chosen && isKeep(s.people[chosen.seat]!.trait) ? h('span', { class: 'tools' }, h('button', { class: 'word', 'data-key': 'sit', onclick: () => place('wall') }, 'put it away')) : able ? h('span', { class: 'tools' },
        on && h('button', { class: 'word', 'data-key': 'sit', onclick: () => place('wall') }, 'sit down'),
        h('button', { class: `word${copying ? ' open' : ''}`, 'data-key': 'same', 'aria-pressed': String(copying), onclick: () => { copying = !copying; asking = ''; drawCard(); } }, copying ? 'as whom?' : 'same as …'),
        (s.wished ?? 0) > 0 && h('button', { class: 'word', 'data-key': 'rest', onclick: () => { host.deed('rest', { who: 'seat' in chosen && !s.people[chosen.seat]?.rested ? `s${chosen.seat}` : 'nobody' }); update(host.life()); } }, 'seat' in chosen && s.people[chosen.seat]?.rested ? 'wake up' : 'sleep in')) : '';
      (parts.at(-1) as HTMLElement).append(tools);
      const choices = asking === '' || !('seat' in chosen) || locked ? [] : asking.startsWith('if')
        ? [...s.checks.map((c): [string, string] => [c, c === 'always' ? 'always' : CHECK_SAY[c]]), ...(asking === 'if2' ? [['none', 'leave this out'] as [string, string]] : [])] : s.acts.map((a): [string, string] => [a, ACT_SAY[a]]);
      const cur = 'seat' in chosen ? s.line[chosen.seat]?.order : undefined;
      const whose = 'seat' in chosen && s.people[chosen.seat] ? host.habits(`s${chosen.seat}`, s.people[chosen.seat]!.name) : undefined;
      // The orders below need the room.
      if (whose) whose.textContent = 'Whose doing?';
      card.replaceChildren(
        h('p', { class: 'title' }, title, wished ? '' : whose, h('span', { class: 'did' }, note)),
        h('p', { class: parts.length > 2 ? 'says full' : 'says' }, ...parts),
        choices.length > 0 && cur ? h('div', { class: 'choices', role: 'group', 'aria-label': 'Another word' }, ...choices.map(([v, say]) =>
          h('button', { 'data-key': `w-${v}`, 'aria-pressed': String(cur[asking as 'do'] === v), onclick: () => (cur[asking as 'do'] === v ? ((asking = ''), drawCard()) : tell(`${asking}:${v}`)) }, say))) : '');
      const mine = parts;
      parts = [];
      const it = 'seat' in chosen ? chosen.seat : -1;
      if (isKeep(s.people[it]?.trait ?? '')) card.append(h('div', { class: 'have-left', role: 'group', 'aria-label': 'What has been left here' }, ...left(s).map((i) => h('button', { 'data-key': `left-${i}`, 'aria-label': `${s.people[i]!.name}${s.line[i]!.on ? ', on the cloth' : ''}`, 'aria-pressed': String(i === it), class: s.line[i]!.on ? 'is-out' : '', onclick: () => look(i) }, keepsake(s.people[i]!.trait as Keep, true)))));
      facing.hidden = !first(s) || !('seat' in chosen);
      // The one that is looked at is whole, however many there are.
      const row = card.querySelector<HTMLElement>('.have-left');
      const at = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (row && at) row.scrollLeft = at.offsetLeft - row.offsetLeft - (row.clientWidth - at.offsetWidth) / 2;
      const f = scene.foes[scene.cause?.foe ?? 0];
      if (!facing.hidden && f) {
        const turn = turnOf(scene.seats.length + (scene.cause?.foe ?? 0));
        if (f.read) sentence(f.order, turn, false, THEY_ASK);
        else clause('Nobody has read this one yet.');
        facing.replaceChildren(
          h('p', { class: 'title' }, scene.foes.length > 1 ? 'The card of one of them:' : 'The card of the other:', h('span', { class: 'did' }, turn ? `It ${didWhat(turn, nameOf, true, friends(turn), scene.kept?.what)}.` : '')),
          h('p', { class: 'says' }, ...parts));
      }
      parts = mine;
      const list = card.querySelector<HTMLElement>('.choices');
      if (list) {
        // Both cards stay in sight: it goes over the thread, or under the card where that is too little, and only then over the cloth. On a low screen it hangs from the card.
        const short = matchMedia(SHORT).matches;
        if (matchMedia(NARROW).matches && list.offsetHeight > 110) list.classList.add('long');
        const foot = Math.min(card.querySelector('.says')!.getBoundingClientRect().bottom, side.getBoundingClientRect().bottom);
        const under = list.offsetHeight <= innerHeight - foot && (short || (!list.classList.contains('long') && list.offsetHeight > thread.offsetHeight + 6));
        list.style.top = `${(under ? foot : card.getBoundingClientRect().top - list.offsetHeight) - list.offsetParent!.getBoundingClientRect().top}px`;
      }
      if (focus) card.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus();
      overSide.look();
    }

    /** Lays out what stands between yours and what they would like: first whoever would get in, and then whoever has not got it yet. */
    function fit() {
      const s = now();
      const all = foes(s).flatMap((c) => (c.past && !c.past.far ? [c] : []));
      pinned = (all.find((c) => !against(s, c.past!)) ?? all.find((c) => c.banner === pinned) ?? all[0])?.banner;
      plan();
      const w = s.wishes?.all.find((x) => !comesTrue(s.line, x));
      if (w) chosen = { seat: w.seat };
      [running, t, asking] = [0, 0, ''];
      update(host.life());
    }

    /** What has been left here, for whoever wants to put another one of them on the cloth. */
    function look(seat: number) {
      [chosen, asking, copying, t, running] = [{ seat }, '', false, 0, 0];
      side.scrollTop = 0;
      update(host.life());
    }
    /** Every band is a question about how they stand now. */
    function drawFlags(s: Skirmish, life: Life) {
      // There is room for so many beside the cloth. What two bands ask of yours takes the place of the light over there, which asks nothing any more.
      const all = foes(s).filter((c) => c.past && !(c.past.id === lastOf(s)?.id && s.phase === 'fight') && !(c.past.far && clanOf(s, 'both')));
      flags.hidden = s.clans.length < 2 && !thought(s) && !laid(s);
      const shown = pinned ?? '';
      const { wishes } = s;
      // Whoever fits everybody in goes by how they stand, and by nothing that a habit would do about it.
      const ends = new Map(all.map((c) => [c, wishes && s.plan && !c.past!.far ? { ...would(life, c.past!), holds: against(s, c.past!), by: '' as const } : would(life, c.past!)]));
      const next = ahead(s);
      const soon = next && !s.plan ? (next.result.held ? 'holds' : 'fails') : '';
      const things = left(s);
      const out = things.find((i) => s.line[i]!.on) ?? things.at(-1);
      const say = JSON.stringify([all.map((c) => { const { who: _, ...end } = ends.get(c)!; return [c.banner, c.past!.id, end]; }), things, out, pinned, soon, s.phase, s.banner, s.plan, wishes && [granted(s), wishes.all.length], thought(s) && [laid(s), whole(s), Math.min(whole(s), last?.ennui ?? 0)]]);
      if (flags.dataset.say === say) return;
      flags.dataset.say = say;
      const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
      const flag = (key: Banner | '', cls: string, label: string, ...inside: (Node | string)[]) =>
        h('button', { class: cls, 'data-key': `flag-${key}`, 'aria-pressed': String(shown === key), 'aria-label': label, onclick: () => {
          pinned = key === '' ? undefined : key;
          opened = key !== '';
          plan();
          [running, t, asking] = [0, key === '' && now().phase !== 'edge' ? Infinity : 0, ''];
          update(host.life());
        } }, ...inside);
      flags.replaceChildren(
        flag('', `now ${s.phase} ${soon}`, s.plan ? 'Back to now. Until then nobody comes, and no habit does anything here' : s.phase === 'edge' ? `At the edge of the light: ${s.dark ? 'somebody' : BANNER_SAY[s.banner]}${soon === '' ? '' : soon === 'holds' ? '. As you stand now, it would come to nothing' : '. As you stand now, it would go badly'}` : 'Back to now', ...(s.dark || s.plan ? [] : [emblem(s.banner)]), s.plan ? 'now can wait' : 'now'),
        ...all.map((c) => {
          const { holds: ok, by, sure } = ends.get(c)!;
          const end = c.past!.far ? `that visit would ${ok ? 'come to nothing' : 'go badly'}` : c.banner === 'match' ? `their last visit would ${ok ? 'come to nothing' : 'go badly'}. The next time they stand as you did, some other way round` : sure ? `they come the same way again, and that would ${ok ? 'come to nothing' : 'go badly'}` : `their last visit would ${ok ? 'come to nothing. They will have thought of something since' : 'go badly'}`;
          return by === 'unsure' ? flag(c.banner, 'unsure by-habit', `${capital(BANNER_SAY[c.banner])}: a habit of yours has its say first, and nobody can know yet how that visit would go`, emblem(c.banner))
            : flag(c.banner, `${ok ? `holds${sure || c.past!.far ? '' : ' so-far'}` : 'fails'}${by === 'habit' ? ' by-habit' : ''}`, `${capital(BANNER_SAY[c.banner])}: ${{ habit: 'the way your habits will have you stand', hand: 'the way you worked it out', '': 'as you stand now' }[by]}, ${end}`, emblem(c.banner));
        }), ...(out === undefined ? [] : [h('button', { class: 'has-left', 'data-key': 'flag-left', 'aria-label': `What has been left here: ${things.length} of ${inAll(s)}`, onclick: () => look(out) }, keepsake(s.people[out]!.trait as Keep, true), `${things.length}/${inAll(s)}`)]),
        ...(wishes ? [((n) => h('button', { class: `wishes ${n === wishes.all.length ? 'holds' : 'open'}`, 'data-key': 'flag-wishes', 'aria-label': `What yours would like: ${n} of ${wishes.all.length} have it. When all of them do, and nobody would get in, it is done`, onclick: fit }, cloud(), `${n}/${wishes.all.length}`))(granted(s))] : []), ...(thought(s) ? [h('button', { class: 'ask-in', 'data-key': 'flag-table', 'data-want': 'table', 'aria-label': `They could all be asked in, to sit down: ${Math.min(whole(s), last?.ennui ?? 0)} of ${whole(s)} ennui`, onclick: () => { atTable = true; update(host.life()); } }, svg('svg', { viewBox: '0 0 24 18', class: 'flag' }, svg('path', { d: 'M1 6h22M4 6v11M20 6v11M12 6V1M8 6V3M16 6V3', class: 'legs' })), laid(s) ? '' : `${Math.min(whole(s), last?.ennui ?? 0)}/${whole(s)}`)] : []));
      if (focus?.startsWith('flag-')) flags.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus();
    }

    function chip(as: string, night: readonly Spot[], short: string, long: string, banner: Banner | '' = ''): HTMLElement {
      const line = arranged(now(), night);
      const el = h('button', { 'aria-label': `Stand ${long}${banner ? `, ${BANNER_SAY[banner]}` : ''}`, 'aria-pressed': String(standing(line, now().line)), onclick: () => { host.deed('stand', { as }); update(host.life()); } });
      el.append(sampler(line.flatMap((p, seat) => (p.on && !isKeep(now().people[seat]?.trait ?? '') ? [{ ...p, seat }] : []))), ...(banner ? [emblem(banner)] : []), h('span', {}, short));
      return el;
    }

    function update(life: Life) {
      last = life;
      [hand, says] = [minded(life), rules(life)];
      const s = state(life);
      if (!thought(s) && !dinner.stays()) atTable = false;
      stage.classList.toggle('at-table', atTable);
      stage.classList.toggle('sitting', atTable && (laid(s) || dinner.stays()));
      dinner.el.hidden = !atTable;
      if (atTable) dinner.update(s, life.ennui);
      const past = lastOf(s);
      if (past && past.id !== fightSeen) {
        fightSeen = past.id;
        // What is happening comes before any other night that is being gone through.
        [pinned, asking] = [undefined, ''];
        if (live(s)) [t, running] = [0, performance.now()];
        else t = Infinity;
      }
      const next = lay(s);
      const fresh = scene?.key !== next.key;
      const len = next.frames.length - 1;
      if (fresh && !running) t = next.key.startsWith('edge') ? 0 : Math.min(t, len);
      scene = next;
      // Whoever is finding a place for something goes on with that, whoever comes meanwhile.
      const busyWith = 'seat' in chosen && isKeep(s.people[chosen.seat]?.trait ?? '');
      if (past && past.id !== judged && !live(s)) {
        judged = past.id;
        // The one it came down to is the one to ask.
        if (!pinned && !busyWith && next.cause?.seat !== undefined) chosen = { seat: next.cause.seat };
        else if (!pinned && !('seat' in chosen)) chosen = { seat: 0 };
      } else if (fresh && !busyWith && !pastOf(s) && next.cause?.seat !== undefined) chosen = { seat: next.cause.seat };
      // Whatever has just been left is what to look at, and can be put somewhere at once.
      const things = left(s);
      if (things.length > found && !live(s)) [chosen, t, running] = [{ seat: things.at(-1)! }, 0, 0];
      if (!live(s)) found = things.length;
      t = Math.min(t, len);
      put(slide, 'max', String(Math.max(1, len)));
      stage.classList.toggle('edge', scene.turns.length === 0);
      stage.classList.toggle('dim', s.dark && !pastOf(s));
      stage.classList.toggle('far', pastOf(s)?.far ?? s.banner === 'light');
      spool.style.visibility = scene.turns.length > 0 ? '' : 'hidden';
      drawBodies(s);
      for (const el of cells.children as HTMLCollectionOf<HTMLButtonElement>) {
        const who = 'seat' in chosen ? s.people[chosen.seat]?.name : undefined;
        el.disabled = live(s) || !who || s.people.length < 2;
        put(el, 'aria-label', `Put ${who ?? 'nobody'} in row ${Number(el.dataset.to![2]) + 1}, place ${Number(el.dataset.to![1]) + 1}`);
      }
      // What was worked out for these is not lost because a habit has them stand otherwise in between.
      const kept = !s.wishes && pastOf(s) && scene.other && !scene.held && would(life, pastOf(s)!).by === 'hand' ? unless(life, pastOf(s)!).trim() : '';
      const at = pastOf(s);
      /** What there is to say of a visit that went as it says there: whether it is what they are going to do the next time, or why it came as a surprise. */
      const besides = !at || at.far || scene.other ? '' : at.anew ? ' The last time they had come another way.'
        : pinned && at.result.held ? (at.banner === 'match' ? ' The next time they stand as you did, some other way round.' : ' They have been thinking about it since.') : '';
      const open = s.wishes ? s.wishes.all.length - granted(s) : 0;
      const yet = s.wishes && pinned && scene.held ? (foes(s).some((c) => c.past && !c.past.far && !against(s, c.past)) ? ' Somebody else would get in.' : ` ${open === 1 ? 'One' : capital(COUNT[open] ?? 'some')} of yours ${open === 1 ? 'has' : 'have'} not got what they would like yet.`) : '';
      const lost = at && standing(s.line, at.ours) ? 'It would go badly now.' : 'Not like this either.';
      overall = live(s) ? '' : !pastOf(s) ? (s.ready ? 'Everybody knows what to do. Here they come.' : scene.cause ? `Like this it would go out. ${capital(scene.cause.say)}${minded(life) && !s.asks ? ' Your habits leave it to your hand.' : ''}` : minded(life) && !s.asks ? 'As long as your hand is at it, your habits leave this to you.' : scene.turns.length > 0 ? 'Like this, the candle would still be burning when they go.' : strange(s)) : !scene.other ? (scene.cause ? `${capital(scene.cause.say)}${besides}` : (pastOf(s)?.far ? (scene.held ? 'That is how it went.' : 'Both candles are still burning.') : `They went home, and the candle is still burning.${yet || besides}`))
        : scene.held ? (pastOf(s)?.far ? 'Like this, theirs would go out.' : `Like this, the candle would still be burning.${yet || unless(life, pastOf(s)!)}`) : `${lost} ${kept || (scene.cause ? capital(scene.cause.say) : 'Both candles would still be burning.')}`;
      if (opened && pinned) overall = lastWord(life, pastOf(s)!) || overall;
      // A question stays until somebody has had a look at it.
      if (s.asks && !pastOf(s) && !live(s)) overall += `${overall === '' ? '' : ' '}${s.look ? 'They wait' : 'It waits'} for your hand.`;
      speak();
      verdict.classList.toggle('bad', !live(s) && !!scene.cause);
      verdict.classList.toggle('good', !live(s) && scene.turns.length > 0 && !pastOf(s)?.far && scene.held);
      drawFlags(s, life);
      const seat = 'seat' in chosen ? chosen.seat : 0;
      const offer = s.offer && !willful(s.people[seat]!) ? s.offer.name : '';
      // Until there is a second band, the other card is what to look at, and there is room for one of the two.
      const show = s.nights.length > 1 && !first(s);
      const draft = s.draft && s.draft.length === s.line.length && !standing(s.draft, s.line) && s.phase !== 'fight' ? s.draft : undefined;
      const sitting = s.line.flatMap((p, i) => (p.on || isKeep(s.people[i]!.trait) || (s.taken.goat && s.people[i]!.trait === 'goat') ? [] : [i]));
      nights.hidden = !show && !draft && !offer && sitting.length === 0;
      const say = JSON.stringify([show, s.nights.map((n) => n.id), s.line, offer, seat, sitting, draft, s.wishes?.all]);
      if (nights.dataset.say !== say) {
        nights.dataset.say = say;
        const away = sitting.map((i) => {
          const w = wishOf(s, i);
          const el = h('button', { class: 'sits', 'data-wish': w ? (comesTrue(s.line, w) ? 'has' : 'wants') : '', 'aria-pressed': String('seat' in chosen && seat === i), onclick: () => { [chosen, asking, copying] = [{ seat: i }, '', false]; t = 0; update(host.life()); } });
          el.append(figureOf(s, s.people[i]!.trait, i), cloud(), h('span', {}, `${s.people[i]!.name}, by the wall`));
          return el;
        });
        nights.replaceChildren(...away, offer && h('button', { class: 'offer', onclick: () => { host.deed('relieve', { new: offer, who: `s${seat}` }); update(host.life()); } },
          `let ${offer === 'Somebody' ? 'the one by the wall' : offer} stand for ${s.people[seat]!.name}`), ...(draft ? [chip(SKETCH, draft, 'what you were working out', 'as you last worked it out')] : []),
          ...(show ? recalled(s).reverse().map((n) => {
          // What tells one from another comes first, and whom it sent home is on it.
          const short = n.name.replace(/^the night (of )?/, '');
          return chip(nightArg(n), n.line, short, sayNight(n), n.banner);
        }) : []));
      }
      pose();
      drawCard();
    }

    return {
      draw(life) {
        if (life !== last) {
          const old = last && state(last);
          const s = state(life);
          // Every second is a new life. Only what is on the cloth has to be laid out again.
          if (!old || said(old) !== said(s) || hand !== minded(life) || says !== rules(life) || (thought(s) && old && last!.ennui !== life.ennui)) update(life);
          else last = life;
          // Whoever has asked them means to see to it.
          const has = !!state(life).wishes;
          if (has && !heard && !live(state(life))) fit();
          heard = has;
        }
        if (running) {
          t = Math.min(max(), (performance.now() - running) / pace());
          if (t >= max()) running = 0;
          pose();
          speak();
          if (Math.floor(t * 4) % 2 === 0 || !running) drawCard();
        }
      },
      destroy() { /* Nothing outlives the stage. */ },
    };
  },
};
