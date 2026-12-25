import './view.css';
import { isDone } from '../../core/lives.ts';
import type { Life } from '../../core/types.ts';
import { h, reduced } from '../../ui/dom.ts';
import type { View } from '../../ui/view.ts';
import { draped, icon, lot, parcel, person } from './art.ts';
import { CARRIED, errand, GOODS, QUALITIES, QUALITY_IS, QUALITY_SAY, ROAD_SAY, sayWant, type Kind, type Quality, type Road, type Want } from './goods.ts';
import { awake, enough, heard, left, MOST_NIGHTS, mumble, TOPICS, type Nap } from './nap.ts';
import { cardKey, choice, sayCard } from './over.ts';
import { calling, complete, debtors, doubted, fits, handsOver, isTended, justGot, PLACES, roughly, sayWish, spills, spokenFor, turns, wanting, type Bazaar, type Deal, type Guest, type Sitter } from './rules.ts';
import { atBend, goesRound, isAnyRound, LARGE, rather, sayRather, suits as wouldSuit, type Stopped } from './bend.ts';
import { believed, sayTheme, sayUse, TALE, themes } from './story.ts';
import { disturbs, DOTS, dots, fetched, lacks, needsOf, sayNeeds, sayWrong, whatOf, wrong, YOURS, type Parcel } from './parcel.ts';
import { ALWAYS_SO, bestOf, goneAsWell, isLarge } from './lost.ts';
import { canReturn, isOpen, sayTaken } from './snatch.ts';
import { AWAY, drying, far as gotTo, isLike, many, NUMBER, pathOf, ROOM, sayLine, sayTask, sayThen, sortOf, spoils, steps } from './signs.ts';
import { costs, LOTS, sayRival, sayYou, type Sale } from './sale.ts';
import { tales } from './tales.ts';
import { clue, pays, takes, terms } from './yours.ts';

