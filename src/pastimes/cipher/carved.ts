import type { Habit } from '../../core/types.ts';
import { clause, isDoing, isNamed, isThing, takesTwo, type Clause, type Doing, type Thing } from './tongue.ts';
import { apply, bareYard, isBody, lit, twin, well, YARD } from './yard.ts';

/** What a habit comes to on a wall, where there are only the words of this language for it: each time something happens, let something be done. */
export interface Carved {
  /** The habit as it was called, and which it was. */
  id: number;
  name: string;
  /** When it was chosen. */
  at?: number;
  when: Clause;
  then: Clause;
  /** What tells it from others that do the same: whom it is about. */
  also?: Clause;
  /** What there was to say of it when it was chosen, and how many there were of its like. */
  why?: Why;
  n?: number;
}
export type Why = 'most' | 'first' | 'newest' | 'never' | 'alike';

/** Who stands for each place, for whatever has no words of its own below. */
const WHO: Readonly<Record<string, Thing>> = { ember: 'fire', hamlet: 'bird', bazaar: 'cat', tide: 'water', skirmish: 'wind', statute: 'stone', cipher: 'stone', understudy: 'moon', own: 'door' };
/**
 * What there is to wait for, by its place and name: who, and what they do. It is always something that happens, since a line is kept each time it does. The words are few, and somebody has done what they could with them. Nobody eats
 * and nobody becomes anything here: beside the sign for the player, at the head of the line, that would say something else.
 */
