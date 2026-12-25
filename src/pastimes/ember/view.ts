import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { minutes } from '../wants.ts';
import { answers } from './answers.ts';
import { burning, IN_IT, keeps } from './box.ts';
import { ending, PARTS, scratch, WATCHED as ALL_PARTS, watching, whole } from './end.ts';
import { asked, CALLED, lamps, NEXT, restless, SIZES, stageOf, worth } from './hall.ts';
import { flame, flames, smokes } from './kinds.ts';
import { shades, type Shade } from './idle.ts';
import { knocks, leaves } from './left.ts';
import { answerable, byPost, driesIn, ERRANDS, isWet, OPENS, sealed } from './post.ts';
import { ember, WATCHED, type Ember } from './rules.ts';
import { AT, busyAt, chair, dog, flutter, fox, moth, shades as throws, SHADES, shows, vanes, works, type Wall } from './shadows.ts';
import { askedOf, BURNS, CHAIRS, FINISHED, height as raised, stage as built } from './works.ts';
import { show as handsUp } from './show.ts';
import { house, lives, windows, wishes } from './tells.ts';
import { theatre } from './theatre.ts';
import { called, overnight, owing, vigil } from './vigil.ts';
import { asking, gesture, isAsked } from './whys.ts';

const state = (life: Life) => life.pastimes.ember!.s as Ember;

/** Houses on the wall: left edge, width and height, in thousandths of the wall. There is an empty place between two of them. */
const HOUSES = [
  [90, 110, 90], [215, 90, 130], [320, 130, 100], [458, 78, 190], [544, 84, 95], [722, 90, 140], [818, 115, 85],
] as const;
const FOLK = [180, 300, 455, 545, 610, 690, 800] as const;
/** What they put up, among all that can be asked about on the wall. */
const THING = HOUSES.length;
/** The house that somebody has taken for a coat. */
const COAT = 5;
/** Which of them puts up a hand to ask, and what they believe when all of them go indoors, and when all of them wave. */
const ASKS = 1;
const INSIDE = ['draught', 'cold', 'clock'];
const WAVES = ['waves', 'match', 'supper', 'blink'];
const TWO_LINES = 62;
/** Who is there, for whoever cannot see it. */
const THERE = { moth: 'a moth goes round it', thief: 'a thief burns its way down the side', fox: 'a fox is on the wall' };
/** What stands on the wall, for as long as nobody knows what it is. */
const seenOn = (n: number): string => (n === 0 || n === BURNS ? '' : n >= CHAIRS ? ' On the wall they have brought chairs.' : n >= FINISHED ? ' On the wall something tall is finished.' : ' On the wall they are putting something up.');

/** How the candle is doing, or whoever is looking at it. */
function candle(life: Life): string {
  const s = state(life);
  if (watching(s, { now: life.now, looked: life.at === 'ember' })) return `You are sitting there and doing nothing. ${ALL_PARTS[s.end.told - 1]!.left}`;
  if (life.at === 'ember' && s.hall.play?.hand && s.hall.play.row.length > 0) {
    const { play } = s.hall;
    const { what, size } = play.row.at(-1)!;
    const [there, lit] = [play.folk.length, lamps(worth(s.hall, play, 'down'))];
    return `Your hands are up. On the wall there is ${CALLED[what]}, ${SIZES[size]!.say}. ${there === 1 ? 'One of them sits' : `${there} of them sit`} there, and ${lit === 0 ? 'no window is' : lit === 1 ? 'one window is' : `${lit} windows are`} bright.`;
  }
  if (s.looking) return 'You are looking at the wall, away from the candle.';
  if (!s.lit) return 'The candle is out. It is dark.';
  const parts = [flame(s) > 750 ? 'The flame is tall' : flame(s) > 500 ? 'The flame is steady' : 'The flame is low'];
  if (s.two) parts.push(s.two.lit ? 'both wicks burn' : 'one of the two wicks is out');
  if (s.flat > 0) parts.push('it lies flat');
  if (s.kind === 'thick' && s.pool >= s.wick - 200) parts.push('the puddle stands nearly as high as the wick');
  if (smokes(s)) parts.push('the wick is long and smoking');
  if (s.wax < 300) parts.push('there is little tallow left');
  if (s.shield > 0) parts.push('your hand is round it');
  else if (s.coming > 0) parts.push('it leans in a draught');
  if (s.guests.who !== '') parts.push(THERE[s.guests.who]);
  return parts.join(', ') + '.';
}

/** The stars in the window, across and down, and how bright each is. */
const STARS = [[0.08, 0.2, 0.9], [0.16, 0.62, 0.5], [0.23, 0.36, 0.7], [0.31, 0.12, 0.4], [0.37, 0.78, 0.8], [0.42, 0.48, 0.5], [0.56, 0.22, 0.6], [0.61, 0.66, 0.9], [0.68, 0.4, 0.4], [0.74, 0.86, 0.5], [0.79, 0.15, 0.8], [0.85, 0.55, 0.6], [0.93, 0.34, 0.5], [0.91, 0.8, 0.7]] as const;

/** What is said of it where nothing waits here any more. */
const OVER = 'Nothing here is waiting for you, except perhaps the wick.';

