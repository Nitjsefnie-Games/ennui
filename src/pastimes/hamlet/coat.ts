import type { Ctx, DeedSpec, TaleData, TaleSpec } from '../../core/types.ts';
import { busyElsewhere, savesForTwo } from '../gifts.ts';
import { asked, matters, setBy } from './bucket.ts';
import { setAside } from './named.ts';
import { age, crafts, DAY, elsewhere, find, FINDINGS, grown, midway, NUMBER, PLACE_SAY, putBy, type Craft, type Hamlet, type Person } from './rules.ts';
import { couple, single, would } from './between.ts';
import { tell, when, type Telling } from './tongue.ts';
import { isThere, sooner, type Queue } from './turn.ts';
import { chooses, type Odd } from './whispers.ts';

/**
 * A coat that is nobody's hangs by the doors. Whoever pays for it and puts it on is one of them for a day: stands beside three of them, hears what nobody says to a hand, and can say one thing in the evening that a
 * hand cannot do. They say it to each other from then on, and live by it until somebody comes in that coat and says something else. It is there again later, for whoever has something to spare, and they get used to it.
 */
export interface Coat {
  /** By `company`, when it was hung there or taken off last. */
  at: number;
  is: 'hangs' | 'on' | 'gone';
  /** For how many days it has been worn, to the end of each. */
  n: number;
  /** Beside whom somebody has stood today, and what came of that. */
  beside: Beside[];
  /** When something was last done in it: it is one long day for as long as somebody looks. */
  when: number;
  /** What they say to each other since. */
  says?: Saying;
  /** Those who have made it up for good, by twos. */
  peace: (readonly [number, number])[];
  /** On which day in it each of the things that they say was last heard. */
  heard?: Record<string, number>;
}
export type Saying = 'mend' | 'teach' | 'stay' | 'hand' | 'look';
export type Told = 'goat' | 'soul' | 'small' | 'cross' | 'sulks' | 'wish' | 'knows' | 'temper';
/** Which of the things that one can say so was said: about the hand, whether it was something that only they could say, and about themselves. Not to be known of a day in the coat from an older save. */
export interface Beside { who: number; told: Told; of?: number; what?: Craft; about?: number; mine?: number | 'last'; odd?: Odd }

/** What it takes, how much more each time, and at most. */
export const FIRST = 36;
const [MORE, MOST] = [8, 60];
export const costsAt = (n: number): number => Math.min(MOST, FIRST + MORE * n);
export const costs = (s: Hamlet): number => costsAt(s.coat?.n ?? 0);
/** Of so many one can hear something in a day. */
export const HOURS = 3;
/** Days of the story after which it hangs there, for whoever has something to spare and for anybody. */
const [EARLY, LATE, SPARE] = [14, 30, 20];
/** Seconds of company before it is there again, where there is enough for it and where there is not. */
const [SOON, REST] = [600, 1500];
/** Seconds of being away in which it is brushed. */
const NIGHT = 3600;
/** For so many seconds and days nothing else is asked for that takes any. */
const [NEW, TURN] = [120, 12];
/** Below so many there is nobody to be one of. */
const LEAST = 4;

export const hangs = (s: Hamlet): boolean => s.coat?.is === 'hangs';
export const isOn = (s: Hamlet): boolean => s.coat?.is === 'on';
/** Whether the bench has to wait for it: until it has been worn once, or for ten minutes, and for some minutes after that. */
export const before = (s: Hamlet): boolean => !!s.coat && s.company - s.coat.at < (hangs(s) && s.coat.n === 0 ? SOON : NEW);
export const saysSo = (s: Hamlet, what: Saying): boolean => s.coat?.says === what;
/** For so many days somebody has been where they are before they want to be nowhere else, where that is said. */
export const SETTLED = 8;
export const madeUp = (s: Hamlet, a: Person, b: Person): boolean => [s.coat?.peace, s.pleas?.peace].some((all) => all?.some((x) => x.includes(a.id) && x.includes(b.id)));

