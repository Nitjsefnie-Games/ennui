import type { TaleData } from '../../core/types.ts';
import { DEEP, WIDE } from './fight.ts';
import { midway, tellAgain, type Clan, type Past, type Skirmish } from './rules.ts';
import type { Thing } from './words.ts';

/** What else is so at the moment at which something is told, for whoever is there to hear it. A word that is not so is left out. */
const yes = (all: Readonly<Record<string, unknown>>): TaleData => Object.fromEntries(Object.entries(all).filter(([, x]) => x).map(([key, x]) => [key, x === true ? 1 : (x as string | number)]));
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six'];

/** They have been, before anything is taken or given back. `clan` knows of this visit how many it makes, and of the last one how it ended. */
export function visit(s: Skirmish, clan: Clan, past: Past): TaleData {
  const { result, people, ours, taken } = past;
  const { seats, band } = tellAgain(past);
  const person = people[seats[result.by] ?? -1];
  const foe = band[result.by - seats.length];
  const standing = ours.filter((p) => p.on).length;
  return yes({
    as: clan.banner, times: result.held ? clan.home : clan.out, row: clan.wins >= 2, home: clan.last === 'home', in: clan.last === 'in',
    soup: taken.soup === clan.banner, goat: taken.goat === clan.banner, shoes: taken.shoes === clan.banner, door: taken.door && foe && foe.x === WIDE - 1 && foe.y === DEEP - 1, crew: standing >= 4 && COUNT[standing],
    near: result.close === 1, far: result.held && result.end !== 'gone' && result.close >= 4,
    trait: person?.trait, mid: person && midway(person.name), same: person && s.sat === person.name, last: person && s.sat !== person.name && midway(s.sat),
  });
}

/** Something of yours has gone with them. */
export const taking = (s: Skirmish, clan: Clan, thing: Thing): TaleData => {
  const on = s.people.filter((_, i) => s.line[i]!.on);
  const thrower = s.people.find((p, i) => s.line[i]!.on && p.trait !== 'goat' && [s.line[i]!.order.do, s.line[i]!.order.do2, s.line[i]!.order.else].includes('throw'));
  return yes({ as: clan.banner, same: s.took[thing] === clan.banner, thrower: thrower?.name, hungry: on.find((p) => p.trait === 'hungry')?.name });
};

/** Of all that were asked for one night so many were kept out, and the last time so many. */
export const counted = (kept: number, was: number, got: number): TaleData => yes({ one: got === 1, last: was >= 0 && was !== kept && COUNT[was], more: was >= 0 && kept > was, less: was >= 0 && kept < was });
