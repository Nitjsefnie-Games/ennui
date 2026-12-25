import type { Kind } from './rules.ts';

/** Everything stands in a box 24 by 24 with its feet on the lower edge: ink, and what the ink encloses. */
export interface Figure {
  ink: string;
  fill?: string;
  tint?: string;
}

export const FIGURES: Record<Kind | 'bell' | 'door' | 'stone' | 'nest' | 'chair' | 'whale' | 'boat' | 'geese' | 'egg' | 'jar' | 'light' | 'spade' | 'gull' | 'boot' | 'foot' | 'stick' | 'person' | 'letter' | 'parcel' | 'pillow', Figure> = {
  // Eels are drawn along the river. One that has got out of it stands up.
  stick: { ink: 'M12 24V2M12 6l4-3M9 9h6M9 13h6M10 17h4' },
  person: { fill: 'M7 22l2-12h6l2 12z', tint: '#6f8791', ink: 'M7 22l2-12h6l2 12zM12 9.500a3 3 0 1 0-.010 0zM10 22v2M14 22v2M9 12l-3 6M15 12l3 6' },
  parcel: { fill: 'M3 5h18v12H3z', tint: '#c9a673', ink: 'M3 5h18v12H3zM12 5v12M3 11h18M12 5c-5-6-8 0 0 0 8 0 5-6 0 0M0 19h24M1 22h22M5 17v7M19 17v7' },
  pillow: { fill: 'M2 14c-2-4 20-4 20 0 1 3 1 6 0 9-6-2-14-2-20 0-1-3-1-6 0-9z', tint: '#fbfbf6', ink: 'M2 14c-2-4 20-4 20 0 1 3 1 6 0 9-6-2-14-2-20 0-1-3-1-6 0-9zM8 17c2 1 6 1 8 0' },
  letter: { fill: 'M1 14h22l-5 8H6zM12 2l6 12H6z', tint: '#f7f3e6', ink: 'M1 14h22l-5 8H6zM12 2l6 12H6zM12 2v12M9 18h6' },
  crab: {
    fill: 'M5 17c0-5 14-5 14 0 0 4-14 4-14 0z', tint: '#c8593a',
    ink: 'M5 17c0-5 14-5 14 0 0 4-14 4-14 0zM6 19l-3 3M9 20l-2 3M15 20l2 3M18 19l3 3M6 15L3 12l-1-3M3 12l2-3M18 15l3-3 1-3M21 12l-2-3M10 13v-2M14 13v-2',
  },
  heron: {
    fill: 'M7 12c2-4 8-4 11 1-3 2-9 3-11-1z', tint: '#b9c6cb',
    ink: 'M7 12c2-4 8-4 11 1-3 2-9 3-11-1zM8 11C5 9 9 6 7 3 6 1 4 1 3 2L-2 4 4 4c2 3-2 6 3 8M11 15l-1 9M14 15v9M8 24h3M12.500 24h3M5 1l4 1',
  },
  folk: {
    fill: 'M5 24V13l7-8 7 8v11z', tint: '#d9c08e',
    ink: 'M5 24V13M19 24V13M2 15L12 4l10 11M10 24v-7h4v7M16 8V4h2v6M21 24v-8M20 17h3l-.500 5h-2z',
  },
  swan: {
    fill: 'M5 17c2 6 13 6 16-3-4 0-6 1-9 0-3 1-5 1-7 3z', tint: '#fbfbf6',
    ink: 'M5 17c2 6 13 6 16-3-4 0-6 1-9 0-3 1-5 1-7 3zM5 18C3 13 9 10 6 6 5 4 2 5 2 7l-2 1 3 .500M11 17c3 2 6 1 8-1',
  },
  eel: { ink: 'M14 24c-6-2 3-6-2-9s4-6 0-9c2-3 6-1 5 1l-3 1M15 5.500v.500' },
  beaver: {
    fill: 'M4 20c0-8 12-9 14-1v2H5z', tint: '#8a6242',
    ink: 'M4 20c0-8 12-9 14-1v2H5zM4 17l-2 2 2 2M7 15v.500M18 20c3-3 6-2 6 0s-3 3-6 1M20 19l2 2M22 19l-1 2M2 23h20',
  },
  otter: {
    fill: 'M2 20c1-5 6-3 10-5 4-2 7 0 8 5-6 2-12 2-18 0z', tint: '#7a5c43',
    ink: 'M2 20c1-5 6-3 10-5 4-2 7 0 8 5-6 2-12 2-18 0zM20 19l4 2M4 18v.500M1 19l-2-1M1 20h-2M8 21v2M15 21v2',
  },
  bell: {
    fill: 'M8 15c1-2 1-6 4-6s3 4 4 6z', tint: '#d2a13b',
    ink: 'M5 24V3h9M5 7l4-4M12 3v5M8 15c1-2 1-6 4-6s3 4 4 6zM12 15v2',
  },
  door: {
    fill: 'M6 24V4h12v20z', tint: '#a23a1e',
    ink: 'M6 24V4h12v20M3 24h18M9 7h6v5H9zM9 15h6v6H9z',
  },
  stone: { fill: 'M6 24V10c0-7 12-7 12 0v14z', tint: '#9aa3a2', ink: 'M6 24V10c0-7 12-7 12 0v14M4 24h16M9 11h6M10 14h4' },
  nest: { fill: 'M3 19c2 5 16 5 18 0z', tint: '#b09a63', ink: 'M3 19c2 5 16 5 18 0M2 20l5 1M22 20l-6 1M8 23l8-2' },
  whale: {
    fill: 'M0 22C-1 12 8 9 15 11c5 1 7 5 9 4 2 0 3-3 5-3-1 3-1 5-4 6-3 4-13 5-25 4z', tint: '#5f7680',
    ink: 'M0 22C-1 12 8 9 15 11c5 1 7 5 9 4 2 0 3-3 5-3-1 3-1 5-4 6-3 4-13 5-25 4zM4 17v.500M1 20c3 0 5-1 6-2M9 21c1 2 3 2 5 1M8 8c0-3-3-3-3-5M8 8c0-3 3-3 3-5',
  },
  boat: {
    fill: 'M-2 15h28c-2 5-5 8-8 8H6c-4 0-7-3-8-8z', tint: '#b08a57',
    ink: 'M-2 15h28c-2 5-5 8-8 8H6c-4 0-7-3-8-8zM1 19h22M8 15v-2h8v2M12 13V1M12 2l7 7h-7',
  },
  geese: {
    fill: 'M1 21c1-4 6-5 9-2-1 3-7 4-9 2zM13 23c1-4 6-5 9-2-1 3-7 4-9 2zM9 13c1-4 6-5 9-2-1 3-7 4-9 2z', tint: '#cfcabc',
    ink: 'M1 21c1-4 6-5 9-2-1 3-7 4-9 2zM2 20c-2-3 1-5-1-7l-2 1M13 23c1-4 6-5 9-2-1 3-7 4-9 2zM14 22c-2-3 1-5-1-7l-2 1M9 13c1-4 6-5 9-2-1 3-7 4-9 2zM10 12c-2-3 1-5-1-7l-2 1',
  },
  jar: {
    fill: 'M7 24c-3-3-3-10 1-12V9h8v3c4 2 4 9 1 12z', tint: '#a9b7a4',
    ink: 'M7 24c-3-3-3-10 1-12V9h8v3c4 2 4 9 1 12zM7 9h10M9 7h6v2M6 18c4 2 8-2 12 0',
  },
  light: { fill: 'M8 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0z', tint: '#ffe9a8', ink: 'M8 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM12 8V5M12 22v3M5 15H2M19 15h3M7 10L5 8M17 10l2-2M7 20l-2 2M17 20l2 2' },
  gull: {
    fill: 'M6 14c2-4 8-4 13-1-2 4-10 6-13 1z', tint: '#f4f4ee',
    ink: 'M6 14c2-4 8-4 13-1-2 4-10 6-13 1zM7 12c-2-1-1-5-3-5-2 0-2 2-4 2M19 13l4-1M10 17v7M14 17v7M8 24h3M12 24h3M4 8.500v.500',
  },
  spade: { fill: 'M8 13h8v6c0 3-2 4-4 5-2-1-4-2-4-5z', tint: '#a23a1e', ink: 'M8 13h8v6c0 3-2 4-4 5-2-1-4-2-4-5zM12 13V1M9 1h6' },
  boot: { fill: 'M7 2h9v12c5 1 8 3 8 9H7z', tint: '#4a4038', ink: 'M7 2h9v12c5 1 8 3 8 9H7zM7 20h16M11 7h5M12 11h4' },
  foot: { fill: 'M8 23c-4-3-1-8-2-12 1-4 9-4 10 0 1 5-2 6-2 9 0 4-4 5-6 3z', tint: '#d9b493', ink: 'M8 23c-4-3-1-8-2-12 1-4 9-4 10 0 1 5-2 6-2 9 0 4-4 5-6 3zM5 6v.500M8 4v.500M11 3v.500M14 4v.500M17 6v.500' },
  egg: { fill: 'M5 17c0-6 3-12 7-12s7 6 7 12-3 7-7 7-7-1-7-7z', tint: '#efe6cf', ink: 'M5 17c0-6 3-12 7-12s7 6 7 12-3 7-7 7-7-1-7-7zM9 12v.500M14 9v.500M15 17v.500M10 19v.500' },
  chair: { ink: 'M8 24V6M8 15h8v9M8 6l-1-3M16 15v9M8 9h1M8 12h1' },
};

