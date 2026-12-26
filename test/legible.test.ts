import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createGame } from '../src/core/game.ts';
import { read, write, type Beside } from '../src/core/save.ts';
import type { HabitDraft, Life } from '../src/core/types.ts';
import { KEEPS } from '../src/pastimes/skirmish/fight.ts';
import { KEEP_NAME } from '../src/pastimes/skirmish/keeps.ts';
import { twin } from '../src/pastimes/skirmish/twin.ts';
import type { Skirmish } from '../src/pastimes/skirmish/rules.ts';
import { PARTS as WATCHED } from '../src/pastimes/ember/end.ts';
import { PARTS as HEARD } from '../src/pastimes/hamlet/bucket.ts';
import type { Ember } from '../src/pastimes/ember/rules.ts';
import type { Bazaar } from '../src/pastimes/bazaar/rules.ts';
import type { Cipher } from '../src/pastimes/cipher/rules.ts';
import type { Hamlet } from '../src/pastimes/hamlet/rules.ts';
import type { Statute } from '../src/pastimes/statute/rules.ts';
import type { Understudy } from '../src/pastimes/understudy/rules.ts';
import { pastimes } from '../src/pastimes/index.ts';
import { HOURS } from '../src/pastimes/statute/keeping.ts';
import { minds, type Which } from '../src/pastimes/statute/sides.ts';
import { QUARRELS } from '../src/pastimes/statute/stories.ts';
import { LETTERS, unopened } from '../src/pastimes/tide/post.ts';
import type { Tide } from '../src/pastimes/tide/rules.ts';
import { rooms } from '../src/rooms.ts';
import { twists } from '../src/twists/index.ts';
import { HARDLY, rowsOf } from '../src/ui/beyond.ts';
import { sayFirst } from '../src/ui/forlife.ts';
import { blank } from '../src/ui/habits.ts';
import { Browser, browser, on, pause, press, soon, until, type Page } from './browser.ts';
import { unreadable } from './legible.ts';

/** What a phone's own bars leave, and all of it. */
const SIZES = [[390, 664], [390, 844]] as const;
/** What the page would say of how the cloth lies waits under what is told there, in the same place, and is seen as soon as that has gone. */
const WAITS = /\.verdict\S*$/;
/** So many pages are open side by side. */
const AT_ONCE = 4;
const game = createGame(pastimes, twists, rooms);