export const WHEN: Readonly<Record<string, string>> = {
  'ember.brim': 'fire rise', 'ember.draught': 'wind come', 'ember.door': 'door sing', 'ember.smoke': 'fire grow', 'ember.low': 'fire shrink', 'ember.dark': 'fire sleep', 'ember.half': 'fire fall', 'ember.moth': 'bird come', 'ember.thief': 'cat come', 'ember.fox': 'cat rise',
  'ember.letter': 'door grow', 'ember.sit': 'door fall', 'ember.murmur': 'door sing', 'ember.gasp': 'wind rise', 'ember.laugh': 'door rise', 'ember.hush': 'wind sleep', 'ember.yawn': 'door sleep', 'ember.raised': 'door grow',
  'hamlet.grown': 'bird grow', 'hamlet.died': 'bird go', 'hamlet.quarrel': 'bird sing', 'hamlet.wish': 'bird rise', 'hamlet.strike': 'bird sleep', 'hamlet.last': 'tree sleep', 'hamlet.hungry': 'tree shrink', 'hamlet.scant': 'water come', 'hamlet.cold': 'fire shrink', 'hamlet.thins': 'tree shrink',
  'hamlet.tired': 'tree go', 'hamlet.ebb': 'bird shrink', 'hamlet.cough': 'bird shrink', 'hamlet.snow': 'water fall', 'hamlet.frost': 'moon grow', 'hamlet.thaw': 'water go', 'hamlet.dark': 'moon go', 'hamlet.dawn': 'moon come', 'hamlet.lost': 'stone go',
  'hamlet.few': 'tree fall', 'hamlet.ending': 'bird fall', 'hamlet.shows': 'bird come', 'hamlet.post': 'door grow', 'hamlet.asked': 'stone sing', 'hamlet.tells': 'bird !sleep', 'hamlet.word': 'bird come', 'hamlet.beaten': 'stone sing', 'hamlet.eve': 'moon rise', 'hamlet.bowl': 'cat shrink', 'hamlet.seed': 'tree come', 'hamlet.why': 'stone sing',
  'bazaar.comes': 'cat come', 'bazaar.back': 'cat rise', 'bazaar.going': 'cat go', 'bazaar.sits': 'cat fall', 'bazaar.ready': 'cat grow', 'bazaar.bare': 'stone go', 'bazaar.still': 'stone sleep', 'bazaar.turns': 'water sleep', 'bazaar.eaten': 'cat grow', 'bazaar.goat': 'cat sing', 'bazaar.hoarse': 'wind sleep',
  'bazaar.worn': 'door sleep', 'bazaar.shut': 'door sleep', 'bazaar.fashion': 'moon grow', 'bazaar.wakeful': 'moon rise', 'bazaar.mumbles': 'cat sleep', 'bazaar.sale': 'stone come', 'bazaar.uneasy': 'stone rise', 'bazaar.money': 'moon shrink', 'bazaar.bust': 'moon fall', 'bazaar.dust': 'wind come', 'bazaar.card': 'door come', 'bazaar.lured': 'cat go', 'bazaar.idle': 'cat sleep',
  'tide.turn': 'water fall', 'tide.full': 'water grow', 'tide.choked': 'water sleep', 'tide.broke': 'water come', 'tide.rain': 'water fall', 'tide.spate': 'water rise', 'tide.isle': 'stone rise', 'tide.glint': 'stone come', 'tide.came': 'bird come', 'tide.gone': 'bird go', 'tide.nest': 'bird rise',
  'tide.dammed': 'tree grow', 'tide.bell': 'stone sing', 'tide.hush': 'stone sleep', 'tide.knock': 'water come', 'tide.sign': 'stone come', 'tide.waits': 'stone rise', 'tide.ready': 'bird sing', 'tide.halt': 'bird sleep', 'tide.level': 'bird fall', 'tide.round': 'bird rise', 'tide.listens': 'water sleep', 'tide.posted': 'tree come',
  'skirmish.edge': 'wind come', 'skirmish.held': 'wind go', 'skirmish.lost': 'wind grow', 'skirmish.quiet': 'wind sleep', 'skirmish.other': 'moon come', 'skirmish.stare': 'wind rise', 'skirmish.home': 'bird go', 'skirmish.ponders': 'bird sing', 'skirmish.like': 'wind sing',
  'statute.round': 'cat rise', 'statute.wrong': 'cat grow', 'statute.without': 'door sleep', 'statute.clash': 'stone fall', 'statute.petition': 'stone come', 'statute.forgot': 'stone go', 'statute.other': 'cat come', 'statute.over': 'moon come', 'statute.dull': 'stone sleep', 'statute.upended': 'stone rise', 'statute.dared': 'cat sing', 'statute.owed': 'cat sleep', 'statute.sides': 'cat sing', 'statute.astray': 'cat shrink', 'statute.brink': 'cat fall',
  'cipher.stone': 'stone come', 'cipher.dark': 'fire sleep', 'cipher.asleep': 'cat sleep', 'cipher.gone': 'bird go', 'cipher.flood': 'water grow', 'cipher.gale': 'wind grow', 'cipher.blaze': 'fire grow', 'cipher.stalk': 'cat come', 'cipher.odd': 'moon fall', 'cipher.worn': 'stone sing', 'cipher.grand': 'cat grow', 'cipher.cutout': 'stone sleep', 'cipher.frayed': 'stone shrink', 'cipher.enough': 'bird rise',
  'cat.lies': 'cat fall', 'cat.up': 'cat rise', 'past.knock': 'door sing', 'past.crowd': 'door come', 'echo.echo': 'me sing', 'thanks.sulks': 'cat sleep', 'children.born': 'bird come', 'children.awake': 'moon sing', 'foretold.ill': 'stone sing', 'nudge.wall': 'stone shrink', 'turns.spoilt': 'stone fall', 'tasks.rings': 'stone sing', 'tasks.called': 'bird sing', 'tasks.nobody': 'door sleep', 'own.one': 'door come', 'own.one-up': 'door rise', 'own.two': 'door grow', 'own.two-up': 'door shrink', 'own.three': 'door sing', 'own.three-up': 'door go',
  'understudy.evening': 'moon come', 'understudy.back': 'stone come', 'understudy.written': 'stone sing', 'understudy.own': 'moon rise', 'understudy.home': 'moon fall', 'understudy.done': 'moon go', 'understudy.page': 'stone rise', 'understudy.fits': 'stone sleep', 'understudy.found': 'bird come',
  'heart.a': 'moon sing', 'heart.b': 'moon rise', 'heart.c': 'moon come', 'heart.d': 'moon grow', 'heart.e': 'moon sleep', 'heart.f': 'moon fall', 'heart.g': 'moon shrink', 'heart.h': 'moon go',
};
/** What there is to do, in the same way, with a “!” before what is not to be done. “me” is the player. */
export const THEN: Readonly<Record<string, string>> = {
  'ember.write': 'stone go', 'ember.shield': 'fire !sleep', 'ember.trim': 'fire shrink', 'ember.feed': 'fire grow', 'ember.light': 'fire come', 'ember.kindle': 'fire rise', 'ember.moth': 'bird go', 'ember.thief': 'cat go', 'ember.fox': 'cat fall', 'ember.show': 'wind sing', 'ember.hold': 'wind come', 'ember.lower': 'wind go', 'ember.wait': 'wind !sing',
  'hamlet.put': 'bird go', 'hamlet.tell': 'me sing', 'hamlet.keep': 'bird !go', 'hamlet.promise': 'me !go', 'hamlet.release': 'me go', 'hamlet.lend': 'bird !go', 'hamlet.offer': 'me come', 'hamlet.candle': 'me !sleep', 'hamlet.heed': 'me sleep', 'hamlet.feast': 'bird eat tree', 'hamlet.without': 'bird !eat tree', 'hamlet.thin': 'tree !shrink', 'hamlet.lie': 'tree sleep', 'hamlet.leave-grain': 'tree go', 'hamlet.leave-wood': 'tree fall', 'hamlet.leave-goat': 'cat go', 'hamlet.carry': 'water come', 'hamlet.cradle': 'bird sleep', 'hamlet.seed-keep': 'tree !go', 'hamlet.seed-eat': 'tree shrink', 'hamlet.why-mouths': 'bird shrink', 'hamlet.why-hands': 'bird grow', 'hamlet.why-winter': 'water sleep', 'hamlet.why-goat': 'cat sing',
  'bazaar.swap': 'stone become cat', 'bazaar.hand': 'stone go', 'bazaar.wave': 'cat go', 'bazaar.stow': 'stone fall', 'bazaar.hold': 'stone !go', 'bazaar.loose': 'stone go', 'bazaar.cry': 'me sing', 'bazaar.turn': 'door grow', 'bazaar.drop': 'stone fall', 'bazaar.remind': 'cat come',
  'bazaar.across': 'stone rise', 'bazaar.pin': 'stone sing', 'bazaar.bore': 'cat sleep', 'bazaar.rouse': 'cat !sleep', 'bazaar.stay': 'me !go', 'bazaar.unhang': 'door fall', 'bazaar.talk': 'stone become bird',
  'tide.dig': 'water fall', 'tide.heap': 'stone grow', 'tide.bell': 'stone sing', 'tide.door': 'door sleep', 'tide.stone': 'stone fall', 'tide.march': 'bird come', 'tide.letin': 'water come', 'tide.stick': 'tree come', 'tide.beside': 'me sleep', 'tide.tip': 'stone go', 'tide.fill': 'stone come', 'tide.send': 'tree go',
  'skirmish.tell': 'me sing', 'skirmish.same': 'bird sing', 'skirmish.rest': 'bird sleep', 'skirmish.place': 'bird fall', 'skirmish.stand': 'bird !sleep', 'skirmish.flip': 'bird become cat', 'skirmish.come': 'wind come', 'skirmish.call': 'fire rise', 'skirmish.end': 'moon fall', 'skirmish.all': 'wind grow', 'skirmish.keep': 'stone !go', 'skirmish.bore': 'wind sleep',
  'statute.count': 'cat become bird', 'statute.uncount': 'cat !become bird', 'statute.change': 'stone grow', 'statute.forbid': 'cat !come', 'statute.strike': 'stone go', 'statute.grant': 'door come', 'statute.refuse': 'door sleep', 'statute.dayoff': 'stone sleep', 'statute.name': 'stone come',
  'statute.unname': 'stone shrink', 'statute.upend': 'stone fall', 'statute.custom': 'cat come', 'statute.object': 'cat go', 'statute.morning': 'moon go', 'statute.side': 'me come', 'statute.settle': 'me !sleep', 'statute.dare': 'me sing', 'statute.favour': 'door rise', 'statute.see': 'cat sleep', 'statute.seat': 'bird !sleep', 'statute.turn': 'stone become bird', 'statute.deal': 'door go',
  'cipher.say': 'me sing', 'cipher.aside': 'stone sleep', 'cipher.back': 'stone go', 'cipher.turn': 'stone fall', 'cipher.swap': 'bird become cat', 'cipher.take': 'stone rise', 'cipher.off': 'stone !sing', 'cipher.mend': 'stone !shrink', 'cipher.heed': 'stone !fall', 'cipher.gloss': 'stone come', 'cipher.ask': 'stone grow', 'cipher.lay': 'stone !sleep',
  'understudy.slip': 'cat come', 'understudy.point': 'cat rise', 'understudy.leave': 'me sleep', 'understudy.keep': 'moon !go', 'understudy.forge': 'cat become moon', 'understudy.told': 'moon sing', 'understudy.invite': 'door !sleep', 'understudy.guess': 'stone sing', 'understudy.turn': 'stone fall', 'understudy.ask': 'bird sing', 'children.let': 'bird go', 'children.back': 'bird come', 'children.home': 'bird sleep', 'mind.leave': 'me sleep', 'own.press': 'me fall', 'own.up': 'me rise',
  'cat.lay': 'cat fall', 'cat.lift': 'cat rise', 'tasks.mark': 'door grow', 'tasks.wipe': 'door shrink', 'tasks.turn': 'stone fall', 'tasks.enter': 'stone grow', 'tasks.call': 'me sing', 'past.take': 'cat come', 'past.in': 'door come', 'past.other': 'door sing', 'past.swap': 'door become cat', 'past.away': 'door sleep', 'echo.still': 'me sleep', 'thanks.thank': 'me sing', 'nudge.stay': 'me !fall', 'nudge.calm': 'stone sleep', 'nudge.poke': 'stone !sleep', 'turns.pass': 'stone rise',
  'heart.say': 'me sing',
};
/** Where a deed chooses among things, that choice is most of what it does, and has words of its own: where somebody is put, and what is given away. */
const CHOSEN: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'hamlet.put': {
    field: 'tree grow', wood: 'tree fall', chandlery: 'fire grow', watch: 'bird !sleep', hill: 'stone sing', school: 'bird sing', shrine: 'moon come', edge: 'bird go', '@wish': 'bird rise', '@bare': 'bird come', '@there': 'bird come', '@match': 'bird come', '@parent': 'bird come',
  },
  'bazaar.swap': {
    hen: 'bird go', goose: 'bird rise', egg: 'bird shrink', cat: 'cat go', cow: 'cat shrink', goat: 'cat !come', fish: 'water shrink', jar: 'water go', milk: 'water fall', mud: 'water come', shell: 'water sing', candle: 'fire go', wool: 'fire grow', blanket: 'fire !sleep', coat: 'fire !go',
    grain: 'tree go', bread: 'tree sleep', cake: 'tree rise', honey: 'tree sing', flowers: 'tree come', thread: 'tree shrink', needle: 'stone shrink', knife: 'stone fall', boot: 'stone go', letter: 'stone come', bell: 'stone sing', drum: 'door sing', lock: 'door sleep', secret: 'door !sing',
    coin: 'moon shrink', mirror: 'moon go', ring: 'moon come', button: 'moon fall', cheese: 'moon sleep', smell: 'wind go', '@spare': 'stone rise', '@keep': 'stone grow', '@two': 'stone !grow', '@rest': 'stone !sing',
  },
  'bazaar.cry': { want: 'cat sing' },
  'ember.moth': { catch: 'bird !go' },
  // What hands make on a wall is made of nothing.
  'ember.show': { '@new': 'wind become bird', '@scares': 'wind become cat', '@runs': 'wind become fire' },
  'ember.hold': { thumb: 'wind shrink', roofs: 'wind grow' },
};
/** Whom it is about, or what: of nine habits that send somebody to the same place that is all the difference, so it is said after that. */
const ALSO: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'hamlet.put.who': {
    '@youngest': 'bird shrink', '@oldest': 'bird grow', '@heir': 'bird come', '@idle': 'bird !sleep', '@knows': 'stone come', '@pupil': 'stone shrink', '@spare': 'door come', '@button': 'moon come', '@is-looks': 'moon rise', '@is-thrifty': 'stone grow', '@is-counts': 'cat !sleep', '@is-afraid': 'fire !go',
    '@is-hungry': 'cat shrink', '@is-gentle': 'water sleep', '@is-sings': 'bird sing', '@is-why': 'stone sing', '@is-tells': 'door !sleep', '@is-restless': 'bird rise', '@is-stubborn': 'me !go', '@is-goat': 'cat sing',
    '@from-field': 'tree shrink', '@from-wood': 'tree rise', '@from-watch': 'bird sleep', '@from-hill': 'stone fall', '@from-chandlery': 'fire shrink', '@from-shrine': 'moon sleep', '@from-school': 'bird fall',
  },
  'statute.count.what': { who: 'bird come', thing: 'stone come', act: 'cat rise', why: 'stone sing' },
};
function toClause(said: string): Clause {
  const [w, d, o = ''] = said.split(' ') as [Thing, string, Thing?];
  return clause(w, d.replace('!', '') as Doing, o, d.startsWith('!') ? { not: true } : {});
}

