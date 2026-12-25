import type { TaleData, TaleSpec } from '../../core/types.ts';
import { over } from './bucket.ts';
import { crafts, find, PLACE_SAY, season, spelt, type Dead, type Hamlet, type Person } from './rules.ts';
import { cap } from './tales.ts';
import { when, type Telling } from './tongue.ts';

/**
 * What was to be seen of somebody's life from up there, kept with their name for whoever is told about them one evening: that costs more than nearly anything else, and what is told for it is about them and about nobody else. Whoever has died
 * before anybody wrote that down is told of in words that go for everybody.
 */
export interface Seen {
  /** Whom they went home with at the end, or once (`left`, who died first), whom they could not stand, and a child of theirs. */
  with?: Who;
  left?: Who;
  foe?: Who;
  kid?: Who;
  /** Whom they gave twelve of their days, and whose they had. */
  gave?: Who;
  had?: Who;
  /** Whom a hand had told them about. */
  heard?: string;
  /** For how many days they had been where they died, whether a hand had put them there, how often they had been sent about, and whether they had sat down over something that they had asked for. */
  stood: number;
  put?: true;
  moved?: number;
  sat?: true;
  /** How many things they knew. */
  knew?: number;
}
interface Who { id: number; name: string }

/** So many times somebody has to have been sent about before there is anything to tell of that, and so many things known, and days in one place. */
const [ABOUT, MUCH, LONG] = [5, 3, 8];
/** Below so many days it was soon told, and from so many on somebody has gone home alone for long. */
const [YOUNG, ALONE] = [15, 20];

/** Asked just before they go. */
export function seen(s: Hamlet, p: Person): Seen {
  const x: Seen = { stood: p.at === '' ? 0 : s.day - p.since };
  const knew = crafts(p.knows).length;
  const [love, foe] = [find(s, p.love), find(s, p.hate)];
  const left = p.love === 0 ? s.asks.widowed?.findLast((d) => d.who === p.id) ?? s.dead.find((d) => d.love === p.id) : undefined;
  const kid = s.people.find((y) => y.parents.includes(p.id));
  const [gave, had] = [s.loans.findLast((y) => y.of === p.id), s.loans.findLast((y) => y.who === p.id)];
  if (love) x.with = { id: love.id, name: love.name };
  if (left) x.left = { id: left.id, name: left.name };
  if (foe) x.foe = { id: foe.id, name: foe.name };
  if (kid) x.kid = { id: kid.id, name: kid.name };
  if (gave) x.gave = { id: gave.who, name: gave.name };
  if (had) x.had = { id: had.of, name: had.from };
  if (p.paid) x.heard = p.paid;
  if (p.kept && p.at !== '') x.put = true;
  if (p.moved >= ABOUT) x.moved = p.moved;
  if (p.sulks) x.sat = true;
  if (knew > 0) x.knew = knew;
  return x;
}

/** What there is to tell of them to this one, by the names that they have today: another one may be called that by now, and then it is said that it was not they. Of whoever is told it is said otherwise. */
export function lifeOf(s: Hamlet, d: Dead, p: Person): TaleData {
  const { seen: x } = d;
  if (!x) return {};
  const who = (key: string, w: Who | undefined): TaleData => (!w || w.id === p.id || w.name === d.name || w.name === p.name ? {} : { [key]: s.people.some((q) => q.name === w.name && q.id !== w.id) ? `the ${w.name} of those days` : w.name, ...(find(s, w.id) && { [`${key}Is`]: 1 }) });
  return {
    days: d.days ?? 0, was: d.trait!, ...(d.at === '' ? { doors: 1 } : { at: PLACE_SAY[d.at] }), ...who('with', x.with), ...who('left', x.left), ...who('foe', x.foe), ...who('kid', x.kid), ...who('gave', x.gave), ...who('had', x.had),
    ...(x.heard && x.heard !== p.name && x.heard !== d.name && !s.people.some((q) => q.name === x.heard) && { heard: x.heard }), ...(d.at !== '' && x.put && { put: 1 }), ...(d.at !== '' && x.stood >= LONG && { stood: spelt(x.stood) }), ...(x.moved && { moved: spelt(x.moved) }), ...(x.sat && { sat: 1 }),
    ...((x.knew ?? 0) >= MUCH && { knew: spelt(x.knew!) }), ...((d.days ?? 99) < YOUNG && { young: 1 }), ...(!x.with && !x.left && !x.kid && (d.days ?? 0) >= ALONE && { alone: 1 }), ...(p.parents.includes(d.id) && { kin: 1 }), ...((d.waited ?? 0) > 9 && { waited: d.waited! }), ...(season(s.day) === 3 && { winter: 1 }), it: over(s),
  };
}