/** One place to look at: a save, what is otherwise in it, and what is pressed one after the other. A number goes so far down the sheet. */
interface Sight {
  name: string;
  save: string;
  change?(life: Life): void;
  /** What somebody was trying together when they left. */
  beside?: Beside;
  /** What stood on the cards of the one that they were writing. */
  begun?(life: Life): HabitDraft;
  /** What is pressed, how far the sheet is rolled, or anything else that is done on the page. */
  press: readonly (string | number | (() => void))[];
  /** All of this is there without going on for it. */
  all?: string;
  /** This is to be seen, whatever else has to go for it. */
  shows?: string;
  /** One of these is in sight as a whole. */
  whole?: string;
  /** It is about the lower screen, and there is room for it on the other. */
  low?: true;
}
const sizesOf = ({ low }: Sight) => (low ? SIZES.slice(0, 1) : SIZES);
const ALL = 'v20-pastimes-2-6-and-8';
const VILLAGE = 'v21-written-for-a-reason';
const sends = (when: string, to: string) => ({ name: `Put whoever is idle at the ${to}`, when: { p: 'hamlet', key: when }, ifs: [], dos: [{ p: 'hamlet', key: 'put', args: { who: '@idle', to } }] });
const PAIR: Beside = { drafts: [sends('snow', 'wood'), sends('thaw', 'field')], struck: [] };
/** As much to do at once as there can be, to somebody who has done it far too often. */
const tooOften = (life: Life) => {
  const s = life.pastimes.skirmish!.s as Skirmish;
  Object.assign(s, { phase: 'quiet', noticed: true, until: life.now + 600, hand: life.now - 99, twin: { ...twin(1), part: 3, asks: true } });
  life.tired['skirmish.call'] = 30;
  delete life.rested['skirmish.call'];
};
/** Somebody is at the edge of the light, and all of their cards have been read. */
const readBefore = (life: Life) => {
  const s = life.pastimes.skirmish!.s as Skirmish;
  Object.assign(s, { phase: 'edge', banner: 'boot', until: life.now + 600, rang: life.now, hand: life.now - 99, clans: s.clans.filter((c) => c.banner !== 'light') });
  for (const c of s.clans) for (const f of c.line) f.read = true;
};
const shore = (life: Life) => life.pastimes.tide!.s as Tide;
/** By the spring lies a letter for one of those who live there, by way of another and not past a third. */
const letter = (life: Life) => {
  const s = shore(life);
  const who = (at: number, name: string) => ({ at, since: 0, sour: 0, name, id: 0 });
  Object.assign(s, {
    choice: '', waits: '', drawn: false, march: null, bucket: 'ssssss', folk: { heron: who(40, 'Somebody'), swan: who(113, 'Somebody'), beaver: who(79, 'Somebody') },
    post: { no: 5, at: s.spring, to: 'swan', via: 'beaver', shun: ['heron'], goes: null, tries: 0, next: 0, had: {}, last: 0, ...unopened() },
  });
};
const village = (life: Life) => life.pastimes.hamlet!.s as Hamlet;
const word = (life: Life) => {
  const s = village(life);
  const [first] = s.dead;
  s.word = { ...s.word, who: first!.id, given: true, till: s.day + 20 };
  s.people = s.people.filter((p) => p.at !== '').slice(0, 8);
};
/** Twenty of them, on the last day before the snow, with too little bread and everything that there is to do about it. */
const twenty = (life: Life) => {
  const s = village(life);
  const on = (17 - (s.day % 24) + 24) % 24;
  const at = [...Array.from({ length: 9 }, () => 'field' as const), ...Array.from({ length: 4 }, () => 'wood' as const), 'chandlery', 'chandlery', ...Array.from({ length: 4 }, () => 'watch' as const)] as const;
  s.people.sort((a, b) => Number(a.trait === 'goat') - Number(b.trait === 'goat')).forEach((p, i) => Object.assign(p, { born: p.born + on, till: p.till + on, since: p.since + on, held: 0, at: p.trait === 'goat' ? '' : at[i] }));
  Object.assign(s, { day: s.day + on, grain: 500, fuel: 770, thing: true, way: 3, bucket: { ...s.bucket, whose: 'yours', at: 'field' }, short: { ...s.short, winter: true }, without: { ...s.without, who: '' }, asks: { ...s.asks, who: 0 }, word: { ...s.word, till: s.day + on + 20 }, bench: { ...s.bench, made: 0 } });
  for (const h of life.habits) h.on = false;
  life.ennui = 2;
};
/** Three of them can be told from the others, one of whom has had that from somebody who is dead. */
const buttoned = (life: Life) => {
  const s = village(life);
  for (const [name, button] of [['Lorn', 'Quill'], ['Oda', ''], ['The goat', '']] as const) s.people.find((p) => p.name === name)!.button = button;
};
/** Three stools before the prize of which there is most to say, with another one on the only nail. */
const stools = (life: Life) => {
  const s = life.pastimes.bazaar!.s as Bazaar;
  const rival = (id: number, name: string) => ({ id, name, road: 'hills' as const, trait: '' as const, last: 5, sign: 'count' as const, line: 0 });
  s.sale = { lot: 'barrow', rivals: [rival(9001, 'Runa'), rival(9002, 'Ma Thistle')], round: 0, paid: 0, skips: 0, at: s.voice.company, asked: true };
  s.nail = { ...s.nail!, lot: 'hat', till: s.voice.company + 9000 };
};
/** They are out while two sit beside the table who wait for as much as anybody does, something has been left there that is particular about two things, and three stand before it. */
const stoolsBeside = (key: string, also: string) => (life: Life) => {
  stools(life);
  const s = life.pastimes.bazaar!.s as Bazaar;
  const sits = (id: number, name: string, key: string, wants: Bazaar['sitters'][number]['wants']) => ({ id, key, name, road: 'hills' as const, since: s.n - 5, seen: true, wants, till: 0, ready: false });
  s.sitters = [sits(9100, 'Mother Kelp', 'king', ['ring', 'coat', 'goose', 'sweet']), sits(9101, 'Ulf’s eldest', 'birth', ['blanket', 'sweet', 'loud'])];
  s.parcels.now = { key, from: 'Brock', also, well: 0, calm: false };
  s.guests = [{ ...s.guests[0]!, id: 9200, till: s.n + 90 }, { ...s.guests[0]!, id: 9201, name: 'Captain Lull', because: '', yours: 'holds', want: 'any', till: s.n + 90 }];
};
/** They are out while somebody has brought more than there is room for, and the page is full. */
const stoolsToo = (life: Life) => {
  stools(life);
  const s = life.pastimes.bazaar!.s as Bazaar;
  s.gifts = [{ kind: 'letter', who: 'Brock' }, { kind: 'egg', who: 'Brock' }];
  s.table = s.table.map((t) => t ?? { kind: 'wool' as const, since: 0 });
  s.signs = { ...s.signs, up: ['is-warm', 'for-warm', 'is-food'] };
};
/** Somebody goes by what is painted there. */
const literal = (life: Life) => {
  const s = life.pastimes.bazaar!.s as Bazaar;
  s.signs = { ...s.signs, up: ['is-warm'] };
  s.guests = [{ id: 9003, name: 'Ma Thistle', road: 'hills', has: 'blanket', more: '', other: 'flowers', want: 'sharp', letter: 'is-warm', yours: 'letter', till: s.n + 90, because: '' }];
};
/** Four of yours would like something, one of whom has it. */
const wishes = (life: Life) => {
  const s = life.pastimes.skirmish!.s as Skirmish;
  const all = s.people.flatMap(({ name: who, trait }, seat) => (trait === 'goat' || trait === 'guest' || trait === 'aunt' ? [] : [{ seat, who, kind: (['apart', 'beside', 'bed', 'peace'] as const)[seat % 4]!, ...(seat % 4 < 2 && { of: s.people.findIndex((_, i) => i !== seat) }) }]));
  Object.assign(s, { phase: 'quiet', until: life.now + 900, wished: 1, wishes: { all, way: structuredClone(s.line) } });
};
/** So many evenings are in the book next door, and nobody has a card of theirs. */
const evenings = (n: number) => (life: Life): void => {
  const s = life.pastimes.understudy!.s as Understudy;
  Object.assign(s, { book: s.book.slice(0, n), pens: 0, own: null });
};
/** What came of a card there: it has come back, or it is dark and there is a question to be had for it. */
const came = (end: 'caught' | 'dark') => (life: Life): void => {
  const s = life.pastimes.understudy!.s as Understudy;
  const [{ id, key }] = s.open as [Understudy['open'][0]];
  s.brought = { owed: 0, had: [] };
  Object.assign(life, structuredClone(game.step(life, { do: 'deed', p: 'understudy', key: 'slip', args: { habit: String(id), way: end === 'caught' ? '0stale.atLeast.8' : key } })));
};
/** The player has found what stood on one of their own cards, and there is a question to be had for that. */
const foundOut = (life: Life): void => {
  const s = life.pastimes.understudy!.s as Understudy;
  s.own!.done = 'found';
  s.brought = { owed: 1, had: [] };
};
/** All that two bands can leave has been left, and one of them stands on the cloth. */
const allLeft = (life: Life) => {
  const s = life.pastimes.skirmish!.s as Skirmish;
  for (const what of KEEPS) {
    s.people.push({ name: KEEP_NAME[what], trait: what, rested: false });
    s.line.push({ on: false, x: 2, y: 3, order: { if: 'always', do: 'wait', else: 'wait' } });
    life.firsts[`rule:skirmish.found-keep-${what}`] = 1;
  }
  const at = [0, 4].flatMap((x) => [3, 4, 5].map((y) => ({ x, y }))).find(({ x, y }) => !s.line.some((p) => p.on && p.x === x && p.y === y))!;
  Object.assign(s.line[s.people.findIndex((p) => p.trait === 'mat')]!, at, { on: true });
  Object.assign(s, { phase: 'quiet', until: life.now + 900 });
};
/** Somebody wants another word than those that are near. */
const elsewhere = () => { const list = [...document.querySelectorAll<HTMLSelectElement>('dialog[open] select')].at(-1)!; list.selectedIndex = list.options.length - 1; list.dispatchEvent(new Event('change', { bubbles: true })); };
/** Somebody opens the first list on the cards, and tries the next word in it. */
const opensList = () => { document.querySelector<HTMLElement>('dialog[open] .editor .in-full')!.click(); };
const triesSome = () => { document.querySelector<HTMLElement>('.finder .try-it:not([aria-disabled])')?.click(); };
/** The coat by the doors, or a day in it: beside so many of them already, in a village with as many as there can be, some of whom have fallen out and would like to be elsewhere. */
const coat = (is: 'hangs' | 'on', beside: number) => (life: Life): void => {
  const s = village(life);
  Object.assign(s, { waits: '', choice: '', thing: false, word: { who: 0, given: false, till: 99_999 }, coat: { at: s.company, is, n: 3, beside: [], when: life.now, peace: [], says: 'teach' } });
  s.memory.granted = 0;
  life.ennui = 60;
  const all = s.people.filter((p) => p.trait !== 'goat' && s.day - p.born > 5);
  for (let i = 0; s.people.length < 20; i++) s.people.push({ ...all[i % all.length]!, id: 900 + i, name: ['Sunniva', 'Tamsin', 'Yarrow', 'Greta', 'Quill', 'Agnes'][i % 6]! });
  const [a, b, c] = all as [Hamlet['people'][0], Hamlet['people'][0], Hamlet['people'][0]];
  Object.assign(a, { hate: b.id, knows: 7 });
  Object.assign(b, { hate: a.id, knows: 0, sulks: true });
  Object.assign(c, { at: 'field', wish: 'wood', knows: 0 });
  s.coat!.beside = [{ who: a.id, told: 'cross' as const, of: b.id }, { who: b.id, told: 'cross' as const, of: a.id }, { who: c.id, told: 'wish' as const }].slice(0, beside);
};
/** Nobody asks for anything, and there is a purse for some of what there is to do. */
const quiet = (life: Life) => { coat('hangs', 0)(life); life.ennui = 12; };
/** A good many of them have gone, there is a question about the bread, and somebody who has asked for the evening has hardly a day left. */
const fewer = (life: Life) => {
  quiet(life);
  const s = village(life);
  s.people = s.people.slice(0, 12);
  Object.assign(s, { grain: 300, most: { ...s.most, n: 20, day: s.day - 12, low: { n: s.people.length, day: s.day } } });
  const p = s.people.find((x) => x.trait !== 'goat' && x.at !== '' && x.at !== 'edge')!;
  p.till = s.day + 2;
  s.asks = { ...s.asks, ever: true, who: p.id, of: s.dead.find((d) => d.trait !== p.trait && d.trait !== 'goat')!.id, day: s.day };
};
/** An evening in winter with somebody who has your word, eight of the dead, eleven who are there, and the one who comes back among neither. */
const long = (life: Life) => {
  fewer(life);
  const s = village(life);
  const on = (20 - (s.day % 24) + 24) % 24;
  s.day += on;
  s.story += on;
  for (const p of s.people) for (const key of ['born', 'till', 'since'] as const) p[key] += on;
  const [d] = s.dead.filter((x) => x.trait && x.trait !== 'goat');
  s.dead = Array.from({ length: 8 }, (_, i) => ({ ...d!, id: 7000 + i, name: ['Hesper', 'Yarrow', 'Anselm', 'Corrie', 'Tamsin', 'Quill', 'Sorrel', 'Orrin'][i]!, days: 31, waited: 40, after: 'Isolde', asked: s.day, at: 'chandlery', love: s.people[2]!.id, hate: s.people[3]!.id }));
  s.deaths = 340;
  Object.assign(s.memory, { due: s.story + 5 });
  s.asks.of = 7000;
  s.word = { who: 7000, given: true, till: s.day + 20 };
  Object.assign(s.dead[0]!, { knows: 7 });
};
/** They are a good many fewer, two of them go home alone, and there is a grudge: three things to press under the bowls. */
const threeWays = (life: Life) => {
  fewer(life);
  const s = village(life);
  Object.assign(s, { grain: 900, fuel: 900, asks: { ...s.asks, who: 0 } });
  for (const p of s.people) Object.assign(p, { love: 0, sulks: false, hate: s.people[1]!.id, till: s.day + 14 });
};
/** What is forgotten is told of on the Hill, right beside the slip on which the Edge has the most to say. */
const dark = (life: Life) => {
  quiet(life);
  const s = village(life);
  for (const x of life.habits) x.on = false;
  Object.assign(s, { way: 2, lost: ['graves'], open: s.open.filter((x) => x !== 'shrine' && x !== 'school'), bucket: { ...s.bucket, whose: '' } });
  s.people = s.people.filter((p) => p.trait !== 'goat').slice(0, 19).map((p, i) => ({ ...p, born: s.day - 12, till: s.day + 14, at: i < 16 ? 'field' : i < 17 ? 'wood' : 'watch' }));
};
/** Nobody sees to the table while the player is away, and there is a good deal to say about that. */
const alone = (life: Life) => {
  for (const x of life.habits) x.on = false;
  const s = life.pastimes.bazaar!.s as Bazaar;
  Object.assign(s, { sale: null, known: s.known.slice(0, 1), missed: { ...s.missed, by: { sharp: 40, warm: 30 } }, sitters: [], guests: [], table: s.table.map(() => null), signs: { ...s.signs, up: [], offer: [], aim: '', rest: 9999 } });
  life.ennui = 0;
  for (const x of ['post', 'home', 'listens']) delete s.past[x];
};
/** Somebody would like the player’s word, which is the longest question of all, and there is something of every kind to do beside that. */
const wants = (life: Life) => { quiet(life); const s = village(life); const p = s.people.find((x) => x.at === 'field')!; p.till = s.day + 9; Object.assign(s, { thing: true, word: { ...s.word, who: p.id, given: false, till: s.day + 8 } }); };
const why = (life: Life) => { quiet(life); const s = village(life); Object.assign(s, { choice: 'why', until: s.day + 6, about: s.people[1]!.id }); };
const beloved = (life: Life) => { quiet(life); const s = village(life); Object.assign(s, { choice: 'beloved', until: s.day + 6, about: s.people[1]!.id }); };
/** Two who want something of each other and wait for the same person, on a crowded board, and what yours waits for is somewhere on the sheet. */
const sameOne = (key: string, mine: Which, step: number) => (life: Life): void => {
  const s = life.pastimes.statute!.s as Statute;
  const { of: one } = QUARRELS[key]!.one;
  Object.assign(s, { petition: null, reader: '', unread: false, told: 0, hand: life.now, until: life.now + 600, due: s.day + 9 });
  Object.assign(s.dares, { open: null, done: null });
  for (const p of s.cast) { delete p.for; delete p.dares; }
  Object.assign(s.sides, { done: null, open: { key, a: { who: 'Kit', step }, b: { who: 'Hesper', step }, mine, put: false, round: 0, since: s.day, rush: 0, said: 0, at: 0, tried: [], one, asks: { n: 0 } } });
  Object.assign(s.cast.find((p) => p.want !== 'kid' && p.want !== 'goat' && p.name !== 'Kit' && p.name !== 'Hesper')!, { for: one, want: QUARRELS[key]![one].theme, wit: 60 });
  s.last = { n: s.day, cast: s.cast.map((p) => ({ ...p })), dark: false, shy: false, keen: false, still: false };
  minds(s);
};
const ONES = [['night', 'a', 1], ['sending', 'a', 1], ['board', 'a', 1], ['night', 'b', 0], ['memory', 'a', 0], ['board', 'b', 1], ['asking', 'b', 0], ['table', 'a', 1]] as const;
const SIGHTS: readonly Sight[] = [
  ...ONES.flatMap(([key, mine, step], i): Sight[] => [['Statute'], ['Statute', 'Ask what would come']].slice(0, i < 5 ? 2 : 1).map((press) => ({ name: `what can be said in pastime 6, ${key} ${mine} ${step}${press.length > 1 ? ', and what would come of it' : ''}`, save: ALL, low: true as const, change: sameOne(key, mine, step), press, whole: '.panel .thoughts button' }))),
  { name: 'a village that gets smaller', save: VILLAGE, change: fewer, press: ['Hamlet'], all: '.about-them' },
  { name: 'an evening for somebody who has hardly a day left', save: VILLAGE, change: fewer, press: ['Hamlet', 'can wait', 'Sit up'], all: '.evening .spoken' },
  { name: 'an evening with as much to read as there can be', save: VILLAGE, change: long, press: ['Hamlet', 'can wait', 'Sit up'] },
  { name: 'a question with four answers', save: VILLAGE, change: why, press: ['Hamlet'], all: '.about-them' },
  { name: 'what would come of each of four answers', save: VILLAGE, change: why, press: ['Hamlet', 'What would come'], all: '.about-them' },
  { name: 'a question that is put aside for the rest', save: VILLAGE, change: wants, press: ['Hamlet', 'can wait'], all: '.about-them', shows: '.nights' },
  { name: 'what would come of each of three things under the bowls', save: VILLAGE, low: true, change: threeWays, press: ['Hamlet', 'and there were', 'What would come'], all: '.picture, .about-them' },
  { name: 'what is said of the Hill, beside the Edge', save: VILLAGE, low: true, change: dark, press: ['Hamlet'] },
  { name: 'what goes on without the player', save: 'v21-pastimes-1-3-4-and-5', low: true, change: alone, press: ['Bazaar', 'ithout you'], all: '.say' },
  ...['Ember', 'Bazaar', 'Tide', 'Skirmish'].map((x) => ({ name: `${x}, as it is found`, save: 'v21-pastimes-1-3-4-and-5', press: [x] })),
  { name: 'what somebody in pastime 1 would like to know', save: 'v10-pastime-1', low: true, change: (life) => { (life.pastimes.ember!.s as Ember).whys.asks = 'shield'; }, press: ['Ember', 'asks about your hand', 'asks about your hand'] },
  { name: 'what is put up in pastime 1', save: 'v21-pastimes-1-3-4-and-5', low: true, change: (life) => { const s = life.pastimes.ember!.s as Ember; Object.assign(s, { kind: '', end: { ...s.end, open: 0, sat: 1600 } }); }, press: ['Ember', 'What they are putting up'] },
  { name: 'a letter in pastime 4', save: 'v21-pastimes-1-3-4-and-5', change: letter, press: ['Tide'] },
  ...['Statute', 'Cipher', 'Understudy'].map((x) => ({ name: `${x}, as it is found`, save: ALL, press: [x] })),
  { name: 'a visit that can be seen beforehand', save: 'v21-pastimes-1-3-4-and-5', change: readBefore, press: ['Skirmish'] },
  { name: 'pastime 5 with four things to do', save: 'v21-pastimes-1-3-4-and-5', change: tooOften, press: ['Skirmish'] },
  { name: 'the player’s own wall in pastime 8', save: ALL, press: ['Understudy', 'Your wall'] },
  ...[1, 2, 3].flatMap((n) => [
    { name: `the wall of pastime 8, with evenings in the book: ${n}`, save: 'v18-pastime-8', change: evenings(n), press: ['Understudy'] },
    { name: `a card of pastime 8 that asks something, with evenings in the book: ${n}`, save: ALL, change: evenings(n), press: ['Understudy', 'When the tallow runs low', 'Wick'] },
  ]),
  { name: 'a card of pastime 8 that has come back', save: ALL, change: came('caught'), press: ['Understudy'] },
  { name: 'what there is to be had in pastime 8', save: ALL, change: came('dark'), press: ['Understudy'] },
  { name: 'what somebody has chosen in pastime 8', save: ALL, change: came('dark'), press: ['Understudy', 'When did you last'] },
  { name: 'what there is to be had on the player’s own wall in pastime 8', save: 'v18-pastime-8', change: foundOut, press: ['Understudy', 'Your wall'] },
  { name: 'an open card in pastime 8', save: ALL, press: ['Understudy', 'if '] },
  ...[1, 2].map((pens) => ({ name: `a card in the hand of pastime 8, one of ${pens}`, save: ALL, change: (life: Life) => { Object.assign(life.pastimes.understudy!.s as Understudy, { pens, doubt: 3 }); }, press: ['Understudy', 'When the tallow runs low', 'dark'] })),
  { name: 'three stools', save: 'v21-pastimes-1-3-4-and-5', change: stools, press: ['Bazaar', 'Three stools'], all: '.say' },
  ...([['temper', 'uncle'], ['yours', '']] as const).map(([key, also]) => ({ name: `three stools, and beside the table what is called ${key}`, save: 'v21-pastimes-1-3-4-and-5', change: stoolsBeside(key, also), press: ['Bazaar', 'Three stools'], all: '.say' })),
  { name: 'three stools that nobody has gone to, and a stone beside the table', save: 'v21-pastimes-1-3-4-and-5', change: stoolsBeside('stone', 'temper'), press: ['Bazaar'], shows: '.parcel' },
  { name: 'three stools, and somebody holding a letter', save: 'v21-pastimes-1-3-4-and-5', change: stoolsToo, press: ['Bazaar'], shows: '.stools' },
  { name: 'somebody who has read what is painted', save: 'v21-pastimes-1-3-4-and-5', change: literal, press: ['Bazaar', 'Ma Thistle'], all: '.say' },
  { name: 'what yours would like', save: 'v21-pastimes-1-3-4-and-5', change: wishes, press: ['Skirmish', 'What yours would like'] },
  { name: 'what has been left in pastime 5', save: 'v21-pastimes-1-3-4-and-5', change: allLeft, press: ['Skirmish', 'What has been left here'], shows: '.have-left' },
  { name: 'below in pastime 7', save: ALL, change: (life) => { (life.pastimes.cipher!.s as Cipher).below.down = true; }, press: ['Cipher'] },
  { name: 'the village', save: VILLAGE, press: ['Hamlet'] },
  { name: 'all that there is to do in the village', save: VILLAGE, change: coat('hangs', 0), press: ['Hamlet', 'can wait'] },
  { name: 'a question, and what anybody could guess about each answer', save: VILLAGE, change: (life) => { coat('hangs', 0)(life); const s = village(life); Object.assign(s, { choice: 'beloved', until: s.day + 6, about: s.people[1]!.id }); }, press: ['Hamlet', 'What would come'] },
  { name: 'twenty of them', save: 'v20-asked-for-and-lent', change: twenty, press: ['Hamlet'], all: '.picture' },
  { name: 'one of twenty who has a button off the coat', save: 'v27-pastime-2', change: buttoned, press: ['Hamlet', 'Lorn'], all: '.picture' },
  { name: 'three answers', save: VILLAGE, change: (life) => { const s = village(life); Object.assign(s, { grain: 0, asks: { ...s.asks, who: 0 } }); s.hunger.times = 0; }, press: ['Hamlet', 'There is no grain'] },
  { name: 'an evening with eight of them, and a word that was given', save: VILLAGE, change: word, press: ['Hamlet', 'can wait', 'Sit up'] },
  { name: 'a coat that is nobody’s', save: VILLAGE, change: coat('hangs', 0), press: ['Hamlet', 'The coat'] },
  ...[0, 1, 2, 3].map((n) => ({ name: `a day in the coat, beside ${n} of twenty`, save: VILLAGE, change: coat('on', n), press: ['Hamlet', 'the coat'] })),
  { name: 'the evening after it', save: VILLAGE, change: coat('on', 3), press: ['Hamlet', 'the coat', 'Walk back'] },
  { name: 'what can be said on it', save: VILLAGE, change: coat('on', 3), press: ['Hamlet', 'the coat', 'Walk back', 'Say something'] },
  { name: 'the bucket, once the coat has been left where it is', save: VILLAGE, change: (life) => { coat('hangs', 0)(life); Object.assign(village(life).bucket, { open: 1, whose: '', told: 0, put: false, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] }); }, press: ['Hamlet', 'The coat', 'Leave it there', 'can wait', 'The matter of the bucket', 'Say that you will hear it'] },
  { name: 'the habits', save: VILLAGE, press: ['Habits'] },
  ...[90, 101, 112, 123].map((down) => ({ name: `the habits, ${down} further down`, save: VILLAGE, press: ['Habits', down] })),
  { name: 'a habit that is written', save: VILLAGE, press: ['Habits', 'Write one from nothing'] },
  { name: 'two habits that are tried together', save: VILLAGE, beside: PAIR, press: ['Habits', 'Tried together'] },
  { name: 'two habits that are tried together, further down', save: VILLAGE, beside: PAIR, press: ['Habits', 'Tried together', 200] },
  { name: 'one of two that are tried together', save: VILLAGE, beside: PAIR, press: ['Habits', 'Tried together', 'at the field'] },
  // Where the list did not open there is no “Met last” to press.
  { name: 'a word from another place', save: VILLAGE, press: ['Habits', 'Write one from nothing', elsewhere, 'Met last'] },
  { name: 'words that have been tried where they stand', save: VILLAGE, begun: () => sends('snow', 'wood'), press: ['Habits', 'Go on with', opensList, triesSome, triesSome, triesSome, triesSome] },
  { name: 'a habit that somebody has already', save: VILLAGE, begun: ({ habits }) => { const { name, when, ifs, dos } = habits.find((x) => x.on)!; return { name, when, ifs, dos }; }, press: ['Habits', 'Go on with'], shows: '.have-already' },
  { name: 'the ennui', save: VILLAGE, press: ['Ennui'] },
  { name: 'the Chronicle', save: VILLAGE, press: ['Chronicle'] },
  { name: 'a night that is asked for', save: 'v21-asked-for-and-tried', press: ['Habits', 'They ask for'] },
  ...[40, 47, 54, 61, 200, 209].map((down) => ({ name: `a night that is asked for, ${down} further down`, save: 'v21-asked-for-and-tried', press: ['Habits', 'They ask for', down] })),
  { name: 'a habit for a night that is asked for', save: 'v21-asked-for-and-tried', press: ['Habits', 'They ask for', 'Write one for it'] },
];