const state = (life: Life) => life.pastimes.bazaar!.s as Bazaar;
/** In as few words as will do. */
const short = (w: Want): string => (w === 'food' ? 'food' : w === 'holds' ? 'holds things' : sayWant(w).replace(/^something |^an? (jar of )?/, ''));
const capital = (x: string) => x[0]!.toUpperCase() + x.slice(1);
const list = (all: readonly string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
const brings = (g: Guest) => (g.yours === 'cloth' ? 'something under a cloth' : g.yours === 'letter' ? list([g.has as Kind, ...(g.other ? [g.other] : []), ...(g.more ? [g.more] : [])].map((k) => GOODS[k].say)) : g.other ? `${GOODS[g.has as Kind].say} or ${GOODS[g.other].say}, and parts with one of the two` : g.has === '' ? 'nothing' : g.has === g.more ? `two ${GOODS[g.has].many}` : list([GOODS[g.has].say, ...(g.more ? [GOODS[g.more].say] : [])]));
/** What lies there, by how many of each. Where one thing has most of the places, nothing else can come. */
export function sayLying(s: Pick<Bazaar, 'table'>): string {
  const lying = s.table.flatMap((t) => (t ? [t.kind] : []));
  const all = [...new Set(lying)].map((k) => ({ k, n: lying.filter((x) => x === k).length }));
  const most = all.find(({ n }) => n > PLACES / 2);
  return `On the table: ${all.length > 0 ? list(all.map(({ k, n }) => (n > 1 ? `${NUMBER[n]} ${GOODS[k].many}` : GOODS[k].say))) : 'nothing'}${most && !s.table.includes(null) ? `, and for all the ${GOODS[most.k].many} no room for anything else` : ''}.`;
}
/** What a habit is called that did something at that moment, if it still says what it said then. */
const nameBy = (life: Life, by: number | undefined, at = life.now): string | undefined => life.habits.find((x) => x.id === by && x.made <= at)?.name;
/** What it is, and what is known to come of it. */
export function about(s: Bazaar, kind: Kind): string {
  const [{ is }, then] = [GOODS[kind], turns(s, kind)];
  const says = QUALITIES.filter((q) => !is.includes(q) && isLike(s, kind, q)).map((q) => QUALITY_IS[q]);
  // What it has been told to be stands there for as long as anybody believes it.
  const told = s.fame && !is.includes(s.fame.as) && !says.includes(QUALITY_IS[s.fame.as]) && believed(s, kind, s.fame.as) ? QUALITY_IS[s.fame.as] : '';
  const out = kind === s.dud ? ' Out of fashion.' : kind === s.rage ? ' All the fashion.' : '';
  const back = then && s.known.includes(kind) ? ` Whoever gets it comes back with ${GOODS[then[0]].say}, wanting ${sayWant(then[1])}.` : then ? ' Nobody knows yet what comes of giving it away, so that would not be tiresome.' : '';
  return `${is.length > 0 ? capital(list(is.map((q) => QUALITY_IS[q]))) : says.length > 0 || told ? 'Nothing in particular' : 'Of no use to anybody'}.${says.length > 0 ? ` Also ${list(says)}, since it says so over the table.` : ''}${told ? ` And ${told}: everybody has heard your story, and takes it for that.` : ''}${out}${back}`;
}
/** For how long no habit touches what lies there, where a hand is not on it: as long as somebody waits for it, for an hour after somebody was there, or for a while. */
function stays(s: Bazaar, kind: Kind): string {
  const all = s.table.flatMap((t, i) => (t?.kind === kind && !t.mine ? [i] : []));
  const who = all.map((i) => spokenFor(s, i)).find((x) => x);
  return who ? ` It is kept for ${who.replace(/^The /, 'the ')}, and no habit gives it to anybody${who === 'whoever comes next' ? ' before that' : /^wh/.test(who) ? ' while you are about' : ' else, also while you are away'}.` : all.some((i) => justGot(s, s.table[i])) ? ' It has only just come to you, and no habit touches it for a minute.' : '';
}
/** The same in no more words than there is room for below it. */
function label(s: Bazaar, i: number): string {
  const who = s.table[i]?.mine ? undefined : spokenFor(s, i);
  if (!who) return s.table[i]?.mine ? 'yours' : '';
  const sitter = s.sitters.find((x) => x.name === who);
  return `for ${sitter ? (sitter.key.startsWith('jar') ? 'wet shoes' : who.replace(/’s eldest$/, '’s')) : who === 'what stands over the table' ? 'sign' : who === 'what was left here' && s.parcels.now ? (s.parcels.now.key === YOURS ? 'parcel' : s.parcels.now.key) : 'the next'}`;
}
/** The lying things that answer each want of somebody who sits, as far as they go round. */
function ticks(s: Bazaar, x: Sitter): boolean[] {
  const left = s.table.map((t) => t?.kind);
  // The particular first: a plain want can be met by more things.
  const order = x.wants.map((_, i) => i).sort((a, b) => Number(x.wants[b]! in GOODS) - Number(x.wants[a]! in GOODS));
  const met = x.wants.map(() => complete(s, x));
  for (const i of order) {
    const at = left.findIndex((k) => k && fits(s, k, x.wants[i]!));
    if (at < 0) continue;
    met[i] = true;
    left[at] = undefined;
  }
  return met;
}

/** Sets an attribute only when it changes, so that nothing is read out twice. */
function put(el: Element, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}

const MORE = ['nobody else has', 'one more has', 'two more have', 'three more have', 'four more have', 'five more have', 'six more have'];
const LEFT = ['none left', 'one left', 'two left', 'three left'];
type Chosen = { what: 'thing'; id: string } | { what: 'guest' | 'sitter'; id: number; not?: Kind; give?: Kind } | { what: 'room'; id: number; give: Kind } | { what: 'bend'; row: number[] } | { what: 'parcel' | 'alone' | 'cry' | 'turn' | 'known' | 'book' | 'over' | 'nap' | 'sale' | 'nail' | 'signs' | 'held' } | undefined;
/** What opens over the lower half of the page: there is much to read on it, or to choose from. Those who stand there stay in sight. */
const SHEETS = ['bend', 'nap', 'sale', 'cry', 'turn', 'book', 'signs', 'alone'];
/** The ways in which the page makes room, one after the other, until all that is said can be read: smaller, then closer, then in fewer words, and in the end without what is only aimed at. */
const TIGHT = ['crowded', 'packed', 'crammed', 'bare'];
/** What people bring who come that way for the first time, as far as any of it has been seen. */
const fromThere = (s: Bazaar, r: Road): Kind[] => [...new Set(CARRIED[r])].filter((k) => s.met.includes(k));
/** For how long nothing goes on after somebody or something has been pressed, in milliseconds. */
const READS = 25_000;
/** So many letters there are for what the morning begins with. */
const SENTENCE = 140;
/** How long a deal made by a rule is told, in milliseconds. */
const TOLD = 18_000;
const sayDeal = (d: Deal): string => `${capital(list(d.gave.map((k) => GOODS[k].say)))} to ${d.who}, for ${d.got.length > 0 ? list(d.got.map((k) => GOODS[k].say)) : 'nothing'}.`;

/** So many of those who stop here have to have gone home with nothing for it to be worth a word. */
const SOME = 8;
const missed = (s: Bazaar): number => Object.values(s.missed.by).reduce((a, b) => a + b, 0);
/** What becomes of the table with nobody there, and what that is good for: who has got nothing, and not which card would see to them once there is one. */
export function sayAlone(life: Life): string {
  const s = state(life);
  const n = missed(s);
  const most = (Object.entries(s.missed.by) as [Want, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => sayWant(w));
  if (isTended(life)) return `Your habits see to people while you are away, and not to all of them. The last time ${roughly(n)} went home with what they had come with, and said so on the way. A good many of those had wanted ${most.join(' or ')}.`;
  return `While you are away people stop here as they do now, one after the other, and nobody gives them anything. They go home with what they came with, and say so.${n > SOME && !s.missed.tended ? ` The last time that was ${roughly(n)} of them.` : ''} Some only come to a table that people speak well of. It would take a habit that is there when someone stands at the table, and gives them whatever they will take.`;
}

/** Who sits beside the table still, and what for. */
function sayStools({ lot, round, rivals }: Sale): string {
  const names = rivals.filter((r) => r.last > round).map((r) => r.name);
  return `Beside the table ${list(names)} ${names.length === 1 ? 'sits' : 'sit'} for ${LOTS[lot].say}, which goes to whoever gets up last.`;
}

/** What is said of it where nothing waits here any more. */
const OVER = 'The road has nothing left to ask of you, and people stop here all the same.';

export const bazaarView: View = {
  describe(life) {
    const s = state(life);
    return [
      sayLying(s),
      ...s.guests.map((g) => `${g.name} brings ${brings(g)} and wants ${sayWish(g)}${g.yours ? ', and will deal with nobody but you' : ''}.`),
      ...s.sitters.map((x) => `${x.name} sits and waits for ${list(x.wants.map(sayWant))}.`),
      s.nap && (s.nap.over === '' ? `${s.nap.name} sits at the end of the table, has not slept for ${s.nap.nights} nights and wants to be bored.` : `${s.nap.name} sleeps under the table and says: ${mumble(s)}`),
      atBend(s).length > 0 && `At the bend: ${list(atBend(s).map((d) => `${d.name} has ${GOODS[d.because as Kind].say} and would rather have ${sayRather(d)}`))}.`,
      s.parcels.now && `Beside the table is ${whatOf(s.parcels.now).say}, left there until it is fetched. It wants ${sayNeeds(s.parcels.now)}${wrong(s) ? '' : ', and has that'}.`,
      s.over && s.over.told !== 'gone' && (s.over.asks ? 'The table across the road has no card up.' : `Across the road stands another table. Its card says: ${sayCard(s.over.card)}. It has ${LEFT[s.over.left]}.`),
      s.sale && sayStools(s.sale),
      s.nail && `Over the table hangs ${LOTS[s.nail.lot].say}. ${LOTS[s.nail.lot].then}`,
      ...s.gifts.map((g) => `${g.who} is holding ${GOODS[g.kind].say} for you, until there is room for it.`),
      ...s.signs.up.map((x) => `Over the table it says: ${sayLine(x)}.`),
      s.signs.aim !== '' ? `Over the table it says ${s.signs.wet ? 'in wet paint' : 'in pencil'}: ${sayLine(s.signs.aim)}.` : s.signs.offer.length > 0 && 'Somebody with a pot of paint waits to hear what is to be true here.',
      s.caravan.length > 0 && `The caravan has left ${list(s.caravan.map((k) => GOODS[k].say))}, and you may keep one.`,
      s.waits !== '' && 'There is dust on the road.',
    ].filter(Boolean).join(' ');
  },
  now(life) {
    const s = state(life);
    const [first, ...more] = s.sitters;
    if (s.nap?.put && s.nap.over === '') return `${s.nap.name} is still awake, and you have said that you would see to that. It takes ${left(s.nap)} ennui.`;
    const lying = s.table.flatMap((t) => (t ? [GOODS[t.kind].say] : []));
    return first ? `${first.name} sits at the table${more.length > 0 ? `, not alone,` : ''} and is waiting for ${list(first.wants.map(sayWant))}.`
      : s.signs.aim !== '' ? `Over the table it says, ${s.signs.wet ? 'in wet paint' : 'in pencil'}: “${sayLine(s.signs.aim)}.”`
      : `Nobody sits at the table. On it: ${lying.length === 0 ? 'nothing' : list(lying.length > 3 ? [...lying.slice(0, 2), 'more'] : lying)}.`;
  },
  // Whoever looks for what they had got finds in the Chronicle where it went.
  kept: (life) => state(life).lost.map(({ at, by, d }, i) => { const name = nameBy(life, by, at); return { at, p: 'bazaar', kind: 'gone-away', d: { ...d, ...(name && { by: `“${name}”` }) }, way: ALWAYS_SO[i % ALWAYS_SO.length]! }; }),
  became(then, life, since) {
    const { nap, lost } = state(life);
    if (!nap || (nap.over === '' ? !nap.put : nap.at < since)) {
      const gone = bestOf(lost.filter((x) => x.at > then.now && isLarge(x.kind)));
      const name = gone && nameBy(life, gone.by, gone.at);
      const say = (by: string) => `${by} has given away ${GOODS[gone!.kind].say} that was yours, to ${gone!.who.replace(/^The /, 'the ')}${gone!.d.paid ? `, for ${gone!.d.paid}` : ''}.`;
      return gone && (name && say(`“${name}”`).length <= SENTENCE ? say(`“${name}”`) : say('A habit of yours'));
    }
    return nap.over === '' ? `${nap.name} is still awake. You have said that you will see to that, and it takes ${left(nap)} ennui by now.` : `${nap.name} has slept the whole night through, under the table, and is still talking.`;
  },
  nothing: [
    'Nothing changes hands.',
    'You have tapped on the table. It is a good table.',
    'Nobody on the road has noticed.',
  ],
  decides(life) {
    const s = state(life);
    const all = s.past.listens === undefined ? [] : themes(s);
    return all.length === 0 ? [] : [{
      want: 'story', deed: 'talk', say: 'Tell them a story', note: `about something on your table, until they take it for something else, for ${TALE} ennui`,
      lead: `A thing is what people have heard about it. Whoever wants something like that takes it from then on, and sooner or later somebody comes a long way for exactly that. They will tell it on, and not as it was.${s.fame ? ` One story at a time is believed, and now that is the one about ${GOODS[s.fame.kind].say}.` : ''}`,
      choices: all.map(({ kind, as }) => ({ args: { what: kind, as }, say: `Say that ${sayTheme(kind, as)}`, note: sayUse(s, kind, as) })),
    }];
  },
  over: OVER,
  left(life) {
    const { past, signs } = state(life);
    if (signs.wet) return 'There is wet paint over the table, and nobody has watched it dry.';
    if (signs.aim !== '') return `Over the table it says “${sayLine(signs.aim)}”, in pencil, and it is not so yet.`;
    if (signs.offer.length > 0) return 'Somebody with a pot of paint is waiting to hear what is to be true here.';
    if (isDone(life, 'bazaar')) return OVER;
    return past.jar3 !== undefined ? 'Somebody has left wet footprints, and nobody has asked where they go.' : past.jar1 !== undefined ? 'Somebody pays far too much for muddy water, and you do not know what for.' : 'Not everybody who means to sit down at this table has been here yet.';
  },

  mount(stage, host) {
    const far = h('div', { class: 'far', 'aria-hidden': 'true' });
    const over = h('div', { class: 'opposite', role: 'group', 'aria-label': 'The table across the road' });
    const seats = h('div', { class: 'seats' });
    const gifts = h('div', { class: 'gifts', role: 'group', 'aria-label': 'What the caravan left: one of these is yours' });
    const queue = h('div', { class: 'queue' });
    const cloth = h('div', { class: 'cloth' });
    const below = h('div', { class: 'below' });
    const asleep = h('button', { class: 'asleep', hidden: true, onclick: () => choose({ what: 'nap' }) });
    const signs = h('div', { class: 'signs', role: 'group', 'aria-label': 'Over the table' });
    const holds = h('button', { class: 'holds', hidden: true, onclick: () => choose({ what: 'held' }) });
    /** What somebody has been told to go on holding: that takes no more room than it has to. */
    let holding = '';
    const under = h('div', { class: 'under-it' }, below, asleep);
    const stools = h('button', { class: 'stools', 'data-want': 'stool', hidden: true, onclick: () => choose({ what: 'sale' }) });
    const say = h('div', { class: 'say' });
    const deals = h('div', { class: 'deals', role: 'log', 'aria-label': 'What your rules traded' });
    const book = h('div', { class: 'known-all', hidden: true, 'data-still': true });
    stage.append(far, signs, over, gifts, seats, queue, holds, cloth, under, stools, deals, say, book);
    let how: 'want' | 'bring' = 'bring';
    // Whoever comes about something over the table has that before them.
    let chosen: Chosen = host.about === 'nail' || host.about === 'signs' ? { what: host.about } : undefined;
    let last: Life | undefined;
    let dragged = false;

    const now = () => state(host.life());
    let dealt = now().deals.at(-1)?.no ?? 0;
    const choose = (next: Chosen) => {
      chosen = next && chosen && JSON.stringify(next) === JSON.stringify(chosen) ? undefined : next;
      update(host.life());
    };
    const act = (key: string, args: Record<string, string> = {}) => {
      chosen = undefined;
      host.deed(key, args);
      update(host.life());
    };
    const suits = (s: Bazaar, kind: string, g: Guest) => takes(s, g, kind as Kind);
    const give = (kind: string, id: number, other?: Kind) => act('swap', { give: kind, who: `g${id}${other ? ` ${other}` : ''}` });
    /** Whoever puts down more than there is room for is asked about it first, and whoever parts with one of two things has to hear which. */
    const offer = (kind: Kind, g: Guest) => { const as = pays(g, kind); if (as.other || spills(now(), as)) choose({ what: 'guest', id: g.id, give: kind }); else give(kind, g.id); };
    const onThing = (kind: Kind) => {
      if (chosen?.what === 'held') return act('drop', { what: kind });
      if (chosen?.what === 'room') {
        const { id, give: what } = chosen;
        if (kind === what && now().table.filter((t) => t?.kind === kind).length < 2) return host.hinder(`${capital(GOODS[kind].say)} is what they are to have for it. Press something else.`);
        host.deed('drop', { what: kind });
        // Something else can have been waiting for that place, and then they are asked once more.
        const to = now().guests.find((x) => x.id === id);
        chosen = undefined;
        return to ? offer(what, to) : update(host.life());
      }
      const g = chosen?.what === 'guest' ? now().guests.find((x) => x.id === (chosen as { id: number }).id) : undefined;
      if (g && suits(now(), kind, g)) offer(kind, g);
      // Whoever holds it out to somebody is told what they say to it, and then has it in their hand.
      else if (g && (chosen as { not?: Kind }).not !== kind) choose({ what: 'guest', id: g.id, not: kind });
      else choose({ what: 'thing', id: kind });
    };
    const onGuest = (g: Guest) => {
      if (chosen?.what === 'thing' && suits(now(), chosen.id, g)) offer(chosen.id as Kind, g);
      else choose({ what: 'guest', id: g.id, ...(chosen?.what === 'thing' && { not: chosen.id as Kind }) });
    };
    /** Whoever sits is given all of it at once, and what is in the hand is a part of that or it is not. */
    const onSitter = (x: Sitter) => {
      if (chosen?.what !== 'thing') return choose({ what: 'sitter', id: x.id });
      const kind = chosen.id as Kind;
      if (handsOver(now(), x, kind)?.includes(kind)) act('hand', { who: `s${x.id} ${kind}` });
      else choose({ what: 'sitter', id: x.id, not: kind });
    };
    const onBelow = () => {
      if (chosen?.what === 'thing') act('stow', { what: chosen.id });
      else if (now().under && now().table.includes(null)) act('stow', { what: '@up' });
      else host.hinder(now().under ? `There is no room on the table for ${GOODS[now().under!.kind].say}. Press something that lies there first, and the two change places.` : 'There is nothing under the table. Press something on the table first, and it can go there.');
    };
    const drop = (e: KeyboardEvent) => { if (e.key === 'Escape' && chosen) choose(undefined); };
    stage.addEventListener('keydown', drop);

    /** A thing can also be carried to where it should go. */
    function carry(e: PointerEvent, el: HTMLElement, kind: Kind) {
      const [x, y] = [e.clientX, e.clientY];
      const pic = el.querySelector<SVGElement>('svg')!;
      const move = (m: PointerEvent) => {
        if (!dragged && Math.hypot(m.clientX - x, m.clientY - y) < 9) return;
        if (!dragged) {
          dragged = true;
          chosen = { what: 'thing', id: kind };
          update(host.life());
        }
        pic.style.translate = `${m.clientX - x}px ${m.clientY - y}px`;
      };
      const stop = (m: PointerEvent) => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', stop);
        removeEventListener('pointercancel', stop);
        pic.style.translate = '';
        if (!dragged) return;
        // The click that ends a drag is none.
        setTimeout(() => { dragged = false; });
        const under = m.type === 'pointerup' ? document.elementsFromPoint(m.clientX, m.clientY) : [];
        const at = under.map((u) => u.closest<HTMLElement>('.guest, .sitter, .below, .opposite')).find((u) => u);
        const g = now().guests.find((q) => at?.dataset.id === String(q.id));
        const x = now().sitters.find((q) => at?.dataset.sits === String(q.id));
        if (g && suits(now(), kind, g)) offer(kind, g);
        else if (g) onGuest(g);
        else if (x) onSitter(x);
        else if (at === over && now().over?.asks === false) act('across', { what: kind });
        else if (at?.classList.contains('below') && now().past.home !== undefined) onBelow();
        else choose(undefined);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', stop);
      addEventListener('pointercancel', stop);
    }

    /** Shows what a rule gave to whom: the thing goes over to them, and a line says what for. */
    function show(d: Deal, from: DOMRect | undefined, to: DOMRect | undefined) {
      const line = h('p', {}, sayDeal(d));
      deals.append(line);
      while (deals.childElementCount > 3) deals.firstElementChild!.remove();
      setTimeout(() => line.remove(), TOLD);
      if (!from || !to || reduced()) return;
      const box = stage.getBoundingClientRect();
      const ghost = html(h('div', { class: 'fly', 'aria-hidden': 'true' }), icon(d.gave[0]!));
      ghost.style.left = `${from.left - box.left + from.width / 2 - 27}px`;
      ghost.style.top = `${from.top - box.top}px`;
      stage.append(ghost);
      ghost.animate([{ transform: 'none' }, { transform: `translate(${to.left - from.left + (to.width - from.width) / 2}px, ${to.top - from.top + to.height / 3}px)`, opacity: 0.2 }], { duration: 700, easing: 'ease-in' })
        .finished.then(() => ghost.remove(), () => ghost.remove());
    }

    // Elements stay while what they show stays, so that focus and motion do.
    const kept = new Map<string, HTMLElement>();
    function keep(key: string, make: () => HTMLElement): HTMLElement {
      const old = kept.get(key);
      if (old) return old;
      const made = make();
      kept.set(key, made);
      return made;
    }
    function fill(box: HTMLElement, all: HTMLElement[]) {
      // Those who go are taken away first: moving those who stay would start their motion again.
      for (const el of [...box.children]) if (!all.includes(el as HTMLElement)) el.remove();
      all.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null); });
    }
    const html = <T extends HTMLElement>(el: T, inner: string): T => { el.innerHTML = inner; return el; };
    const mark = (el: HTMLElement, name: string, on: boolean) => el.classList.toggle(name, on);

    function guest(s: Bazaar, g: Guest): HTMLElement {
      const el = keep(`g${g.id}-${g.name}`, () => {
        const b = h('button', { class: 'guest', 'data-id': g.id, onclick: () => { const q = now().guests.find((x) => x.id === g.id); if (q) onGuest(q); } });
        b.append(h('span', { class: 'want' }, sayWish(g)), html(h('span', { class: 'who' }), person(g.id, g.road)),
          html(h('span', { class: `has${g.other ? ' either' : ''}` }), g.yours === 'cloth' ? draped() : (g.has ? icon(g.has) : '') + (g.other ? '<i>or</i>' : '') + (g.more || g.other ? icon((g.more || g.other) as Kind) : '')), h('span', { class: 'name' }, g.name));
        if (g.because) mark(b, 'again', true);
        if (!g.yours && (g.want in GOODS || g.want === 'any')) mark(b, 'only', true);
        return b;
      });
      const open = chosen?.what === 'thing' && suits(s, chosen.id, g);
      mark(el, 'open', open);
      mark(el, 'chosen', chosen?.what === 'guest' && chosen.id === g.id);
      mark(el, 'yours', !!g.yours);
      const going = g.till - s.n <= 4;
      mark(el, 'going', going);
      const over = spills(s, g);
      mark(el, 'spills', over !== undefined);
      put(el, 'aria-label', `${g.name}, from ${ROAD_SAY[g.road]}, brings ${brings(g)}, wants ${sayWish(g)}${g.yours ? ', and will deal with nobody but you' : ''}${over ? `. There is no room for ${over === g.has ? 'both of them' : GOODS[over].say}` : ''}${open ? ', and would take this' : ''}${going ? ', about to go' : ''}`);
      put(el, 'aria-pressed', String(chosen?.what === 'guest' && chosen.id === g.id));
      return el;
    }

    function sitter(s: Bazaar, x: Sitter): HTMLElement {
      const el = keep(`s${x.id}-${x.name}`, () => {
        const b = h('button', { class: 'sitter', 'data-sits': x.id, onclick: () => { const q = now().sitters.find((y) => y.id === x.id); if (q) onSitter(q); } });
        b.append(html(h('span', { class: 'who' }), person(x.id, x.road, true)),
          h('span', { class: 'list' }, h('b', {}, x.name), ...x.wants.map((w) => h('span', {}, short(w)))));
        if (x.key.startsWith('jar')) mark(b, 'wet', true);
        return b;
      });
      const met = ticks(s, x);
      el.querySelectorAll('.list > span').forEach((li, i) => li.classList.toggle('met', met[i]!));
      const all = complete(s, x);
      mark(el, 'ready', all);
      const going = x.till > 0 && x.till - s.n <= 8;
      mark(el, 'going', going);
      mark(el, 'chosen', chosen?.what === 'sitter' && chosen.id === x.id);
      put(el, 'aria-label', `${x.name} waits for ${x.wants.map((w, i) => `${sayWant(w)}${met[i] ? ', which you have' : ''}`).join('; ')}${going ? ', and will not wait much longer' : ''}`);
      return el;
    }

    /** Whoever cannot sleep has nothing on their list. */
    function sleepless(nap: Nap): HTMLElement {
      const el = keep(`n${nap.id}`, () => {
        const b = h('button', { class: 'sitter nap', 'data-want': 'nap', onclick: () => choose({ what: 'nap' }) });
        b.append(html(h('span', { class: 'who' }), person(nap.id, nap.road, true)), h('span', { class: 'list' }, h('b', {}, nap.name), h('span', {}, 'nothing'), h('span', { class: 'nights' })));
        return b;
      });
      const nights = el.querySelector('.nights')!;
      const text = `awake for ${nap.nights} nights`;
      if (nights.textContent !== text) nights.textContent = text;
      mark(el, 'ready', nap.told.length > 0 || (nap.put && enough(nap, host.life().ennui)));
      mark(el, 'chosen', chosen?.what === 'nap');
      put(el, 'aria-label', `${nap.name} wants nothing, and has been ${text}`);
      return el;
    }
    /** What was left here has a label, and as many dots as it takes. */
    function bundle(s: Bazaar, it: Parcel): HTMLElement {
      const el = keep(`p${it.key}-${it.from}`, () => {
        const b = h('button', { class: 'sitter parcel', onclick: () => choose({ what: 'parcel' }) });
        b.append(html(h('span', { class: 'who' }), parcel(it.key)), h('span', { class: 'list' }, h('b', {}, whatOf(it).say.replace(/^an? |,.*/g, '')), ...needsOf(it).map((need) => { const [how, q] = need.split('-') as [string, Quality]; return h('span', { class: 'needs' }, how === 'with' ? short(q) : q === 'holds' ? 'nothing that holds things' : `no${q === 'food' ? '' : 'thing'} ${short(q)}`); }), h('span', { class: 'marks' }, ...Array.from({ length: DOTS }, () => h('i')))));
        return b;
      });
      const [bad, n] = [wrong(s), dots(it)];
      el.querySelectorAll('.marks i').forEach((x, i) => x.classList.toggle('got', i < n));
      el.querySelectorAll('.needs').forEach((x, i) => x.classList.toggle('met', !lacks(s, needsOf(it)[i]!)));
      mark(el, 'uneasy', !!bad);
      mark(el, 'chosen', chosen?.what === 'parcel');
      put(el, 'aria-label', `${capital(whatOf(it).say)}, left here until it is fetched. It wants ${sayNeeds(it)}${bad ? '' : ', and has that'}`);
      return el;
    }
    function keeping(s: Bazaar, it: Parcel): (Node | string)[] {
      const [bad, n, off] = [wrong(s), fetched(s.parcels), disturbs(s)];
      return [h('p', {}, h('b', {}, `${capital(whatOf(it).say)}. `), `${it.from} has left it here${it.key === YOURS ? '' : ' until it is fetched'}, and it is not to be swapped. It wants ${sayNeeds(it)}. `, bad ? `Now it is ${sayWrong(bad)}. ${whatOf(it).misses}` : it.key === YOURS ? 'It has that. It will not be long now.' : 'It has that, and somebody is on the way for it.', off.length > 0 ? ` In the way of it: ${list(off.map((k) => GOODS[k].say))}.` : '', n > 0 ? ` ${n === 1 ? 'One thing has' : `${capital(NUMBER[n] ?? 'a great many')} things have`} been fetched from here so far.` : ''),
        chip('Back to the table', false, () => choose(undefined))];
    }

    /** What there is to do about whoever cannot sleep, and about whoever does. */
    function napping(nap: Nap, ennui: number): (Node | string)[] {
      const eyes = h('div', { class: `eyes at${nap.over === '' ? nap.told.length : TOPICS.length}`, 'aria-hidden': 'true' }, h('i'), h('i'));
      const away = chip('Put it off', false, () => choose(undefined));
      if (nap.over !== '') return [eyes, h('p', {}, `${nap.name} sleeps under the table and goes on about ${nap.over === 'stopped' ? 'who comes next' : 'what the next one to sit down will come for'}, since that is what they heard last: “${mumble(now())}” Whoever wakes them has somebody there who has not slept for forty nights.`),
        h('div', { class: 'chips' }, chip(`Wake ${nap.name}`, false, () => act('rouse', { who: `n${nap.id}` })), chip('Let them lie', false, () => choose(undefined)))];
      const [ready, last] = [enough(nap, ennui), nap.told.length === TOPICS.length - 1];
      const ways = TOPICS[nap.told.length]!.map(({ key, say }) => h('button', { class: 'chip on', disabled: !ready, onclick: () => { host.deed('bore', { what: key }); update(host.life()); } }, say));
      if (nap.told.length > 0) return [eyes, h('p', {}, heard(nap), last ? ' Whatever they hear last they will go on about in their sleep: who comes next, or what the next one to sit down will come for.' : ''), h('div', { class: 'chips' }, ...ways, away)];
      return [eyes, h('p', {}, h('b', {}, `${nap.name} `), `has not slept for ${nap.nights} nights. They want nothing that lies here. They want to be bored, by somebody who knows how. It takes as much ennui as there have been nights, and there will be more of them, up to ${MOST_NIGHTS}. Then they sleep under the table for good, and talk in their sleep about who is on the road.`),
        h('p', { class: 'dim' }, nap.put ? 'You have said that you will see to it, and no habit spends what is put by for it.' : 'Nothing comes of saying nothing.'),
        h('div', { class: 'chips' }, ...(ready ? ways : [h('button', { class: 'chip', disabled: true }, `You are not bored enough (${nap.nights} ennui)`), ...(nap.put ? [] : [chip('Say that you will', false, () => { host.deed('doze', { who: `n${nap.id}` }); update(host.life()); })])]),
          ...(nap.put ? [chip('Some other night', false, () => { host.deed('late', { who: `n${nap.id}` }); update(host.life()); })] : []), away)];
    }

    function thing(s: Bazaar, i: number): HTMLElement {
      const t = s.table[i];
      if (!t) return keep(`empty${i}`, () => h('span', { class: 'thing none' }));
      const el = keep(`t${i}-${t.kind}-${t.since}`, () => {
        const b = h('button', { class: `thing ${t.kind}`, onclick: () => { if (!dragged) onThing(t.kind); } });
        b.innerHTML = icon(t.kind);
        b.append(h('span', {}, GOODS[t.kind].say.replace(/^(an?|the) /, '').replace('jar of muddy water', 'mud').replace('what was a fish', 'was a fish')));
        b.addEventListener('pointerdown', (e) => { if (e.button === 0) carry(e, b, t.kind); });
        return b;
      });
      const g = chosen?.what === 'guest' ? s.guests.find((x) => x.id === (chosen as { id: number }).id) : undefined;
      const me = chosen?.what === 'thing' && chosen.id === t.kind;
      mark(el, 'open', (!!g && suits(s, t.kind, g)) || chosen?.what === 'held' || (chosen?.what === 'room' && (chosen.give !== t.kind || s.table.filter((x) => x?.kind === t.kind).length > 1)));
      mark(el, 'chosen', me);
      mark(el, 'dud', t.kind === s.dud);
      const kept = label(s, i);
      mark(el, 'mine', kept !== '');
      if (kept !== '') put(el, 'data-for', kept);
      mark(el, 'instead', !chosen && isOpen(s) && s.snatch!.paid.includes(t.kind));
      put(el, 'aria-pressed', String(me));
      put(el, 'aria-label', `${capital(GOODS[t.kind].say)}. ${t.mine ? 'Your habits keep off it. ' : kept !== '' ? `Kept ${kept}. ` : ''}${about(s, t.kind)}${g && suits(s, t.kind, g) ? ` ${g.name} would take it.` : ''}`);
      return el;
    }

    /** For how long the nail will hold, as far as one can tell. */
    const hangs = (s: Bazaar) => { const left = s.nail!.till - s.voice.company; return left > 1500 ? 'The nail looks as if it would hold for a good while.' : left > 480 ? 'The nail has begun to bend.' : 'The nail will not hold for much longer.'; };
    /** Those who sit beside the table, and what the next round would take. */
    function sitting(s: Bazaar, sale: Sale, ennui: number): (Node | string)[] {
      const n = costs(sale);
      const row = h('div', { class: 'rivals' }, ...sale.rivals.map((r) => {
        const up = r.last <= sale.round;
        const el = html(h('div', { class: `rival${up ? ' up' : ''}` }), person(r.id, r.road, true));
        el.append(h('span', {}, h('b', {}, `${r.name} `), up ? 'has got up, and has gone.' : sayRival(sale, r)));
        return el;
      }));
      const lies = html(h('span', { class: 'lot' }), lot(sale.lot));
      return [
        h('div', { class: 'ware' }, lies, h('p', {}, h('b', {}, `${capital(LOTS[sale.lot].say)}. `), LOTS[sale.lot].then)), row,
        h('p', { class: 'dim' }, sale.round === 0 ? s.nail ? `It goes to whoever gets up last. What has been sat through is gone, whoever that is. If it is you, ${LOTS[s.nail.lot].say} comes off the nail.` : 'It goes to whoever gets up last. What has been sat through is gone, whoever that is.' : `${sayYou(s, sale)} That was ${sale.paid} ennui so far.`),
        h('div', { class: 'chips' },
          h('button', { class: 'chip on', 'aria-disabled': String(ennui < n), onclick: () => { if (ennui < n) return host.hinder(`To go on sitting there takes ${n} ennui, and there is less than that.`); host.deed('stay', { long: 'round' }); if (!now().sale) chosen = undefined; update(host.life()); } }, ennui < n ? `You are not bored enough (${n} ennui)` : `${sale.round === 0 ? 'Sit down' : 'Sit on'} (${n} ennui)`),
          sale.round === 0 ? chip('Leave it to them', false, () => choose(undefined)) : chip('Get up', false, () => act('stay', { long: 'up' }))),
      ];
    }

    /** How far what stands there in pencil has got: a dot for each, or what one thing becomes on the way to another, as far as that is known. */
    function marks(s: Bazaar): HTMLElement {
      const { aim } = s.signs;
      const n = gotTo(s);
      if (sortOf(aim) !== 'becomes') return h('span', { class: 'marks', 'aria-label': `${n} of ${many(aim, s.signs)}` }, ...Array.from({ length: many(aim, s.signs) }, (_, i) => h('i', { class: i < n ? 'got' : '' })));
      const [path, seen] = [pathOf(aim), steps(s)];
      const el = h('span', { class: 'marks path', 'aria-label': `${n} of ${seen.length} steps` });
      el.innerHTML = path.map((k, i) => `${i > 0 ? `<b class="${seen[i - 1] ? 'got' : ''}">→</b>` : ''}${i === 0 || i === path.length - 1 || s.known.includes(path[i - 1]!) ? icon(k) : '<em>?</em>'}`).join('');
      return el;
    }
    /** What is to be true here, and what is already. */
    function signing(s: Bazaar, ennui: number): (Node | string)[] {
      const { aim, wet, offer, up } = s.signs;
      const away = chip('Back to the table', false, () => choose(undefined));
      const already = up.length > 0 ? h('p', { class: 'dim' }, aim === '' && offer.length === 0 ? '' : 'Already so: ', ...up.map((x) => h('span', {}, h('b', {}, `${sayLine(x)}. `), `${capital(sayThen(x))}. `))) : '';
      if (aim === '') return offer.length === 0 ? [h('div', { class: 'top' }, already, away)] : [h('div', { class: 'top' }, h('p', {}, 'The painter only paints what is true. Which of these is it to be?'), away),
        h('div', { class: 'lines' }, ...offer.map((x) => h('button', { class: 'chip sentence', onclick: () => act('aim', { line: x }) }, h('b', {}, `${sayLine(x)}.`), h('span', {}, sayTask(x, s.signs)), h('span', { class: 'dim' }, `From then on ${sayThen(x)}.`)))),
        already];
      const n = drying(s.signs);
      if (wet) return [h('p', {}, h('b', {}, `${sayLine(aim)}. `), `It is so, and the paint is wet. Somebody has to watch it until it is dry. From then on ${sayThen(aim)}, whatever happens.${up.length >= ROOM ? ' There is no room for a fourth sign. It has to go over one of these.' : ''}`),
        h('div', { class: 'chips' }, ...(ennui < n ? [h('button', { class: 'chip', disabled: true }, `You are not bored enough (${n} ennui)`)] : up.length < ROOM ? [chip(`Watch it dry (${n} ennui)`, true, () => act('dry', { over: AWAY }))] : up.map((x) => chip(`Over “${sayLine(x)}” (${n} ennui)`, false, () => act('dry', { over: x })))), away)];
      const bad = spoils(s);
      return [h('p', {}, h('b', {}, `${sayLine(aim)}. `), sayTask(aim, s.signs), bad.length > 0 ? ` In the way of it: ${list(bad.map((k) => GOODS[k].say))}.` : ''), marks(s), h('p', { class: 'dim' }, `It is in pencil. Once it is painted, ${sayThen(aim)}.`), already,
        h('div', { class: 'chips' }, chip('Something else instead', false, () => { host.deed('rub', { line: aim }); update(host.life()); }), away)];
    }

    /** Those who have stopped at the bend, and the round that is being put together: each has pressed the next after them, who has what they would rather have. */
    function stopped(s: Bazaar, row: number[]): (Node | string)[] {
      const people = atBend(s);
      const on = row.flatMap((id) => people.find((d) => d.id === id) ?? []);
      const [first, last] = [on[0], on.at(-1)];
      const goes = goesRound(s, on);
      const next = (d: Stopped) => !!last && !on.includes(d) && wouldSuit(s, last, d);
      const press = (d: Stopped) => {
        const at = row.indexOf(d.id);
        if (at < 0 && last && !next(d)) return host.hinder(`${last.name} would rather have ${sayRather(last)}, and ${d.name} has ${GOODS[d.because as Kind].say}.`);
        // Whoever is pressed again is the last of them, and the first one by themselves is let go.
        chosen = { what: 'bend', row: at < 0 ? [...row, d.id] : row.slice(0, at === 0 && row.length === 1 ? 0 : at + 1) };
        update(host.life());
      };
      const cells = people.map((d) => {
        const at = on.indexOf(d);
        const el = h('button', { class: `stopped${at >= 0 ? ' in' : next(d) ? ' next' : last ? ' not' : ''}`, 'aria-pressed': String(at >= 0), 'aria-label': `${at >= 0 ? `${at + 1}: ` : ''}${d.name} has ${GOODS[d.because as Kind].say}, and would rather have ${sayRather(d)}${next(d) ? `. ${last!.name} would take that` : ''}`, onclick: () => press(d) });
        el.append(h('span', { class: 'want' }, short(rather(d))), html(h('span', { class: 'pair' }), person(d.id, d.road) + icon(d.because as Kind)), h('span', { class: 'name' }, d.name), ...(at >= 0 ? [h('b', {}, String(at + 1))] : []));
        return el;
      });
      const sits = wanting(s)?.sitter.name.replace(/^The /, 'the ');
      const text = !first || !last ? isAnyRound(s) ? ['They have looked at what they got here, and each would rather have something else. Press whoever has what you would like: ', h('b', {}, 'it will be left over.')] : ['Each of them would rather have something else than what they got here, and as they stand there nothing goes round. Whoever is served by your habits stops here as well.']
        : [h('b', {}, last.name), ` would rather have ${sayRather(last)}. ${goes ? `${first === last ? 'They have' : `${first.name} has`} that, and so it goes round.${on.length < LARGE - 1 ? '' : on.length < LARGE ? ` One more, and there would be somebody among them who has something ${sits ? `that ${sits} is waiting for` : 'good as well'}.` : ''}` : people.some(next) ? 'Who has that?' : 'Nobody else here has that.'}`];
      return [h('p', {}, ...text), h('div', { class: 'at-bend', role: 'group', 'aria-label': 'At the bend' }, ...cells),
        h('div', { class: 'chips' }, ...(goes ? [chip(`Let it go round: ${GOODS[first!.because as Kind].say} for you${on.length < LARGE ? '' : `, and something ${sits ? `for ${sits}` : 'good'}`}`, true, () => { act('round', { who: on.map((d) => `d${d.id}`).join(' ') }); if (now().gifts.length > 0) choose({ what: 'held' }); })] : []),
          ...(first ? [chip('Begin again', false, () => { chosen = { what: 'bend', row: [] }; update(host.life()); })] : s.known.length > 1 ? [chip('What people come back with', false, () => choose({ what: 'known' }))] : []), chip('Back to the table', false, () => choose(undefined)))];
    }

    const saysTaken = (s: Bazaar) => { const life = host.life(); return sayTaken(s, nameBy(life, s.snatch!.by, s.snatch!.when ?? life.now), goneAsWell(s)); };
    /** A habit has given away what a hand had been after: whose it was to be, and what there is to be done about it. */
    function taken(s: Bazaar): (Node | string)[] {
      const { kind } = s.snatch!;
      const [gone, how, then] = saysTaken(s);
      // Somebody else may have done something to another one of these since.
      const by = host.habits(kind, GOODS[kind].say);
      const isIt = by?.textContent?.includes(how.replace(/^.*? has given (it|them) to (.*?)(, for .*|, while .*)?\.$/, 'gave it to $2'));
      return [h('p', { role: 'status' }, h('b', {}, `${gone} `), ...(isIt ? [by!, ` ${then}`] : [`${how} ${then} `, by ?? ''])),
        h('div', { class: 'ways' }, ...(canReturn(s) ? [chip('Have it back', true, () => act('recall', { what: kind }))] : []), chip('Keep the next one', false, () => act('keepnext', { what: kind })), chip('Let them', false, () => act('letgo', { what: kind })))];
    }

    const chip = (text: string, on: boolean, go: () => void, off = false) => h('button', { class: `chip${on ? ' on' : ''}`, 'aria-pressed': String(on), disabled: off, onclick: go }, text);

    /** With a shorter way to say it, for where there is no room for all of it. */
    const either = (el: HTMLButtonElement, less: string) => { el.setAttribute('aria-label', el.textContent!); el.replaceChildren(h('span', { class: 'full' }, el.textContent!), h('span', { class: 'brief' }, less)); return el; };
    const alone = (life: Life) => [h('p', {}, sayAlone(life)), chip('Back to the table', false, () => choose(undefined))];
    function saying(s: Bazaar): (Node | string)[] {
      const c = chosen;
      if (c?.what === 'thing') return [h('p', {}, h('b', {}, `${capital(GOODS[c.id as Kind].say)}. `), about(s, c.id as Kind), stays(s, c.id as Kind), ' ', host.habits(c.id as Kind, GOODS[c.id as Kind].say) ?? ''),
        // Whoever only wants it out of their hand finds that first.
        h('div', { class: 'ways' }, chip('Put it back', false, () => choose(undefined)), ...(s.past.hold !== undefined ? [s.table.some((t) => t?.kind === c.id && t.mine) ? chip('Let your habits have it', false, () => act('loose', { what: c.id })) : chip('Keep it from your habits', false, () => act('hold', { what: c.id }))] : []), ...(s.past.drop !== undefined ? [chip('Leave it on the road', false, () => act('drop', { what: c.id }))] : []))];
      if (c?.what === 'guest') {
        const it = s.guests.find((x) => x.id === c.id)!;
        const g = c.give ? pays(it, c.give) : it;
        const over = spills(s, g);
        const room = over ? over === g.has ? ' There is room for one of them, and the other would fall off the end of the table.' : ` There is room for ${GOODS[g.has as Kind].say}, and none for ${GOODS[over].say}: that would fall off the end of the table.` : '';
        if (c.give && over) return [h('p', {}, h('b', {}, `${g.name} `), `puts down two things for ${GOODS[c.give].say}.${room}`), h('div', { class: 'ways' }, chip('Make room first', false, () => choose({ what: 'room', id: g.id, give: c.give! })), chip('Give it all the same', true, () => give(c.give!, g.id)))];
        if (c.give && g.other) return [h('p', {}, h('b', {}, `${g.name} `), `takes ${GOODS[c.give].say}, and parts with one of the two for it. Which is it to be?`), h('div', { class: 'ways' }, ...[g.has as Kind, g.other].map((k) => chip(capital(GOODS[k].say), true, () => give(c.give!, g.id, k === g.other ? k : undefined))), chip('Neither', false, () => choose(undefined)))];
        const would = c.not ? [...new Set(s.table.flatMap((t) => (t && suits(s, t.kind, g) ? [GOODS[t.kind].say] : [])))] : [];
        const from = c.not ? ` They look at ${GOODS[c.not].say} and shake their head.${c.not === s.dud ? ` Nobody takes ${GOODS[c.not].many} just now: they have gone out of fashion.` : ''}${would.length > 0 ? ` They would take ${list(would)}.` : ''}`
          : g.yours === 'cloth' ? ` ${clue(g)} What it is they only say once it is yours.` : g.yours === 'either' ? ' Which of them it is to be is for you to say, and what you give for it.' : g.yours === 'letter' ? terms(g)
          : g.yours ? ` Anything on the table will do for that. What comes of it is another matter. If it is that, they leave something ${wanting(s) ? `that ${wanting(s)!.sitter.name.replace(/^The /, 'the ')} is waiting for` : 'good'}.${s.table.every((t) => t && GOODS[t.kind].then) && s.voice.told['sought-yes'] ? ' With the table as full as it is, they would have to hold what they bring you for it.' : ''}` : g.because && (g.hand || g.turns) ? ` ${g.hand ? 'You' : 'One of your habits'} gave them ${GOODS[g.because].say} before.` : '';
        return [h('p', {}, h('b', {}, `${g.name}, `), `from ${ROAD_SAY[g.road]}, brings ${brings(g)} and wants ${sayWish(g)}${g.want in GOODS && !g.letter ? ' and nothing else' : ''}.${from}${room}`),
          (s.past.waved !== undefined || s.guests.length === 3) && chip('Wave them on', false, () => act('wave', { who: `g${g.id}` }))].filter((x) => x !== false);
      }
      if (c?.what === 'sitter') {
        const x = s.sitters.find((q) => q.id === c.id)!;
        const [gives, not] = [handsOver(s, x, c.not), c.not];
        const all = gives && h('button', { class: 'chip on', onclick: () => act('hand', { who: `s${x.id}${not ? ` ${not}` : ''}` }) }, `Give them ${gives.length > 2 ? 'all of it' : list(gives.map((k) => GOODS[k].say))}`);
        // Somebody holds something out to them, and wants to know why they do not take it.
        if (not) {
          const [fit, met] = [x.wants.some((w) => fits(s, not, w)), ticks(s, x)];
          return [h('p', {}, h('b', {}, `${x.name} `), gives ? `${gives.includes(not) ? `nods at ${GOODS[not].say}. By now that would be` : `has no use for ${GOODS[not].say}, and need not have any. There is`} all that they have come for.`
            : fit ? `nods at ${GOODS[not].say}, and leaves it lying there. They take all of it at once, or nothing, and there is still ${list(x.wants.filter((_, i) => !met[i]).map(sayWant))} to come.`
            : `looks at ${GOODS[not].say} and shakes their head.${not === s.dud ? ' Nobody wants that this season.' : ''} They have come for ${list(x.wants.map(sayWant))}.`), all ?? ''];
        }
        const hidden = s.under && x.wants.some((w, i) => !ticks(s, x)[i] && fits(s, s.under!.kind, w));
        const [first, again] = [`sits-${x.key}`, `sits-${x.key}-again`];
        const { kind, way, d } = x.said ?? { kind: (s.told[first] ?? 0) > 1 && again in tales ? again : first, way: 0, d: {} };
        return [h('p', {}, tales[kind]!.say[way]!({ ...d, who: x.name }), hidden ? ' They cannot see what is under the table.' : '', complete(s, x) && errand(x.key).pays.length > s.table.filter((t) => !t).length + x.wants.length ? ' They will put down more for it than there is room for, and hold what is left over until there is.' : ''),
          all ?? ''];
      }
      if (c?.what === 'held' && s.gifts[0]) return [h('p', {}, h('b', {}, `${s.gifts[0].who} `), `is holding ${GOODS[s.gifts[0].kind].say} for you, and waits until there is a place for it. Press what is to go instead: that is left on the road, and somebody will bring it back in the end.`), chip('Let them hold it', false, () => { holding = holds.dataset.is ?? ''; holds.dataset.is = ''; choose(undefined); })];
      if (c?.what === 'room') return [h('p', {}, h('b', {}, 'Press what is to go. '), 'It is left on the road, and somebody will bring it back in the end. Then they put down both of theirs.'), chip('Leave it as it is', false, () => choose(undefined))];
      if (c?.what === 'bend') return stopped(s, c.row);
      if (c?.what === 'signs') return signing(s, host.life().ennui);
      if (c?.what === 'sale' && s.sale) return sitting(s, s.sale, host.life().ennui);
      if (c?.what === 'nail' && s.nail) return [h('p', {}, h('b', {}, `${capital(LOTS[s.nail.lot].say)}. `), `${LOTS[s.nail.lot].then} ${hangs(s)}`), h('div', { class: 'ways' }, chip('Take it down for good', false, () => act('unhang', { lot: s.nail!.lot })), chip('Leave it there', false, () => choose(undefined)))];
      if (c?.what === 'parcel' && s.parcels.now) return keeping(s, s.parcels.now);
      if (c?.what === 'alone') return alone(host.life());
      if (c?.what === 'nap' && s.nap) return napping(s.nap, host.life().ennui);
      if (c?.what === 'over' && s.over) return [h('p', {}, h('b', {}, 'Across the road. '), `The card says: ${sayCard(s.over.card)}. They have ${LEFT[s.over.left]}.${choice(s).length > 0 ? ' Another card begins with none.' : ''} `, host.habits('card', 'the card across the road') ?? ''),
        ...(choice(s).length > 0 ? [h('div', { class: 'chips' }, ...choice(s).map((x) => chip(capital(sayCard(x)), false, () => act('pin', { card: cardKey(x) }))), chip('Leave it up', false, () => choose(undefined)))] : [])];
      if (c?.what === 'cry') {
        const same = (q: Quality) => s.cries > 0 && s.cry === q && s.how === how;
        return [h('p', {}, how === 'bring' ? 'Six people hear it, and most of them bring what you call for, and name what they want for it.' : 'Six people hear it, and most of them want what you call out. Have it here when they come.', calling(s) ? ` What you have called out holds until ${MORE[s.cries]} heard it.` : s.by > 0 ? ' No habit calls out anything before six have heard what you say.' : '', ' ', host.habits('cry', 'what you call out') ?? ''),
          h('div', { class: 'chips two' }, chip('who bring', how === 'bring', () => { how = 'bring'; said = ''; update(host.life()); }), chip('who want', how === 'want', () => { how = 'want'; said = ''; update(host.life()); })),
          h('div', { class: 'chips' }, ...QUALITIES.map((q) => chip(q === 'food' ? 'food' : QUALITY_SAY[q].replace('something ', ''), same(q), () => act('cry', { how, what: q }), same(q) || doubted(s, q))), chip('Back to the table', false, () => choose(undefined)))];
      }
      if (c?.what === 'turn') return [h('p', {}, 'Most of those who are new here come from where the post points, and bring what there is there. ', host.habits('post', 'the post') ?? ''), h('div', { class: 'chips ways-in' }, ...s.roads.map((r) => {
        const b = chip(ROAD_SAY[r] + (r === s.shut ? ', closed' : ''), s.post === r, () => act('turn', { road: r }), s.post === r);
        b.setAttribute('aria-label', `${b.textContent}: ${list(fromThere(s, r).map((k) => GOODS[k].say)) || 'nobody knows yet what they bring'}`);
        b.append(html(h('span', {}), fromThere(s, r).map(icon).join('')));
        return b;
      }), chip('Back to the table', false, () => choose(undefined)))];
      if (c?.what === 'book') {
        const all = debtors(s);
        return [h('p', {}, all.length > 0 ? 'They owe you. Remind them, and they pay now, and less.' : 'Nobody owes you anything. Somebody who brings nothing might.'),
          h('div', { class: 'chips' }, ...all.map((d) => chip(`${d.name}, for ${GOODS[d.owes as Kind].say}`, false, () => act('remind', { who: `d${d.id}` }))), chip('Back to the table', false, () => choose(undefined)))];
      }
      if (isOpen(s)) return taken(s);
      const bend = atBend(s).length;
      const chips = [
        bend > 1 && either(chip(`At the bend: ${NUMBER[bend]}`, isAnyRound(s), () => choose({ what: 'bend', row: [] })), `The bend: ${bend}`),
        s.past.book !== undefined && debtors(s).length > 0 && either(chip(`${debtors(s).length === 1 ? 'Somebody owes' : `${debtors(s).length} of them owe`} you something`, false, () => choose({ what: 'book' })), debtors(s).length === 1 ? 'One owes you' : `${debtors(s).length} owe you`),
        s.spare !== '' && either(chip(`Your hand waits for ${GOODS[s.spare].say}`, true, () => act('letgo', { what: s.spare })), `Waiting for ${GOODS[s.spare].say}`),
        s.past.voice !== undefined && either(chip(s.cries > 0 ? `${s.how === 'bring' ? 'Calling for' : 'Offering'} ${QUALITY_SAY[s.cry as Quality]}${s.by > 0 ? ', out of habit' : ''}` : 'Call out what you need', false, () => choose({ what: 'cry' })), s.cries > 0 ? `${s.how === 'bring' ? 'Calling' : 'Offering'}: ${QUALITY_SAY[s.cry as Quality].replace('something ', '')}` : 'Call out'),
        s.past.post !== undefined && either(chip(s.post === '' ? 'Choose where most people come from' : `Most people come from ${ROAD_SAY[s.post]}${s.post === s.shut ? ', once it is open' : ''}`, false, () => choose({ what: 'turn' })), s.post === '' ? 'The post' : `Mostly from ${ROAD_SAY[s.post]}`),
        s.known.length > 1 && either(chip('What people come back with', false, () => choose({ what: 'known' })), 'What comes back')].filter((x) => x !== false);
      // At the bend that can be looked up as well.
      if (chips.length > 4 && bend > 1) chips.pop();
      // There is room for four of them on a phone, and this one can wait.
      if (chips.length < 4 && (isTended(host.life()) ? s.missed.tended && missed(s) > SOME : s.past.waved !== undefined)) chips.unshift(either(chip('What goes on without you', false, () => choose({ what: 'alone' })), 'Without you'));
      return [h('div', { class: 'chips' }, ...chips)];
    }
    let said = '';
    /** Whoever has pressed somebody or something means to read what is said of them, and to have it all still there afterwards: time stands still for as long as that takes, and behind a sheet until it is closed. */
    let reads = '';
    let reading = 0;
    /** Whoever only looks at who stands at the bend sees more of them come, for as long as they have begun with nobody. */
    const waitsForMore = () => chosen?.what === 'bend' && chosen.row.length === 0;
    const still = () => {
      const what = JSON.stringify(chosen) ?? '';
      if (what !== reads) {
        clearTimeout(reading);
        reads = what;
        if (what) reading = window.setTimeout(() => say.toggleAttribute('data-still', say.classList.contains('over') && !waitsForMore()), READS);
        say.toggleAttribute('data-still', what !== '' && !waitsForMore());
      } else if (say.classList.contains('over') && !waitsForMore()) say.setAttribute('data-still', '');
    };
    /** What is said is there to the end. Where there is no room for that, everything else on the page gives a little. */
    const fit = () => {
      stage.classList.remove(...TIGHT);
      const tight = () => stage.scrollHeight > stage.clientHeight + 1 || (say.classList.contains('over') && say.scrollHeight > say.clientHeight + 1);
      for (const how of TIGHT) if (tight()) stage.classList.add(how);
    };
    const watcher = new ResizeObserver(fit);
    watcher.observe(stage);

    function update(life: Life) {
      last = life;
      const s = state(life);
      if (chosen?.what === 'thing' && !s.table.some((t) => t?.kind === (chosen as { id: string }).id)) chosen = undefined;
      if (chosen?.what === 'guest' && !s.guests.some((g) => g.id === (chosen as { id: number }).id)) chosen = undefined;
      if ((chosen?.what === 'held' && s.gifts.length === 0) || (chosen?.what === 'signs' && s.signs.up.length + s.signs.offer.length === 0 && s.signs.aim === '')) chosen = undefined;
      if (chosen?.what === 'parcel' && !s.parcels.now) chosen = undefined;
      if (chosen?.what === 'room' && !s.guests.some((g) => g.id === (chosen as { id: number }).id)) chosen = undefined;
      if (chosen?.what === 'bend') chosen = atBend(s).length === 0 ? undefined : { ...chosen, row: chosen.row.filter((id) => atBend(s).some((d) => d.id === id)) };
      if ((chosen?.what === 'sale' && !s.sale) || (chosen?.what === 'nail' && !s.nail)) chosen = undefined;
      if (chosen?.what === 'sitter' && !s.sitters.some((g) => g.id === (chosen as { id: number }).id)) chosen = undefined;
      const light = host.world('light', 700);
      const game = stage.closest<HTMLElement>('#game')!;
      game.classList.toggle('dark', light < 150);
      const focus = document.activeElement;
      // Where the focus goes when what had it is gone: to what is there now, or to the next of its kind.
      const box = focus?.parentElement;
      const place = box && box !== stage && stage.contains(box) ? [...box.children].indexOf(focus!) : -1;

      const fresh = s.deals.filter((d) => d.no > dealt && d.habit);
      dealt = s.deals.at(-1)?.no ?? dealt;
      const at = fresh.map((d) => [cloth.children[d.place]?.getBoundingClientRect(),
        (d.guest > 0 ? queue.querySelector(`[data-id="${d.guest}"]`) : seats.firstElementChild)?.getBoundingClientRect()] as const);
      const nap = awake(s);
      fill(seats, [...s.sitters.map((x) => sitter(s, x)), ...(nap ? [sleepless(nap)] : []), ...(s.parcels.now ? [bundle(s, s.parcels.now)] : [])]);
      asleep.hidden = !s.nap || !!nap;
      const says = asleep.hidden ? '' : mumble(s);
      if (asleep.dataset.is !== says) {
        asleep.dataset.is = says;
        asleep.replaceChildren(h('i', { 'aria-hidden': 'true' }), h('span', {}, says));
      }
      fill(queue, s.guests.map((g) => guest(s, g)));
      fill(cloth, Array.from({ length: PLACES }, (_, i) => thing(s, i)));
      // What happened while nobody looked is the Chronicle's to tell.
      if (life.now - life.here < 60) fresh.forEach((d, i) => show(d, ...at[i]!));
      stools.hidden = !s.sale;
      const seats3 = s.sale ? JSON.stringify([s.sale.lot, s.sale.round, s.sale.rivals.map((r) => r.id)]) : '';
      if (stools.dataset.is !== seats3) {
        stools.dataset.is = seats3;
        stools.innerHTML = s.sale ? lot(s.sale.lot) : '';
        if (s.sale) stools.append(h('span', {}, s.sale.round > 0 ? `You are sitting there for ${LOTS[s.sale.lot].say}` : `Three stools. ${capital(LOTS[s.sale.lot].say)}, for whoever gets up last`));
      }
      const { up: painted, offer, aim, wet } = s.signs;
      const board = JSON.stringify([{ ...s.signs, rest: 0 }, gotTo(s), spoils(s), s.known.length, s.nail?.lot]);
      if (signs.dataset.is !== board) {
        const had = [...signs.querySelectorAll('button')].indexOf(focus as HTMLButtonElement);
        signs.dataset.is = board;
        const open = () => choose({ what: 'signs' });
        const all = painted.length > 0 && h('button', { class: 'painted', 'aria-label': `Over the table it says: ${painted.map((x) => `${sayLine(x)}.`).join(' ')}`, onclick: open }, ...painted.map((x) => h('span', {}, `${sayLine(x)}.`)));
        const next = aim !== '' ? h('button', { class: `pencil${wet ? ' wet' : ''}`, 'data-want': wet && 'paint', onclick: open }, h('span', {}, `${sayLine(aim)}${wet ? '.' : ''}`), wet ? h('small', {}, 'wet paint') : h('small', {}, 'yours to make true:'), wet ? '' : marks(s))
          : offer.length > 0 && h('button', { class: 'pencil asks', onclick: open }, h('span', {}, 'What is to be true here?'), h('b', {}, 'Choose'));
        const nail = s.nail && html(h('button', { class: 'nail', 'aria-label': `Over the table hangs ${LOTS[s.nail.lot].say}`, onclick: () => choose({ what: 'nail' }) }), lot(s.nail.lot));
        signs.replaceChildren(...[all, next, nail].filter((x): x is HTMLButtonElement => !!x));
        signs.hidden = signs.childElementCount === 0;
        mark(signs, 'both', !!all && !!next);
        if (had >= 0) signs.querySelectorAll('button')[Math.min(had, signs.childElementCount - 1)]?.focus();
      }
      holds.hidden = s.gifts.length === 0;
      const held = s.gifts[0] ? `${s.gifts[0].kind} ${s.gifts[0].who} ${s.gifts.length}` : '';
      if (holds.dataset.is !== held) {
        holds.dataset.is = held;
        const [gift] = s.gifts;
        const brief = held !== '' && held === holding;
        // It stands before them until they have said something about it, and then beside what is under the table.
        if (brief) under.append(holds);
        else cloth.before(holds);
        mark(holds, 'put-off', brief);
        holds.innerHTML = gift ? icon(gift.kind) : '';
        if (gift) {
          const say = `${gift.who} is holding ${GOODS[gift.kind].say} for you${s.gifts.length > 1 ? ', and there is more after that' : ''}`;
          put(holds, 'aria-label', `${say}. There is no room for it. Make room`);
          if (!brief) holds.append(h('span', {}, `${say}.`), h('b', {}, 'Make room'));
        }
      }
      const crowd = `${Math.floor(s.word / 90)}|${s.waits !== ''}`;
      if (far.dataset.is !== crowd) {
        far.dataset.is = crowd;
        far.replaceChildren(...Array.from({ length: Math.floor(s.word / 90) }, (_, i) => {
          const dot = h('i');
          dot.style.left = `${8 + ((i * 37) % 84)}%`;
          return dot;
        }), ...(s.waits !== '' ? [h('b')] : []));
      }
      const o = s.over && s.over.told !== 'gone' ? s.over : undefined;
      over.hidden = !o;
      const thingId = chosen?.what === 'thing' ? chosen.id : '';
      const up = o ? JSON.stringify([o.asks, o.card, o.left, o.cards.length, thingId]) : '';
      if (over.dataset.is !== up) {
        over.dataset.is = up;
        const at = [...over.children].indexOf(focus!);
        const open = !!o && !o.asks && thingId !== '' && (o.card.takes === 'any' || o.card.takes === thingId);
        over.replaceChildren(...(!o ? [] : o.asks ? (o.cast === 'old' ? choice(s).map((c) => {
          const b = h('button', { class: 'card', 'aria-label': `Pin up the card: ${sayCard(c)}`, onclick: () => act('pin', { card: cardKey(c) }) });
          b.innerHTML = `${c.takes === 'any' ? '<em>?</em>' : icon(c.takes)}<i>→</i>${icon(c.gives)}`;
          return b;
        }) : [h('span', { class: 'bare' })]) : [(() => {
          const b = h('button', { class: `card up${open ? ' open' : ''}${o.left === 0 ? ' out' : ''}`, 'aria-label': thingId === '' ? `The table across the road. ${sayCard(o.card)}. ${capital(LEFT[o.left]!)}` : `Carry ${GOODS[thingId as Kind].say} across the road`,
            onclick: () => (chosen?.what === 'thing' ? act('across', { what: chosen.id }) : choose({ what: 'over' })) });
          b.innerHTML = `${o.cast === 'mirror' ? `<u>${person(3, 'village')}</u>` : ''}${o.card.takes === 'any' ? '<em>?</em>' : icon(o.card.takes)}<i>→</i>${icon(o.card.gives)}<b>${'•'.repeat(o.left)}</b>`;
          return b;
        })()]));
        if (at >= 0) over.querySelector('button')?.focus();
      }
      gifts.hidden = s.caravan.length === 0;
      const left = `${s.caravan}|${s.table.includes(null)}`;
      if (gifts.dataset.is !== left) {
        gifts.dataset.is = left;
        gifts.replaceChildren(h('span', {}, s.table.includes(null) ? 'One of these is yours' : 'One of these is yours, when there is room'), ...s.caravan.map((k) => {
          const b = h('button', { 'aria-label': `Take ${GOODS[k].say}`, disabled: !s.table.includes(null), onclick: () => act('pick', { what: k }) });
          b.innerHTML = icon(k);
          return b;
        }));
      }
      below.hidden = s.past.home === undefined;
      const down = `${s.under?.kind}|${chosen?.what === 'thing'}|${s.table.includes(null)}`;
      if (below.dataset.is !== down) {
        const had = below.contains(focus);
        below.dataset.is = down;
        const b = h('button', { onclick: onBelow, 'aria-disabled': String(chosen?.what !== 'thing' && !(s.under && s.table.includes(null))) });
        b.innerHTML = s.under ? icon(s.under.kind) : '';
        b.append(h('span', {}, chosen?.what === 'thing' ? (s.under ? 'swap with what is under the table' : 'put it under the table') : s.under ? `under the table: ${GOODS[s.under.kind].say}` : 'nothing under the table'));
        below.replaceChildren(b);
        if (had) b.focus();
      }
      for (const [key, el] of kept) if (!el.isConnected) kept.delete(key);
      const open = chosen?.what === 'known';
      const print = open ? `${s.known}|${s.nail?.lot}|${s.signs.up}` : '';
      if (book.dataset.is !== print || book.hidden === open) {
        book.dataset.is = print;
        book.hidden = !open;
        const had = book.contains(focus);
        book.replaceChildren(...(open ? [h('div', { class: 'top' }, h('h2', {}, 'What people come back with'), chip('Back to the table', false, () => { choose(undefined); say.querySelector('button')?.focus(); })),
          h('ul', { class: 'known' }, ...s.known.map((k) => {
            const [back, want] = turns(s, k)!;
            const li = h('li', { 'aria-label': `Whoever is given ${GOODS[k].say} comes back with ${GOODS[back].say}, and wants ${sayWant(want as Want)}` });
            li.innerHTML = `${icon(k)}<i>→</i>${icon(back)}`;
            li.append(h('small', {}, `and wants ${want === 'holds' ? sayWant(want) : short(want as Want)}`));
            return li;
          }))] : []));
        if (open && (had || say.contains(focus))) book.querySelector('button')?.focus();
      }
      const what = JSON.stringify([chosen, (!chosen || chosen.what === 'bend') && [atBend(s).map((d) => [d.id, d.because]), s.dud, isAnyRound(s)], chosen?.what === 'parcel' && [wrong(s), disturbs(s)], isTended(life), missed(s) > SOME, chosen?.what === 'signs' && [s.signs, gotTo(s), spoils(s), life.ennui < drying(s.signs)], s.gifts, s.table.includes(null), s.sale && [s.sale.round, s.sale.lot, life.ennui < costs(s.sale)], s.nail && hangs(s), s.nail?.lot, s.past.hold, chosen?.what === 'guest' && wanting(s)?.sitter.id, chosen?.what === 'thing' && [s.table.map((t) => t?.mine), stays(s, chosen.id as Kind)], chosen?.what === 'cry' && s.cries, s.by > 0, chosen?.what === 'guest' && s.guests.some((g) => g.id === (chosen as { id: number }).id && spills(s, g)), s.nap && chosen?.what === 'nap' && [s.nap.nights, s.nap.put, s.nap.told.length, s.nap.over, enough(s.nap, life.ennui)], s.how, s.spare, !chosen && isOpen(s) && saysTaken(s), debtors(s).map((d) => d.id), s.past.book, s.past.drop, s.cry, s.cries > 0, doubted(s, s.doubt), s.post, s.shut, s.dud, s.rage, s.known.length, s.past.voice, s.past.post, s.over?.card, s.over?.left, choice(s).map(cardKey),
        chosen?.what === 'sitter' && handsOver(s, s.sitters.find((x) => x.id === (chosen as { id: number }).id)!), chosen?.what === 'sitter' && chosen.not && s.table.map((t) => t?.kind)]);
      if (what !== said) {
        said = what;
        const at = [...say.querySelectorAll('button')].indexOf(focus as HTMLButtonElement);
        say.replaceChildren(...saying(s));
        // What is said of somebody has its one button beside it, and what offers many choices comes up over the table.
        mark(say, 'beside', chosen?.what === 'thing' || chosen?.what === 'guest' || chosen?.what === 'sitter' || chosen?.what === 'nail' || chosen?.what === 'parcel' || chosen?.what === 'held' || chosen?.what === 'room' || (!chosen && isOpen(s)) || (chosen?.what === 'over' && choice(s).length === 0));
        mark(say, 'has-gone', !chosen && isOpen(s));
        mark(say, 'over', (chosen?.what === 'over' && choice(s).length > 0) || SHEETS.includes(chosen?.what ?? ''));
        say.toggleAttribute('data-asks', say.classList.contains('over'));
        still();
        if (at >= 0 && !open) say.querySelectorAll('button')[at]?.focus();
      }
      fit();
      if (focus instanceof HTMLElement && focus !== document.activeElement && focus.isConnected) focus.focus();
      if (place >= 0 && !focus!.isConnected && document.activeElement === document.body) {
        const near = [...(box!.isConnected ? box!.children : [])].slice(0, place + 1).reverse();
        [...near, ...cloth.children].find((x): x is HTMLButtonElement => x instanceof HTMLButtonElement && !x.disabled)?.focus();
      }
    }

    return {
      draw(life) {
        if (life !== last && !dragged) update(life);
      },
      destroy() {
        watcher.disconnect();
        clearTimeout(reading);
        stage.classList.remove(...TIGHT);
        stage.removeEventListener('keydown', drop);
        stage.closest<HTMLElement>('#game')!.classList.remove('dark');
      },
    };
  },
};