export const emberView: View = {
  describe(life) {
    const s = state(life);
    if (s.looking || !s.lit) return candle(life);
    return `${candle(life)}${seenOn(built(s))}${isAsked(s) ? ' Somebody on the wall has put up a hand.' : ''}${shades(s).length > 0 ? ' On the wall there are the shadows of a chair, of a jug, and of a coat with one bright button.' : ''}`;
  },
  now: (life) => owing(state(life)) || candle(life),
  became: (left, life, since) => overnight(state(life), since) || byPost(left, life) || undefined,
  nothing: [
    'It makes no difference to the candle.',
    'Nothing comes of it. It would have been the same without you.',
    'Everything is where it was, the wax included.',
  ],
  decides(life) {
    const s = state(life);
    const all = keeps(s);
    const wet = isWet(s);
    return [...(isAsked(s) ? [asking(s, life, (key) => ember.signals[key]?.say)] : []), ...(sealed(s) ? [{
      want: 'letter', deed: 'open', say: 'The letter under the door', note: s.post.put && life.ennui < OPENS ? `you have ${life.ennui} of ${OPENS} ennui for it` : wet ? `${OPENS} ennui, once the ink is dry` : `for ${OPENS} ennui it could be opened`,
      lead: `There has always been something else to do. To open a letter like that one has to be so bored that there is nothing else left. Then you would know what ${s.box.burnt.includes('letter') ? 'it says' : 'they say, both of them'}, and from then on there would be somebody who writes to you, in this life and in every other.${wet ? ` The ink is wet still, and has to dry first. That takes ${minutes(driesIn(s))} more.` : ''}`,
      choices: [{ args: { what: 'letter' }, say: s.box.burnt.includes('letter') ? 'Open it' : 'Open them both', note: 'What has been read cannot be sealed again.' }],
      put: s.post.put ? { deed: 'leave', args: { what: 'letter' }, say: 'Lay it face down again' } : { deed: 'keep', args: { what: 'letter' }, say: 'Put it by for that' },
    }] : []), ...(answerable(s) ? [{
      want: 'answer', deed: 'write', say: 'Write back', note: '“Do we need anything else?”',
      lead: '“Do we need anything else?” Whatever you write they will bring the next time, on another evening or in three quarters of an hour. It is there until the letter after that.',
      choices: Object.entries(ERRANDS).map(([what, x]) => ({ args: { what }, ...x })),
    }] : []), ...(all.length === 0 ? [] : [{
      want: 'box', deed: 'burn', say: 'Look into the box under your chair', note: `one thing out of it could be burnt, for ${burning(s.box)} ennui`,
      lead: 'You have kept these for a few hundred years. To part with one of them you have to be bored of it, and that cannot be hurried. Only one at a time, and what is burnt is gone for good.',
      choices: all.map((what) => ({ args: { what }, say: `Burn ${IN_IT[what].say}`, note: IN_IT[what].note(s) })),
    }])];
  },
  over: OVER,
  left(life) {
    const { end } = state(life);
    if (ending(state(life))) return end.told >= PARTS ? 'You have watched a candle to its end. The next one is not poured yet.' : 'Nobody here has ever sat down to watch how a candle ends.';
    if (sealed(state(life))) return 'There is a letter under the door, and you have not opened it.';
    if (isAsked(state(life))) return 'Somebody on the wall has asked you something, and still has their hand up.';
    const { hall } = state(life);
    if (asked(state(life)) || hall.theirs) return 'They have put a chair there for you, and are looking at it.';
    if (hall.open && wishes(state(life))) return `${wishes(state(life))}, and looks at your hands, and does not say so.`;
    if (hall.open) return hall.plays === 0 ? 'They sit there on the wall, and look at your hands, as if something were going to come of them.' : 'Nothing here is waiting for you, except whoever has a chair down there.';
    const n = built(state(life));
    if (isDone(life, 'ember') && n > 0 && n < BURNS) return n >= FINISHED ? 'They have finished what they were putting up on the wall, and are waiting for something, and have not said for what.' : 'They are putting something up on the wall, and nobody down there will say what it is going to be.';
    if (isDone(life, 'ember')) return OVER;
    return state(life).met.shadow ? 'There is something on the wall that you have not seen to the end.' : 'You keep it burning, and that is not all there is to it.';
  },

  mount(stage, host) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    const g = canvas.getContext('2d')!;
    let [w, hgt] = [0, 0];
    const fit = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      // Whatever has a new size is empty until it is drawn on again.
      if (w === stage.clientWidth && hgt === stage.clientHeight && canvas.width === Math.floor(w * ratio)) return;
      [w, hgt] = [stage.clientWidth, stage.clientHeight];
      canvas.width = w * ratio;
      canvas.height = hgt * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    // The candle stands on whatever there is to press, however much that is, and on what is offered above it.
    const [bar, offers] = ['.bar', '.offers'].map((x) => stage.parentElement?.querySelector<HTMLElement>(x));
    let ground = 1;
    /** Somebody has sat down to watch it. */
    let sits = false;
    const sit = (on: boolean) => {
      sits = on;
      show(host.life());
      if (on) watch.focus();
      else (way.hidden ? bar?.querySelector('button') : way)?.focus({ preventScroll: true });
    };
    const watch = vigil(host, () => sit(false));
    const way = h('button', { class: 'burns-down', 'data-want': 'end', hidden: true, onclick: () => sit(true) });
    const by = answers(host, () => bar?.querySelector('button')?.focus({ preventScroll: true }));
    /** Somebody has gone to hold up their hands. */
    let plays = false;
    let asks = '';
    const stands = (on: boolean) => {
      plays = on;
      show(host.life());
      if (on) hands.focus();
      else (hall.hidden ? bar?.querySelector('button') : hall)?.focus({ preventScroll: true });
    };
    const hands = handsUp(host, () => stands(false));
    const hall = h('button', { 'data-want': 'hands', class: 'burns-down', hidden: true, onclick: () => { const s = state(host.life()); if (!s.hall.theirs) host.deed(asked(s) ? 'sit' : 'raise', { whom: 'them' }); stands(true); } }, h('span', {}), h('small', {}));
    /** The house on the wall that somebody has asked about. */
    let near: number | undefined;
    const about = h('div', { class: 'told', role: 'status' });
    const raise = h('button', { onclick: () => { goes(undefined); hall.click(); } }, 'Hold up your hands');
    const says = h('section', { class: 'roof-says', 'data-still': true, 'aria-label': 'The houses on the wall', hidden: true }, about,
      h('div', { class: 'row' }, raise, h('button', { onclick: () => goes(undefined) }, 'Look away')));
    const roofs = h('div', { class: 'houses', role: 'group', 'aria-label': 'The houses on the wall', hidden: true }, ...HOUSES.map(([x, wide, high], i) =>
      h('button', { style: `left: ${(x - 5) / 10}%; width: ${(wide + 10) / 10}%; --high: ${high + 70}`, onclick: () => goes(near === i ? undefined : i) })),
      h('button', { 'aria-label': 'What they are putting up', style: `left: ${(AT - 40) / 10}%; width: 13%; --high: 240`, onclick: () => goes(near === THING ? undefined : THING) }),
      h('button', { 'aria-label': 'Somebody with a hand up', style: `left: ${(FOLK[ASKS] - 60) / 10}%; width: 12%; --high: 130`, onclick: () => host.decide?.('why') }));
    const goes = (i: number | undefined) => {
      const was = near;
      near = i;
      show(host.life());
      if (i === undefined && was !== undefined) (roofs.children[was] as HTMLElement).focus({ preventScroll: true });
    };
    /** What throws a shadow on the wall, for whoever has nothing to do. */
    const things = h('div', { class: 'shades', role: 'group', 'aria-label': 'The shadows on the wall', hidden: true }, ...(Object.keys(SHADES) as Shade[]).map((what) =>
      h('button', { 'data-what': what, style: `left: ${(SHADES[what][0] - 15) / 10}%; width: ${(SHADES[what][1] + 30) / 10}%`, onclick: () => host.deed('peer', { what }) }, what === 'coat' ? 'your coat' : `the ${what}`)));
    const wallOf = theatre();
    stage.append(way, hall, roofs, things, by.news, by.el, watch.el, hands.el, says);
    function show(life: Life) {
      const s = state(life);
      sits &&= ending(s);
      watch.el.hidden = !sits;
      if (sits) watch.update(s, life.ennui);
      hands.el.hidden = !plays;
      if (plays) hands.update(s);
      // They are there to be asked about once an evening has left something.
      const { lamps: lit, best, roofs: up } = s.hall;
      const evening = s.hall.open && (lit > 0 || !!best);
      const thing = isDone(life, 'ember') ? built(s) : 0;
      roofs.hidden = sits || plays || !(evening || thing > 0 || isAsked(s));
      if (roofs.hidden || !s.lit) near = undefined;
      says.hidden = near === undefined;
      roofs.dataset.near = String(near ?? '');
      const wonders = isAsked(s);
      const seen = JSON.stringify([roofs.hidden, lit, up, near, s.hall.burn <= NEXT, evening, thing, wonders]);
      if (seen !== asks) {
        asks = seen;
        const held = roofs.contains(document.activeElement);
        raise.hidden = !s.hall.open;
        [...roofs.children].forEach((x, i) => {
          const b = x as HTMLElement;
          b.hidden = i > THING ? !wonders : i === THING ? thing === 0 : !evening;
          if (i > THING) return;
          b.setAttribute('aria-expanded', String(near === i));
          if (i === THING) return;
          b.setAttribute('aria-label', `${lives(i)}, with a ${i < lit ? 'bright' : 'dark'} window${up[i] ? `, and ${CALLED[up[i]]} on the roof` : ''}`);
        });
        if (held && !document.activeElement?.checkVisibility()) bar?.querySelector('button')?.focus({ preventScroll: true });
        if (near === THING) about.replaceChildren(h('p', {}, 'You ask them what it is going to be.'), h('p', {}, askedOf(s)));
        else if (near !== undefined) about.replaceChildren(h('p', {}, house(s, near)), h('p', {}, windows(s)));
      }
      const open = shades(s);
      const held = things.contains(document.activeElement);
      things.hidden = open.length === 0;
      for (const b of things.children) (b as HTMLElement).hidden = !open.includes((b as HTMLElement).dataset.what as Shade);
      if (held && !document.activeElement?.checkVisibility()) (things.querySelector<HTMLElement>('button:not([hidden])') ?? bar?.querySelector('button'))?.focus({ preventScroll: true });
      by.update(s, sits || plays || near !== undefined);
      way.hidden = sits || plays || near !== undefined || !ending(s);
      const wants = asked(s) ? 'Sit down before them' : s.hall.theirs ? 'Sit down again' : 'Hold up your hands';
      const [name, small] = hall.children as unknown as [HTMLElement, HTMLElement];
      if (name.textContent !== wants) name.textContent = wants;
      // What somebody down there is waiting for is to be seen before anybody has held up a hand.
      const wish = wants === 'Hold up your hands' ? wishes(s) : '';
      if (small.textContent !== wish) small.textContent = wish;
      hall.classList.toggle('called', s.hall.plays === 0 || wants !== 'Hold up your hands');
      hall.hidden = sits || plays || near !== undefined || !s.hall.open || !s.lit;
      const say = called(s, life.ennui);
      if (way.textContent !== say) way.textContent = say;
      way.classList.toggle('called', s.end.told > 0 || (s.end.put && life.ennui >= whole(s)));
    }
    // What is said stands above the flame, however long it is and however tall that is. For two lines there is always room.
    const voice = stage.parentElement?.querySelector<HTMLElement>('.voice');
    let ceiling = 0;
    /** Where the page above ends, also while nothing is said. */
    let brow = 84;
    const watcher = new ResizeObserver(() => {
      fit();
      brow = voice?.offsetTop || brow;
      Object.assign(roofs.style, { width: `${Math.min(w, 640)}px`, bottom: `${hgt * 0.6}px` });
      Object.assign(things.style, { width: `${Math.min(w, 640)}px`, bottom: `${hgt * 0.6}px` });
      for (const x of [roofs, things]) x.style.setProperty('--u', String(Math.min(w, 640) / 1000));
      ceiling = voice ? voice.offsetTop + Math.max(TWO_LINES, voice.offsetHeight) : 0;
      const keys = (bar?.offsetHeight ?? 0) + (offers?.offsetHeight ?? 0);
      stage.style.setProperty('--keys', `${keys}px`);
      ground = 1 - (watch.el.offsetHeight || hands.el.offsetHeight || says.offsetHeight || keys + (way.offsetHeight && way.offsetHeight + 8) + (hall.offsetHeight && hall.offsetHeight + 8)) / Math.max(1, hgt) - 0.03;
    });
    watcher.observe(stage);
    if (bar) watcher.observe(bar);
    if (voice) watcher.observe(voice);
    watcher.observe(watch.el);
    watcher.observe(way);
    watcher.observe(hall);
    watcher.observe(hands.el);
    watcher.observe(says);
    fit();

    // Eased copies of the state: the rules move in beats, the eye does not.
    const eye = { tall: 0.6, wax: 0.6, wick: 0.4, lean: 0, hand: 0, glow: 1, turn: 0, seen: 0, dark: 0, foot: 0.78, size: 0, sits: 0, gone: 0, clear: 0, grown: 0, fox: 0, dog: 0, windows: 0, night: 0, shows: 0, thief: 0, flare: 0, moth: 0, idle: 0, coat: 0 };
    /** The same for each flame, from the left. */
    const fires = [0, 1].map(() => ({ wick: 0.4, tall: 0.6, glow: 1 }));
    let last = 0;
    /** The dog on the wall is a small one. */
    let small = false;
    const vane = vanes();
    const toward = (key: keyof typeof eye, goal: number, rate: number, dt: number) => {
      eye[key] += (goal - eye[key]) * Math.min(1, rate * dt);
    };

    return {
      draw(life, ms) {
        const s = state(life);
        show(life);
        const dt = Math.max(0, Math.min(0.1, (ms - last) / 1000));
        // Whoever turns to this page finds the wall as it is, and does not see it built once more.
        if (last === 0 && life.pastimes.ember!.folded) [eye.seen, eye.clear, eye.grown] = [1, 1, raised(s) / 1000];
        last = ms;
        const t = ms / 1000;
        const calm = reduced() ? 0.15 : 1;
        // As low as it has been watched down, and as it burns by itself for whoever does not sit there.
        const low = sits && s.end.told > 0 ? (PARTS - s.end.told) / PARTS : undefined;
        const lit = low === undefined ? s.lit : low > 0;
        const seen = low === undefined ? flames(s) : [{ wick: low === 0 ? 40 : 650, tall: low === 0 ? 0 : low < 0.2 ? 130 : 380 + low * 380 }];
        toward('tall', low === undefined ? flame(s) / 1000 : seen[0]!.tall / 1000, 6, dt);
        toward('wax', low === undefined ? s.wax / 1000 : low * 0.9 - 0.38, low === undefined ? 3 : 1.2, dt);
        toward('hand', s.shield > 0 && low === undefined ? 1 : 0, 5, dt);
        toward('lean', !lit || low !== undefined ? 0 : s.flat > 0 ? 1.5 : s.coming > 0 && s.shield === 0 ? (s.force * Math.max(0, 4 - s.coming)) / 9 : 0, s.flat > 0 ? 9 : 3, dt);
        toward('glow', lit ? 1 : 0, lit ? 4 : 9, dt);
        toward('turn', s.looking ? 1 : 0, 1.6, dt);
        toward('seen', s.met.shadow ? 0.12 + (0.88 * s.seen) / WATCHED : 0, 1, dt);
        toward('idle', s.idle && !s.met.shadow ? 1 : 0, 1.4, dt);
        toward('coat', s.idle && !life.pastimes.ember!.folded ? 1 : 0, 1.4, dt);
        toward('foot', Math.min(0.78, ground), 4, dt);
        toward('dark', lit ? 0 : 1, 0.4, dt);
        toward('sits', sits ? 1 : 0, 2, dt);
        toward('gone', low === undefined ? 0 : 1 - low, 1.2, dt);
        const { guests } = s;
        const hand1 = low === undefined ? shows(guests) : '';
        if (hand1) small = hand1 === 'small';
        toward('clear', life.pastimes.ember!.folded ? 1 : 0, 0.6, dt);
        toward('grown', raised(s) / 1000, 1, dt);
        toward('dog', hand1 ? 1 : 0, hand1 ? 9 : 5, dt);
        toward('windows', guests.windows > 0 ? 1 : 0, 2, dt);
        toward('shows', plays ? 1 : 0, 4, dt);
        toward('night', guests.dim > 0 ? 1 : 0, 7, dt);
        toward('flare', guests.flare > 0 ? 1 : 0, 4, dt);
        toward('moth', guests.who === 'moth' && low === undefined ? 1 : 0, 3, dt);
        // It is somewhere else each time, and does not run back.
        if (guests.who === 'fox') { if (eye.fox === 0) eye.fox = 0.01; toward('fox', 1, 0.11, dt); } else if (eye.fox > 0) eye.fox = Math.max(0, eye.fox - dt * 1.4);
        if (guests.who === 'thief') { if (eye.thief === 0) eye.thief = 0.01; toward('thief', 1, 0.1, dt); } else eye.thief = 0;
        fires.forEach((f, i) => {
          const goal = seen[i];
          f.wick += ((goal?.wick ?? 0) / 1000 - f.wick) * Math.min(1, 3 * dt);
          f.tall += ((goal?.tall ?? 0) / 1000 - f.tall) * Math.min(1, 6 * dt);
          f.glow += ((goal && goal.tall > 0 ? 1 : 0) - f.glow) * Math.min(1, (goal && goal.tall > 0 ? 4 : 9) * dt);
        });

        const flicker = 1 + calm * (0.03 * Math.sin(t * 9.1) + 0.025 * Math.sin(t * 14.7 + 1) + 0.03 * Math.sin(t * 5.3));
        const sway = calm * (0.05 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 5.7)) + eye.lean * (1 + 0.15 * calm * Math.sin(t * 21));
        // All of it, from the dish to the tip, in parts of its size, and as tall as a flicker makes it.
        const height = 0.16 + 0.36 * eye.wax + 0.06 * Math.max(...fires.map((f) => f.wick)) + 0.36 * Math.max(...fires.map((f) => f.tall)) * 1.09;
        const wide = Math.min(w, hgt * 0.75);
        // It is watched from one and the same place, however low it gets.
        const room = low === undefined ? height : 0.98;
        const fits = Math.min(wide, Math.max(sits ? 60 : wide * 0.35, (hgt * eye.foot - (low === undefined ? ceiling : hgt * 0.14) - 6) / room));
        // It gives way before the words are there, and takes its time about coming back.
        if (eye.size === 0) eye.size = fits;
        toward('size', fits, fits < eye.size ? 12 : 1.5, dt);
        const { size } = eye;
        const x = w / 2;
        const foot = hgt * eye.foot + eye.turn * hgt * 0.42 + eye.shows * (size * 0.5 + hgt * 0.2);
        if (!by.el.hidden) by.el.style.top = `${Math.round(hgt * eye.foot - Math.min(size * 0.36, hgt * 0.2))}px`;
        const thick = size * (s.kind === 'thick' ? 0.24 : s.kind === 'two' ? 0.17 : 0.13);
        const body = size * (0.14 + 0.36 * eye.wax);
        const top = foot - body;
        const tall = size * 0.36 * eye.tall * flicker;
        const light = eye.glow * (0.35 + 0.65 * eye.tall) * flicker;

        g.fillStyle = '#0b0806';
        g.fillRect(0, 0, w, hgt);
        const halo = g.createRadialGradient(x, top - tall * 0.4, 2, x, top - tall * 0.4, Math.max(w, hgt) * (0.35 + 0.5 * light));
        halo.addColorStop(0, `rgba(255, 176, 92, ${0.5 * light})`);
        halo.addColorStop(0.25, `rgba(190, 104, 44, ${0.3 * light})`);
        halo.addColorStop(0.65, `rgba(82, 40, 20, ${0.2 * light})`);
        halo.addColorStop(1, 'rgba(11, 8, 6, 0)');
        g.fillStyle = halo;
        g.fillRect(0, 0, w, hgt);

        if (eye.shows > 0.02) sees();
        if (Math.max(eye.seen, eye.coat) > 0.01 && eye.shows < 0.98) wall(light * (1 - 0.85 * eye.night) * (1 - eye.shows), sway);
        // Whoever has asked for a dark night has seen them, and they have not gone since.
        if (eye.dark > 0.3 && host.world<Readonly<Record<string, number>>>('had', {})['hamlet.stars']) {
          const [left, up, wide, tall] = [w * 0.68, hgt * 0.38, Math.min(w * 0.26, 200), hgt * 0.2];
          const clear = Math.min(1, (eye.dark - 0.3) / 0.35);
          STARS.forEach(([sx, sy, much], i) => {
            g.fillStyle = `rgba(255, 240, 205, ${clear * (0.55 + 0.45 * much) * (0.88 + 0.12 * calm * Math.sin(t * 0.9 + i * 2.1))})`;
            dot(left + sx * wide, up + sy * tall, 1 + much);
          });
          g.strokeStyle = `rgba(96, 84, 78, ${0.7 * clear})`;
          g.lineWidth = 2;
          g.strokeRect(left, up, wide, tall);
          g.beginPath();
          g.moveTo(left + wide / 2, up);
          g.lineTo(left + wide / 2, up + tall);
          g.stroke();
          // Somebody has answered, and it still does.
          if (host.world<Readonly<Record<string, number>>>('had', {})['ember.knock'] && (reduced() || knocks(t))) {
            const [fx, fy] = [left + wide * 0.23, up + tall * 0.86];
            const far = g.createRadialGradient(fx, fy, 0.5, fx, fy, 9);
            far.addColorStop(0, `rgba(255, 196, 112, ${0.75 * clear})`);
            far.addColorStop(1, 'rgba(255, 176, 92, 0)');
            g.fillStyle = far;
            g.fillRect(fx - 9, fy - 9, 18, 18);
            g.fillStyle = `rgba(255, 220, 160, ${clear})`;
            dot(fx, fy, 1.6);
          }
        }
        if (eye.dark > 0.75 && s.steady >= 5) {
          const blink = Math.sin(t * 0.7) > 0.96 ? 0 : 1;
          g.fillStyle = `rgba(200, 190, 160, ${0.28 * blink * (eye.dark - 0.75) * 4})`;
          for (const side of [-1, 1]) dot(w * 0.78 + side * 5, hgt * 0.46, 1.4);
        }

        // Dish, candle, pool.
        g.fillStyle = shade(70, 44, 26, light);
        ellipse(x, foot, thick * 1.5, thick * 0.3);
        const side = g.createLinearGradient(x - thick / 2, 0, x + thick / 2, 0);
        const bees = s.kind === 'bees';
        side.addColorStop(0, bees ? shade(158, 98, 30, light) : shade(150, 112, 74, light));
        side.addColorStop(0.45, bees ? shade(246, 184, 74, light) : shade(242, 214, 168, light));
        side.addColorStop(1, bees ? shade(122, 70, 18, light) : shade(120, 82, 52, light));
        g.fillStyle = side;
        g.beginPath();
        g.moveTo(x - thick / 2, top);
        g.lineTo(x - thick / 2 - 3, foot);
        g.quadraticCurveTo(x, foot + thick * 0.24, x + thick / 2 + 3, foot);
        g.lineTo(x + thick / 2, top);
        g.fill();
        g.fillStyle = bees ? shade(255, 206, 110, light) : shade(255, 226, 176, light);
        ellipse(x, top, thick / 2, thick * 0.13);
        // It leans there until it has been opened, or answered.
        if ((sealed(s) || answerable(s)) && low === undefined && eye.shows < 0.5) {
          const u = size * 0.1;
          g.save();
          g.translate(x + thick * 1.5, foot + thick * 0.1);
          g.rotate(-0.16);
          g.fillStyle = shade(238, 224, 196, light);
          g.fillRect(0, -u * 1.15, u * 1.8, u * 1.15);
          g.strokeStyle = shade(132, 104, 76, light);
          g.lineWidth = Math.max(1, size * 0.004);
          g.beginPath();
          g.moveTo(0, -u * 1.15);
          g.lineTo(u * 0.9, -u * 0.45);
          g.lineTo(u * 1.8, -u * 1.15);
          g.stroke();
          g.restore();
        }
        // The scratch, for as long as there is more candle than that.
        if (s.end.put && low === undefined) {
          const at = foot - size * (0.14 + 0.36 * scratch(s));
          if (at > top + thick * 0.1) {
            g.strokeStyle = shade(96, 58, 34, light);
            g.lineWidth = Math.max(1.5, size * 0.006);
            g.beginPath();
            g.moveTo(x - thick * 0.42, at);
            g.lineTo(x + thick * 0.2, at + thick * 0.05);
            g.stroke();
          }
        }
        // What has melted of a thick one shines, and stands higher the more there is.
        if (s.kind === 'thick' && s.pool > 0) {
          g.fillStyle = shade(255, 244, 214, light);
          const much = Math.min(1, s.pool / 700);
          ellipse(x, top, thick * (0.12 + 0.34 * much), thick * (0.03 + 0.085 * much));
        }

        seen.forEach((_, i) => {
          const f = fires[i]!;
          const at = x + (seen.length > 1 ? (i === 0 ? -1 : 1) * thick * 0.27 : 0);
          const wick = size * (0.02 + 0.06 * f.wick);
          const high = size * 0.36 * f.tall * flicker;
          const tip = { x: at + sway * wick * 0.6, y: top - wick };
          g.strokeStyle = light > 0.05 ? '#2a1710' : '#15100d';
          g.lineWidth = Math.max(2, size * 0.008);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(at, top);
          g.quadraticCurveTo(at, top - wick * 0.6, tip.x, tip.y);
          g.stroke();

          // Two flames lean away from each other.
          if (f.glow > 0.05) fire(tip.x, tip.y + wick * 0.35, high * f.glow, sway + (seen.length > 1 ? (i === 0 ? -0.12 : 0.12) : 0));
          else if (!lit && s.steady < 6 && low === undefined) {
            g.fillStyle = `rgba(255, 96, 32, ${0.9 - s.steady * 0.14})`;
            dot(tip.x, tip.y, 2.2);
          }
          if (low === undefined ? (f.wick * 1000 >= (bees ? 900 : 700) && f.glow > 0.5) || (!s.lit && s.steady < 4) : low > 0.6 && low < 0.8) smoke(tip.x + sway * high, tip.y - high * 0.9, t * calm);
        });
        if (eye.flare > 0.02) fire(x + thick * 0.3, top + 2, size * 0.2 * eye.flare * flicker, sway + 0.18);
        if (eye.thief > 0 && !sits) {
          const [tx, ty] = [x + thick * 0.47, top + (foot - top) * (0.06 + 0.8 * eye.thief)];
          g.strokeStyle = shade(86, 48, 26, light);
          g.lineWidth = Math.max(2, size * 0.01);
          g.beginPath();
          g.moveTo(x + thick * 0.42, top + 2);
          g.lineTo(tx, ty);
          g.stroke();
          for (const [r, paint] of [[9, 'rgba(255, 120, 30, 0.25)'], [5, 'rgba(255, 150, 50, 0.6)'], [2.4, '#fff2c8']] as const) {
            g.fillStyle = paint;
            dot(tx, ty, r * (1 + 0.15 * calm * Math.sin(t * 9)));
          }
        }
        if (eye.moth > 0.05 && !sits) {
          const at = flutter(t * calm + 2);
          g.globalAlpha = eye.moth;
          moth(g, x + at.x * size * 0.24, top - tall * 0.6 + at.y * size * 0.2, size * 0.045, t * calm + 1, shade(214, 190, 150, light));
          g.globalAlpha = 1;
        }
        if (eye.hand > 0.02) hand(x, top - tall * 0.35, size * 0.3);
        if (s.coming > 0 && calm === 1 && !sits) dust(t);

        /** What there is to be seen for whoever holds up their hands. */
        function sees() {
          const { play, over } = s.hall;
          const last = (play ?? over)?.row.at(-1);
          const floor = hgt * (ground + 0.03) - 8;
          const top = brow - 8;
          const bright = light * eye.shows;
          const glow = g.createRadialGradient(x, floor - (floor - top) * 0.35, 8, x, floor - (floor - top) * 0.35, Math.max(w * 0.8, floor - top));
          glow.addColorStop(0, `rgba(244, 164, 86, ${0.95 * bright})`);
          glow.addColorStop(0.45, `rgba(190, 108, 50, ${0.85 * bright})`);
          glow.addColorStop(1, `rgba(52, 26, 14, ${0.5 * bright})`);
          g.fillStyle = glow;
          g.fillRect(0, 0, w, hgt);
          wallOf(g, {
            what: play ? last?.what ?? '' : '', ...(s.hall.theirs && { theirs: s.hall.theirs.length }), size: last?.size ?? 1, got: last?.got ?? '', loud: !!last?.loud, n: play?.row.length ?? 0, folk: play?.folk.map((x) => x.id) ?? (over && !s.hall.theirs ? (over.mood === 'gasp' ? over.folk : []) : s.hall.folk), bored: last?.bored ?? [],
            restless: play ? restless(play) : 0, hand: !!play && play.reply > 0, chair: asked(s), sign: stageOf(s.hall) > 1 ? play?.wish ?? '' : undefined, lamps: play && play.n > 0 ? lamps(worth(s.hall, play, 'down')) : play ? 0 : s.hall.lamps, roofs: s.hall.roofs, windy: s.coming > 0,
          }, { w, top, floor }, { strength: Math.min(1, bright * 1.5), lean: Math.max(-0.45, Math.min(0.45, sway * 1.6)), flicker, lamp: (much) => `rgba(255, 190, 110, ${much * bright})` }, t, dt, calm);
          // What stands at the top of every page can be read, whatever is behind it.
          const shut = g.createLinearGradient(0, 0, 0, top + 14);
          shut.addColorStop(0, `rgba(11, 8, 6, ${0.9 * eye.shows})`);
          shut.addColorStop(0.75, `rgba(11, 8, 6, ${0.7 * eye.shows})`);
          shut.addColorStop(1, 'rgba(11, 8, 6, 0)');
          g.fillStyle = shut;
          g.fillRect(0, 0, w, top + 14);
        }
        function wall(bright: number, lean: number) {
          const zoom = 1 + eye.turn * 0.9;
          const wide = Math.min(w, 640) * zoom;
          const left = w / 2 - wide / 2;
          // Whoever sits there sees both, and the lower the light, the taller whatever stands before it.
          const floor = hgt * (0.4 + 0.28 * eye.turn) * (1 - eye.sits) + foot * eye.sits;
          const rise = 1 + 2.6 * eye.gone;
          // Once somebody has looked back out of it, the wall is never quite without light again.
          const aside = Math.max(eye.clear, eye.coat) * (1 - eye.turn) * (1 - eye.sits);
          const strength = Math.min(1, bright * (0.3 + 0.55 * aside + 0.35 * eye.idle * (1 - eye.turn) + 1.1 * eye.turn + 0.8 * eye.sits));
          if (aside > 0.02) {
            const lit = g.createRadialGradient(w / 2, floor, 4, w / 2, floor, wide * 0.62);
            lit.addColorStop(0, `rgba(196, 116, 56, ${0.4 * bright * aside})`);
            lit.addColorStop(0.6, `rgba(130, 70, 34, ${0.26 * bright * aside})`);
            lit.addColorStop(1, 'rgba(40, 20, 10, 0)');
            g.fillStyle = lit;
            g.fillRect(0, 0, w, hgt);
          }
          if (eye.turn > 0.02) {
            const lit = g.createRadialGradient(w / 2, floor, 4, w / 2, floor, Math.max(w, hgt) * 0.62);
            lit.addColorStop(0, `rgba(236, 150, 78, ${0.62 * bright * eye.turn})`);
            lit.addColorStop(0.5, `rgba(150, 82, 40, ${0.42 * bright * eye.turn})`);
            lit.addColorStop(1, 'rgba(40, 20, 10, 0)');
            g.fillStyle = lit;
            g.fillRect(0, 0, w, hgt);
          }
          const ink = `rgba(14, 7, 4, ${strength})`;
          const u = wide / 1000;
          const n = built(s);
          const on: Wall = { g, left, floor, u, ink, light: (much) => `rgba(255, 196, 112, ${much * strength})`, lean, rise, t: t * calm };
          works(on, n, eye.grown);
          HOUSES.forEach(([hx, hw, hh], i) => {
            const shown = Math.max(i === COAT ? eye.coat : 0, Math.min(1, eye.seen * HOUSES.length * 1.3 - ((i * 3) % 7)));
            if (shown <= 0) return;
            const tilt = lean * hh * u * 0.5;
            const roof = hh * u * shown * rise;
            g.fillStyle = ink;
            g.beginPath();
            g.moveTo(left + hx * u, floor);
            g.lineTo(left + hx * u + tilt * 0.6, floor - roof * 0.62);
            g.lineTo(left + (hx + hw / 2) * u + tilt, floor - roof);
            g.lineTo(left + (hx + hw) * u + tilt * 0.6, floor - roof * 0.62);
            g.lineTo(left + (hx + hw) * u, floor);
            g.fill();
            const stands = s.hall.roofs[i];
            if (stands) vane(g, i, stands, left + (hx + hw / 2) * u + tilt, floor - roof, 66 * u, s.coming > 0 || s.flat > 0, t * calm, dt, ink);
            if (eye.seen > 0.55) {
              // Whoever has been shown something has left a lamp there.
              const lamp = Math.max(eye.windows, i < s.hall.lamps ? 1 : 0);
              const [px, py] = [left + (hx + hw * 0.5) * u + tilt * 0.3, floor - roof * 0.42 + hw * 0.08 * u];
              if (i < s.hall.lamps && !sits) {
                const glow = g.createRadialGradient(px, py, 1, px, py, 60 * u);
                glow.addColorStop(0, `rgba(255, 200, 110, ${0.55 * strength})`);
                glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
                g.fillStyle = glow;
                g.fillRect(px - 60 * u, py - 60 * u, 120 * u, 120 * u);
              }
              g.fillStyle = `rgba(255, 190, 110, ${Math.min(1, (0.5 + 0.6 * lamp) * strength * (eye.seen - 0.55) * 2 + 0.4 * lamp * strength)})`;
              g.fillRect(left + (hx + hw * 0.42) * u + tilt * 0.3, floor - roof * 0.42, hw * 0.16 * u, hw * 0.16 * u);
            }
          });
          if (eye.idle > 0.01) throws(on, eye.idle);
          if (eye.seen < 0.45) return;
          if (eye.clear > 0.5) leaves(on, host.world<Readonly<Record<string, number>>>('had', {}));
          const alone = eye.seen > 0.9 && eye.clear < 0.5;
          const [does, wonders] = [gesture(s), isAsked(s)];
          FOLK.forEach((fx, i) => {
            const goes = alone ? { x: fx, y: 0 } : busyAt(i, n, eye.grown, fx, t * calm);
            if (goes.sits) chair(on, goes.x);
            // Whoever shuts a door stands behind it.
            if (INSIDE.includes(does) && !(wonders && i === ASKS)) return;
            const px = left + (goes.x) * u;
            const floor = on.floor - (goes.y + (goes.sits ? 9 : 0)) * u * rise;
            const tallness = (24 + (i % 3) * 5) * u * (1 + 0.5 * eye.sits + 0.35 * aside) * rise * (wonders && i === ASKS ? 1.5 : does === 'claps' ? 0.6 : 1);
            g.fillStyle = `rgba(14, 7, 4, ${strength * Math.min(1, (eye.seen - 0.45) * 5)})`;
            const broad = tallness / (24 + (i % 3) * 5);
            dot(px, floor - tallness, 5 * broad);
            g.beginPath();
            g.moveTo(px, floor - tallness + 3 * broad);
            g.lineTo(px + 8 * broad, floor + 1);
            g.lineTo(px - 8 * broad, floor + 1);
            g.fill();
            const arms = (...points: (readonly [side: number, up: number])[]) => {
              g.strokeStyle = g.fillStyle;
              g.lineWidth = Math.max(1.2, 3 * broad);
              g.beginPath();
              for (const [side, up] of points) {
                g.moveTo(px, floor - tallness * 0.6);
                g.lineTo(px + side * broad, floor - tallness * up);
              }
              g.stroke();
            };
            if (wonders && i === ASKS) arms([5, 1.55]);
            else if (WAVES.includes(does)) arms([-9 - 3 * Math.sin(t * calm * 9 + i), 1.15], [9 + 3 * Math.sin(t * calm * 9 + i), 1.15]);
            else if (does === 'who') { g.fillRect(px + 6 * broad, floor - tallness * 1.35, 11 * broad, 2 * broad); g.fillRect(px + 8 * broad, floor - tallness * 1.35 - 6 * broad, 7 * broad, 6 * broad); }
            if (alone && i === 3) {
              g.strokeStyle = g.fillStyle;
              g.lineWidth = 3 * u;
              g.beginPath();
              g.moveTo(px, floor - tallness * 0.6);
              g.lineTo(px + 9 * u, floor - tallness * 0.85);
              g.lineTo(px + 2 * u, floor - tallness * 1.12);
              g.stroke();
            }
          });
          if (eye.sits > 0.5) return;
          if (eye.fox > 0) fox({ ...on, ink: `rgba(12, 6, 3, ${Math.min(1, strength * 1.5)})` }, 940 - 260 * eye.fox);
          if (eye.dog > 0.03) dog({ ...on, ink: `rgba(12, 6, 3, ${Math.min(1, strength * 1.3) * eye.dog})` }, small ? 760 : 90, small ? 0.6 : 4.1);
          if (eye.moth > 0.05) {
            const at = flutter(t * calm + 2);
            moth(g, left + (430 - at.x * 330) * u, floor - (150 + at.y * 150) * u, 120 * u, t * calm + 1, `rgba(14, 7, 4, ${strength * 0.7 * eye.moth})`);
          }
        }
      },
      destroy() {
        watcher.disconnect();
        canvas.remove();
      },
    };

    function shade(r: number, gr: number, b: number, light: number): string {
      const k = 0.06 + 0.94 * Math.min(1, light);
      return `rgb(${Math.round(r * k)} ${Math.round(gr * k)} ${Math.round(b * k)})`;
    }
    function ellipse(x: number, y: number, rx: number, ry: number) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    function dot(x: number, y: number, r: number) {
      ellipse(x, y, r, r);
    }
    function fire(x: number, y: number, tall: number, sway: number) {
      const layers: [number, string, string][] = [
        [1, 'rgba(255, 122, 36, 0.55)', 'rgba(255, 150, 50, 0)'],
        [0.8, 'rgba(255, 190, 84, 0.95)', 'rgba(255, 160, 60, 0.55)'],
        [0.52, 'rgba(255, 246, 214, 1)', 'rgba(255, 220, 130, 0.8)'],
      ];
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const [k, low, high] of layers) {
        const [height, half] = [tall * k, tall * 0.19 * k + 2];
        const bend = sway * height;
        const paint = g.createLinearGradient(x, y, x + bend, y - height);
        paint.addColorStop(0, 'rgba(70, 110, 255, 0.35)');
        paint.addColorStop(0.18, low);
        paint.addColorStop(1, high);
        g.fillStyle = paint;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x - half * 1.5, y - height * 0.1, x - half + bend * 0.4, y - height * 0.55, x + bend, y - height);
        g.bezierCurveTo(x + half + bend * 0.4, y - height * 0.55, x + half * 1.5, y - height * 0.1, x, y);
        g.fill();
      }
      g.restore();
    }
    function smoke(x: number, y: number, t: number) {
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = `rgba(150, 140, 130, ${0.2 - i * 0.05})`;
        g.beginPath();
        for (let k = 0; k <= 12; k++) {
          if (y - k * 11 < ceiling) break;
          const px = x + Math.sin(k * 0.6 - t * 2 + i * 2) * k * 1.6 + i * 4;
          if (k === 0) g.moveTo(px, y);
          else g.lineTo(px, y - k * 11);
        }
        g.stroke();
      }
    }
    function hand(x: number, y: number, size: number) {
      const away = (1 - eye.hand) * size;
      g.save();
      g.globalAlpha = Math.min(1, eye.hand * 1.4);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      const px = x + size * 0.62 + away;
      const skin = g.createLinearGradient(px - size * 0.4, 0, px + size * 0.6, 0);
      skin.addColorStop(0, '#e08a4a');
      skin.addColorStop(0.35, '#7c3f22');
      skin.addColorStop(1, '#1c0f0a');
      g.strokeStyle = skin;
      g.lineWidth = size * 0.15;
      for (let i = 0; i < 4; i++) {
        const fy = y - size * 0.42 + i * size * 0.19;
        g.beginPath();
        g.moveTo(px + size * 0.3, y + size * 0.1 + i * size * 0.08);
        g.quadraticCurveTo(px + size * 0.02, fy - size * 0.05, px - size * (0.24 - Math.abs(i - 1.5) * 0.04), fy);
        g.stroke();
      }
      g.lineWidth = size * 0.42;
      g.beginPath();
      g.moveTo(px + size * 0.32, y + size * 0.14);
      g.lineTo(px + size * 0.9, y + size * 0.62);
      g.stroke();
      g.restore();
    }
    function dust(t: number) {
      g.fillStyle = 'rgba(255, 220, 170, 0.35)';
      for (let i = 0; i < 14; i++) {
        const px = ((i * 97 + t * (160 + i * 14)) % (w + 40)) - 20;
        g.fillRect(px, hgt * (0.3 + ((i * 53) % 40) / 100) + Math.sin(t * 3 + i) * 5, 10, 1);
      }
    }
  },
};