/** The save as text. */
function text({ save, change, beside, begun }: Pick<Sight, 'save' | 'change' | 'beside' | 'begun'>): string {
  const it = read(readFileSync(new URL(`./saves/${save}.json`, import.meta.url), 'utf8'), game.pastimes);
  const life = structuredClone(it.life);
  change?.(life);
  return write({ ...it, life, ...(beside && { beside }), ...(begun && { begun: [{ draft: begun(life), from: blank('hamlet') }] }) });
}

let [home, server, chrome]: [string, PreviewServer | undefined, Browser | undefined] = ['', undefined, undefined];
const found = new Map<string, string[]>();

/** The game as it is found from a save, with whatever greets somebody put away. */
async function opens(sight: Pick<Sight, 'save' | 'change' | 'beside' | 'begun'>, size: (typeof SIZES)[number], url: string): Promise<Page> {
  const page = await chrome!.page(size);
  // What is kept for the game is put where nothing of it runs yet.
  await page.ask('Page.navigate', { url: `${url}icon.svg` });
  await until(page, () => location.pathname.endsWith('.svg') && document.readyState === 'complete');
  await on(page, (save) => localStorage.setItem('ennui', save), text(sight));
  await page.ask('Page.addScriptToEvaluateOnNewDocument', { source: `(${soon})()` });
  await page.ask('Page.navigate', { url });
  await until(page, () => !!document.querySelector('.tabs button'));
  await pause(500);
  // Whoever comes back is greeted.
  await on(page, () => document.querySelector<HTMLDialogElement>('dialog[open]')?.close());
  return page;
}
async function look(sight: Sight, size: (typeof SIZES)[number], url: string): Promise<string[]> {
  const page = await opens(sight, size, url);
  const missing: string[] = [];
  for (const x of sight.press) {
    await pause(500);
    if (typeof x === 'function') await on(page, x);
    else if (typeof x === 'number') await on(page, (x) => { document.querySelector('dialog[open]')!.scrollTop += x; }, x);
    else if (!(await press(page, x))) missing.push(`There is no “${x}” to press.`);
  }
  await pause(900);
  const lines = (await on(page, unreadable)).filter((x) => !(x.how === 'covered' && WAITS.test(x.at))).map((x) => `${x.how}: “${x.text}” (${x.by}), at ${x.at}`);
  if (sight.all && (await on(page, (all) => { const its = [...document.querySelectorAll(all)]; return its.length === 0 || its.some((it) => it.scrollHeight > it.clientHeight + 1 || [...it.querySelectorAll('.over, .under')].some((x) => x.checkVisibility())); }, sight.all))) missing.push(`Some of “${sight.all}” is out of sight.`);
  if (sight.shows && !(await on(page, (one) => !!document.querySelector(one)?.checkVisibility(), sight.shows))) lines.push(`${sight.shows} is not to be seen`);
  if (sight.whole && !(await on(page, (some) => [...document.querySelectorAll(some)].some((x) => { const [a, b] = [x.getBoundingClientRect(), x.closest('.panel')!.getBoundingClientRect()]; return a.top >= b.top - 1 && a.bottom <= b.bottom + 1; }), sight.whole))) lines.push(`none of ${sight.whole} is in sight as a whole`);
  if (process.env.ENNUI_PICTURES) {
    const { data } = await page.ask('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(process.env.ENNUI_PICTURES, `${sight.name}-${size.join('x')}.png`), Buffer.from(String(data), 'base64'));
  }
  await page.close();
  return [...missing, ...lines];
}

// Without a browser there is nothing to be seen, and where all tests have to pass there is one.
const seen = test.skipIf(!browser && !process.env.CI);
beforeAll(async () => {
  if (!browser) return;
  home = mkdtempSync(join(tmpdir(), 'ennui-built-'));
  await build({ logLevel: 'error', build: { outDir: home, emptyOutDir: true } });
  server = await preview({ logLevel: 'silent', build: { outDir: home }, preview: { port: 0, host: '127.0.0.1' } });
  chrome = await Browser.open(browser);
  const url = server.resolvedUrls!.local[0]!;
  const left = SIGHTS.flatMap((sight) => sizesOf(sight).map((size) => [sight, size] as const));
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let next; (next = left.shift());) found.set(`${next[0].name} ${next[1].join('x')}`, await look(...next, url));
  }));
}, 300_000);
afterAll(async () => {
  await chrome?.close();
  await server?.close();
  if (home) rmSync(home, { recursive: true, force: true });
});

