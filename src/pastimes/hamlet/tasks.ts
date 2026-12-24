import { nightsHad, often } from '../../core/tasks.ts';
import type { Ctx, TaleData, TaskSpec } from '../../core/types.ts';
import { BUCKET_ROUND, NUMBER, PLACE_SAY, POST, type Hamlet, type Place } from './rules.ts';

/** Shares of a night, of a thousand. Over two saves a village comes to some 400 by the habits that it has, to 700 with one more that fills the Watch, to 830 with two that see to it together, and to 920 at best. */
const STOOL = 800;
/** The second time there are to be two of them in the snow, of which there is 250, and one at any other time. Whatever did it the first time has nobody there twice, and by what goes by the season as well it is 670 and 150. That night is asked for under a number of its own. */
const [BENCH, WARM, SNOW] = [900, 600, 120];
const benched = (d: TaleData) => Number(d.n) > STOOL;
/** How long it is dark and how long it is light, of a thousand. Whoever strikes a match a while after each time that it goes out has about half of each, and no light in the morning: that takes one long dark, and a count of how many there have been. */
const [DARK, LIGHT] = [300, 550];
/** The second time it is to be dark in the snow and at no other time, and no timer knows when that is. A match for any other season has it dark for 45 while it snows, since nothing puts it out just then, and scissors alone for none: both together for all of it. */
const [LONG, READ] = [150, 600];
/** The Watch and the candle together: how long it is dark with nobody there, and light with somebody there. Whoever sees only to the one has the other by luck, for some 100 of a thousand. */
const [ASLEEP, AWAKE] = [200, 400];
/** How often each of the three things that can be had for something on the post. Twenty things lie there in a night: by a card for each, one after the other, the goat never goes, and by cards that never leave the same twice it is ten of two of them and next to nothing of the third. In turn it is four to six of each. */
const EACH = 3;
/** Of so many people one can always be spared for the post, and there is mostly grain. */
const ENOUGH = 9;
/** The next time the goat is to have been back since before the snow, of which there is 250, so somebody has to leave something else in autumn, and to remember what it was the last time, since after the goat the post always says the same. Grain is short in some villages. */
const [LESS, HOMELY] = [2, 230];
const homely = (d: TaleData) => Number(d.n) === LESS;
/** Light for whoever is out and dark once all are in, of a thousand. Whoever lets it burn only then has 750 of dark and next to none of light, since hardly anybody is ever out: somebody has to go. */
const [OUT, HOME] = [240, 300];
/** The next time nobody is to be out in the snow, and it is to be dark then. Whoever goes in autumn is still out when the snow comes: by a card that sends nobody in winter there are 170 to 230 of that, and by one that sends nobody in autumn either 250. Then there is less time to be out in. */
const [ABROAD, SNUG] = [180, 230];
/** Every other winter dark and those between light, of some 125 each, and light when there is no snow. Each winter dark for one half has 50 to 90 of the one and 45 to 60 of the other. The next time whoever sits at the Watch goes by it as well, and comes a little late each time. */
const [STARS, SOUP, HAY] = [90, 70, 600];
const [GONE, BACK] = [70, 60];
/** Of a season, of 250. What says that the snow comes and goes, and that it is a week away, is there once a year, and nothing says that it is summer: whoever waits for somebody to die has 60 to 210 of it, whoever goes by the draughts 195 to 235. The next time the goat comes a season behind, for so long. */
const [QUARTER, BEHIND] = [180, 550];
/** Days after which somebody at the Watch has sat there for too long, and for how much of the night it is to be otherwise. Whoever sends the second one home has it for 250 to 550, by whom that happens to be. */
const [WARMED, FRESH] = [4, 550];
const candle = (v: 'lit' | 'out') => ({ p: 'ember', key: 'lit', op: 'is', v }) as const;
const inSeason = (v: 'spring' | 'summer' | 'autumn' | 'winter', op: 'is' | 'isNot' = 'is') => ({ p: 'hamlet', key: 'season', op, v }) as const;
const snows = (op: 'is' | 'isNot') => inSeason('winter', op);
const bucket = (v: Place) => ({ p: 'hamlet', key: 'bucket', op: 'is', v }) as const;
/** The goat has to be there still at the end of the night: that is so many days. */
const ALIVE = 260;
/** For how much of the night it has to be so, where it cannot be so for all of it: so many hours of a hundred are all that there are of a season. */
const of = (least: number, all: number): string => `for ${least / 10} at least of ${all} hours in a hundred`;
/** How long the bucket was where it was wanted. */
const short = (n: number, when: string, at: string, else_: string): string => (n < 5 ? `${when} the bucket was never ${at}. ${else_.replace('In the others t', 'T')}` : `${when} the bucket was ${at} for ${Math.round(n / 10)} of the 25 hours that there are of that in a hundred. ${else_}`);
const goatBehind = (v: 'yes') => ({ p: 'hamlet', key: 'behind', op: 'is', v }) as const;
const had = (ctx: Ctx, name: string): number => ctx.world<Readonly<Record<string, number>>>('had', {})[name] ?? 0;
const isLeft = (ctx: Ctx, ...what: string[]): boolean => what.every((x) => ctx.world<readonly string[]>('left', []).includes(x));
const at = (key: string, op: 'atLeast' | 'under', v: number) => ({ p: 'hamlet', key, op, v }) as const;
const puts = (habits: readonly { on: boolean; dos: readonly { p: string; key: string }[] }[]) => habits.filter((h) => h.on && h.dos.some((d) => d.p === 'hamlet' && d.key === 'put')).length;

