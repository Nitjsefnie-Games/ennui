import type { Ctx, DeedSpec, SenseSpec, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import type { Hamlet, Person, Place, Trait } from './rules.ts';
import { from, is, tell } from './tongue.ts';
import { sooner, type Queue } from './turn.ts';

/**
 * The matter of the bucket. Quarrels are about it until somebody has heard all of it, from the beginning, by both sides, and has said whose it was. That is
 * said once in a life, and changes for the rest of it what comes of a quarrel.
 */
export interface Bucket {
  /** How many quarrels there have been. */
  n: number;
  /** The two who fell out over it first, and what they were like: whoever is like one of them holds with them. Nobody yet, or both. */
  sides: Side[];
  /** The first two and the last two quarrels, the oldest first. */
  past: Quarrel[];
  /** The day on which it was said that all of it can be heard, or 0, and how many quarrels there had been by then. */
  open: number;
  before: number;
  /** Somebody has said that they will listen, and what it takes is put by. */
  put: boolean;
  /** How much of it has been told, and what all of it takes, from when it was begun. */
  told: number;
  takes: number;
  whose: Whose | '';
  /** The day on which that was said, and when: before that, when somebody last listened. */
  since: number;
  when: number;
  /** Where it stands, if it is the player's. By the doors at first. */
  at: Place | '';
}
export type Whose = 'first' | 'second' | 'nobody' | 'yours';
export interface Side {
  name: string;
  trait: Trait;
}
export interface Quarrel {
  a: string;
  b: string;
  /** Where it was, as a card says it, or '' for one that was inherited. */
  at: string;
  year: number;
}

/** What it takes at first, and at most: one more with every quarrel. */
export const LEAST = 45;
export const MOST = 65;
/** Quarrels, and days of the story, before anybody thinks of having it settled. Whoever has been here before has heard of it before. */
const QUARRELS = 2;
const STORY = 66;
/** Days after which there is something to be seen of what was said. */
const AFTER = 12;
/** How much sooner the bucket is beaten than there is nothing left, in days. */
export const WARNED = 14;

export const noBucket = (): Bucket => ({ n: 0, sides: [], past: [], open: 0, before: 0, put: false, told: 0, takes: 0, whose: '', since: 0, when: 0, at: '' });

/** A quarrel, and one more thing that both sides will have to tell. */
export function quarrelled(s: Hamlet, a: Person, b: Person, at: string) {
  const { bucket: m } = s;
  m.n += 1;
  if (m.whose !== '' || m.told > 0) return;
  // Two who are alike cannot be told apart by whoever holds with them.
  if (m.sides.length === 0 && a.trait !== b.trait && ![a, b].some((p) => p.trait === 'goat' || p.trait === 'looks')) m.sides = [a, b].map(({ name, trait }) => ({ name, trait }));
  m.past.push({ a: a.name, b: b.name, at, year: Math.floor(s.day / 24) + 1 });
  if (m.past.length > 4) m.past.splice(2, 1);
}

/** What they fall out over, by now. */
export const over = (s: Hamlet): string => (s.bucket.whose === '' ? 'bucket' : 'ladder');
/** Whether all of it can be heard, or is being heard. */
export const matters = (s: Hamlet): boolean => s.bucket.open > 0 && s.bucket.whose === '';
/** What all of it takes as things stand. */
export const whole = ({ bucket: m }: Hamlet): number => (m.told > 0 ? m.takes : Math.min(MOST, LEAST + m.n - m.before));
/** What the next part takes. */
export const share = (s: Hamlet, i = s.bucket.told): number => Math.floor((whole(s) * (i + 1)) / PARTS) - Math.floor((whole(s) * i) / PARTS);
/** What is still to be paid for the rest of it. */
export const rest = (s: Hamlet): number => whole(s) - Math.floor((whole(s) * s.bucket.told) / PARTS);
/** What no habit touches. Whoever has begun to listen has said that they will. */
export const setBy = (s: Hamlet): number => (matters(s) && s.bucket.put ? rest(s) : 0);

/** Whether somebody holds with whoever it was said to belong to, or with the others. */
export function sideOf(s: Hamlet, p: Pick<Person, 'trait'>): 'theirs' | 'others' | undefined {
  const { whose, sides } = s.bucket;
  if (whose !== 'first' && whose !== 'second') return undefined;
  const [right, wrong] = whose === 'first' ? sides : [...sides].reverse();
  return p.trait === right!.trait ? 'theirs' : p.trait === wrong!.trait ? 'others' : undefined;
}
/** Where somebody goes who does not wait to be told: where they would like to be, or where there is most room. */
function away(s: Hamlet, p: Person): Place | undefined {
  if (p.wish !== p.at && p.wish !== 'edge' && s.open.includes(p.wish)) return p.wish;
  const n = (at: Place) => s.people.reduce((sum, x) => sum + Number(x.at === at), 0);
  return s.open.filter((x) => x !== 'edge' && x !== p.at).sort((a, b) => n(a) - n(b))[0];
}
/** They go of their own accord, and take nothing back that a hand has said on these last days. */
export function goes(s: Hamlet, p: Person): Place | undefined {
  const to = p.held > s.day ? undefined : away(s, p);
  if (to) Object.assign(p, { at: to, since: s.day, by: 0, went: 'self', lesson: 0, asked: 0, sulks: false, kept: false, held: 0 });
  return to;
}
/** Nobody lays a hand on those whose bucket it is: whoever falls out with one of them goes somewhere else, or, where a hand has just put them there, says nothing. True when that was all that came of it. */
export function gaveWay(s: Hamlet, ctx: Ctx, a: Person, b: Person, say: (at: Place) => string): boolean {
  const [x, y] = [sideOf(s, a) === 'theirs', sideOf(s, b) === 'theirs'];
  if (!x && !y) return false;
  // Of two of their own the younger one goes.
  const [stays, leaves] = (x && y ? a.born <= b.born : x) ? [a, b] : [b, a];
  const to = goes(s, leaves);
  if (!to) return true;
  tell(s, ctx, 'gave-way', 5, { who: leaves.name, from: stays.name, at: say(to) });
  return true;
}

/** Whether somebody is waiting to hear whether they have the player's word. Nobody asks for two such things at a time. */
export const asked = (s: Hamlet): boolean => s.word.who !== 0 && !s.word.given;
/** Whether somebody waits for an answer here, or there is something that takes a great deal and is not settled yet. */
export const asking = (s: Hamlet): boolean => asked(s) || (matters(s) && !s.bucket.put);
/** What it waits for as long as nobody has asked for it to be settled: something that has to happen first, or else only so many seconds of company, of which a `day` has some. */
export function waitsFor(s: Hamlet, day: number): string | number {
  const { sides, n } = s.bucket;
  return sides.length < 2 ? 'once two of them have fallen out who are not at all alike' : n < QUARRELS ? 'once two of them have fallen out once more' : !s.asks.ever ? 'once somebody down there has asked you about one of the dead'
    : s.waits !== '' ? 'once you have looked at what waits to be seen there' : s.choice !== '' || asked(s) ? 'once they have an answer to what they are asking now' : day * (STORY - s.story);
}
/** What there is to say of it on a day on which somebody is there. */
export function matter(s: Hamlet, ctx: Ctx, { comes, due }: Queue) {
  const { bucket: m } = s;
  if (m.open === 0) {
    if (m.sides.length < 2 || m.n < QUARRELS || !s.asks.ever || busyElsewhere(ctx, 'asking') || savesForTwo(ctx, 'owed', s.word.given) || (ctx.again === 0 && s.story < STORY - sooner(s, ctx))) return;
    // Something else is asked just now. It has been told to come, and is the next as soon as that has an answer.
    if (asked(s) || s.waits !== '' || s.choice !== '') return due('bucket');
    comes('bucket', () => {
      [m.open, m.before] = [s.day, m.n];
      tell(s, ctx, ctx.again > 0 ? 'bucket-again' : 'bucket', 14, { a: m.sides[0]!.name, b: m.sides[1]!.name, whom: '' });
    });
    return;
  }
  if (m.whose !== '' && s.day - m.since >= AFTER && ctx.first('rule', 'bucket-after')) {
    const [a, b] = m.whose === 'second' ? [m.sides[1]!, m.sides[0]!] : [m.sides[0]!, m.sides[1]!];
    tell(s, ctx, `after-${m.whose === 'second' ? 'first' : m.whose}`, 12, { a: a.name, b: b.name, whom: '' });
  }
}

interface Part {
  /** What it has got to outside, for whoever wants to know how long it goes on. */
  hour: string;
  say(m: Bucket): string;
  /** What somebody says who has heard so much of it. */
  yes: string;
}
const YEARS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
export const inYear = (n: number): string => (YEARS[n - 1] ? `the ${YEARS[n - 1]} year` : 'one of the years that nobody has numbered');
/** A quarrel as both of them tell it, in one of three ways, or what they say where there was none. */
function told(m: Bucket, i: number, way: number, none: string): string {
  const q = m.past[i];
  if (!q) return none;
  const [a, b] = m.sides as [Side, Side];
  if (q.at === '') return `In ${inYear(q.year)} ${q.a} is told whom not to speak to. It is ${q.b}. ${q.a} asks why. Both sides leave out what was said to that, and they leave it out in the same words.`;
  return [
    `Then comes ${inYear(q.year)}. At ${q.at}, ${q.a} stops speaking to ${q.b}. You are told what ${q.a} would have said. You are told what ${q.b} would have said to that. It would have gone on until supper.`,
    `In ${inYear(q.year)} there is the business with ${q.a} and ${q.b}, at ${q.at}. ${a.name}’s people have brought along somebody who saw it. ${b.name}’s people have brought along the same person.`,
    `You were there for the next part. It is ${q.a} and ${q.b}, at ${q.at}, in ${inYear(q.year)}. You remember it as rather short. They act it out for you, twice, once from each side.`,
  ][way]!;
}
export const TELLING: readonly Part[] = [
  { hour: 'It is still early.', yes: 'Go on', say: () => 'It begins before there were doors. There was a bucket. Both sides agree about that. They ask you to remember that they did.' },
  { hour: 'The sun has got as far as the Wood.', yes: 'And then?', say: ({ sides: [a] }) => `${a!.name} found it, say ${a!.name}’s people. It was lying upside down in the grass. Whoever turns a bucket over has a bucket: it has always been like that. It has been like that since then.` },
  { hour: 'It is getting dark.', yes: 'Yes. Go on', say: ({ sides: [, b] }) => `It was upside down, say ${b!.name}’s people, because ${b!.name} had been sitting on it. ${b!.name} had only got up for a moment. They describe the moment. It takes longer than the moment did.` },
  { hour: 'It is dark.', yes: 'Mm', say: (m) => told(m, 0, 0, 'Here there is a gap of two years, in which nobody hit anybody. They would rather not talk about that. They tell you about both.') },
  { hour: 'Everybody else has gone to bed.', yes: 'What about the handle?', say: (m) => told(m, 1, 1, 'Somebody has kept a list of who lent it to whom. It is read out. It is a long list, and there are only four names on it.') },
  { hour: 'It is as late as it gets.', yes: 'Go on', say: ({ sides: [a, b] }) => `About the handle there is a song. ${a!.name}’s people sing it, and ${b!.name}’s people sing it at the same time, with other words. It has eleven verses. The handle comes in the ninth.` },
  { hour: 'The birds have started.', yes: 'Is there much more?', say: (m) => told(m, Math.max(2, m.past.length - 1), 2, 'They have got to the present, and find that they have left something out. They go back for it.') },
  { hour: 'It is getting light.', yes: '', say: () => 'Somebody asks what became of it. It gets very quiet. It is standing in front of you. It has been standing there all night, with the light on it. It is smaller than you had thought. Both sides say that it used to be larger, and look at each other.' },
];
export const PARTS = TELLING.length;

/** What it does where it stands, for whoever asks there. */
export const STANDS: Partial<Record<Place, string>> = {
  field: 'Your bucket stands there, and somebody waters with it: the soil gets no worse, however many hands are in it.',
  wood: 'Your bucket stands there, and in the evening there are mushrooms in it, as long as anybody is at work. That feeds three, also in winter.',
  chandlery: 'Your bucket stands there. What would be too much for your candle goes into it.',
  watch: 'Your bucket hangs there. Whoever stands there beats it when the grain is not going to last two weeks.',
  hill: 'Your bucket stands there, and the stones are washed: nine names can be read, and not six.',
  school: 'Your bucket stands there, and the slates are washed after every lesson. They begin with what fewest of them know.',
  shrine: 'Your bucket stands there, and is holy. Nothing else is, as long as it does.',
};

const mine = (s: Hamlet) => s.bucket.whose === 'yours';
/** Where the bucket would be carried, or nothing where it cannot be. */
function whither(s: Hamlet, to: string, subject: string): Place | undefined {
  const id = Number(subject.slice(1));
  const at = to === '@there' ? (s.people.find((p) => subject === `p${id}` && p.id === id) ?? s.dead.find((d) => subject === `p${id}` && d.id === id))?.at : (to as Place);
  return at && s.open.includes(at) && at !== s.bucket.at ? at : undefined;
}

/** `say` is what the places are called. */
export const bucketDeeds = (say: () => Readonly<Record<Place, string>>): Record<string, DeedSpec<Hamlet>> => ({
  ...Object.fromEntries(([['listen', 'say that you will hear {what}', true], ['defer', 'take back that you will hear {what}', false]] as const).map(([key, words, put]): [string, DeedSpec<Hamlet>] => [key, {
    say: words, handOnly: true, light: true, needs: matters,
    slots: [{ name: 'what', options: (s) => (matters(s) && s.bucket.told === 0 && s.bucket.put !== put ? [{ value: 'bucket', say: 'the matter of the bucket' }] : []) }],
    can: (s, { what }) => matters(s) && s.bucket.told === 0 && s.bucket.put !== put && what === 'bucket',
    act(s, _, ctx) {
      s.hand = ctx.now;
      s.bucket.put = put;
      tell(s, ctx, put ? 'bucket-put' : 'bucket-later', 9);
      return true;
    },
  }])),
  hear: {
    say: 'hear {what}', handOnly: true, light: true, needs: matters,
    costs: (s) => `${share(s)} ennui`,
    slots: [{ name: 'what', options: (s) => (matters(s) && s.bucket.told < PARTS ? [{ value: 'on', say: 'the next of it' }] : []) }],
    // Nobody begins what they could not hear to the end.
    can: (s, { what }, ctx) => matters(s) && s.bucket.told < PARTS && what === 'on' && ctx.ennui >= (s.bucket.told === 0 ? rest(s) : share(s)),
    act(s, _, ctx) {
      const { bucket: m } = s;
      s.hand = m.when = ctx.now;
      if (m.told === 0) [m.takes, m.put] = [whole(s), true];
      ctx.spend(share(s), 'to hear about the bucket');
      m.told += 1;
      if (m.told < PARTS) return true;
      tell(s, ctx, ctx.again > 0 ? 'bucket-heard-again' : 'bucket-heard', 14, { a: m.sides[0]!.name, b: m.sides[1]!.name, whom: '' });
      return true;
    },
  },
  judge: {
    say: 'say that it is {whose}', handOnly: true, light: true, needs: ({ bucket: m }) => m.told >= PARTS,
    slots: [{ name: 'whose', options: ({ bucket: m }) => (m.whose !== '' || m.told < PARTS ? [] : [
      { value: 'first', say: `${m.sides[0]!.name}’s` }, { value: 'second', say: `${m.sides[1]!.name}’s` }, { value: 'nobody', say: 'nobody’s' }, { value: 'yours', say: 'yours' },
    ]) }],
    can: ({ bucket: m }, { whose = '' }) => m.whose === '' && m.told >= PARTS && ['first', 'second', 'nobody', 'yours'].includes(whose),
    act(s, { whose }, ctx) {
      const { bucket: m } = s;
      s.hand = ctx.now;
      Object.assign(m, { whose, since: s.day, when: ctx.now, put: false, at: '' });
      const [a, b] = whose === 'second' ? [m.sides[1]!, m.sides[0]!] : [m.sides[0]!, m.sides[1]!];
      // They have nothing left against each other.
      if (whose === 'nobody') for (const p of s.people) p.hate = 0;
      if (whose === 'yours') ctx.first('sense', 'bucket');
      tell(s, ctx, `whose-${whose === 'second' ? 'first' : whose}`, 16, { a: a.name, b: b.name, whom: '' });
      return true;
    },
  },
  carry: {
    say: 'put your bucket {to}', chore: 'carrying a bucket about', about: ['bucket'], needs: mine,
    called: ({ to = '' }) => `put the bucket ${to === '@there' ? 'where the one it is about stands' : `at ${say()[to as Place] ?? 'some place'}`}`,
    slots: [{ name: 'to', options: (s, forHabit) => (mine(s) ? [...s.open.map((x) => ({ value: x, say: `at ${say()[x]}` })), ...(forHabit ? [{ value: '@there', say: 'where the one it is about stands' }] : [])] : []) }],
    fits: (s, { to = '' }, ctx) => [`to=${to}`, ...(whither(s, '@there', ctx.subject) === to ? ['to=@there'] : [])],
    can: (s, { to = '' }, ctx) => mine(s) && whither(s, to, ctx.subject) !== undefined,
    because: (s, { to = '' }) => (!mine(s) ? 'you had no bucket' : to === '@there' ? 'the one it was about stood nowhere, or the bucket stood there already' : s.open.includes(to as Place) ? `it stood at ${say()[to as Place]} already` : 'there was no such place yet'),
    touches(s, { to = '' }, ctx) {
      const at = whither(s, to, ctx.subject);
      return at ? [{ what: 'bucket', say: `put it at ${say()[at]}` }, { what: at, say: 'put your bucket there' }] : [];
    },
    act(s, { to = '' }, ctx) {
      const at = whither(s, to, ctx.subject)!;
      if (ctx.habit === 0) s.hand = ctx.now;
      // Nobody out there has any use for it.
      s.bucket.at = at === 'edge' ? '' : at;
      if (at === 'shrine') s.holy = '';
      if (ctx.first('rule', `bucket-at-${at}`)) tell(s, ctx, `bucket-at-${at}`, 9);
      return at !== 'edge';
    },
  },
});

export const bucketSense = (say: () => Readonly<Record<Place, string>>): SenseSpec<Hamlet> => ({
  say: 'the place of your bucket', read: (s) => s.bucket.at || 'doors', show: (v) => (v === 'doors' ? 'by the doors' : say()[v as Place] ?? String(v)),
  options: (s) => (mine(s) ? [{ value: 'doors', say: 'by the doors' }, ...s.open.filter((x) => x !== 'edge').map((x) => ({ value: x, say: say()[x] }))] : []),
});

export const bucketTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  bucket: { so: matters, say: [(d) => `They are not speaking again, and it is about the bucket. It has been about the bucket since ${d.a} and ${d.b}, and nobody has ever heard all of it. It would take somebody who has the time. They have all looked up.`] },
  'bucket-again': { so: matters, say: [(d) => `They are not speaking again, and it is about the bucket. It is always about a bucket, in every life. They say that this is another one. It has been about this one since ${d.a} and ${d.b}, and they have all looked up.`] },
  'bucket-put': { say: [
    () => 'You have said that you will hear it, all of it, from the beginning, by both sides. They have gone to fetch those who know how it begins. There are a good many of those, and they do not agree on it.',
    from(2, () => 'You will hear it after all. Those who know how it begins have been fetched again, and have had time to disagree about something else.'),
  ] },
  'bucket-later': { say: [
    () => 'You have said that the bucket will have to wait. It has waited before, they say. It is a patient bucket.',
    from(2, () => 'The bucket has to wait again. Those who know how it begins had only just sat down.'),
  ] },
  'bucket-heard': { say: [(d) => `You have heard the whole matter of the bucket. ${d.a}’s people and ${d.b}’s people are standing side by side, which has not happened before.`] },
  'bucket-heard-again': { say: [(d) => `You have heard all of it. By the last verse your lips were moving. ${d.a}’s people and ${d.b}’s people have both noticed, and are standing closer together than they were.`] },
  'whose-first': { say: [(d) => `“${d.a}’s,” you said. ${d.a}’s people have taken it home and put it on a shelf, where nobody can use it. ${d.b}’s people have nodded, very slowly. They are not going to ask you where to stand again.`] },
  'whose-nobody': { say: [() => '“Nobody’s,” you said. It was quiet for a while. Then both sides said, at the same moment, that this was outrageous. They looked at each other, and went home together, talking about you.'] },
  'whose-yours': { say: [() => '“Mine,” you said. Nobody had thought of that. They have gone through it once more from the beginning, and cannot find the mistake. The bucket is by the doors, and is yours. Somebody has already mentioned a ladder.'] },
  'after-first': { say: [(d) => `${d.b}’s people have a bucket of their own now. It is a better bucket. They carry it past ${d.a}’s people twice a day, full, and do not say where the water goes.`] },
  'after-nobody': { say: [() => 'The bucket stands in the middle of the street, since it is nobody’s. Everybody walks round it. Nobody has been seen using it, and in the morning it is always full.'] },
  'after-yours': { say: [() => 'A child wanted to know what it was that they all used to be so angry about. There was a long silence. Then somebody told it about the ladder.'] },
  'gave-way': { many: 'people who went and stood somewhere else', say: [
    (d) => `${d.who} was about to say something to ${d.from}. It is ${d.from}’s bucket, however. ${d.who} has gone to ${d.at} instead, to say it there.`,
    (d) => `${d.who} cannot stand ${d.from}, and may not hit ${d.from}, and is at ${d.at} now, hitting something else.`,
    is('at', 'the Wood', (d) => `${d.who} had a good deal to say to ${d.from}, and has gone to the Wood, and said it to a tree.`),
    (d) => `${d.who} and ${d.from} met. ${d.who} is at ${d.at} now. That was all, and it took some doing.`,
    (d) => `It is ${d.from}’s bucket. ${d.who} remembered that just in time, and is at ${d.at}, counting to a hundred.`,
    from(6, (d) => `There is a path by now, from wherever ${d.from} stands to wherever ${d.from} does not. ${d.who} has taken it, to ${d.at}.`),
  ] },
  'by-themselves': { many: 'people who did not ask you', say: [
    (d) => `${d.who} would have liked to be at ${d.at}. ${d.who} has not asked you. ${d.who} is at ${d.at}.`,
    (d) => `You were not told, but ${d.who} is at ${d.at} now. They say that you would only have given an opinion.`,
    (d) => `${d.who} is at ${d.at}. It was a good idea, says ${d.who}, and asks whose you think it was.`,
    (d) => `You have just noticed that ${d.who} is at ${d.at}. They had hoped that it would take you longer.`,
    from(6, (d) => `${d.who} has gone to ${d.at}, and has left word for you, in case you ever ask. Nobody could say what the word was.`),
  ] },
  cross: { so: (s, { a }) => ((s as Hamlet).people.find((p) => p.name === a)?.asked ?? 0) > 0, many: 'people who would have fallen out, and came to you instead', say: [
    (d) => `${d.a} and ${d.b} had nothing to fall out over. ${d.a} thought about that for a while, and is cross with you now, and would rather be at ${d.at}.`,
    (d) => `${d.a} has found out what is wrong with ${d.b}. It is you. ${d.a} would like to be at ${d.at}, and to have that noted.`,
    (d) => `${d.a} has looked ${d.b} up and down for something to hold against them. There was nothing. So it is about ${d.at}, and about you.`,
    (d) => `${d.a} and ${d.b} get on. ${d.a} would like to know what you mean to do about it, and whether it could be done at ${d.at}.`,
    from(6, (d) => `${d.a} has slammed a door, and held it open again for ${d.b}. It was meant for you. It is about ${d.at}.`),
  ] },
  beaten: { many: 'times the bucket was beaten', say: [
    () => 'Somebody at the Watch is beating the bucket. The grain is not going to last two weeks, and now nobody can say that they did not know.',
    () => 'The bucket again, from the Watch. They have counted the sacks, and then the heads.',
    () => 'The bucket is beaten at the Watch, slowly. Everybody has stopped to listen, except for those who were eating. They are eating faster.',
    from(3, () => 'They hear the bucket from the Watch, and put one slice back. They have got quite good at it.'),
  ] },
  'bucket-at-field': { say: [() => 'They water the Field with your bucket now. The soil has not been asked how it is before.'] },
  'bucket-at-wood': { say: [() => 'By the evening there were mushrooms in the bucket. Nobody has seen anybody put them there. They have eaten them all the same.'] },
  'bucket-at-chandlery': { say: [() => 'What is too much for your candle goes into the bucket now. It is the first time that anybody down there has thought of there being too much.'] },
  'bucket-at-watch': { say: [() => 'They have hung the bucket up at the Watch, with a stick beside it. Whoever stands there is to beat it before the grain runs out, and not after.'] },
  'bucket-at-hill': { say: [() => 'The stones on the Hill have been washed. There were more names on them than anybody had thought, and one spelling mistake.'] },
  'bucket-at-school': { say: [() => 'The slates are washed after every lesson now. Something has to be written on them again, and it is not always the same.'] },
  'bucket-at-shrine': { say: [() => 'The bucket stands in the Shrine. There was a short silence, and it was holy. Everything else may be worked at again.'] },
  'bucket-at-edge': { say: [() => 'You left the bucket on the post. In the morning it was back by the doors, scrubbed, with a note: no, thank you. They have heard about it out there as well.'] },
};