/** Whether there are enough of them for a coat to be somebody's, and seconds of company until it hangs there: for whoever has `n` ennui by then, and for whoever has not. */
export const hangsIn = (s: Hamlet): { few: boolean; n: number; soon: number; late: number } =>
  ({ few: amid(s).length < LEAST, ...(s.coat ? { n: costs(s), soon: SOON - (s.company - s.coat.at), late: REST - (s.company - s.coat.at) } : { n: SPARE, soon: DAY * (EARLY - s.story), late: DAY * (LATE - s.story) }) });
/** Beside whom one can stand. */
export const amid = (s: Hamlet): Person[] => s.people.filter((p) => p.at !== 'edge' && !elsewhere(s, p) && age(s, p) >= 2);
const isSpent = (s: Hamlet): boolean => !s.coat || s.coat.beside.length >= Math.min(HOURS, amid(s).length);

/** One more day. */
export function coatDay(s: Hamlet, ctx: Ctx, { comes }: Queue): void {
  const { coat } = s;
  // A night is enough to brush it, however little of it somebody was there for.
  if (coat?.is === 'gone' && !isThere(ctx) && ctx.now - ctx.here >= NIGHT) coat.at = Math.min(coat.at, s.company - REST);
  if (!isThere(ctx) || (coat && coat.is !== 'gone') || s.waits !== '' || s.choice !== '' || asked(s) || amid(s).length < LEAST) return;
  if (coat ? s.company - coat.at < (ctx.ennui >= costs(s) ? SOON : REST) : s.story < (ctx.ennui >= SPARE ? EARLY : LATE - sooner(s, ctx))) return;
  // Whatever else takes a great deal and is new goes first, and so does what somebody saves for.
  if ((matters(s) && !s.bucket.put && s.day - s.bucket.open < TURN) || busyElsewhere(ctx, 'asking') || savesForTwo(ctx, 'owed', putBy(s) + setBy(s) + setAside(s) > 0)) return;
  comes('coat', () => {
    s.coat = { n: 0, peace: [], ...coat, at: s.company, is: 'hangs', beside: [], when: 0 };
    ctx.first('rule', 'coat');
    tell(s, ctx, coat ? 'coat-back' : 'coat', 13, coat ? { n: Math.min(coat.n, 5) } : {});
  });
}

/** What somebody says to one of their own. */
function confides(s: Hamlet, p: Person): Beside {
  const who = p.id;
  const foe = p.hate !== 0 && find(s, p.hate);
  const [what] = crafts(p.knows).sort((a, b) => knowers(s, a) - knowers(s, b));
  if (p.trait === 'goat') return { who, told: 'goat' };
  if (p.name === s.soul) return { who, told: 'soul' };
  if (!grown(s, p)) return { who, told: 'small' };
  if (foe) return { who, told: 'cross', of: foe.id };
  if (p.sulks) return { who, told: 'sulks' };
  // Of two things that they could speak of it is now the one and now the other.
  if (p.at !== '' && p.wish !== p.at && p.wish !== 'edge' && s.open.includes(p.wish) && (!what || (s.coat!.n + s.coat!.beside.length) % 2 === 0)) return { who, told: 'wish' };
  return what ? { who, told: 'knows', what } : { who, told: 'temper' };
}
/** What only this one can say of the hand, by the hour. */
function onlyThey(s: Hamlet, p: Person): Odd | undefined {
  const hour = s.coat!.beside.length;
  return hour === 0 ? (p.kept && p.at !== '' ? 'hand' : undefined) : hour === 1 ? (p.by !== 0 ? 'rule' : undefined) : p.paid ? 'paid' : s.bucket.whose === 'yours' ? 'bucket' : undefined;
}
const knowers = (s: Hamlet, craft: Craft): number => { const { bit } = FINDINGS.find((f) => f.craft === craft)!; return s.people.reduce((n, p) => n + Number((p.knows & bit) !== 0), 0); };