export type Words = Pick<Carved, 'when' | 'then' | 'also'>;
/** The words that a habit is cut in. One that says something aloud in this language is cut as it is said. */
export function inFewWords(h: Pick<Habit, 'when' | 'dos'>): Words {
  const { when, then } = plainly(h);
  const [first] = h.dos;
  for (const [slot, x] of Object.entries(first?.args ?? {})) {
    const also = ALSO[`${first!.p}.${first!.key}.${slot}`]?.[x.split(':')[0]!];
    if (also) return { when, then, also: toClause(also) };
  }
  return { when, then };
}
function plainly({ when, dos }: Pick<Habit, 'when' | 'dos'>): Pick<Carved, 'when' | 'then'> {
  const waits = toClause(WHEN[`${when.p}.${when.key}`] ?? `${WHO[when.p] ?? 'me'} come`);
  const [first] = dos;
  if (!first) return { when: waits, then: clause('me', 'sleep') };
  if (first.p === 'cipher' && first.key === 'speak') {
    const { who = '', does = 'name', whom = 'none' } = first.args;
    const [w, d] = [who === '@it' ? waits.w : who, does.replace('!', '')];
    // What was said sign by sign was said in the signs of that life, and nobody knows them any more.
    if (isThing(w as Thing) && !isNamed(w)) return { when: waits, then: clause(w as Thing, isDoing(d as Doing) ? (d as Doing) : '', takesTwo(d as Doing) && isThing(whom as Thing) ? (whom as Thing) : '', does.startsWith('!') ? { not: true } : {}) };
    return { when: waits, then: clause('me', 'sing') };
  }
  const choice = CHOSEN[`${first.p}.${first.key}`];
  for (const x of Object.values(choice ? first.args : {})) if (choice?.[x]) return { when: waits, then: toClause(choice[x]) };
  return { when: waits, then: toClause(THEN[`${first.p}.${first.key}`] ?? (first.p !== 'own' && first.p in WHO ? `${WHO[first.p]} come` : 'me sing')) };
}

