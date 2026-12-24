import type { Kind, Road } from './goods.ts';
import type { Lot } from './sale.ts';

/** Cut paper in eight colours. Everything on the table stands in a box 48 by 48. */
const C = {
  ink: '#2c1b3d', red: '#c93f2e', gold: '#f2ab27', teal: '#1d7c7b', cream: '#fff4da', rose: '#ec8a94', olive: '#7f8f35', sky: '#86c9cc', brown: '#8a5230', grey: '#8d8797',
};
type Colour = keyof typeof C;
/** A shape is a colour and a path; `~` before the colour draws its outline instead. */
type Shape = readonly [Colour | `~${Colour}`, string];
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

export const ICON: Record<Kind, readonly Shape[]> = {
  button: [['red', disc(24, 24, 17)], ['rose', disc(24, 24, 12)], ['ink', disc(20, 20, 2.4) + disc(28, 20, 2.4) + disc(20, 28, 2.4) + disc(28, 28, 2.4)]],
  thread: [['brown', 'M12 6h24v6H12zM12 36h24v6H12z'], ['teal', 'M15 12h18v24H15z'], ['~sky', 'M15 17l18-3M15 22l18-3M15 27l18-3M15 32l18-3M33 30c8 2 4 10 11 9']],
  needle: [['grey', 'M7 41L36 9c3-3 6 0 4 3L9 43z'], ['cream', 'M34 13l3-3 1 1-3 3z'], ['~red', 'M37 11c-9-6-17 0-13 6s-6 9-14 4']],
  wool: [['cream', disc(24, 25, 17)], ['~grey', 'M9 20c10-8 22-6 30 4M8 28c10-8 20-6 27 6M16 11c12 0 20 10 22 22M12 36c4-12 12-20 24-22'], ['~cream', 'M34 38c5 4 8 2 11 5']],
  grain: [['gold', 'M22 44V22h4v22z'], ['gold', 'M24 4c5 4 5 9 0 13-5-4-5-9 0-13zM14 13c6 0 9 4 9 10-6 0-9-4-9-10zM34 13c-6 0-9 4-9 10 6 0 9-4 9-10zM13 24c6 0 9 4 9 10-6 0-9-4-9-10zM35 24c-6 0-9 4-9 10 6 0 9-4 9-10z']],
  candle: [['cream', 'M18 20h12v22H18z'], ['brown', 'M12 40h24v4H12z'], ['gold', 'M24 3c6 7 7 14 0 16-7-2-6-9 0-16z'], ['red', 'M24 10c2 3 3 7 0 8-3-1-2-5 0-8z']],
  hen: [['brown', 'M8 18c4 4 8 5 13 4 2-9 6-13 11-13 5 0 7 4 6 9 2 13-4 20-14 20C13 38 7 30 8 18z'], ['red', 'M28 9c0-5 3-5 4-2 2-3 5-2 4 3zM36 19c3 1 3 5 0 6z'], ['gold', 'M38 14l7 3-7 3zM20 37h2v7h-2zM27 37h2v7h-2z'], ['ink', disc(34, 14, 1.6)]],
  egg: [['cream', 'M24 6c9 0 14 14 14 22S32 42 24 42 10 36 10 28 15 6 24 6z'], ['rose', disc(19, 22, 1.5) + disc(28, 17, 1.5) + disc(30, 29, 1.5) + disc(20, 33, 1.5)]],
  fish: [['teal', 'M4 24c9-14 23-14 30-3l10-9v24l-10-9c-7 11-21 11-30-3z'], ['sky', 'M16 18c5 3 5 9 0 12 8 1 13-2 16-6-3-4-8-7-16-6z'], ['cream', disc(12, 22, 2.6)], ['ink', disc(12, 22, 1.3)]],
  bell: [['gold', 'M24 6c10 0 11 10 12 20l5 9H7l5-9C13 16 14 6 24 6z'], ['brown', disc(24, 39, 4) + 'M21 3h6v5h-6z'], ['cream', 'M17 14c-2 5-2 10-3 15h3c0-6 1-10 3-15z']],
  flowers: [['olive', 'M23 44c0-10-6-14-9-18l2-1c3 3 6 6 8 10 1-6 1-10 0-16h2c1 6 1 10 0 16 2-4 5-7 8-10l2 1c-4 5-9 9-10 18z'], ['red', disc(24, 12, 7)], ['rose', disc(12, 20, 6.5)], ['gold', disc(36, 20, 6.5)], ['cream', disc(24, 12, 2.5) + disc(12, 20, 2.3) + disc(36, 20, 2.3)]],
  mirror: [['brown', disc(24, 18, 16) + 'M21 32h6v13h-6z'], ['sky', disc(24, 18, 12)], ['cream', 'M16 20l9-11 3 1-10 13z']],
  drum: [['red', 'M8 16h32v20c0 9-32 9-32 0z'], ['cream', 'M8 16c0-8 32-8 32 0s-32 8-32 0z'], ['~gold', 'M8 20l8 20 8-17 8 17 8-20'], ['brown', 'M30 2l3 2-11 12-2-1zM44 6l1 3-15 6-1-2z']],
  knife: [['grey', 'M5 30C15 12 30 6 43 5c-4 12-12 19-22 25z'], ['brown', 'M21 27l5 5-13 12c-4 2-8-2-6-6z'], ['cream', disc(14, 38, 1.4) + disc(19, 33, 1.4)]],
  boot: [['brown', 'M14 5h15l1 20c3 4 13 4 13 13H12z'], ['ink', 'M11 38h33v5H11z'], ['gold', 'M14 9h15v3H14z'], ['~cream', 'M24 18l6-1M24 23l6-1']],
  jar: [['sky', 'M14 12h20c6 6 5 10 5 20 0 8-3 11-8 11H17c-5 0-8-3-8-11 0-10-1-14 5-20z'], ['brown', 'M14 5h20v7H14z'], ['cream', 'M14 20c-2 6-1 12 0 17h3c-2-6-2-12 0-17z']],
  honey: [['gold', 'M14 12h20c6 6 5 10 5 20 0 8-3 11-8 11H17c-5 0-8-3-8-11 0-10-1-14 5-20z'], ['red', 'M12 4h24l2 9H10z'], ['cream', 'M15 21h18v12H15z'], ['brown', 'M20 24h8v6h-8z']],
  bread: [['brown', 'M4 30c0-14 12-18 20-18s20 4 20 18c0 8-40 8-40 0z'], ['gold', 'M8 29c1-10 9-13 16-13s15 3 16 13c-6 4-26 4-32 0z'], ['~brown', 'M16 18l4 10M24 16l3 11M32 19l2 8']],
  cake: [['cream', 'M7 22h34v18H7z'], ['rose', 'M7 22c0-10 34-10 34 0v6c-3 4-6 0-8-2-3 6-6 4-8 0-3 5-7 4-9 0-3 4-7 4-9 0z'], ['brown', 'M4 40h40v4H4z']],
  ring: [['gold', 'M24 14a15 15 0 1 0 .1 0zm0 6a9 9 0 1 1-.1 0z'], ['teal', 'M24 2l8 6-8 9-8-9z'], ['sky', 'M24 2l3 6-3 9-3-9z']],
  goose: [['cream', 'M8 28c8 2 15 1 20-3 4-4 3-9 2-14-1-7 9-9 11-2 1 7 1 13-1 19-3 9-10 12-18 12C13 40 8 35 8 28z'], ['gold', 'M41 9l6 4-6 2zM19 39h2v6h-2zM26 39h2v6h-2z'], ['ink', disc(36, 9, 1.5)], ['grey', 'M14 31c7 2 13 0 18-4-2 7-10 10-18 4z']],
  lock: [['~grey', 'M15 23V15c0-12 18-12 18 0v8'], ['gold', 'M9 21h30v22H9z'], ['ink', disc(24, 29, 3.4) + 'M22.500 30h3v8h-3z']],
  secret: [['cream', 'M6 14h36v24H6z'], ['rose', 'M6 14l18 15 18-15z'], ['red', disc(24, 28, 6)], ['ink', 'M22 24c4-2 6 3 2 4v2h-1v-3c3 0 2-2-1-1zM23 31h1.500v1.500H23z']],
  letter: [['cream', 'M9 6h26l5 5v32H9z'], ['~ink', 'M14 15h20M14 21h17M14 27h20M14 33h9'], ['red', 'M31 33c2-4 7-2 5 2-1 2-3 3-5 5-2-2-4-3-5-5-2-4 3-6 5-2z']],
  coat: [['teal', 'M17 6h14l12 8-4 13-5-2v19H14V25l-5 2-4-13z'], ['gold', disc(27, 20, 1.6) + disc(27, 27, 1.6) + disc(27, 34, 1.6)], ['~cream', 'M24 9v34'], ['red', 'M17 6h14l-7 9z']],
  blanket: [['teal', 'M6 12h36v24H6z'], ['gold', 'M6 16h36v3H6zM6 29h36v3H6z'], ['cream', 'M10 24l4-3 4 3-4 3zM20 24l4-3 4 3-4 3zM30 24l4-3 4 3-4 3z'], ['~teal', 'M8 36v5M14 36v5M20 36v5M26 36v5M32 36v5M38 36v5']],
  cat: [['ink', 'M13 6l6 5h9l6-5 1 14c8 6 7 20 3 24H12C8 38 9 26 13 20zM38 42c8-2 8-12 3-14l2-2c7 4 7 18-4 18z'], ['gold', disc(20, 17, 2) + disc(29, 17, 2)], ['rose', 'M23 21h3l-1.500 2z']],
  milk: [['grey', 'M12 14h24l3 30H9z'], ['cream', 'M12 14c0-6 24-6 24 0s-24 6-24 0z'], ['~grey', 'M12 14C12-2 36-2 36 14'], ['sky', 'M11 26h26v4H11z']],
  cheese: [['gold', 'M4 28L36 10c5 3 8 9 8 18z'], ['~brown', 'M4 28h40'], ['gold', 'M4 28h40v12H4z'], ['brown', disc(14, 34, 2.500) + disc(27, 33, 3.200) + disc(37, 36, 2) + disc(32, 21, 2.500)]],
  cow: [['cream', 'M5 17h27l3-5h8l3 8-5 5-2 6v13h-4V33H17v11h-4V32c-4-1-6-6-6-12z'], ['ink', 'M12 17h10c0 8-7 10-10 6zM26 23c4-2 7 3 3 6-4 0-5-3-3-6zM34 9l3 4h-3zM45 9l-3 4h3z'], ['rose', 'M41 19l5 1-4 5-3-2zM20 33h8c0 5-8 5-8 0z'], ['ink', disc(39, 16, 1.4)]],
  shell: [['rose', 'M24 42C10 36 4 24 8 12c5-5 27-5 32 0 4 12-2 24-16 30z'], ['~cream', 'M24 41L12 11M24 41L20 8M24 41L28 8M24 41L36 11'], ['red', 'M18 40h12v4H18z']],
  coin: [['gold', disc(24, 24, 17)], ['~brown', disc(24, 24, 13)], ['brown', 'M23 16h2l1 5h5v2l-4 3 1 6-4-3-4 3 1-6-4-3v-2h5z']],
  goat: [['grey', 'M12 20l7-4h10l7 4-4 14c-2 6-14 6-16 0z'], ['ink', 'M18 16C10 12 9 5 13 2c0 6 4 9 9 12zM30 16c8-4 9-11 5-14 0 6-4 9-9 12z'], ['gold', disc(19, 22, 2.600) + disc(29, 22, 2.600)], ['ink', 'M17 21.500h4v1.200h-4zM27 21.500h4v1.200h-4zM22 32h4v2h-4z'], ['cream', 'M21 38h6l-2 8h-2z'], ['grey', 'M12 20l-8 2 7 4zM36 20l8 2-7 4z']],
  mud: [['sky', 'M14 12h20c6 6 5 10 5 20 0 8-3 11-8 11H17c-5 0-8-3-8-11 0-10-1-14 5-20z'], ['brown', 'M9 26c8 3 12-2 18 0s8 2 12 0v6c0 8-3 11-8 11H17c-5 0-8-3-8-11zM14 5h20v7H14z'], ['~ink', 'M13 37c5-3 7 2 11-1s6-3 11 1']],
  smell: [['olive', 'M6 38c8-7 24-7 32-1l6-5v12l-6-4c-8 5-24 5-32-2z'], ['~olive', 'M14 28c-5-5 5-8 0-14M24 26c-5-6 5-10 0-17M34 28c-5-5 5-8 0-14'], ['ink', 'M12 36l3 3M15 36l-3 3']],
};