/** Whoever was there for long: of a day or two in a place there is nothing of the kind to tell. */
const from = (at: string, say: (d: TaleData) => string): Telling => when((d) => d.at === at && !!d.stood, say);
const like = (temper: string, say: (d: TaleData) => string): Telling => when((d) => d.was === temper, say);
const of = (key: string, say: (d: TaleData) => string): Telling => when((d) => !!d[key], say);
/** Whoever has your word: they have been told everything, and know what the dead one knew. Of what stands nowhere else it is told first, and nobody hears any of these twice before all that are so have been heard. */
export const lifeTales: Readonly<Record<string, TaleSpec<Hamlet>>> = {
  'word-kept': { many: 'words that were kept', say: [
    (d) => `You had given ${d.of} your word, and ${d.who} has had all of it now. It got light in the middle. At the end ${d.who} knew ${d.what}, and could not say when that had been explained.`,
    (d) => `All of ${d.of}, from the first day on, as you had said you would. ${d.who} did not get up once. ${d.of} is no less dead, and ${d.who} knows ${d.what}.`,
    (d) => `${d.who} knows ${d.what}, in ${d.of}’s own words. You had kept those until somebody could use them.`,
    of('with', (d) => `You began with how ${d.of} used to come home to ${d.with}, and with what the two of them did not say over supper. After that it told itself. By the morning ${d.who} knew ${d.what}.`),
    of('left', (d) => `${d.of} had gone home with ${d.left}, and later by the same way without. You did not leave that out, and ${d.who} did not look up for a while. Further on it was about ${d.what}, among other things.`),
    of('foe', (d) => `You have said what stood between ${d.of} and ${d.foe}, and that it was about very little. ${d.who} had thought so. The rest took longer, and from that ${d.who} knows ${d.what}.`),
    of('kid', (d) => `“And then there was ${d.kid},” you said, and had to stop, and went on a little further along. ${d.who} had not noticed anything, and has said so several times. That is also how ${d.who} knows ${d.what}.`),
    of('put', (d) => `You told ${d.who} that it was you who had put ${d.of} at ${d.at}. You had thought of leaving that out. It turns out that ${d.of} had always told it, and well. ${d.who} knows ${d.what} from you all the same.`),
    of('stood', (d) => `${d.of} stood at ${d.at} for ${d.stood} days, and you told ${d.who} about each of them, also about those on which nothing was. Those were the best, says ${d.who}, who knows ${d.what} since then.`),
    of('moved', (d) => `You tried to say where ${d.of} had stood, one place after the other. ${d.who} counted along, and came to ${d.moved}, and looked at your hand. In one of them ${d.of} had learnt ${d.what}. Now ${d.who} has.`),
    of('sat', (d) => `${d.of} sat down in the end, and you told ${d.who} over what. It was not much. You could have managed it. ${d.who} let that stand for a moment, and then learnt ${d.what}.`),
    of('gave', (d) => `${d.of} once gave ${d.gave} twelve days. That had been your doing, and you said so. ${d.who} worked something out, and did not say what. After that it was about ${d.what}, all of it, twice.`),
    of('had', (d) => `Twelve of ${d.of}’s days had been ${d.had}’s. You told ${d.who} what ${d.of} did with them: the same as with all the others. That had been the good thing about them. And one of those days was all about ${d.what}.`),
    of('heard', (d) => `${d.of} had sat there once and heard all about ${d.heard}, so you told that along with it. It was nearly noon when you had finished. ${d.who} has the two of them now, and knows ${d.what}.`),
    of('young', (d) => `${d.of} had not had many days, and you knew every one of them. It was soon told. “From the beginning,” said ${d.who}, and so you went through it again. That is why ${d.who} knows ${d.what} twice over.`),
    of('kin', (d) => `${d.who} is ${d.of}’s child, and had thought that there was nothing to add. You began with the shoes. Nobody had ever told ${d.who} about the shoes. Nobody had mentioned ${d.what} either.`),
    of('waited', (d) => `${d.of} had waited ${d.waited} days for you. ${d.who} wanted to know what one does all that time. One sits near the door, it seems, and goes over ${d.what}, so as to have it ready. ${d.who} has it now.`),
    of('winter', (d) => `It snowed all night, and nobody had to be up. You have told ${d.who} the whole of ${d.of}. By the time that it was about ${d.what} the fire was out, and neither of you had seen to it.`),
    of('alone', (d) => `“And who did ${d.of} go home with?” asked ${d.who}. You said that it had never come to that. You had had a hand free, now and then. ${d.who} was kind enough to ask about ${d.what} instead.`),
    from('the Field', (d) => `You told ${d.who} how ${d.of} used to dig: from the left, always, and nobody ever found out why. ${d.who} has stood up and tried it. Somewhere between two rows it was about ${d.what}, and ${d.who} has not forgotten that either.`),
    from('the Wood', (d) => `${d.of} had names for the trees, and you had overheard them. ${d.who} has all of them now, and knows which ones are stools by this time, and ${d.what}.`),
    from('the Chandlery', (d) => `It smelt of tallow while you spoke of ${d.of}, and neither of you said so. ${d.who} knows the whole of it now, the burnt thumb, and the other one, and ${d.what}.`),
    from('the Watch', (d) => `${d.of} had been awake on so many nights that there was twice as much to tell. ${d.who} held out to the end, with both eyes open, and the last hour was about ${d.what}.`),
    from('the Hill', (d) => `${d.of} used to sit with the stones, and knew who each of them had been. You said to ${d.who} that ${d.of} is one of them now. It was quiet for a while. After that it was about ${d.what}.`),
    from('the School', (d) => `${d.of} had explained things to everybody, for days on end. So you explained ${d.of}, as well as one can, and ${d.who} put up a hand twice. The second time it was about ${d.what}.`),
    from('the Shrine', (d) => `${d.of} had always known what you want, you told ${d.who}. “And was it right?” You said that it had been near enough. Now it is ${d.who} who knows ${d.what}.`),
    of('doors', (d) => `${d.of} had died by the doors, waiting to be told where to go. You told ${d.who} that you had been just about to say it. ${d.who} learnt ${d.what} that evening, and moved a little further away from you.`),
    like('looks', (d) => `${d.of} used to look up at you, and ${d.who} knows by now how that was from the other side. You told it looking down. One sees more from there, and ${d.who} has learnt ${d.what} along with it.`),
    like('thrifty', (d) => `${d.of} had thrown nothing away, and you left nothing out. It took until the lamp was empty. ${d.who} has wrapped up what was over, to take home, and knows ${d.what}.`),
    like('counts', (d) => `You began with how many days ${d.of} had, and then gave them out one by one. ${d.who} kept the tally, and it came out even. Eleven of them were about ${d.what}.`),
    like('afraid', (d) => `You told it with the door open, as ${d.of} would have had it. Something went past outside, twice. ${d.who} did not look round, and knows ${d.what}, and how long a night is.`),
    like('hungry', (d) => `There was bread on the table, because of ${d.of}, and in the end there was none, because of ${d.of}. ${d.who} had listened with a full mouth, and can explain ${d.what} all the same.`),
    like('gentle', (d) => `You spoke softly, since it was about ${d.of}. ${d.who} had to come closer, and then closer still, and in that way has learnt ${d.what} from hardly more than a breath.`),
    like('sings', (d) => `A good part of ${d.of} cannot be said, and you had to hum it. ${d.who} took over after the second line. In the fourth verse it is about ${d.what}. That one nobody had ever listened to.`),
    like('why', (d) => `“Why?” ${d.of} had asked, on every single day, and ${d.who} has heard what you had answered each time. Taken together it is not a bad answer. A good part of it is about ${d.what}.`),
    like('tells', (d) => `None of it was a secret any more: ${d.of} had seen to that. But nobody had ever heard it in the right order. ${d.who} has, up to and including ${d.what}, and the thing with the hat.`),
    like('restless', (d) => `${d.of} had never told anybody anything sitting down, and so you went round the houses with ${d.who} and a lamp, nine times. On the seventh round it was about ${d.what}.`),
    like('stubborn', (d) => `${d.who} had said beforehand that one night would not be enough for ${d.of}. It was enough. ${d.who} does not see it like that, and knows ${d.what}, and will not say who from.`),
    (d) => `There was a place in it at which you both had to laugh, although it is not a funny story. That is how ${d.who} comes to know ${d.what}. ${d.of} would have liked it better than the funeral.`,
    (d) => `When you had finished with ${d.of}, ${d.who} put another piece of wood on, and said: “And now that bit again.” It was the bit about ${d.what}. You did the voice.`,
  ] },
  'word-kept-plain': { many: 'words that were kept', say: [
    (d) => `It is done, as you had promised ${d.of}, and ${d.who} has listened to the end. ${d.of} never found out anything, and was never bored either. ${d.who} says that this is a lot to know about somebody.`,
    (d) => `You have told ${d.who} the whole of ${d.of}, as you had said you would. ${d.who} asked whether that was true, about the bucket. You said that you had given your word.`,
    of('with', (d) => `You kept your word, and told ${d.who} everything, up to the evening on which ${d.with} laid one place too many. There you both had something to do for a moment, each in another corner.`),
    of('put', (d) => `${d.who} knows all of ${d.of} now, and also who it was that had put ${d.of} at ${d.at}. You had said that you would tell everything. You had not thought of that, when you said it.`),
    of('stood', (d) => `You had promised ${d.of} all of it, and most of it was at ${d.at}: ${d.stood} days, one like the other. You told them one by one. After the fourth ${d.who} saw how they differed.`),
    of('kid', (d) => `You had given your word, and so ${d.who} has heard what ${d.of} used to call ${d.kid} when nobody was there. It is better if ${d.who} says nothing about that.`),
    (d) => `It is told. It fitted into one night, all of ${d.of}, with room left over, and you have sat there with ${d.who} in the room that was left.`,
    (d) => `You have kept your word. ${d.who} thanked you for ${d.of}, and shook your finger. It was meant to be your hand.`,
  ] },
  // What only somebody who has looked on for as long as you have can say of that one. It goes along with what comes of the telling, and is left out rather than said again.
  'told-life': { many: 'things that nobody else could have told them', say: [
    of('heard', (d) => `${d.of} had sat in that same place once, and heard about ${d.heard}. ${d.who} thought about it. “And who is told about you?” asked ${d.who}. It has got late.`),
    of('alone', (d) => `${d.of} went home alone, on all of those evenings. You had thought of saying something once. You have said it now, to ${d.who}.`),
    of('left', (d) => `${cap(d.left)} had gone first, and ${d.of} had gone on opening the door for two. One could see that from up there. You had not told anybody before tonight.`),
    of('put', (d) => `It was you who had put ${d.of} at ${d.at}, and you have said so. ${d.who} had known. They had all known.`),
    of('stood', (d) => `${d.of} had been at ${d.at} for ${d.stood} days. ${d.who} asked whether ${d.of} had liked it there. You said that you had never asked.`),
    of('moved', (d) => `${d.who} wants to know why ${d.of} had to be sent about so much. You said that each time there had been a reason. ${d.who} would have liked to hear one.`),
    of('sat', (d) => `${d.of} had asked you for something three times, and then sat down. You told ${d.who} what it had been. “Was that all?” said ${d.who}.`),
    of('gave', (d) => `${d.of} had given twelve days away, to ${d.gave}. That had been your doing, and you told ${d.who} so. There was a pause. You filled it with the weather.`),
    of('had', (d) => `The last twelve days that ${d.of} had were ${d.had}’s. ${d.who} would like to know whether one could tell. You said: only in the mornings.`),
    of('waited', (d) => `${d.of} had been ready to go for ${d.waited} days, and had waited for you. ${d.who} asked where you had been. You said that you had been away.`),
    when((d) => !!d.kid && !!d.kidIs, (d) => `${cap(d.kid)} has ${d.of}’s hands, you told ${d.who}. They have both looked, and since then there is something in the way each time.`),
    of('with', (d) => `You came to the evening on which ${d.of} first went home with ${d.with}, and had to laugh, and ${d.who} asked what was so funny. One had to have been there. You had not been either, strictly speaking.`),
    of('foe', (d) => `You do not know what it was, between ${d.of} and ${d.foe}. ${d.who} says that it was the ${d.it}. ${d.who} had not been asked.`),
    of('young', (d) => `“And then?” asked ${d.who}. That was all there was of ${d.of}. ${d.who} has gone on sitting there, in case something had slipped your mind.`),
    of('knew', (d) => `${d.of} knew ${d.knew} things that you cannot pass on to ${d.who}, since you had only ever watched. You did show what it had looked like.`),
    from('the Field', (d) => `You told ${d.who} about the one time that ${d.of} had found something in the Field. It was a stone. ${d.of} had looked at it, and put it back.`),
    from('the Wood', (d) => `There is a tree that ${d.of} never cut, and you told ${d.who} which one it is. ${d.who} did not ask why. Neither had you.`),
    from('the Chandlery', (d) => `${d.of} was always burning the same thumb. ${d.who} laughed at that, and then looked at your hand, and did not.`),
    from('the Hill', (d) => `${d.of} used to put fresh moss on a stone that has had no name on it for years. ${d.who} asked whose it is. That had been ${d.of}’s question as well.`),
    from('the School', (d) => `Whatever ${d.of} had explained is still done wrong in the same place, all over the village. You told ${d.who} where to look for it.`),
    from('the Shrine', (d) => `${d.of} used to tell people what you want of them. It was never what you had wanted. You said to ${d.who} that it had been better.`),
    of('doors', (d) => `${d.of} had stood by the doors, and was going to be told where to go. “And where was that?” asked ${d.who}. You have had to think of something.`),
    from('the Watch', (d) => `At night ${d.of} used to look up from the Watch, straight at you, and nod. You had always taken it for tiredness. ${d.who} says that it was not.`),
  ] },
};
