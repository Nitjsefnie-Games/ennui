import type { Made } from './tongue.ts';

/**
 * What two doings come to when their signs are cut one on top of the other: first the one, then the other, and there turns out to have been a word for it. The word, and how it is said of
 * something that has happened and that happens, where that is not as usual.
 */
const TABLE = `
come+come soothe|come+go visit|come+sleep lodge|come+grow loom|come+shrink creep crept|come+rise perch|come+fall stumble|come+sing carol caroled
go+come return|go+go flee fled|go+sleep retire|go+grow spread spread|go+shrink fade|go+rise evaporate|go+fall set set|go+sing haunt
sleep+come sleepwalk|sleep+go expire|sleep+sleep hibernate|sleep+grow ripen|sleep+shrink wilt|sleep+rise dream|sleep+fall nod nodded|sleep+sing snore
grow+come invade|grow+go emigrate|grow+sleep digest|grow+grow swell|grow+shrink breathe|grow+rise inflate|grow+fall topple|grow+sing boast
shrink+come sneak|shrink+go vanish|shrink+sleep nestle|shrink+grow shudder|shrink+shrink dwindle|shrink+rise float|shrink+fall melt|shrink+sing squeak
rise+come swoop|rise+go migrate|rise+sleep roost|rise+grow tower|rise+shrink soar|rise+rise ascend|rise+fall hop hopped|rise+sing crow
fall+come land|fall+go sink sank|fall+sleep faint|fall+grow sprout|fall+shrink crumble|fall+rise bounce|fall+fall plummet|fall+sing wail
sing+come announce|sing+go depart|sing+sleep lull|sing+grow preach|sing+shrink echo|sing+rise yodel|sing+fall sigh|sing+sing nag nagged`;
const regular = (x: string): string => (x.endsWith('e') ? `${x}d` : `${x}ed`);
const third = (x: string): string => (/(s|sh|ch|o)$/.test(x) ? `${x}es` : `${x}s`);
export const VERBS: Readonly<Record<string, readonly [now: string, past: string, present: string]>> = Object.fromEntries(TABLE.trim().split(/[\n|]/).map((x) => {
  const [key, say, past] = x.split(' ') as [Made, string, string?];
  return [key, [say, past ?? regular(say), third(say)]];
}));
/** What there is to say of each, whoever has just done it: `{by}` is them, and `{By}` the same at the beginning of a sentence. */
const TELLS = `
come+come|{By} says “there, there”. It has not asked what the matter is.
come+go|{By} has looked in, only for a minute, and has kept its coat on the whole evening.
come+sleep|{By} has moved in, and has asked at what time there is breakfast.
come+grow|{By} is standing behind you. It has been there for some time.
come+shrink|{By} comes in on its toes, and treads on the one board that creaks.
come+rise|{By} sits on the edge of something, and lets it be known that it could leave at any moment.
come+fall|{By} had seen the step. It had thought that it was meant for somebody else.
come+sing|{By} stands at the gate and sings, and will not stop before somebody has brought something out.
go+come|{By} is back. It had forgotten its keys.
go+go|{By} has gone, and then it has gone from there as well.
go+sleep|{By} says that it has done enough in its life, and asks after breakfast what there is to do.
go+grow|There was a little of {by} in the corner. The corner has moved out.
go+shrink|{By} is still there, for whoever knows where to look.
go+rise|{By} was in the glass a moment ago. Nobody has drunk any of it, they all say.
go+fall|{By} goes down behind the wall, and makes a good deal more of it than was needed.
go+sing|{By} has left for good. It is only that one still hears it on the stairs.
sleep+come|{By} has walked round the whole yard with its eyes shut, and has missed everything that it always bumps into.
sleep+go|{By} was good until yesterday. It says so underneath.
sleep+sleep|{By} would like to be woken in spring, and not on the first nice day, it says, but once it is certain.
sleep+grow|{By} has lain on the windowsill for a week, and by now one may press it a little with a thumb.
sleep+shrink|{By} hangs over the edge. It was given water, it says, but nobody has talked to it.
sleep+rise|{By} is asleep, and is in a house that it knows, only that it was another house.
sleep+fall|{By} agrees with you, and agrees with you, a little lower each time.
sleep+sing|{By} only breathes, it says. There are two walls in between, and they are no use.
grow+come|{By} has come with all its relatives, and would like to know who is in charge here.
grow+go|{By} has gone somewhere where nobody remembers how small it was.
grow+sleep|{By} has undone a button, and is not to be spoken to before four.
grow+grow|{By} has been stung, and says that it is nothing. It says so through a very small opening.
grow+shrink|{By} has done that all along. Now that there is a word for it, it has to think of it each time.
grow+rise|{By} is quite round, and has asked everybody to put down their needles.
grow+fall|{By} leans over. Everybody has said “careful”, and that is all that anybody has done.
grow+sing|{By} has caught a fish, once. Its arms are not long enough to show it.
shrink+come|{By} was not here. It has been here the whole time, and knows what was said.
shrink+go|There is a cloth over {by}. Somebody takes the cloth away, and bows, and now they would like to have it back.
shrink+sleep|{By} has found the warm place between two others, and has brought its cold feet along.
shrink+grow|{By} has remembered something that it said to somebody eleven years ago.
shrink+shrink|{By} gets less, as money does, and nobody can remember having bought anything.
shrink+rise|{By} has put down everything that it was carrying, and that was all it took.
shrink+fall|{By} was a very good likeness this morning. Now there is a hat in a puddle.
shrink+sing|{By} had meant to say that in quite another voice.
rise+come|{By} has had its eye on your sandwich. It was your sandwich.
rise+go|{By} goes south. It has packed nothing, and has asked nobody the way, and it is going to be right.
rise+sleep|{By} has gone up to bed, and the whole row has to move over by one.
rise+grow|Everybody asks {by} what the weather is like up there. It has heard that one.
rise+shrink|One has to put one’s head back for {by}, and then a hand over one’s eyes, and then one has lost it.
rise+rise|{By} has got to the very top, and there is somebody there with a ladder.
rise+fall|{By} has trodden on something in the dark, and it was small, and had corners.
rise+sing|{By} is up, and sees no reason why it should be the only one.
fall+come|{By} is down. Some of them clap, and one does not know where to look.
fall+go|{By} goes under with great dignity. There are a few bubbles.
fall+sleep|{By} has seen a drop of blood. It was jam.
fall+grow|{By} had only been dropped there. Now it has two leaves, and an opinion.
fall+shrink|{By} has only been touched. There was a notice up that one should not.
fall+rise|{By} comes down, and thinks better of it, a little less each time.
fall+fall|{By} goes down like a price, and nobody is buying.
fall+sing|{By} has dropped its bread. It had butter on it, and one knows on which side.
sing+come|{By} says three times that it is about to say something.
sing+go|There is a whistle, and {by} is moving. Somebody runs along beside it, holding up the wrong suitcase.
sing+sleep|{By} hums something that has eleven verses. Nobody has ever heard the fourth.
sing+grow|{By} has found something to stand on.
sing+shrink|{By} asks who is there. It is asked who is there.
sing+rise|{By} has lost its voice halfway up, and has found it again a good way higher.
sing+fall|{By} is all right. No, really. It is nothing.
sing+sing|{By} has only said it once. It is only saying. It has only said it once.`;
export const MADE: Readonly<Record<string, string>> = Object.fromEntries(TELLS.trim().split('\n').map((x) => x.split('|') as [Made, string]));