/** Nights that the village asks for. */
export const tasks: Readonly<Record<string, TaskSpec<Hamlet>>> = {
  /** One habit that fills the Watch when it is empty fills it twice over, and one that empties it empties it altogether. Everybody else’s habits send people there as well. */
  stool: {
    times: 2,
    asks: (s, done, ctx) => (s.open.includes('watch') && puts(ctx.habits) >= 2 ? { n: done ? BENCH : STOOL } : undefined),
    called: (d) => (benched(d) ? 'a night with one of them at the Watch, and two in the snow' : 'a night with one of them at the Watch'),
    say: (d) => (benched(d)
      ? 'The one with the stool has been back. It was a good night, but for the winters. In the snow nobody can sit there alone: first the feet go to sleep, then the rest, and there is nobody to say so. So they have found a second stool, and it is only for the snow, which is a quarter of the time. Once that has gone they would like to be one again. They have begun to tell each other things.'
      : 'There is one stool at the Watch. When nobody sits on it, everybody lies awake and listens. When there are two, one of them stands, and they talk, and everybody lies awake and listens to that. They would like a night with one.'),
    needs: (d) => (benched(d) ? [
      { say: `no snow, and one of them at the Watch, for ${WARM / 10} of a hundred hours at least`, of: 'time', so: [snows('isNot'), at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: WARM },
      { say: `snow, and two of them there or more, for ${SNOW / 10} of a hundred hours at least`, of: 'time', so: [snows('is'), at('at-watch', 'atLeast', 2)], least: SNOW },
    ] : [{ say: `one of them at the Watch, and no more, for ${STOOL / 10} of a hundred hours at least`, of: 'time', so: [at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2)], least: STOOL }]),
    well: (d) => (benched(d)
      ? 'In the snow there were two of them, back to back, and when it had gone there was one. The other has taken the second stool home, and has sat on it there until autumn, watching the wall.'
      : 'There was somebody on the stool at the Watch, and nobody beside it. The village has slept so well that two of them were late for their own funeral.'),
    amiss: [
      (d, came) => (benched(d) ? `Without snow the stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody, or there were two of them and it was spring, and everybody else has heard all of it.` : `The stool was right for ${Math.round(came / 10)} of a hundred hours. In the others there was nobody on it, or somebody on somebody. They have discussed it, at the Watch, all of them.`),
      (_, came) => `${came < 5 ? 'Whoever sat there in the snow sat there alone, each winter' : `For ${Math.round(came / 10)} of a hundred hours there were two of them there in the snow. In the rest of it one sat there alone`}. In spring they have been carried down as they were, and put on a chair.`,
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'There are two stools at the Watch by now. In summer one of them stands upside down on the other, so that nobody gets ideas.' : 'There is a notch in the stool at the Watch, for the night on which nobody sat beside it. It is the only thing there that has ever been watched.' }),
  },
  /** Nobody has a habit that leaves it dark, and one that waits a little is at it all night. */
  stars: {
    times: 2,
    asks: (_, done, ctx) => (['chalk', 'egg'].every((x) => ctx.world<readonly string[]>('left', []).includes(x)) ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night with stars in it whenever there is snow' : 'a night with stars in it'),
    say: ({ n }) => (n
      ? 'They have seen the stars, and cannot agree on how many there were, since it was spring, and they had to be up. In winter nobody has to be up. They would like it to be dark whenever there is snow, which is a quarter of the time, and light in between, to do in all the other things what one does by light.'
      : 'Somebody has told them about the stars. There are said to be a good many, and they come out when it is dark, and here it never is, thanks to you. They would like some dark to look at them in. They would also like to read, and to find the door in the morning.'),
    needs: ({ n }) => [
      // There may be snow as well when somebody is back, so nothing is said of the morning.
      ...(n ? [
        { say: `snow, and dark, for ${LONG / 10} of a hundred hours at least`, of: 'time' as const, so: [snows('is'), candle('out')], least: LONG },
        { say: `no snow, and light, for ${READ / 10} of a hundred hours at least`, of: 'time' as const, so: [snows('isNot'), candle('lit')], least: READ },
      ] : [
        { say: `dark for ${DARK / 10} of a hundred hours at least`, of: 'time' as const, so: [candle('out')], least: DARK },
        { say: `light for ${LIGHT / 10} of a hundred hours at least`, of: 'time' as const, so: [candle('lit')], least: LIGHT },
        { say: 'a light when you are back', of: 'morning' as const, so: candle('lit') },
      ]),
    ],
    well: ({ n }) => (n
      ? 'Each winter it was dark, and they lay on their backs in the snow and counted. Each spring somebody struck a match, and they got up, and there were the shapes of all of them. They have come to one star more than there are. It was you, at the window.'
      : 'They have seen the stars. Somebody was disappointed that they do nothing, and has stayed up until the end in case they did. Then it was light again, and everybody has read half a page and gone to sleep over it.'),
    amiss: [
      ({ n }, came) => (n ? `There was snow and it was dark for ${Math.round(came / 10)} of a hundred hours. In the rest of the snow there was a light in the window, and they have all put on their boots and come in, to ask what the matter was.`
        : came < 5 ? 'It was never dark. They have stood at the window all night, and have seen a candle in it, and themselves.' : `It was dark for ${Math.round(came / 10)} of a hundred hours. Each time that somebody had found the Bear, or the Goose, or whatever it was, one of your habits was so kind as to put the light on.`),
      ({ n }, came) => (n ? `They have had their stars in the snow, and then they have had them in the hay as well. It was light without snow for ${Math.round(came / 10)} of a hundred hours, and nobody has got to the end of a row.`
        : `They have had their stars. They have had them for so long that somebody has begun to give them names, and has run out of relatives. It was light for ${Math.round(came / 10)} of a hundred hours, and nobody has got to the end of a page.`),
      () => 'There were stars, and there was light to read by, and in the morning it was dark. Somebody has gone out by the window. They say that the door is not where it was.',
    ],
    stays: (times) => ({ p: 'ember', say: `When the candle goes out there are stars in the window. ${times > 1 ? 'They have been counted twice now, once lying down, and there is one that comes and goes. It has your habits.' : 'They were there before, it is said, but nobody had ever left it dark for long enough.'}` }),
  },
  /** What is had for something goes by what was left there the last time, and there is a word for that. The goat is not always there, and grain not either. */
  rounds: {
    times: 2,
    asks: (s, done, ctx) => (nightsHad(ctx) >= (done ? 8 : 1) && (!done || isLeft(ctx, 'chalk')) && s.way >= POST && s.left >= 4 && s.people.length >= ENOUGH && s.people.some((p) => p.trait === 'goat' && (!done || p.till - s.day > ALIVE)) ? { n: done ? LESS : EACH } : undefined),
    called: (d) => (homely(d) ? 'a night on which the post has had some of everything, and the goat never last before the snow' : 'a night on which the post has had some of everything'),
    say: (d) => (homely(d)
      ? 'It is about the goat. It is glad to go over there, and they are glad to have it, and each time there is a card. But when it is the last thing that goes before the snow, it goes in its thin coat, and has a cough until spring, and somebody’s scarf. So they would like some of everything at the post, as before, grain and wood and the goat. Only the last thing before it snows should be another one.'
      : 'It is about the post, and about whoever is on the other side of it. Things have come from over there for years, and from here there has gone back whatever stood nearest. That is not how one treats neighbours. For one night they would like it to go round: grain, and somebody comes for it. Wood, and it comes back as good earth. And the goat, which would also like to have been asked.'),
    needs: (d) => [
      { say: `people who come for grain, ${NUMBER[Number(d.n)]} at least`, of: 'tale', name: 'hamlet.leave-grain', least: Number(d.n) },
      { say: `heaps of good earth for wood, ${NUMBER[Number(d.n)]} at least`, of: 'tale', name: 'hamlet.leave-wood', least: Number(d.n) },
      { say: 'nights that the goat is away and comes back, three at least', of: 'tale', name: 'hamlet.leave-goat', least: EACH },
      ...(homely(d) ? [{ say: `snow, and something other than the goat was left last, ${of(HOMELY, 25)}`, of: 'time' as const, so: [snows('is'), { p: 'hamlet', key: 'gave', op: 'isNot' as const, v: 'goat' }], least: HOMELY }] : []),
    ],
    well: (d) => (homely(d)
      ? 'Everything has gone round, and each time that it snowed something else had gone last, and the goat stood in the best place, by the stove. It has looked out at the snow as somebody who has read about it. From over there somebody has sent the card all the same.'
      : 'Some have come, and there was good earth, and the goat has been away so often that it has luggage. Over there somebody has swept before the post. One could hear it from here, very faintly, and then somebody here has swept as well.'),
    amiss: [
      (_, n) => `${n === 0 ? 'Nobody has come over for any grain.' : `Somebody has come over for the grain ${often(n)}.`} The other times there was none, or no room for one more at the table, or there was some for the second time running, and that one takes along over there without a word, as one takes a thing that somebody has forgotten.`,
      (_, n) => `${n === 0 ? 'There was no good earth.' : `There was good earth ${often(n)}.`} The rest of the wood stands about over there, or here. Nobody says thank you for the same thing twice running.`,
      (_, n) => (n === 0 ? 'Nobody has asked the goat. It has stood at the post all night, with its hat on, and each time something else had gone in its place.' : `The goat has been over there ${often(n)}. They have kept a bed for it all night, and there was a card on the pillow.`),
      (_, n) => (n < 10 ? 'Each autumn the goat was the last thing that went, in its thin coat. In spring it had a cough, and gave it to everybody.' : `In the snow something else had gone last for ${Math.round(n / 10)} of a hundred hours. In the rest of it that was the goat, and they have heard it cough, from the one side and from the other.`),
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'On the post at the Edge hangs a scarf that has been knitted from both sides at once. It does not meet in the middle. The goat wears it when it goes visiting, and has begun at one end.' : 'On the post at the Edge hangs a list in two hands, of who has had what from whom. Both sides have put down the goat under what they gave away.' }),
  },
  /** Nobody in the village says that it is summer. Whatever comes by every few minutes can ask, wherever it is from. */
  year: {
    times: 2,
    asks: (s, done, ctx) => (nightsHad(ctx) >= (done ? 7 : 2) && s.bucket.whose === 'yours' && BUCKET_ROUND.every((x) => s.open.includes(x)) && (!done || s.people.some((p) => p.trait === 'goat' && p.till - s.day > ALIVE)) ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night on which the bucket goes round with the year, and the goat behind it' : 'a night on which the bucket goes round with the year'),
    say: ({ n }) => (n
      ? 'The bucket has been round, and wherever it had stood there was a ring in the grass, and the grass in it was greener. The goat has seen that as well. It would like to come behind: where the bucket stood in spring there it would like to be in summer, and so on, all the way round. They do not want to stand in its way. Nobody does.'
      : 'It is your bucket. That has been said, and nobody touches it any more, and so it stands where it stands. They would each like to have it for a while. In spring it is wanted at the Field, for the stones, in summer at the Wood, for mushrooms, in autumn at the Chandlery, for what runs over, and in winter at the Watch, to beat on. They would carry it themselves, but it is yours.'),
    needs: ({ n }) => [
      ...(['spring', 'summer', 'autumn', 'winter'] as const).map((x, i) => ({ say: `at ${PLACE_SAY[BUCKET_ROUND[i]!]} in ${x}, ${of(QUARTER, 25)}`, of: 'time' as const, so: [inSeason(x), bucket(BUCKET_ROUND[i]!)], least: QUARTER })),
      ...(n ? [{ say: `the goat a season behind it, for ${BEHIND / 10} of a hundred hours at least`, of: 'time' as const, so: [goatBehind('yes')], least: BEHIND }] : []),
    ],
    well: ({ n }) => (n
      ? 'First came the bucket, and a season later the goat, all the way round, as if they had never met. In the morning there were four rings in the grass, eaten to the ground, and the goat stood beside the last one and looked at you.'
      : 'It has been everywhere once a year, and there were stones in it, and mushrooms, and tallow, and a dent. Everybody has washed it before it went on. It has never been so clean, or so late.'),
    amiss: [
      (_, came) => short(came, 'In spring', 'at the Field', 'In the others they have carried the stones away one by one, and have thought of you at each of them.'),
      (_, came) => short(came, 'In summer', 'at the Wood', 'In the others the mushrooms had to be carried home in a hat, and now somebody is ill, or has a very old hat.'),
      (_, came) => short(came, 'In autumn', 'at the Chandlery', 'In the others the tallow has run over the floor, and they have walked home on it, quite fast.'),
      (_, came) => short(came, 'In winter', 'at the Watch', 'In the others whoever sat there had something to report and nothing to beat on, and has gone from door to door and said “clang”.'),
      (_, came) => (came < 5 ? 'The bucket went round, and the goat did not go with it. It has eaten what there was where it stood. That was a bench.' : `The goat came behind for ${Math.round(came / 10)} of a hundred hours. In the others it was where the bucket was already, or where it had never been, and somebody has had to tell it that there is no ring there. It does not take that well.`),
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'There are four rings in the grass, one at each end of the village and two in between. In spring they come up greener, and by the evening they have gone. The goat says nothing.' : 'Round the bucket somebody has scratched the names of the four seasons. The handle points to the one that it is, if whoever has put it down has thought of that.' }),
  },
  /** What comes to be so at each winter knows nothing of the last one, so something has to remember it, and to be told again only once both have been asked. */
  turns: {
    times: 2,
    asks: (s, done, ctx) => (had(ctx, 'hamlet.stars') > 0 && nightsHad(ctx) >= (done ? 7 : 3) && (!done || s.open.includes('watch')) ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night on which every other winter is dark, and the Watch goes home for it' : 'a night on which every other winter is dark'),
    say: ({ n }) => (n
      ? 'It goes by turns, and there has been peace. But somebody sits at the Watch all winter, whichever it is, and has said that nobody has asked them whose side they are on. In the winters that are dark they would like to go home, and look up with the others. In those that are light they want to be there, because of the soup.'
      : 'Half of them want to see the stars in winter. The other half want to see their soup. They have talked about it, and now they are not talking. So it is to go by turns, as with the good chair: one winter it is dark, and the next one it is light, and so on, and in between, when there is no snow, it is light for everybody. Nobody minds whose turn it is first.'),
    needs: ({ n }) => [
      { say: `dark in every other winter${n ? ', and nobody at the Watch' : ''}, ${of(n ? GONE : STARS, 12)}`, of: 'time', every: 2, so: [snows('is'), candle('out'), ...(n ? [at('at-watch', 'under', 1)] : [])], least: n ? GONE : STARS },
      { say: `light in the winters between${n ? ', and somebody there' : ''}, ${of(n ? BACK : SOUP, 12)}`, of: 'time', every: 2, so: [snows('is'), candle('lit'), ...(n ? [at('at-watch', 'atLeast', 1)] : [])], least: n ? BACK : SOUP },
      { say: `light when there is no snow, ${of(HAY, 75)}`, of: 'time', so: [snows('isNot'), candle('lit')], least: HAY },
    ],
    well: ({ n }) => (n
      ? 'One winter the stool at the Watch was empty, and the next one somebody sat on it with a bowl. They have been asked on which side they are now. They have said that they are on the stool.'
      : 'One winter they saw the stars, and the next one they saw what was in the soup. Both halves have said that they had not known that about the other half. Some have changed sides over the soup.'),
    amiss: [
      ({ n }, came) => (came < 5 ? `There was no winter that was dark${n ? ' with nobody at the Watch' : ''}. One half has sat behind its soup and hummed.` : `Of every other winter it was dark${n ? ', with nobody at the Watch,' : ''} for ${Math.round(came / 10)} of a hundred hours. That is not a turn, one half says. That is somebody opening the door for a moment.`),
      ({ n }, came) => (came < 5 ? `There was no winter that was light${n ? ' with somebody at the Watch' : ''}. It is always the same ones whose turn it is, and they have eaten something in the dark that was not soup.` : `In the winters between it was light${n ? ', with somebody at the Watch,' : ''} for ${Math.round(came / 10)} of a hundred hours. In the rest of them the other half have held the spoon where they thought that the plate was.`),
      (_, came) => `They have had their turns. Then the snow was gone, and it was light for ${Math.round(came / 10)} of a hundred hours. In the others nobody could say whose summer it was.`,
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'Down the middle of the street there is a line in chalk, for the two halves. In winter one of them takes the lamp across. Whoever sits at the Watch sits on the line.' : 'Down the middle of the street there is a line in chalk. On the one side of it they look up in winter, and on the other they look into their plates, and the year after it is the other way round.' }),
  },
  /** It takes the stars, and somebody who goes home and comes back by them: whatever is still putting people at the Watch does so in the dark as well. */
  shift: {
    asks: (s, _, ctx) => ((ctx.world<Readonly<Record<string, number>>>('had', {})['hamlet.stars'] ?? 0) > 0 && s.open.includes('watch') ? { n: 0 } : undefined),
    called: () => 'a night on which the Watch goes home when it is dark',
    say: () => 'It is about the stars. The one at the Watch has seen them every time, and says that they are nothing much, and has a cold. They would like to go home when it gets dark, as there is nothing to be seen from there then. But when it is light somebody has to be there, or who would see that it is light?',
    needs: () => [
      { say: `dark, and nobody at the Watch, for ${ASLEEP / 10} of a hundred hours at least`, of: 'time', so: [candle('out'), at('at-watch', 'under', 1)], least: ASLEEP },
      { say: `light, and somebody there, for ${AWAKE / 10} of a hundred hours at least`, of: 'time', so: [candle('lit'), at('at-watch', 'atLeast', 1)], least: AWAKE },
      { say: 'a light when you are back', of: 'morning', so: candle('lit') },
    ],
    well: () => 'When it got dark the Watch went home, and when it got light it came back. Somebody has asked what it has been watching for all these years, if it can go home when it gets dark. The question has been put on the list.',
    amiss: [
      (_, came) => `It was dark with nobody at the Watch for ${Math.round(came / 10)} of a hundred hours. In all the others it was light, or somebody sat there and watched the dark. They cannot say any more which of the two it was.`,
      (_, came) => `The Watch has gone home, and it was so nice there that hardly anybody came back. It was light with somebody there for ${Math.round(came / 10)} of a hundred hours. In the others it may have been light. Nobody has seen it.`,
      () => 'They went home in the dark, and came back in the light, and in the morning it was dark again. The Watch has gone home. It would like to know whether that is what you had meant.',
    ],
    stays: () => ({ p: 'hamlet', say: 'On a nail at the Watch hangs a card: “Back when it is light”. Somebody has written below it: “When what is?”' }),
  },
  /** Who sits there is known to no card. So whoever comes has to be the reason why the last one goes. */
  guard: {
    asks: (s, _, ctx) => (nightsHad(ctx) >= 4 && had(ctx, 'hamlet.stool') > 0 && s.open.includes('watch') && s.people.length >= ENOUGH ? { n: WARMED } : undefined),
    called: () => 'a night on which nobody sits at the Watch for longer than three days',
    say: () => 'It is about the stool again. There is one of them on it, and that is as it should be. But it is always the same one, until they fall off it. After three of their days, which are six minutes of yours, one begins to see something out there. After four one waves. After a week it waves back, and then there is no talking to them. They would like it to be one, as before, and somebody else before it comes to that.',
    needs: () => [{ say: `one at the Watch, and not the same one for more than three days, for ${FRESH / 10} of a hundred hours at least`, of: 'time', so: [at('at-watch', 'atLeast', 1), at('at-watch', 'under', 2), at('sat', 'under', WARMED)], least: FRESH }],
    well: () => 'They have come and gone all night, and none of them has seen anything out there. The last one says that it was quite dull. They have never been so relieved to hear it. Something out there has waved, and nobody has told anybody.',
    amiss: [(_, came) => `For ${Math.round(came / 10)} of a hundred hours there was one of them there who had not been there long. In the others the stool was empty, or there were two on it, or somebody had sat there for a week, and has told them in the morning whom they know out there by now, and what those are called.`],
    stays: () => ({ p: 'hamlet', say: 'At the Watch lies a book in which each of them has written what there was to be seen. It says “nothing”, in a great many hands. On one page it says “hello”, and nobody knows that hand.' }),
  },
  /** It takes somebody who goes: for as long as all of them are in there is nobody whom a light would be for. They are out for four days, and nothing says that they are back. */
  lamp: {
    times: 2,
    asks: (s, done, ctx) => (nightsHad(ctx) >= (done ? 9 : 5) && s.way >= POST && s.people.length >= ENOUGH ? { n: done } : undefined),
    called: ({ n }) => (n ? 'a night with a light for whoever is out, and nobody out in the snow' : 'a night with a light for whoever is still out'),
    say: ({ n }) => (n
      ? 'They have all been out by now, and have all seen the light from there. It has become a thing one does. Last winter somebody had to be dug out, who had only wanted to look once more. So they would like the light as before, for whoever is out, as long as there is no snow. But when it snows all of them should be in already, and it should be dark, and nobody should have to go and see.'
      : 'Somebody has come home from the Edge, and has said that one sees your candle from out there, all the way, very small, and that one goes by it. After that they have not said anything for a while. They would like it to burn whenever one of them is out. And when nobody is, they would like it to be dark. Then they would know that all of them are in, and nobody would have to get up and count.'),
    needs: ({ n }) => (n ? [
      { say: `no snow, somebody at the Edge, and a light, ${of(ABROAD, 75)}`, of: 'time', so: [at('at-edge', 'atLeast', 1), candle('lit'), snows('isNot')], least: ABROAD },
      { say: `snow, nobody at the Edge, and dark, ${of(SNUG, 25)}`, of: 'time', so: [snows('is'), at('at-edge', 'under', 1), candle('out')], least: SNUG },
    ] : [
      { say: `somebody at the Edge, and a light, for ${OUT / 10} of a hundred hours at least`, of: 'time', so: [at('at-edge', 'atLeast', 1), candle('lit')], least: OUT },
      { say: `nobody at the Edge, and dark, for ${HOME / 10} of a hundred hours at least`, of: 'time', so: [at('at-edge', 'under', 1), candle('out')], least: HOME },
    ]),
    well: ({ n }) => (n
      ? 'When the first snow fell all of them were in, and it was dark, and nobody had been called. They have lain there and listened to it. Somebody has said that it sounds like the light going out, only longer.'
      : 'Whenever one of them was out there was a light. When the last of them was in it went out, and somebody said good night, down the whole street. Nobody had ever said that here before. They had never known when.'),
    amiss: [
      ({ n: again }, n) => (n < 10 ? 'There was nobody out there with a light to go by. They were all in, or they were out and it was dark. A light for nobody is only a candle.' : `There was somebody out there${again ? ' without snow' : ''}, and a light, for ${Math.round(n / 10)} of a hundred hours. In the others whoever was out has come home by ear, or nobody had gone.`),
      ({ n: again }, n) => (again ? `It snowed, and they were all in, and it was dark, for ${Math.round(n / 10)} of a hundred hours. In the rest of the snow somebody was still out who had only gone for a moment, in autumn, or it was light, and then they have all got up to see for whom.` : `They were all in, and it was dark, for ${Math.round(n / 10)} of a hundred hours. In the others somebody was still out, or it went on burning for somebody who had long had their boots off, and then one of them has got up again to see who was missing.`),
    ],
    stays: (times) => ({ p: 'hamlet', say: times > 1 ? 'Beside the last door before the Edge there is a row of nails, and above it somebody has written: “Not in the snow”. In winter the goat stands before it, and reads it to whoever comes.' : 'Beside the last door before the Edge there is a row of nails, one for each of them. Whoever comes home hangs up their hat, and whoever hangs up the last one knocks on the wall, for you.' }),
  },
};