/** What hangs over the table, on its nail. */
export const LOT: Record<Lot, readonly Shape[]> = {
  ladder: [['brown', 'M13 4h5v40h-5zM30 4h5v40h-5z'], ['gold', 'M13 9h22v4H13zM13 24h22v4H13zM13 38h22v4H13z']],
  clock: [['brown', disc(24, 24, 19)], ['cream', disc(24, 24, 15)], ['~ink', 'M24 24V13M24 24l-8 4'], ['~red', 'M14 14a14 14 0 0 1 10-4M14 14l5-1M14 14l1-5']],
  cover: [['sky', 'M8 38V24C8 2 40 2 40 24v14z'], ['cream', 'M14 32V22c0-7 4-10 8-11-3 5-4 9-4 21z'], ['brown', 'M5 38h38v5H5zM21 3h6v5h-6z']],
  barrow: [['red', 'M6 14h32l-6 18H16z'], ['~brown', 'M30 30l15-6M20 32l-4 9M32 32l4 9'], ['ink', disc(12, 37, 7)], ['cream', disc(12, 37, 2.5)]],
  parrot: [['teal', 'M18 8c12-6 20 4 17 16-2 9-7 13-11 20-6-9-10-24-6-36z'], ['red', 'M18 8c4-4 11-4 14 1 1 5-4 8-10 7z'], ['gold', 'M18 9c-6 0-8 5-6 10 3-2 6-4 8-5zM27 22c6 2 6 10 0 14z'], ['ink', disc(24, 10, 1.7)]],
  list: [['cream', 'M11 4h26v40H11z'], ['~ink', 'M16 12h16M16 19h16M16 26h9M16 33h16'], ['red', 'M28 23h5v5h-5z']],
  hat: [['ink', 'M14 10h20l3 22H11z'], ['ink', 'M3 31h42v6H3z'], ['rose', 'M12 25h24l1 6H11z'], ['cream', disc(20, 17, 2) + disc(29, 17, 2)]],
};
export const lot = (what: Lot): string => `<svg viewBox="0 0 48 48" aria-hidden="true">${draw(LOT[what])}</svg>`;