for (const sight of SIGHTS) for (const size of sizesOf(sight))
  seen(`at ${size.join('x')} nothing is cut off, covered or too pale: ${sight.name}`, () => { expect(found.get(`${sight.name} ${size.join('x')}`)).toEqual([]); });

/** Somebody gives away a goose, with which what is in pencil over the table comes true, and somebody else has nearly all that they have waited for. */
function nearly({ pastimes, habits }: Life): void {
  const s = pastimes.bazaar!.s as Bazaar;
  for (const x of habits) x.on = false;
  const till = s.n + 90;
  Object.assign(s, { due: [], nail: null, sale: null, under: null, dud: '', pause: 0, asked: '', waits: '', told: { ...s.told, goat: 3, 'gets-play': 3 } });
  s.signs = { ...s.signs, up: ['is-old'], offer: [], aim: 'is-holds', got: 0, wet: false, hard: 0 };
  s.table = (['drum', 'goose', 'coat', null, null] as const).map((kind) => kind && { kind, since: s.n });
  s.guests = [{ id: 9002, name: 'Sal', road: 'sea', has: 'lock', other: 'thread', more: '', want: 'old', yours: 'letter', letter: 'is-old', till, because: '' }];
  s.sitters = [{ id: 9001, key: 'play', name: 'Mother Kelp', road: 'hills', since: s.n - 40, seen: true, wants: ['drum', 'old', 'coat'], till, ready: false }];
}
seen('what somebody has worked for is said as they do the last of it, and not what the press before that had still to say', async () => {
  const page = await opens({ save: 'v11-pastimes-3-and-6', change: nearly }, SIZES[0], server!.resolvedUrls!.local[0]!);
  const said = () => on(page, () => [...document.querySelectorAll<HTMLElement>('.voice p')].findLast((x) => x.checkVisibility())?.dataset.text ?? '');
  for (const x of ['Bazaar', 'A goose', 'Sal, from']) { expect(await press(page, x), x).toBe(true); await pause(300); }
  expect(await said()).toMatch(/^“Everything here is good for holding things/);
  for (const x of ['Mother Kelp', 'Give them all']) { expect(await press(page, x), x).toBe(true); await pause(300); }
  expect(await said()).toMatch(/^(The play was|In the second part|They have put on the play)/);
  await page.close();
});
seen('what somebody has worked for is not told on another page, and is there for whoever comes back in time', async () => {
  const page = await opens({ save: 'v11-pastimes-3-and-6', change: nearly }, SIZES[0], server!.resolvedUrls!.local[0]!);
  const isSaid = () => on(page, () => [...document.querySelectorAll('.voice p')].some((x) => x.checkVisibility() && x.textContent!.includes('a lock and thread')));
  /** So much later all at once. */
  const later = async (ms: number) => {
    await on(page, (ms) => { for (const clock of [Date, performance]) { const now = clock.now.bind(clock); clock.now = () => now() + ms; } }, ms);
    await pause(1200);
  };
  for (const x of ['Bazaar', 'A goose', 'Sal, from', 'Ember']) { expect(await press(page, x), x).toBe(true); await pause(300); }
  await later(20_000);
  expect(await isSaid()).toBe(false);
  await press(page, 'Bazaar');
  for (let n = 0; n < 3 && !(await isSaid()); n++) await later(9000);
  expect(await isSaid()).toBe(true);
  await page.close();
});