/** Those that would be the same but for one word, if there are more than two of them, and what they have in common. */
export function alike(habits: readonly Pick<Habit, 'id' | 'name'>[]): { ids: number[]; say: string } | undefined {
  const all = new Map<string, number[]>();
  for (const { id, name } of habits) {
    const words = name.split(' ');
    if (words.length < 2) continue;
    // The marks round a word are not the word.
    for (const key of new Set(words.map((_, i) => words.map((x, k) => (k === i ? x.replace(/[\p{L}\p{N}’'-]+/u, '…') : x)).join(' ')))) all.set(key, [...(all.get(key) ?? []), id]);
  }
  const [say, ids] = [...all].reduce((a, b) => (b[1].length > a[1].length ? b : a), ['', []]);
  return ids.length > 2 ? { ids, say } : undefined;
}

export interface Pile {
  /** Those that lie on top, each with what there is to say of it, and how many are like it. */
  top: { h: Habit; why: Why; n?: number }[];
  /** Those that are the same but for one word. */
  same?: { ids: number[]; say: string } | undefined;
}
/** Everything that somebody down there has to cut, by what stands out in it. */
export function pileOf(habits: readonly Habit[]): Pile {
  const top: Pile['top'] = [];
  const put = (h: Habit | undefined, why: Why, n?: number) => { if (h && !top.some((x) => x.h === h)) top.push({ h, why, ...(n && { n }) }); };
  const by = (of: (h: Habit) => number) => (habits.length === 0 ? undefined : habits.reduce((a, b) => (of(b) > of(a) ? b : a)));
  const same = alike(habits);
  const most = by((h) => h.done);
  put(most && most.done > 0 ? most : undefined, 'most');
  put(by((h) => h.made * 1e6 + h.id), 'newest');
  put(by((h) => -h.id), 'first');
  if (same) put(habits.filter((h) => same.ids.includes(h.id)).reduce((a, b) => (b.done > a.done ? b : a)), 'alike', same.ids.length);
  put(habits.find((h) => h.done === 0 && !h.before), 'never');
  return { top, same };
}

/** What such a line is good for on a wall where it is kept, by what comes of it in a yard with everybody there. */
export const GOODS = ['light', 'back', 'stay', 'wakes', 'tames', 'stones', 'none', 'harm'] as const;
export type Good = (typeof GOODS)[number];
export function goodFor({ when, then, also }: Words): Good {
  const yard = bareYard();
  for (const w of YARD) Object.assign(yard[w], { n: 1, awake: true });
  // One that was cut long ago can wait for something not to happen, and nothing ever comes of it.
  if (when.not) return 'none';
  apply(yard, when);
  const after = twin(yard);
  for (const c of [then, also]) if (c && !c.not) { if (c.d === 'sing') apply(after, clause('door', 'sing')); else apply(after, c); }
  const gain = well(after, YARD) - well(yard, YARD);
  if (gain < 0) return 'harm';
  if (gain > 0) return !lit(yard) || then.w === 'fire' ? 'light' : then.d === 'come' ? 'back' : then.d === 'sing' ? 'wakes' : 'tames';
  if (then.not && isBody(then.w)) return then.w === 'fire' ? 'light' : 'stay';
  return then.w === 'stone' ? 'stones' : then.d === 'sing' ? 'wakes' : 'none';
}