/** Somebody stands in a box 100 by 120. Which hat says which road. */
export const HAT: Record<Road, readonly Shape[]> = {
  village: [['red', 'M32 34c0-22 36-22 36 0l5 14-9-6H36l-9 6z']],
  hills: [['cream', 'M31 36C34 18 44 8 52 2c8 8 14 20 17 34z'], ['teal', 'M29 32h42v8H29z']],
  sea: [['gold', 'M34 32c0-18 32-18 32 0l16 8c-8 5-56 5-64 0z']],
  town: [['ink', 'M36 8h28v25H36zM26 33h48v5H26z'], ['red', 'M36 26h28v6H36z']],
};
const COATS: readonly (readonly [Colour, Colour])[] = [['teal', 'gold'], ['red', 'cream'], ['olive', 'cream'], ['ink', 'rose'], ['gold', 'red'], ['rose', 'ink'], ['brown', 'sky'], ['grey', 'red']];
const SKIN = ['#f0c8a0', '#c98d5e', '#8a5a3a', '#e3b088', '#5e3b28'];

const draw = (shapes: readonly Shape[]) => shapes.map(([c, d]) => (c.startsWith('~')
  ? `<path d="${d}" fill="none" stroke="${C[c.slice(1) as Colour]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
  : `<path d="${d}" fill="${C[c as Colour]}"/>`)).join('');

export const icon = (kind: Kind): string => `<svg viewBox="0 0 48 48" aria-hidden="true">${draw(ICON[kind])}</svg>`;

/** Something with a cloth over it. */
export const draped = (): string => `<svg viewBox="0 0 48 48" aria-hidden="true">${draw([['rose', 'M5 43c2-11 5-17 8-24C16 8 32 8 35 19c3 7 6 13 8 24-4-3-7 1-10-1s-6 2-9 0-6 2-9 0-6 3-10 1z'], ['~ink', 'M17 22c-1 6-3 11-4 15M31 22c1 6 3 11 4 15M24 27v9']])}</svg>`;

/** One who has come by a road, always dressed the same. */
export function person(id: number, road: Road, sitting = false): string {
  const [coat, trim] = COATS[(id * 5) % COATS.length]!;
  const wide = 34 + ((id * 7) % 4) * 3;
  const body = sitting ? `M${50 - wide} 120C${52 - wide} 74 36 58 50 58s${wide - 2} 16 ${wide} 62z` : `M${50 - wide} 124C${54 - wide} 82 38 60 50 60s${wide - 4} 22 ${wide} 64z`;
  const band = [`M${50 - wide} 112h${2 * wide}v5h${-2 * wide}z`, 'M47 62h6v60h-6z', disc(50, 74, 2.5) + disc(50, 86, 2.5) + disc(50, 98, 2.5), `M${56 - wide} 98h${2 * wide - 12}v4h${12 - 2 * wide}z`][id % 4]!;
  return `<svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="${body}" fill="${C[coat]}"/><path d="${band}" fill="${C[trim]}"/>`
    + `<path d="${disc(50, 44, 15)}" fill="${SKIN[(id * 3) % SKIN.length]}"/><path d="${disc(45, 45, 1.7) + disc(55, 45, 1.7)}" fill="${C.ink}"/>${draw(HAT[road])}</svg>`;
}

const STRING: readonly Shape[] = [['~brown', 'M24 8v34M7 25h34M24 8c-9-9-14 1 0 0 14 1 9-9 0 0']];
/** What was left here until it is fetched, as far as one can see any of it. */
const PARCEL: Readonly<Record<string, readonly Shape[]>> = {
  uncle: [['ink', 'M12 14h20v5H12zM15 4h14v11H15z'], ['rose', disc(22, 22, 7)], ['olive', 'M8 44c0-12 5-16 14-16s14 4 14 16z'], ['~ink', 'M17 22h3M24 22h3M36 14h5l-5 6h5M42 5h4l-4 5h4']],
  scarf: [['cream', disc(24, 26, 16)], ['red', 'M8 24c10 6 22 6 32 0v8c-10 6-22 6-32 0zM32 32l9 3-3 9-9-4z'], ['~cream', 'M10 29c10 5 18 5 28 0']],
  shadow: [['ink', 'M10 12h28v26H10z'], ['~grey', 'M24 12v26M10 25h28'], ['ink', 'M10 38l28 0 6 6H4z']],
  temper: [['brown', 'M9 20h30l-4 23H13z'], ['ink', 'M7 14h34v6H7z'], ['ink', 'M20 9h8v5h-8z'], ['~red', 'M8 9L4 4M14 7l-2-5M40 9l4-5M34 7l2-5']],
  whisper: [['~ink', 'M8 26c5-8 9 6 14-2s9 6 14-2M14 36c4-5 7 4 11-1s7 3 9-1M12 15c4-5 7 4 11-1s7 3 9-1']],
  winter: [['brown', 'M7 14h34v28H7z'], ['~cream', 'M24 18v20M15 23l18 10M33 23L15 33'], ['cream', 'M5 12c8-6 30-6 38 0v5H5z']],
  mood: [['gold', 'M12 14h24l3 30H9z'], ['gold', 'M12 14l4-7 4 5 4-6 4 6 4-5 4 7z'], ['~brown', 'M17 31c4 5 10 5 14 0M18 23v2M30 23v2']],
  appetite: [['~brown', 'M4 6c10 2 12 8 16 12'], ['red', disc(28, 29, 14)], ['cream', 'M17 26h22l-3 4-4-4-4 4-4-4-4 4zM19 36l4-4 5 4 5-4 4 4z']],
  stone: [['grey', 'M5 40c-1-14 8-26 21-25 11 1 17 12 17 25z'], ['~ink', 'M17 30h3M27 30h3']],
  trunk: [['brown', 'M5 18h38v24H5z'], ['brown', 'M5 18c0-12 38-12 38 0z'], ['gold', 'M10 10h4v32h-4zM34 10h4v32h-4zM21 20h6v8h-6z']],
  cloud: [['cream', disc(15, 22, 9) + disc(26, 17, 11) + disc(35, 23, 8) + 'M12 22h26v9H12z'], ['~grey', 'M24 32c-2 5 2 8 0 13']],
  yours: [['gold', 'M7 11h34v31H7z'], ...STRING, ['cream', 'M27 29h11v9H27z']],
};
export const parcel = (key: string): string => `<svg viewBox="0 0 48 48" aria-hidden="true">${draw(PARCEL[key]!)}</svg>`;