/** Everything that is asked once and for all, on a page or on a sheet, and what is pressed until it is. */
const FOR_LIFE: readonly Pick<Sight, 'name' | 'save' | 'change' | 'press'>[] = [
  { name: 'the hand', save: 'v10-pastime-1', change: (life) => { (life.pastimes.ember!.s as Ember).whys.asks = 'shield'; }, press: ['Ember', 'asks about your hand', 'asks about your hand'] },
  { name: 'the candle', save: 'v21-pastimes-1-3-4-and-5', change: (life) => { const s = life.pastimes.ember!.s as Ember; Object.assign(s, { kind: '', end: { ...s.end, open: 1, told: WATCHED, put: false } }); }, press: ['Ember', 'The next candle', () => { document.querySelector<HTMLElement>('.vigil .sit')!.click(); }] },
  { name: 'the coat', save: VILLAGE, change: coat('on', 3), press: ['Hamlet', 'the coat', 'Walk back', 'Say something'] },
  { name: 'the bucket', save: VILLAGE, change: (life) => { coat('hangs', 0)(life); Object.assign(village(life).bucket, { open: 1, whose: '', told: HEARD, put: false, sides: [{ name: 'Oda', trait: 'why' }, { name: 'Osk', trait: 'sings' }] }); }, press: ['Hamlet', 'Whose bucket is it', 'So whose is it'] },
  { name: 'the board', save: ALL, change: (life) => { const s = life.pastimes.statute!.s as Statute; s.how = ''; Object.assign(s.keep, { open: 1, by: 'Moss', told: HOURS, hour: { key: 'bell', of: 'Moss', ways: [], did: -1, free: true }, broke: [], marks: '000000' }); }, press: ['Statute', 'And then it is morning'] },
  { name: 'the sea', save: 'v21-pastimes-1-3-4-and-5', change: (life) => { Object.assign(shore(life).off, { how: '', on: true, begun: true, bare: true, open: 1 }); }, press: ['Tide', () => { document.querySelector<HTMLElement>('.day-off')!.click(); }, 'Be the sea again', 'Bend down'] },
];
seen.each(FOR_LIFE)('on a low screen whoever is asked for good sees how many answers there are, and how many lie below: $name', async ({ save, change, press: steps }) => {
  const page = await opens({ save, ...(change && { change }) }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of steps) { await pause(500); if (typeof x === 'function') await on(page, x); else expect(await press(page, x as string), String(x)).toBe(true); }
  await until(page, () => !!document.querySelector('.for-life'), 50);
  await pause(300);
  const now = () => on(page, () => {
    const bar = document.querySelector<HTMLElement>('.for-life')!;
    const [top, all] = [bar.getBoundingClientRect().top, [...bar.parentElement!.querySelectorAll('[aria-pressed]')]];
    return { says: bar.textContent!, isThere: bar.getBoundingClientRect().bottom <= innerHeight, n: all.length, below: all.filter((x) => x.firstElementChild!.getBoundingClientRect().bottom > top).length };
  });
  const first = await now();
  expect([first.isThere, first.n > 1, first.says]).toEqual([true, true, sayFirst(first.n, first.below)]);
  // Once all of them have been seen it has no more to tell, and then it says which is chosen.
  await on(page, () => { const d = document.querySelector('dialog[open]'); d?.scrollTo(0, d.scrollHeight); });
  await pause(300);
  expect(await now()).toMatchObject({ says: sayFirst(first.n), below: 0 });
  await on(page, () => { [...document.querySelectorAll<HTMLElement>('[aria-pressed]:has(~ .for-life)')].at(-1)!.click(); });
  expect((await now()).says).toMatch(/^So be it: /);
  await page.close();
});

seen('on a phone the picture of pastime 2 is as high whatever is asked, said or offered under it', async () => {
  for (const size of SIZES) {
    const high = [];
    for (const change of [quiet, fewer, beloved]) {
      const page = await opens({ save: VILLAGE, change }, size, server!.resolvedUrls!.local[0]!);
      await press(page, 'Hamlet');
      await pause(900);
      high.push(await on(page, () => document.querySelector('.places')!.clientHeight));
      await page.close();
    }
    expect(new Set(high).size, `${size}: ${high}`).toBe(1);
    // More than half of the screen is theirs.
    expect(high[0]! / size[1]).toBeGreaterThan(0.5);
  }
});

/** What stands on the page of pastime 8 on the low screen. */
const nextDoor = (page: Page) => on(page, () => ({
  strips: [...document.querySelectorAll('.nextdoor .eve canvas')].filter((x) => x.checkVisibility()).map((x) => x.clientHeight),
  names: [...document.querySelectorAll('.nextdoor .by-name button')].filter((x) => x.checkVisibility()).length,
}));
seen('on a low screen a strip of pastime 8 is high enough for its dots, however many evenings there are, and each of them can be drawn', async () => {
  for (const n of [1, 2, 3]) {
    const page = await opens({ save: ALL, change: evenings(n) }, SIZES[0], server!.resolvedUrls!.local[0]!);
    for (const x of ['Understudy', 'When the tallow runs low', 'Wick']) {
      if (x !== 'Understudy') expect(await press(page, x), x).toBe(true); else await press(page, x);
      await pause(700);
      const { strips, names } = await nextDoor(page);
      // Those that are not drawn have a name to be pressed.
      expect(names > 0 ? names : strips.length, `${n} ${x}`).toBe(n + 1);
      expect(Math.min(...strips), `${n} ${x}: ${strips}`).toBeGreaterThanOrEqual(40);
    }
    await page.close();
  }
});
seen('on a low screen whoever has read what came of a card in pastime 8 has all that is to be pressed there in sight', async () => {
  for (const [end, keys, save, change, ...more] of [['caught', 1, ALL, came('caught')], ['dark', 4, ALL, came('dark')], ['found', 5, 'v18-pastime-8', foundOut, 'Your wall']] as const) {
    const page = await opens({ save, change }, SIZES[0], server!.resolvedUrls!.local[0]!);
    for (const x of ['Understudy', ...more]) { await press(page, x); await pause(900); }
    const out = await on(page, () => [...document.querySelectorAll<HTMLElement>('.nextdoor button')].filter((x) => x.checkVisibility()).map((x) => { const { top, bottom } = x.getBoundingClientRect(); return { says: x.innerText, whole: top >= 0 && bottom <= innerHeight }; }));
    expect(out.filter((x) => !x.whole), end).toEqual([]);
    expect(out.length, end).toBe(keys);
    await page.close();
  }
});
seen('on a low screen every card on the wall of pastime 8 is whole as soon as somebody has gone on to it, and answers to a press there', async () => {
  for (const n of [1, 2, 3]) {
    const page = await opens({ save: 'v18-pastime-8', change: evenings(n) }, SIZES[0], server!.resolvedUrls!.local[0]!);
    await press(page, 'Understudy');
    await pause(900);
    const reached = await on(page, async () => {
      const all = [...document.querySelectorAll<HTMLElement>('.nextdoor .papered > button')];
      const met = new Set<HTMLElement>();
      for (let i = 0; i < 9; i++) {
        for (const x of all) { const r = x.getBoundingClientRect(); if ([r.top + 4, r.bottom - 4].every((y) => document.elementFromPoint(r.x + r.width / 2, y)?.closest('button') === x)) met.add(x); }
        const down = document.querySelector<HTMLElement>('.nextdoor .goes-on > .under');
        if (!down?.checkVisibility()) break;
        down.click();
        await new Promise((done) => { setTimeout(done, 500); });
      }
      return { all: all.length, met: met.size };
    });
    expect(reached.met, `${n}`).toBe(reached.all);
    expect(reached.all).toBeGreaterThan(5);
    await page.close();
  }
});

