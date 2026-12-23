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