/** Something that can be said in the evening, and what will come of it. */
export interface Word { what: string; say: string; then: string; a?: Person; b?: Person; craft?: Craft }
/** What somebody in the coat says for it, the first time and later. What they say to each other after that is always the same. */
const WORDS: Readonly<Record<Saying, readonly ((a: string, b: string) => string)[]>> = {
  mend: [(a, b) => `“${b} is sorry,” to ${a}`, (a, b) => `“${b} has asked how you are,” to ${a}`, (a, b) => `“${b} says that you were right,” to ${a}`],
  teach: [(a, b) => `“How do you do that?” to ${a}, beside ${b}`, (a, b) => `“Once more, for me?” to ${a}, beside ${b}`, (a, b) => `“And what comes after that?” to ${a}, beside ${b}`],
  stay: [(a) => `“Nobody does that as you do,” to ${a}`, (a) => `“What would they do here without you?” to ${a}`, (a) => `“I only came by to watch you,” to ${a}`],
  hand: [() => '“It means well,” about yourself', () => '“It has a good deal on its hands,” about yourself', () => '“It has asked after all of you,” about yourself'],
  look: [(a, b) => `“${b} keeps looking at you,” to ${a}`, (a, b) => `“${b} was humming your name,” to ${a}`, (a, b) => `“${b} has kept a place for you,” to ${a}`],
};
/** Which of these it is this time: another one than the last time that it was said. */
const wording = (s: Hamlet, kind: Saying): number => (s.told[`coat-${kind}`]?.[0] ?? 0) % WORDS[kind].length;
const words = (s: Hamlet, kind: Saying, a = '', b = ''): string => WORDS[kind][wording(s, kind)]!(a, b);
/** What there is to say depends on whom one has stood beside. */
export function sayings(s: Hamlet): Word[] {
  if (!isOn(s) || !isSpent(s)) return [];
  const all = s.coat!.beside.flatMap(({ who }) => find(s, who) ?? []).filter((p) => p.trait !== 'goat');
  const mends = all.flatMap((a): Word[] => {
    const b = find(s, a.hate);
    if (!b || all.some((x) => x.id === b.id && x.id < a.id && x.hate === a.id)) return [];
    return [{ what: `mend-${a.id}`, say: words(s, 'mend', a.name, b.name), then: 'It is not so, and they make it up for good. From then on every second grudge ends before anybody is hit.', a, b }];
  });
  // Of all that one of them could pick up from another it is what fewest of them know.
  const taught = all.filter((b) => b.name !== s.soul).flatMap((b) => all.flatMap((a) => (a === b ? [] : crafts(a.knows & ~b.knows).map((craft) => ({ a, b, craft, n: knowers(s, craft) })))))
    .sort((x, y) => x.n - y.n || y.b.till - x.b.till)[0];
  const stays = all.filter((p) => p.at !== '' && p.wish !== p.at && p.wish !== 'edge' && p.name !== s.soul).slice(0, 1);
  // From the second day in it on somebody has seen enough of them to know who looks at whom.
  const looks = s.coat!.n === 0 ? [] : all.flatMap((a) => { const b = single(s, a) && a.hate === 0 ? [...all, ...amid(s)].find((x) => x !== a && x.hate === 0 && single(s, x) && would(s, a, x)) : undefined; return b ? [{ a, b }] : []; }).slice(0, 1);
  return [
    ...mends.slice(0, taught || stays.length > 0 ? 1 : 2),
    ...(taught ? [{ what: `teach-${taught.a.id}-${taught.b.id}`, say: words(s, 'teach', taught.a.name, taught.b.name), then: `${capital(taught.b.name)} picks up ${SAYS[taught.craft]}. From then on, whenever somebody has learnt something, one more who stands there knows it as well.`, ...taught }] : []),
    ...stays.map((a) => ({ what: `stay-${a.id}`, say: words(s, 'stay', a.name), then: `${capital(a.name)} wants to be nowhere else. From then on, nor does whoever has been in one place for ${NUMBER[SETTLED]} days, and they stop asking you.`, a })),
    ...looks.map(({ a, b }) => ({ what: `look-${a.id}-${b.id}`, say: words(s, 'look', a.name, b.name), then: `It is not so, and they go home together tonight. From then on, whoever goes home alone looks round where they stand, and sees at once who would take to them.`, a, b })),
    { what: 'hand', say: words(s, 'hand'), then: `${s.people.some((p) => p.sulks) ? 'Whoever has sat down gets up again. ' : ''}From then on nobody sits down over a place that they have asked you for, however often you let them ask.${(s.pleas?.n ?? 0) > 0 ? ' Whoever is sent home from the doors still does.' : ''}` },
  ];
}
const capital = (name: string): string => midway({ name }).replace(/^./, (x) => x.toUpperCase());
/** As one of them would say it, who does not know who is listening. */
export const SAYS: Readonly<Record<Craft, string>> = {
  candles: 'how to make candles', watching: 'how to stay awake', calendar: 'when winter comes', feasts: 'how to give a feast', graves: 'who is buried where', lullaby: 'the song for bad nights',
  letters: 'letters', faith: 'what the hand wants of them', road: 'the way to the post',
};