seen('one press brings the answers back to whoever has looked through the rest, and only keys ring what has the focus', async () => {
  const page = await opens({ save: VILLAGE, change: beloved }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Hamlet', 'can wait']) {
    await pause(500);
    expect(await press(page, x), x).toBe(true);
  }
  await pause(500);
  const now = () => on(page, () => ({ answers: document.querySelector('.answers')!.checkVisibility(), focus: !!document.activeElement!.closest('.answers'), ring: getComputedStyle(document.activeElement!).outlineStyle, says: document.querySelector('.voice')!.textContent!.includes('You pressed') }));
  expect((await now()).answers).toBe(false);
  expect(await press(page, 'What you can say to that')).toBe(true);
  await pause(300);
  expect(await now()).toEqual({ answers: true, focus: true, ring: 'none', says: false });
  await page.ask('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  expect((await now()).ring).toBe('solid');
  await page.close();
});

seen('where an evening of pastime 2 runs on below on a low screen there is a key that says so and leads to it', async () => {
  const page = await opens({ save: VILLAGE, change: long }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Hamlet', 'can wait', 'Sit up']) {
    expect(await press(page, x), x).toBe(true);
    await pause(700);
  }
  const spoken = () => on(page, () => { const it = document.querySelector('.evening .spoken')!; return { at: it.scrollTop, left: it.scrollHeight - it.clientHeight - it.scrollTop, goesOn: [...document.querySelectorAll('.evening [data-at="under"]')].some((x) => x.checkVisibility()) }; });
  let now = await spoken();
  expect(now.goesOn).toBe(true);
  // Each press goes on by most of a window, and how much is said goes by the day.
  for (let n = 0; n < 3 && now.goesOn; n++) {
    expect(await press(page, '▾')).toBe(true);
    // It goes there smoothly, and slowly where the machine has much to do.
    for (let [was, still] = [-1, 0]; still < 3;) { await pause(100); now = await spoken(); still = now.at === was ? still + 1 : 0; was = now.at; }
  }
  expect(now.goesOn).toBe(false);
  expect(now.left).toBeLessThanOrEqual(HARDLY);
  await page.close();
});

seen('over one of one’s own that is put beside another there are the nights with both, and with each by itself', async () => {
  const page = await opens({ save: VILLAGE, beside: { ...PAIR, drafts: PAIR.drafts.slice(0, 1) } }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Habits', 'Tried together', 'Put one of yours beside it']) {
    expect(await press(page, x)).toBe(true);
    await pause(500);
  }
  await on(page, () => document.querySelector<HTMLElement>('dialog[open] details .in-hand .wide')!.click());
  await until(page, () => !!document.querySelector('dialog[open] .editor'));
  expect(await on(page, () => [...document.querySelectorAll('.pair th')].map((x) => x.textContent))).toEqual(['both', 'only “Put whoever is idle at the wood”', 'only this one']);
  await page.close();
});

seen('over the cards for a night that is asked for a word that is tried says of how many of the four nights it does, and the list stays open', async () => {
  const page = await opens({ save: 'v21-asked-for-and-tried' }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Habits', 'They ask for', 'Strike a match']) {
    expect(await press(page, x)).toBe(true);
    await pause(500);
  }
  await on(page, opensList);
  await on(page, triesSome);
  await until(page, () => /^[0-4]\/4$/.test(document.querySelector('.finder .try-it.known')?.textContent ?? ''), 600);
  expect(await on(page, () => document.querySelector('.finder .came:not(:empty)')!.textContent)).toMatch(/^[0-4] of 4 nights would do\./);
  await page.close();
}, 120_000);

seen('a word that has been tried has its sentence on top of the list and only its number in its own place, where it is still read aloud', async () => {
  const page = await opens({ save: VILLAGE, begun: () => sends('snow', 'wood') }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Habits', 'Go on with']) {
    expect(await press(page, x)).toBe(true);
    await pause(500);
  }
  await on(page, opensList);
  await on(page, triesSome);
  await until(page, () => !!document.querySelector('.finder .try-it.known'), 600);
  // Until the list is opened again it stands nowhere else.
  expect(await on(page, () => [...document.querySelectorAll('.finder .tried-word:has(.known) .came')].some((x) => x.textContent !== ''))).toBe(true);
  await on(page, () => document.querySelector<HTMLDialogElement>('.finder')!.close());
  await pause(300);
  await on(page, opensList);
  const places = await on(page, () => [...document.querySelectorAll('.finder .tried-word:has(.known)')].map((x) => ({ top: x.closest('details')?.querySelector('summary')!.textContent!.startsWith('Tried on these cards') ?? false, word: x.querySelector('.word')!.textContent, number: x.querySelector('.try-it')!.textContent, says: x.querySelector('.came')!.textContent, label: x.querySelector('.try-it')!.getAttribute('aria-label')! })));
  const [onTop, others] = [places.filter((x) => x.top), places.filter((x) => !x.top)];
  // The word on the cards is among them once it has its answer.
  expect(onTop.length).toBeGreaterThan(0);
  expect(new Set(others.map((x) => x.word))).toEqual(new Set(onTop.map((x) => x.word)));
  for (const x of onTop) expect(x.says, x.word!).not.toBe('');
  for (const x of others) {
    expect(x).toMatchObject({ number: onTop.find((y) => y.word === x.word)!.number, says: '' });
    expect(x.label).toMatch(/^“.+”: .+\. \S.+\.$/);
  }
  await page.close();
}, 120_000);

seen('whoever closes the sheet over the second of two finds it on the page of habits', async () => {
  const page = await opens({ save: VILLAGE, beside: { ...PAIR, drafts: PAIR.drafts.slice(0, 1) } }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const x of ['Habits', 'Tried together', 'Write another beside it']) {
    expect(await press(page, x)).toBe(true);
    await pause(500);
  }
  await on(page, () => {
    const list = document.querySelector<HTMLSelectElement>('dialog[open] .editor select')!;
    list.value = [...list.options].find((x) => x.text === 'the snow goes')!.value;
    list.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await on(page, () => document.querySelector<HTMLDialogElement>('dialog[open]')!.close());
  await press(page, 'Habits');
  await pause(500);
  expect(await on(page, () => document.querySelector('dialog[open] .begun')?.textContent)).toContain('the snow goes');
  expect(await on(page, () => document.querySelector('dialog[open]')!.textContent)).toContain('Tried together: 1');
  await page.close();
});

seen('in pastime 4 a stroke does what the hand is for, and a hand that is for that already says so', async () => {
  const page = await opens({ save: 'v21-pastimes-1-3-4-and-5', change: (life) => { Object.assign(shore(life), { bucket: 's', choice: '', waits: '' }); } }, SIZES[1], server!.resolvedUrls!.local[0]!);
  await press(page, 'Tide');
  await pause(900);
  const hand = () => on(page, () => ({ tool: document.querySelector('.tools [aria-pressed="true"]')!.textContent, says: document.querySelector('.says')!.textContent! }));
  /** Down and up again on a square near the middle. */
  const strokes = async (across: number) => {
    const at = await on(page, (across) => { const r = document.querySelector('.chart')!.getBoundingClientRect(); return { x: r.x + r.width * across, y: r.y + r.height * 0.5 }; }, across);
    for (const type of ['mousePressed', 'mouseReleased']) await page.ask('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
    await pause(200);
  };
  await press(page, 'Heap');
  await strokes(0.4);
  expect(await hand()).toMatchObject({ tool: 'Heap', says: expect.stringContaining('The bucket is empty.') });
  await strokes(0.6);
  expect(await hand()).toMatchObject({ tool: 'Heap', says: expect.stringContaining('The bucket is empty.') });
  await press(page, 'The bucket');
  await press(page, 'Heap');
  expect(await hand()).toMatchObject({ tool: 'Heap', says: expect.stringContaining('Your hand is for heaping things up.') });
  await page.close();
});

seen('in pastime 4 a stroke that would drive somebody off says so before it is made, and what is on its way is called what it is', async () => {
  const page = await opens({ save: 'v5-second-life-finished', change: (life) => {
    const s = shore(life);
    const { march } = s;
    letter(life);
    s.march = { ...march!, at: -1, next: s.t + 999 };
    Object.assign(s.post!, { no: LETTERS, story: true, bed: [...s.ground] });
    s.folk.heron!.at = 8 * 12 + 6;
    s.bucket = 's';
  } }, SIZES[0], server!.resolvedUrls!.local[0]!);
  await press(page, 'Tide');
  await pause(900);
  expect(await on(page, () => document.querySelector('.ask button')!.textContent)).toMatch(/^Let the parcel go/);
  const at = await on(page, () => { const r = document.querySelector('.chart')!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.ask('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', clickCount: 1 });
  await pause(200);
  expect(await on(page, () => document.querySelector('.says')!.textContent)).toMatch(/^The heron would leave\. .*Then it would/);
  expect(await on(page, () => document.querySelector('[aria-label^="About the heron"]')!.getAttribute('aria-label'))).toBe('About the heron');
  await page.close();
});

seen('in pastime 4 a letter can be let go wherever its button is pressed, and waits while somebody crosses the shore', async () => {
  for (const crosses of [false, true]) {
    const page = await opens({ save: 'v5-second-life-finished', change: (life) => {
      const s = shore(life);
      const { march } = s;
      letter(life);
      s.march = { ...march!, at: crosses ? 85 : -1, from: 85, to: 116, dir: 0, turns: 1, n: 5, walks: false, next: s.t + 999 };
    } }, SIZES[0], server!.resolvedUrls!.local[0]!);
    await press(page, 'Tide');
    await pause(900);
    // Somebody who cannot stay is asked after first, and whoever presses the letter comes back to it.
    if (!crosses) await press(page, 'About the letter');
    await pause(200);
    const keys = await on(page, () => [...document.querySelectorAll<HTMLElement>('.ask button')].map((x) => {
      const r = x.getBoundingClientRect();
      return { key: x.dataset.key, under: [r.top + 3, r.bottom - 3].map((y) => document.elementFromPoint(r.x + r.width / 2, y)?.closest('button') === x) };
    }));
    expect(keys).toEqual([{ key: crosses ? 'march' : 'send', under: [true, true] }]);
    await page.close();
  }
});

/** The page of habits with all that are in the village on it, on a real clock. */
const heaped = async (sight: Pick<Sight, 'save' | 'change'>): Promise<Page> => {
  const page = await opens(sight, SIZES[0], server!.resolvedUrls!.local[0]!);
  await press(page, 'Habits');
  await pause(300);
  return page;
};
seen('where there are no nights to go by a heap has no press for what could rest', async () => {
  const page = await heaped({ save: 'v12-pastime-2', change: (life) => { life.habits = [...life.habits, ...life.habits.map((x) => ({ ...x, id: x.id + 1000 }))]; } });
  const found = await on(page, () => {
    for (const x of document.querySelectorAll<HTMLDetailsElement>('dialog[open] .by-place')) x.open = true;
    return { heaps: document.querySelectorAll('.heap').length, empty: [...document.querySelectorAll('.heap button')].filter((x) => x.checkVisibility() && (x.textContent === '' || x.textContent === 'Only some of them')).length };
  });
  expect(found.heaps).toBeGreaterThan(0);
  expect(found.empty).toBe(0);
  await page.close();
});
seen('whoever has looked for habits keeps what they have found while the page finds out which could rest, and those are marked after that', async () => {
  const page = await heaped({ save: 'v6-last-night', change: (life) => { life.wonder = 9999; } });
  const now = () => on(page, () => ({
    // A heap that is known by now is out of sight while somebody looks for something.
    known: [...document.querySelectorAll('.heap > summary .does')].filter((x) => /^\d+ could rest: see which$/.test(x.textContent!)).length,
    said: Number(/^\d+/.exec(document.querySelector('.find-one > .note')!.textContent!)?.[0]), rows: document.querySelectorAll('.find-one .habit').length,
  }));
  await on(page, () => { const field = document.querySelector<HTMLInputElement>('.find-one input')!; field.value = 'Field'; field.dispatchEvent(new Event('input')); });
  const before = await now();
  expect(before.rows).toBeGreaterThan(4);
  expect(before.rows).toBe(before.said);
  await until(page, () => [...document.querySelectorAll('.heap > summary .does')].some((x) => /^\d+ could rest: see which$/.test(x.textContent!)), 900);
  expect((await now()).rows).toBe(before.rows);
  await on(page, () => { const field = document.querySelector<HTMLInputElement>('.find-one input')!; field.value = ''; field.dispatchEvent(new Event('input')); field.blur(); });
  await on(page, () => { for (const x of document.querySelectorAll<HTMLDetailsElement>('.folded-up > .by-place, .heap')) x.open = true; });
  await until(page, () => [...document.querySelectorAll('.heap .does')].some((x) => /^\d+ could rest: see which$/.test(x.textContent!)), 900);
  const heaps = await on(page, () => [...document.querySelectorAll('.heap')].map((x) => ({ says: Number(/(\d+) could rest: see which$/.exec(x.querySelector('.does')!.textContent!)?.[1] ?? 0), marked: x.querySelectorAll('.spare .habit').length })));
  for (const { says, marked } of heaps) expect(marked).toBe(says);
  await page.close();
}, 120_000);

seen('whose doing something is can be asked where there are many habits, and no error comes of it', async () => {
  const page = await opens({ save: 'v6-last-night' }, SIZES[0], server!.resolvedUrls!.local[0]!);
  await on(page, () => {
    const wrong: string[] = Object.assign(globalThis, { wrong: [] }).wrong;
    // That something is measured a frame later is told as an error too, and none has come of it.
    addEventListener('error', (e) => { if (!e.message.startsWith('ResizeObserver loop')) wrong.push(e.message); });
  });
  // Whoever has looked for one before that has it still.
  await press(page, 'Habits');
  await on(page, () => { const field = document.querySelector<HTMLInputElement>('.find-one input')!; field.value = 'Field'; field.dispatchEvent(new Event('input')); document.querySelector<HTMLDialogElement>('dialog[open]')!.close(); });
  await press(page, 'Hamlet');
  await pause(500);
  await press(page, 'What the Field is for');
  await pause(300);
  expect(await press(page, 'Whose doing is this?')).toBe(true);
  // The last night has been gone through once it is known what each of them did there.
  await until(page, () => { const it = document.querySelector('dialog[open] .by-place'); return !!it && !it.textContent!.includes('goes through your last absence'); }, 900);
  await pause(1000);
  expect(await on(page, () => (globalThis as unknown as { wrong: string[] }).wrong)).toEqual([]);
  expect(await on(page, () => { document.querySelector<HTMLElement>('dialog[open] .by-place p .who-did')!.click(); return document.querySelectorAll('dialog[open] .habit[open]').length; })).toBe(1);
  expect(await on(page, () => (globalThis as unknown as { wrong: string[] }).wrong)).toEqual([]);
  await page.close();
}, 120_000);

seen('one press leads back to the warmest words, and what is put aside is there again until it is thrown away', async () => {
  const page = await heaped({ save: VILLAGE });
  /** Each step waits until there is what it presses or chooses from: a machine may be busy with the nights, and a press that did nothing has to be told from one that was too early. */
  const goes = async (name: string) => { for (let n = 0; !(await press(page, name)); n++) { if (n === 100) throw new Error(`There has never been a “${name}” to press.`); await pause(100); } };
  const listed = async (called: string) => { for (let n = 0; !(await on(page, (called) => [...document.querySelectorAll('.editor select')].some((x) => x.getAttribute('aria-label') === called), called)); n++) { if (n === 100) throw new Error(`There has never been a list “${called}”.`); await pause(100); } };
  const choose = async (called: string, value: string) => { await listed(called); await on(page, ([called, value]) => {
    const list = [...document.querySelectorAll<HTMLSelectElement>('.editor select')].find((x) => x.getAttribute('aria-label') === called)!;
    list.value = value;
    list.dispatchEvent(new Event('change'));
  }, [called, value] as const); };
  const where = () => on(page, () => [...document.querySelectorAll<HTMLSelectElement>('.editor select')].find((x) => x.getAttribute('aria-label') === 'to')!.value);
  const goesOn = () => on(page, () => [...document.querySelectorAll('.begun')].filter((x) => x.textContent!.startsWith('Go on with what you were writing')).length);
  const judged = () => until(page, () => /than what you have|All in all the night/.test(document.querySelector('.editor .ahead')!.textContent!) && !document.querySelector('.editor .not-known'), 600);
  await goes('Write one from nothing');
  await choose('What to wait for', 'hamlet.grown');
  await goes('What to do');
  await goes('put …');
  await choose('who', '@it');
  await choose('to', 'wood');
  await judged();
  await choose('to', 'field');
  await until(page, () => document.querySelector('.warmth')!.textContent!.startsWith('Colder'), 600);
  await goes('Back to the warmest');
  expect(await where()).toBe('wood');
  await goes('Not now');
  expect(await goesOn()).toBe(1);
  await goes('Go on with what you were writing');
  expect(await where()).toBe('wood');
  await goes('Throw it away');
  expect(await goesOn()).toBe(0);
  await page.close();
}, 120_000);

seen('over the cards of a phone there is no empty place, and of a night that is asked for only its numbers stay in sight', async () => {
  const page = await opens({ save: 'v21-asked-for-and-tried' }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const name of ['Habits', 'They ask for', 'Write one for it']) { await press(page, name); await pause(300); }
  await until(page, () => !!document.querySelector('dialog[open] .editor .card'));
  /** How much of the sheet stands over the cards once they have been moved up. */
  const top = await on(page, () => { const sheet = document.querySelector<HTMLElement>('dialog[open]')!; sheet.style.maxHeight = '400px'; sheet.scrollBy(0, 600); return [...document.querySelectorAll('dialog[open] table')].map((x) => x.getBoundingClientRect().bottom).at(0)! - sheet.getBoundingClientRect().top; });
  // The name of the sheet, and two lines of numbers.
  expect(top).toBeGreaterThan(60);
  expect(top).toBeLessThan(150);
  await page.close();
  // On a first evening there is nothing to say yet of a habit that nobody has changed.
  const early = await opens({ save: 'v14-pastime-2' }, SIZES[0], server!.resolvedUrls!.local[0]!);
  for (const name of ['Habits', 'Put whoever is idle', 'Rewrite it']) { await press(early, name); await pause(300); }
  await until(early, () => !!document.querySelector('dialog[open] .editor .card'));
  expect(await on(early, () => [...document.querySelectorAll<HTMLElement>('dialog[open] .last-night.ahead')].map((x) => x.checkVisibility() && x.innerText.trim() === ''))).toEqual([false]);
  await early.close();
}, 60_000);

seen('what somebody has written for a slate, or copied from a habit of theirs, never says that it came by itself and that they have not looked at it', async () => {
  const page = await opens({ save: 'v21-asked-for-and-tried' }, SIZES[0], server!.resolvedUrls!.local[0]!);
  const said = () => on(page, () => [...document.querySelectorAll('.editor .card.as-it-came .left-over')].map((x) => x.textContent!));
  /** Whoever has said something else on one of the cards sees which of the others are still as they came. */
  const changes = () => on(page, () => { const list = document.querySelector<HTMLSelectElement>('.editor .card.do select:last-of-type')!; list.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); list.value = [...list.options].find((x) => !x.selected && x.value !== '')!.value; list.dispatchEvent(new Event('change')); });
  await press(page, 'Habits');
  await pause(500);
  await press(page, 'They ask for');
  await until(page, () => !!document.querySelector('[data-row="s2"] .wide'));
  await on(page, () => document.querySelector<HTMLElement>('[data-row="s2"] .wide')!.click());
  await until(page, () => !!document.querySelector('.editor .card.if'));
  // What the nights were before is read beside what they are now, and is not much smaller.
  expect(await on(page, () => { const [now, was] = ['span', 'small'].map((x) => parseFloat(getComputedStyle(document.querySelector(`.nights-asked td ${x}`)!).fontSize)); return was! / now!; })).toBeGreaterThan(0.85);
  await changes();
  expect([await said(), await on(page, () => document.querySelectorAll('.editor .as-it-came').length)]).toEqual([[], 0]);
  await on(page, () => document.querySelector<HTMLDialogElement>('dialog[open]')!.close());
  await press(page, 'Habits');
  await until(page, () => !!document.querySelector('.habit .card.if'));
  await on(page, () => [...document.querySelector('.habit .card.if')!.closest('.habit')!.querySelectorAll<HTMLElement>('button')].find((x) => x.textContent === 'Copy')!.click());
  await until(page, () => !!document.querySelector('.editor .card.if'));
  await changes();
  // What stays on it is paid for, so that it is on it is said.
  const all = await said();
  expect(all.length).toBeGreaterThan(0);
  expect(new Set(all)).toEqual(new Set(['you have that on another habit as well']));
  await page.close();
});

seen('a habit for what a hand can only do at times is on offer at any time, and can be had then', async () => {
  const change = (life: Life) => {
    Object.assign(life, { habits: [], ennui: 50 });
    life.tired['ember.light'] = 8;
  };
  const page = await opens({ save: 'v6-pastime-1', change }, SIZES[0], server!.resolvedUrls!.local[0]!);
  await press(page, 'Ember');
  await until(page, () => !!document.querySelector('.deed'));
  // It is light, and there is no match to be struck.
  expect(await on(page, () => [...document.querySelectorAll('.deed')].map((x) => x.textContent!).filter((x) => x.startsWith('strike')))).toEqual([]);
  await until(page, () => document.querySelector('.offers .others')!.checkVisibility());
  await on(page, () => document.querySelector<HTMLElement>('.offers .others')!.click());
  // It says when that would be done.
  expect(await on(page, () => [...document.querySelectorAll('.on-offer button')].map((x) => x.textContent!).filter((x) => x.startsWith('Never strike')))).toEqual([expect.stringContaining('when it is dark')]);
  expect(await press(page, 'Never strike a match again')).toBe(true);
  expect(await press(page, 'So be it')).toBe(true);
  await press(page, 'Habits');
  await until(page, () => [...document.querySelectorAll('dialog[open] .habit')].some((x) => x.textContent!.includes('Strike a match')));
  // It is had, and not on offer any more. What has been read aloud of it stands there unseen for a few seconds, whatever has become of it.
  expect(await on(page, () => [...document.querySelectorAll('.offers button')].map((x) => x.textContent).join(' / '))).not.toContain('Never strike');
  await page.close();
});

seen('what cannot be read is found', async () => {
  const page = await chrome!.page(SIZES[0]);
  await on(page, () => {
    document.body.innerHTML = `<div id="game" style="position: fixed; inset: 0; overflow: hidden; background: #fff; color: #000; font: 16px/20px serif">
      <p class="fine">All of this can be read.</p>
      <p class="short" style="height: 26px; overflow: hidden; width: 90px; margin: 0">Two lines of a text, of which one is cut through.</p>
      <p class="under" style="margin: 0">What lies below.</p><i class="lid" style="position: relative; top: -20px; display: block; height: 14px; width: 60px; background: #ccc"></i>
      <p class="wide" style="position: absolute; top: 200px; left: ${innerWidth - 40}px; white-space: nowrap">It goes on over the edge.</p>
      <b style="position: absolute; top: 300px; left: 10px">One text</b><b style="position: absolute; top: 304px; left: 20px">and another</b>
      <button class="full" style="position: absolute; top: 340px; left: 10px; width: 60px; height: 40px; padding: 0; border: 1px solid; font: inherit; white-space: nowrap">More than it holds</button>
      <div style="background: #fff"><p class="faint" style="color: #aaa">It is too pale.</p></div></div>`;
  });
  expect((await on(page, unreadable)).map(({ how, at }) => `${how} ${at}`).sort()).toEqual(['border .full', 'covered .under', 'cut .short', 'outside .wide', 'over b', 'pale div .faint']);
  await page.close();
});

seen('the rows of a text are its lines, and not the paragraphs that they are in', async () => {
  const page = await chrome!.page(SIZES[0]);
  await page.ask('Runtime.evaluate', { expression: `var rowsOf = ${rowsOf}` });
  const high = await on(page, () => {
    document.body.innerHTML = '<div><div style="width: 200px; font: 16px/20px serif"><p>One of them has gone to look, <b>and nobody has asked</b> where that was to be, or whether.</p></div></div>';
    const rows = (globalThis as unknown as { rowsOf(x: Element): { getBoundingClientRect(): DOMRect }[] }).rowsOf(document.body);
    return rows.map((x) => x.getBoundingClientRect().height);
  });
  expect(high.length).toBeGreaterThan(2);
  // A paragraph of three lines among them would be cut off as a whole, and none of its lines by itself.
  expect(Math.max(...high)).toBeLessThan(30);
  await page.close();
});