/** What each of them is after, for whoever asks. */
export const ABOUT: Record<Kind, string> = {
  crab: 'Wants bare wet sand, and no long beaks.',
  heron: 'Wants still, fresh water to stand in, with reeds beside it.',
  folk: 'Wants dry ground, with dry ground all round it.',
  swan: 'Wants an island that is still one at high water.',
  eel: 'Wants a way from the sea to the hills, none of it shallow.',
  beaver: 'Wants running water, and reeds to stop it with.',
  otter: 'Wants company.',
};
/** The same of those who only cross it. */
export const CROSSING = {
  boots: 'Want to get to the boat, and turn at whatever is higher than a knee, or deeper.',
  feet: 'Want their boots. They keep to the wet.',
};
export const TOOL: Record<'bell' | 'door' | 'stone' | 'stick', string> = {
  bell: 'It rings when water gets to it. Things can be told to listen for that.',
  door: 'Water goes through towards the sea. The sea does not come back the same way, and nobody else goes through at all.',
  stone: 'What it stands on does not wear away. Nor can it be dug, and nobody walks through it.',
  stick: 'The sea comes up to this, however high the ground is on which it stands, and a step further on a big tide.',
};

/** In a box 38 by 46: the sides, the rim, and the handle hanging over it. */
export const BUCKET = 'M4 13L8 44H30L34 13M2 13h34M5 13C5-3 33-3 33 13';
/** What is left by somebody who has not been met yet. */
export const PRINTS = 'M7 21c-2-2-2-5 0-6s4 2 3 4-2 3-3 2zM5 12v.500M8 11v.500M11 13v.500M15 11c-2-2-2-5 0-6s4 2 3 4-2 3-3 2zM13 2v.500M16 1v.500M19 3v.500';
export const TRACKS: Record<Kind, string> = {
  crab: 'small holes going sideways', heron: 'long toes', folk: 'a stick in the ground', swan: 'a white feather', eel: 'something thin', beaver: 'a bitten reed', otter: 'a slide',
};
/** Lines on the sand, each in a box 2 by 4. The third is the player's own, and the fourth the same one put right. */
export const LINES: Record<number, readonly (readonly (readonly [number, number])[])[]> = {
  0: [[[0.3, 0.3], [0.3, 3.4], [1.7, 3.4]], [[1, 1.1], [1.7, 1.1]]],
  1: [[[0.3, 0.6], [1.7, 0.6], [1.7, 2.3], [0.3, 2.3], [0.3, 3.7]], [[1, 1.4], [1, 1.5]]],
  4: [[[1, 0.2], [1, 3.8]], [[0.3, 1], [1.7, 1]], [[0.3, 2.2], [1.7, 2.2]], [[0.5, 3.4], [1.5, 3.4]]],
};