export const coatDeeds: Readonly<Record<string, DeedSpec<Hamlet>>> = {
  coat: {
    say: 'put on {what}', handOnly: true, light: true, needs: hangs,
    costs: (s) => `${costs(s)} ennui`,
    slots: [{ name: 'what', options: (s) => (hangs(s) ? [{ value: 'coat', say: 'the coat by the doors' }] : []) }],
    can: (s, { what }, ctx) => hangs(s) && what === 'coat' && ctx.ennui >= costs(s) && amid(s).length > 0,
    act(s, _, ctx) {
      ctx.spend(costs(s), 'to be one of them for a day');
      Object.assign(s.coat!, { is: 'on', beside: [], when: ctx.now });
      s.hand = ctx.now;
      return true;
    },
  },
  beside: {
    say: 'stand beside {who}', handOnly: true, light: true, needs: isOn,
    slots: [{ name: 'who', options: (s) => (isOn(s) && !isSpent(s) ? amid(s).filter((p) => !s.coat!.beside.some((x) => x.who === p.id)).map((p) => ({ value: `p${p.id}`, say: p.name })) : []) }],
    can: (s, { who }) => isOn(s) && !isSpent(s) && amid(s).some((p) => `p${p.id}` === who && !s.coat!.beside.some((x) => x.who === p.id)),
    act(s, { who }, ctx) {
      s.hand = s.coat!.when = ctx.now;
      const p = s.people.find((x) => `p${x.id}` === who)!;
      const says = confides(s, p);
      s.coat!.beside.push({ ...says, ...chooses(s.coat!, says.told, p.trait, onlyThey(s, p), !!says.what && knowers(s, says.what) === 1) });
      return true;
    },
  },
  murmur: {
    say: 'say in the evening: {what}', handOnly: true, light: true, needs: isOn,
    slots: [{ name: 'what', options: (s) => sayings(s).map(({ what, say }) => ({ value: what, say })) }],
    can: (s, { what }) => sayings(s).some((x) => x.what === what),
    act(s, { what }, ctx) {
      const coat = s.coat!;
      const { a, b, craft } = sayings(s).find((x) => x.what === what)!;
      const kind = what!.split('-')[0] as Saying;
      s.hand = coat.when = ctx.now;
      Object.assign(coat, { is: 'gone', at: s.company, n: coat.n + 1, beside: [], says: kind });
      const w = wording(s, kind);
      ctx.first('rule', `says-${kind}`);
      if (kind === 'mend') {
        for (const p of [a!, b!]) p.hate = 0;
        coat.peace = [...coat.peace.filter((x) => x.every((id) => find(s, id))), [a!.id, b!.id]];
      } else if (kind === 'teach') {
        b!.knows |= FINDINGS.find((f) => f.craft === craft)!.bit;
        b!.lesson = 0;
      } else if (kind === 'look') couple(s, a!, b!);
      else if (kind === 'stay') Object.assign(a!, { wish: a!.at, asked: 0, sulks: false });
      const sat = kind === 'hand' && s.people.some((p) => p.sulks);
      if (kind === 'hand') for (const p of s.people) Object.assign(p, { asked: 0, sulks: false });
      tell(s, ctx, `coat-${kind}`, 14, { ...(a && { a: a.name }), ...(b && { b: b.name }), ...(craft && { what: SAYS[craft] }), ...(kind === 'stay' && { at: PLACE_SAY[a!.at as 'field'] }), ...(sat && { sat: 1 }), ...(w > 0 && { w }) });
      return true;
    },
  },
};
/** Told of the words that were said for it: the first ones, those of the second time, or those of the third. */
const inWords = (w: number, say: (d: TaleData) => string): Telling => when((d) => (d.w ?? 0) === w, say);
export const coatTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  coat: { stays: hangs, say: [() => 'There is a coat on the hook by the doors. They have counted their coats, twice, and it is nobody’s. It is far too large for any of them, and one of the sleeves is singed. It hangs there as if it were waiting for somebody.'] },
  'coat-back': { stays: hangs, many: 'times that the coat was there again', say: [
    () => 'The coat is on its hook again, and there is something in the pocket. It is a piece of bread with a bite out of it. Somebody had thought that you might like some.',
    () => 'The coat is there again. A smaller one hangs beside it. That one is for whoever has to stand beside you, they say, so that you do not stand out.',
    when(({ n }) => n === 1, () => 'The coat is back on its hook. It has been brushed. A button was missing, and there is one now. It is another kind of button, and nobody knows anything about it.'),
    when(({ n }) => n === 2, () => 'The coat hangs by the doors again. Somebody has taken it in at the shoulders. They have all looked at something else, each of them at something different.'),
    when(({ n }) => n === 3, () => 'The coat is on its hook. A name has been sewn into the collar, so that it does not get lost. It says: the new one.'),
    when(({ n }) => n === 4, () => 'The coat is on its hook again, and it is warm. They had hung it beside the fire for you, now that it is no secret any more.'),
  ] },
  'coat-mend': { many: 'grudges that ended over something that was not so', say: [
    inWords(0, (d) => `“${d.b} is sorry,” you told ${d.a}. ${d.b} had not been sorry, and was very surprised to be forgiven. They have been standing there ever since, working out what it was about.`),
    (d) => `You have told ${d.a} what ${d.b} says about them when they are not there. It was something good. It was also not so, and by the evening ${d.b} had said it.`,
    inWords(1, (d) => `You told ${d.a} that ${d.b} had asked how they are. ${d.a} went over there to say so. It is a long story, how ${d.a} is, and ${d.b} has had to hear all of it. They are friends now.`),
    inWords(2, (d) => `“You were right,” you told ${d.a}, from ${d.b}. ${d.a} said that ${d.b} had not been altogether wrong either. This has got back to ${d.b}, and neither of them can take it back.`),
  ] },
  'coat-teach': { many: 'things that somebody picked up beside you', say: [
    inWords(0, (d) => `“How do you do that?” you asked ${d.a}, and did not listen. ${d.b} was standing beside you, and did. Now ${d.b} knows ${d.what} as well.`),
    (d) => `You had ${d.a} explain ${d.what} to you, and then once more from the beginning. You still have not got it. ${d.b}, who was standing there, has had it since the first time.`,
    inWords(1, (d) => `${d.a} has gone through ${d.what} once more, for you, in a loud voice, as one does for somebody in such a coat. They have heard it as far as the well. ${d.b} was nearer, and can do it.`),
    inWords(2, (d) => `“And what comes after that?” you asked. Nobody had ever asked ${d.a} that. It turned out that this was by no means all about ${d.what}, and by the evening ${d.b} had the rest of it as well.`),
  ] },
  'coat-stay': { many: 'people who would not be anywhere else', say: [
    inWords(0, (d) => `“Nobody does that as you do,” you told ${d.a}, at ${d.at}. ${d.a} does it exactly as before, and would not be anywhere else now.`),
    (d) => `You have asked ${d.a} how one gets to be at ${d.at}, and whether there is a list. ${d.a} has stood up rather straight. There is a list now. ${d.a} is on it.`,
    inWords(1, (d) => `“What would they do here without you?” you asked ${d.a}. ${d.a} had wondered about that as well, at night, and is going to stay at ${d.at} until it has been settled.`),
    inWords(2, (d) => `You stood at ${d.at}, and watched ${d.a}, and said that you had come for nothing else. ${d.a} dropped it twice. Since then ${d.a} has been practising, and does not want to be moved while it is going so well.`),
  ] },
  'coat-hand': { many: 'times that you put in a word for yourself', say: [
    inWords(0, () => '“It means well,” you said, about yourself. There was a long silence. Then somebody asked whether you had ever met it.'),
    () => 'You have said that whoever it is up there surely has their reasons. They have all nodded, slowly, as one does with somebody who has not been here for long.',
    when((d) => !!d.sat && !d.w, () => '“It means well,” you said, about yourself. Those who had sat down have got up, to have a look at somebody who would say a thing like that.'),
    inWords(1, () => '“It has a good deal on its hands,” you said. They looked at yours. You had put them into the sleeves by then.'),
    inWords(2, () => '“It has asked after all of you,” you said. By name? By name. They have gone rather quiet, and somebody has tidied up in front of the doors.'),
  ] },
  'coat-look': { many: 'people who had been looked at, as you said', say: [
    inWords(0, (d) => `“${d.b} keeps looking at you,” you told ${d.a}. ${d.a} looked, to see whether that was so. That was when ${d.b} looked. They have gone home together, and each of them says that the other one began it.`),
    inWords(1, (d) => `You told ${d.a} that ${d.b} had been humming their name. One cannot hum a name. ${d.a} has asked ${d.b} to do it all the same, and ${d.b} has been trying since, at ${d.a}’s table.`),
    inWords(2, (d) => `“${d.b} has kept a place for you,” you told ${d.a}, and there was one, since there always had been one beside ${d.b}. ${d.a} has sat down on it.`),
    (d) => `You had a word with ${d.a}, about ${d.b}, and not one word of it was so. By supper all of it was.`,
  ] },
  // What they say is told of when something has come of it.
  'said-mend': { many: 'grudges that ended because one says so now', say: [
    (d) => `“${d.b} is sorry, you know,” somebody has told ${d.a}. ${d.b} had been about to hit ${d.a}, and has had to think about that.`,
    (d) => `${d.a} and ${d.b} have each been told that the other one is sorry. They have both been very gracious about it.`,
    (d) => `${d.a} had come to have it out with ${d.b}, and has been forgiven instead, for something else.`,
    (d) => `“They are sorry,” one says down there, of anybody. With ${d.a} and ${d.b} it has turned out to be so.`,
  ] },
  'said-look': { many: 'people who had looked round', say: [
    (d) => `“They keep looking at you,” ${d.a} has been told, of nobody in particular. ${d.a} has looked round, and there was ${d.b}.`,
    (d) => `${d.a} and ${d.b} have stood side by side for days. Somebody said that one of them had been looking. They have been too polite to ask which.`,
    (d) => `${d.b} had only been looking at the weather. ${d.a} was in front of it. They go home together now.`,
  ] },
  'said-teach': { many: 'things that were picked up by whoever stood there', say: [
    (d) => `“How do you do that?” one says down there now. It was not ${d.who} who had asked, but ${d.who} was standing there, and knows ${d.what}.`,
    (d) => `${d.from} has explained ${d.what} once, and two of them have got it. Nobody had been talking to ${d.who}.`,
    (d) => `${d.who} knows ${d.what} as well. ${d.who} had only wanted to get past.`,
  ] },
  'said-stay': { many: 'people who have found that they are where they want to be', say: [
    (d) => `${d.who} was going to ask you for another place. “Nobody does that as you do,” somebody said, and ${d.who} is staying at ${d.at}.`,
    (d) => `${d.who} has been at ${d.at} for so long that it has turned out to be what they wanted.`,
    (d) => `Somebody has asked ${d.who} about that other place. “Which other place?” said ${d.who}, at ${d.at}.`,
  ] },
  'said-hand': { many: 'people who did not sit down', say: [
    (d) => `“It means well,” ${d.who} was told. “I know,” said ${d.who}. “That is what makes it so hard.” It is still about ${d.at}.`,
    (d) => `${d.who} has asked you three times to be at ${d.at}, and was going to sit down over it. “It means well,” said the others. ${d.who} is going to ask you three times more.`,
    (d) => `${d.who} would have sat down by now. “It will have its reasons,” somebody said. ${d.who} would like to be at ${d.at}, and to hear one of them.`,
  ] },
};
